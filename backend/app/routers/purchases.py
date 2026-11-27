from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime
import uuid
from app.database import get_db
from app.models.models import PurchaseEntry, Supplier, RawMaterial, InventoryMovement, User
from app.schemas.schemas import PurchaseCreate, PurchaseOut
from app.services.costing_service import calculate_weighted_average_rate
from app.services.traceability_service import create_lot_from_purchase
from app.auth.dependencies import get_current_user, require_roles

router = APIRouter(prefix="/api/purchases", tags=["Raw Material Purchases & Procurement"])

@router.get("", response_model=List[PurchaseOut])
def get_purchases(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("Admin", "Accountant/Auditor")),
):
    return db.query(PurchaseEntry).order_by(PurchaseEntry.date.desc()).all()

@router.post("", response_model=PurchaseOut)
def record_purchase(
    purchase_in: PurchaseCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("Admin")),
):
    supplier = db.query(Supplier).filter(Supplier.id == purchase_in.supplier_id).first()
    if not supplier:
        raise HTTPException(status_code=404, detail="Supplier not found")
    material = db.query(RawMaterial).filter(RawMaterial.id == purchase_in.material_id).first()
    if not material:
        raise HTTPException(status_code=404, detail="Raw material not found")

    total_amount = purchase_in.quantity * purchase_in.rate
    pur_count = db.query(PurchaseEntry).count() + 1
    purchase_number = f"PO-2026-{str(pur_count).zfill(3)}"
    now_date = datetime.now().strftime("%Y-%m-%d")

    new_purchase = PurchaseEntry(
        id=str(uuid.uuid4()),
        purchase_number=purchase_number,
        date=now_date,
        supplier_id=supplier.id,
        supplier_name=supplier.name,
        material_id=material.id,
        material_name=material.name,
        quantity=purchase_in.quantity,
        rate=purchase_in.rate,
        total_amount=total_amount,
        status="Received",
    )
    db.add(new_purchase)

    # Recalculate weighted-average cost rate for this material!
    new_rate = calculate_weighted_average_rate(
        opening_qty=material.closing_stock,
        opening_rate=material.current_rate,
        new_qty=purchase_in.quantity,
        new_rate=purchase_in.rate,
    )
    material.current_rate = round(new_rate, 3)
    material.closing_stock = round(material.closing_stock + purchase_in.quantity, 2)

    # Log inventory movement
    movement = InventoryMovement(
        id=str(uuid.uuid4()),
        date=now_date,
        item_type="Raw Material",
        item_id=material.id,
        item_name=material.name,
        movement_type="Purchase Inward",
        reference_document=f"{purchase_number} (GRN)",
        quantity_change=purchase_in.quantity,
        balance_after=material.closing_stock,
        unit=material.unit,
        cost_rate=purchase_in.rate,
        performed_by=current_user.full_name,
    )
    db.add(movement)

    # Module 17: Create traceable raw material lot
    create_lot_from_purchase(
        db=db,
        purchase=new_purchase,
        supplier=supplier,
        material=material,
    )

    db.commit()
    db.refresh(new_purchase)
    return new_purchase
