from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime
import uuid
from app.database import get_db
from app.models.models import PaymentRecord, GSTInvoice, Customer, User
from app.schemas.schemas import PaymentCreate, PaymentOut
from app.auth.dependencies import get_current_user, require_roles

router = APIRouter(prefix="/api/payments", tags=["Payments & Accounts Receivable"])

@router.get("", response_model=List[PaymentOut])
def get_payments(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return db.query(PaymentRecord).order_by(PaymentRecord.date.desc()).all()

@router.post("", response_model=PaymentOut)
def create_payment(
    payment_in: PaymentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("Admin")),
):
    if payment_in.amount <= 0:
        raise HTTPException(
            status_code=400,
            detail="Payment amount must be greater than zero."
        )

    invoice = db.query(GSTInvoice).filter(GSTInvoice.id == payment_in.invoice_id).first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    
    if invoice.status in ["Cancelled", "cancelled"]:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot record payment against cancelled invoice {invoice.invoice_number}."
        )

    # Check for duplicate payment transaction submission
    if payment_in.reference_no:
        dup = db.query(PaymentRecord).filter(PaymentRecord.reference_no == payment_in.reference_no).first()
        if dup:
            raise HTTPException(
                status_code=400,
                detail=f"Duplicate payment transaction: reference '{payment_in.reference_no}' already exists ({dup.payment_number})."
            )

    # Financial integrity: Payment cannot exceed permitted outstanding amount
    if invoice.amount_outstanding <= 0:
        raise HTTPException(
            status_code=400,
            detail=f"Invoice {invoice.invoice_number} is already fully settled. No additional payment permitted."
        )

    if round(payment_in.amount, 2) > round(invoice.amount_outstanding, 2):
        raise HTTPException(
            status_code=400,
            detail=f"Payment amount (₹{payment_in.amount:.2f}) cannot exceed permitted invoice outstanding balance (₹{invoice.amount_outstanding:.2f})."
        )

    customer = db.query(Customer).filter(Customer.id == payment_in.customer_id).first()

    pay_count = db.query(PaymentRecord).count() + 1
    payment_number = f"RCPT-2026-{str(pay_count).zfill(3)}"

    new_payment = PaymentRecord(
        id=str(uuid.uuid4()),
        payment_number=payment_number,
        date=datetime.now().strftime("%Y-%m-%d"),
        customer_id=payment_in.customer_id,
        customer_name=customer.name if customer else invoice.customer_name,
        invoice_id=invoice.id,
        invoice_number=invoice.invoice_number,
        amount=payment_in.amount,
        payment_mode=payment_in.payment_mode,
        reference_no=payment_in.reference_no,
        notes=payment_in.notes,
    )
    db.add(new_payment)

    # Reconcile invoice outstanding
    invoice.amount_received = round(invoice.amount_received + payment_in.amount, 2)
    invoice.amount_outstanding = max(0.0, round(invoice.total_amount - invoice.amount_received, 2))
    invoice.status = "Paid" if invoice.amount_outstanding == 0 else "Partially Paid"

    # Reconcile customer ledger balance
    if customer:
        customer.current_balance = max(0.0, round(customer.current_balance - payment_in.amount, 2))

    db.commit()
    db.refresh(new_payment)
    return new_payment
