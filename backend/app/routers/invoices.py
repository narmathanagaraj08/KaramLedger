from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Optional
from datetime import datetime
from decimal import Decimal, ROUND_HALF_UP
import uuid

from app.database import get_db
from app.models.models import GSTInvoice, Customer, User, CreditNote
from app.schemas.schemas import InvoiceOut, CreditNoteCreate, CreditNoteOut
from app.auth.dependencies import get_current_user, require_roles

router = APIRouter(prefix="/api/invoices", tags=["GST Invoices & Credit Notes"])

PAISE = Decimal("0.01")
def round_paise(d: Decimal) -> Decimal:
    return d.quantize(PAISE, rounding=ROUND_HALF_UP)

@router.get("", response_model=List[InvoiceOut])
def get_invoices(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    invoices = db.query(GSTInvoice).order_by(GSTInvoice.date.desc()).all()
    # Populate credit note counts and credited amounts
    results = []
    for inv in invoices:
        cns = db.query(CreditNote).filter(CreditNote.invoice_id == inv.id).all()
        credited = sum(cn.total_amount for cn in cns)
        inv_dict = InvoiceOut.model_validate(inv)
        inv_dict.credited_amount = round(credited, 2)
        inv_dict.credit_notes_count = len(cns)
        results.append(inv_dict)
    return results

@router.get("/credit-notes", response_model=List[CreditNoteOut])
def get_all_credit_notes(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("Owner", "Admin", "Accountant/Auditor")),
):
    """
    Returns all credit notes issued across invoices.
    Auditors have read-only access.
    """
    return db.query(CreditNote).order_by(CreditNote.date.desc(), CreditNote.credit_note_number.desc()).all()

@router.get("/{invoice_id}", response_model=InvoiceOut)
def get_invoice(
    invoice_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    inv = db.query(GSTInvoice).filter((GSTInvoice.id == invoice_id) | (GSTInvoice.invoice_number == invoice_id)).first()
    if not inv:
        raise HTTPException(status_code=404, detail="Invoice not found")
    cns = db.query(CreditNote).filter(CreditNote.invoice_id == inv.id).all()
    credited = sum(cn.total_amount for cn in cns)
    inv_out = InvoiceOut.model_validate(inv)
    inv_out.credited_amount = round(credited, 2)
    inv_out.credit_notes_count = len(cns)
    return inv_out

@router.get("/{invoice_id}/credit-notes", response_model=List[CreditNoteOut])
def get_invoice_credit_notes(
    invoice_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("Owner", "Admin", "Accountant/Auditor")),
):
    """Returns credit notes issued against a specific invoice."""
    inv = db.query(GSTInvoice).filter((GSTInvoice.id == invoice_id) | (GSTInvoice.invoice_number == invoice_id)).first()
    if not inv:
        raise HTTPException(status_code=404, detail="Invoice not found")
    return db.query(CreditNote).filter(CreditNote.invoice_id == inv.id).order_by(CreditNote.date.desc()).all()

