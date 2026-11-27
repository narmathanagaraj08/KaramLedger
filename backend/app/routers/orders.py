from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List
from datetime import datetime
import uuid
from app.database import get_db
from app.models.models import SalesOrder, Customer, Salesman, Product, GSTInvoice, InventoryMovement, User
from app.schemas.schemas import OrderCreate, OrderOut
from app.services.traceability_service import allocate_batches_for_dispatch
from app.auth.dependencies import get_current_user, require_roles

router = APIRouter(prefix="/api/orders", tags=["Sales Orders"])

@router.get("", response_model=List[OrderOut])
def get_orders(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return db.query(SalesOrder).order_by(SalesOrder.date.desc()).all()

@router.post("", response_model=OrderOut)
def create_sales_order(
    order_in: OrderCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("Salesman", "Admin")),
):
    customer = db.query(Customer).filter(Customer.id == order_in.customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    salesman = db.query(Salesman).filter(Salesman.id == order_in.salesman_id).first()
    if not salesman:
        raise HTTPException(status_code=404, detail="Salesman not found")
    product = db.query(Product).filter(Product.id == order_in.product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    unit_price = product.selling_price
    taxable_amount = round(order_in.quantity_packets * unit_price, 2)
    is_inter_state = customer.state != "Tamil Nadu"

    if is_inter_state:
        cgst = 0.0
        sgst = 0.0
        igst = round(taxable_amount * 0.05, 2)
    else:
        cgst = round(taxable_amount * 0.025, 2)
        sgst = round(taxable_amount * 0.025, 2)
        igst = 0.0

    total_amount = round(taxable_amount + cgst + sgst + igst, 2)

    # Dynamic available finished goods stock from perpetual inventory
    fg_current = db.query(func.sum(InventoryMovement.quantity_change)).filter(
        InventoryMovement.item_type == "Finished Goods"
    ).scalar()
    available_stock = int(fg_current) if fg_current is not None else 88
    shortage = max(0, order_in.quantity_packets - available_stock)

    order_count = db.query(SalesOrder).count() + 1
    order_number = f"SO-2026-{str(order_count).zfill(3)}"
    now_date = datetime.now().strftime("%Y-%m-%d")

    status_str = "Pending" if (current_user.role == "Salesman" or shortage > 0) else "Approved"

    new_order = SalesOrder(
        id=str(uuid.uuid4()),
        order_number=order_number,
        date=now_date,
        customer_id=customer.id,
        customer_name=customer.name,
        customer_state=customer.state,
        salesman_id=salesman.id,
        salesman_name=salesman.name,
        product_id=product.id,
        product_name=product.name,
        quantity_packets=order_in.quantity_packets,
        unit_price=unit_price,
        taxable_amount=taxable_amount,
        cgst=cgst,
        sgst=sgst,
        igst=igst,
        total_amount=total_amount,
        status=status_str,
        stock_available_before_order=available_stock,
        shortage_quantity=shortage,
        notes=order_in.notes or (f"Shortage of {shortage} pkts" if shortage > 0 else "Stock reserved"),
    )
    db.add(new_order)
    db.commit()
    db.refresh(new_order)
    return new_order

@router.post("/{order_id}/approve", response_model=OrderOut)
def approve_order(
    order_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("Admin")),
):
    order = db.query(SalesOrder).filter(SalesOrder.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if order.status == "Dispatched":
        raise HTTPException(status_code=400, detail="Cannot approve an already dispatched order")
    if order.status in ["Cancelled", "cancelled"]:
        raise HTTPException(status_code=400, detail="Cannot approve a cancelled order")
    
    order.status = "Approved"
    db.commit()
    db.refresh(order)
    return order

@router.post("/{order_id}/dispatch", response_model=OrderOut)
def dispatch_order(
    order_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("Admin")),
):
    order = db.query(SalesOrder).filter(SalesOrder.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    if order.status != "Approved":
        if order.status == "Dispatched":
            raise HTTPException(
                status_code=400,
                detail=f"Order {order.order_number} has already been dispatched. Duplicate dispatch prohibited."
            )
        raise HTTPException(
            status_code=400,
            detail=f"Order {order.order_number} cannot be dispatched before approval. Current status: '{order.status}'."
        )

    # Check available finished goods stock before dispatch
    fg_current = db.query(func.sum(InventoryMovement.quantity_change)).filter(
        InventoryMovement.item_type == "Finished Goods"
    ).scalar() or 0.0

    if fg_current < order.quantity_packets:
        raise HTTPException(
            status_code=400,
            detail=f"Insufficient finished goods stock for dispatch: available {int(fg_current)} pkts, required {order.quantity_packets} pkts."
        )

    order.status = "Dispatched"
    now_date = datetime.now().strftime("%Y-%m-%d")

    # Create GST Invoice if not already created
    existing_inv = db.query(GSTInvoice).filter(GSTInvoice.order_id == order.id).first()
    if not existing_inv:
        inv_count = db.query(GSTInvoice).count() + 1
        inv_number = f"INV-2026-{str(inv_count).zfill(3)}"
        customer = db.query(Customer).filter(Customer.id == order.customer_id).first()

        new_inv = GSTInvoice(
            id=str(uuid.uuid4()),
            invoice_number=inv_number,
            date=now_date,
            order_id=order.id,
            customer_id=order.customer_id,
            customer_name=order.customer_name,
            customer_state=order.customer_state,
            customer_gstin=customer.gstin if customer else "33AABCM1234F1Z8",
            taxable_amount=order.taxable_amount,
            cgst=order.cgst,
            sgst=order.sgst,
            igst=order.igst,
            total_amount=order.total_amount,
            status="Unpaid",
            amount_received=0.0,
            amount_outstanding=order.total_amount,
        )
        db.add(new_inv)

        if customer:
            customer.current_balance = round(customer.current_balance + order.total_amount, 2)
    else:
        inv_number = existing_inv.invoice_number

    # Deduct Finished Goods stock and log perpetual inventory movement
    new_fg_balance = round(fg_current - order.quantity_packets, 2)
    fg_mov = InventoryMovement(
        id=str(uuid.uuid4()),
        date=now_date,
        item_type="Finished Goods",
        item_id=order.product_id,
        item_name=order.product_name,
        movement_type="Sales Dispatch",
        reference_document=f"{inv_number} ({order.order_number})",
        quantity_change=-float(order.quantity_packets),
        balance_after=new_fg_balance,
        unit="packets",
        cost_rate=31.14,
        performed_by=current_user.full_name,
    )
    db.add(fg_mov)

    # Module 17: Traceable dispatch allocation across source batches
    inv_obj = existing_inv or new_inv
    allocate_batches_for_dispatch(
        db=db,
        order=order,
        invoice=inv_obj,
        movement_id=fg_mov.id,
        user_name=current_user.full_name,
    )

    db.commit()
    db.refresh(order)
    return order