@router.post("/{invoice_id}/credit-note", response_model=CreditNoteOut)
def issue_credit_note(
    invoice_id: str,
    cn_in: CreditNoteCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("Owner", "Admin")),
):
    """
    Module 21A: Credit Note Workflow
    Reverses part or all of a posted invoice without deleting or mutating original invoice records:
    - Generates unique sequential Credit Note number (CN-2026-xxx)
    - Validates against remaining creditable balance (prevents over-crediting)
    - Rejects duplicate credit notes
    - Calculates exact GST reversal (CGST/SGST or IGST)
    - Adjusts customer balance and invoice outstanding
    - Preserves payment records permanently
    """
    inv = db.query(GSTInvoice).filter((GSTInvoice.id == invoice_id) | (GSTInvoice.invoice_number == invoice_id)).first()
    if not inv:
        raise HTTPException(status_code=404, detail="Invoice not found")

    if cn_in.invoice_id and cn_in.invoice_id != inv.id and cn_in.invoice_id != inv.invoice_number:
        raise HTTPException(status_code=400, detail="Invoice ID in payload does not match target invoice")

    if cn_in.taxable_amount <= 0:
        raise HTTPException(status_code=400, detail="Credit note taxable amount must be greater than zero.")

    # Calculate existing credited taxable amount
    existing_cns = db.query(CreditNote).filter(CreditNote.invoice_id == inv.id).all()
    credited_taxable = sum(Decimal(str(cn.taxable_amount)) for cn in existing_cns)
    inv_taxable = Decimal(str(inv.taxable_amount))
    remaining_creditable = inv_taxable - credited_taxable

    if remaining_creditable <= Decimal("0.00"):
        raise HTTPException(
            status_code=400,
            detail=f"Invoice {inv.invoice_number} is already fully credited. No additional credit notes can be issued."
        )

    req_taxable = round_paise(Decimal(str(cn_in.taxable_amount)))
    if req_taxable > remaining_creditable:
        raise HTTPException(
            status_code=400,
            detail=f"Over-crediting rejected: requested taxable credit (₹{float(req_taxable):.2f}) exceeds remaining creditable balance (₹{float(remaining_creditable):.2f}) for Invoice {inv.invoice_number}."
        )

    # Check for duplicate credit note submission
    now_date = cn_in.date or datetime.now().strftime("%Y-%m-%d")
    duplicate = db.query(CreditNote).filter(
        CreditNote.invoice_id == inv.id,
        CreditNote.taxable_amount == float(req_taxable),
        CreditNote.reason == cn_in.reason,
        CreditNote.date == now_date,
    ).first()
    if duplicate:
        raise HTTPException(
            status_code=400,
            detail=f"Duplicate credit note rejected: an identical credit note ({duplicate.credit_note_number}) for ₹{duplicate.total_amount:.2f} was already issued on {now_date}."
        )

    # Calculate tax reversals matching original invoice tax structure
    is_interstate = (inv.igst or 0.0) > 0.0
    if is_interstate:
        cgst_rev = Decimal("0.00")
        sgst_rev = Decimal("0.00")
        igst_rev = round_paise(req_taxable * Decimal("0.05"))
    else:
        cgst_rev = round_paise(req_taxable * Decimal("0.025"))
        sgst_rev = round_paise(req_taxable * Decimal("0.025"))
        igst_rev = Decimal("0.00")

    total_credit = req_taxable + cgst_rev + sgst_rev + igst_rev

    cn_count = db.query(CreditNote).count() + 1
    cn_number = f"CN-2026-{str(cn_count).zfill(3)}"

    new_cn = CreditNote(
        id=str(uuid.uuid4()),
        credit_note_number=cn_number,
        date=now_date,
        invoice_id=inv.id,
        invoice_number=inv.invoice_number,
        customer_id=inv.customer_id,
        customer_name=inv.customer_name,
        customer_state=inv.customer_state,
        customer_gstin=inv.customer_gstin,
        taxable_amount=float(req_taxable),
        cgst=float(cgst_rev),
        sgst=float(sgst_rev),
        igst=float(igst_rev),
        total_amount=float(total_credit),
        reason=cn_in.reason,
        issued_by=current_user.full_name,
    )
    db.add(new_cn)

    # Reconcile invoice outstanding (does not mutate payment records)
    cur_outstanding = Decimal(str(inv.amount_outstanding or 0.0))
    inv.amount_outstanding = max(0.0, float(round_paise(cur_outstanding - total_credit)))

    # If fully credited, update status to reflect Cancelled (fully reversed via credit notes)
    if (remaining_creditable - req_taxable) <= Decimal("0.00"):
        inv.status = "Cancelled"
    elif inv.amount_outstanding == 0.0:
        inv.status = "Paid"

    # Reconcile customer current balance
    customer = db.query(Customer).filter(Customer.id == inv.customer_id).first()
    if customer:
        cur_bal = Decimal(str(customer.current_balance or 0.0))
        customer.current_balance = max(0.0, float(round_paise(cur_bal - total_credit)))

    db.commit()
    db.refresh(new_cn)
    return new_cn

@router.post("/{invoice_id}/cancel", response_model=InvoiceOut)
def cancel_invoice(
    invoice_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("Owner", "Admin")),
):
    """
    Backward-compatible invoice reversal via Credit Note:
    Reverses remaining creditable amount via full Credit Note and marks invoice status.
    Rejects cancellation if payments were already received.
    """
    inv = db.query(GSTInvoice).filter((GSTInvoice.id == invoice_id) | (GSTInvoice.invoice_number == invoice_id)).first()
    if not inv:
        raise HTTPException(status_code=404, detail="Invoice not found")
    if inv.status in ["Cancelled", "cancelled", "Credit Note Issued"]:
        raise HTTPException(status_code=400, detail="Invoice is already cancelled or fully credited.")
    if (inv.amount_received or 0.0) > 0:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot cancel invoice {inv.invoice_number}: payments of ₹{inv.amount_received:.2f} have already been received."
        )

    # Issue full credit note for the invoice
    now_date = datetime.now().strftime("%Y-%m-%d")
    cn_count = db.query(CreditNote).count() + 1
    cn_number = f"CN-2026-{str(cn_count).zfill(3)}"

    new_cn = CreditNote(
        id=str(uuid.uuid4()),
        credit_note_number=cn_number,
        date=now_date,
        invoice_id=inv.id,
        invoice_number=inv.invoice_number,
        customer_id=inv.customer_id,
        customer_name=inv.customer_name,
        customer_state=inv.customer_state,
        customer_gstin=inv.customer_gstin,
        taxable_amount=inv.taxable_amount,
        cgst=inv.cgst,
        sgst=inv.sgst,
        igst=inv.igst,
        total_amount=inv.total_amount,
        reason="Full Invoice Cancellation / Commercial Reversal",
        issued_by=current_user.full_name,
    )
    db.add(new_cn)

    inv.status = "Cancelled"
    inv.amount_outstanding = 0.0

    customer = db.query(Customer).filter(Customer.id == inv.customer_id).first()
    if customer:
        customer.current_balance = max(0.0, round(customer.current_balance - inv.total_amount, 2))

    db.commit()
    db.refresh(inv)
    inv_out = InvoiceOut.model_validate(inv)
    cns = db.query(CreditNote).filter(CreditNote.invoice_id == inv.id).all()
    inv_out.credited_amount = round(sum(cn.total_amount for cn in cns), 2)
    inv_out.credit_notes_count = len(cns)
    return inv_out

@router.delete("/{invoice_id}")
def delete_invoice(
    invoice_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    raise HTTPException(
        status_code=403,
        detail="Posted GST invoices are immutable legal audit records and cannot be deleted. Use Credit Notes to adjust billing."
    )
