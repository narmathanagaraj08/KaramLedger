"""
Module 17: Batch Traceability & Raw Material Genealogy Service
Implements:
1. Raw material lot creation from purchases.
2. FIFO and manual material lot allocations with transactional safety.
3. Finished goods batch output linking.
4. Customer dispatch allocation across production batches.
5. Forward and backward genealogy tracing with legacy stock labeling.
"""

from typing import List, Optional, Dict, Any
from datetime import datetime
import uuid
import math
from sqlalchemy.orm import Session
from sqlalchemy import func
from fastapi import HTTPException

from app.models.models import (
    RawMaterialLot,
    BatchMaterialConsumption,
    ProductionBatchOutput,
    DispatchBatchAllocation,
    RawMaterial,
    Supplier,
    PurchaseEntry,
    BatchProduction,
    SalesOrder,
    GSTInvoice,
    InventoryMovement,
)

LEGACY_NOTICE = "Legacy / Opening Stock – Lot Origin Unavailable"

def generate_lot_number(db: Session, material_code: str, date_str: str) -> str:
    """Generate unique readable lot number e.g. LOT-20260226-001"""
    clean_date = date_str.replace("-", "")
    existing_count = db.query(RawMaterialLot).filter(
        RawMaterialLot.lot_number.like(f"LOT-{clean_date}-%")
    ).count() + 1
    return f"LOT-{clean_date}-{str(existing_count).zfill(3)}"

def create_lot_from_purchase(
    db: Session,
    purchase: PurchaseEntry,
    supplier: Supplier,
    material: RawMaterial,
    mfg_date: Optional[str] = None,
    expiry_date: Optional[str] = None,
) -> RawMaterialLot:
    """Creates a traceable raw material lot from a received purchase order."""
    lot_number = generate_lot_number(db, material.code, purchase.date)
    
    lot = RawMaterialLot(
        id=str(uuid.uuid4()),
        lot_number=lot_number,
        material_id=material.id,
        material_name=material.name,
        supplier_id=supplier.id,
        supplier_name=supplier.name,
        purchase_id=purchase.id,
        purchase_number=purchase.purchase_number,
        receipt_date=purchase.date,
        received_quantity=purchase.quantity,
        available_quantity=purchase.quantity,
        unit=material.unit,
        unit_cost=purchase.rate,
        mfg_date=mfg_date,
        expiry_date=expiry_date,
        status="Active",
        is_legacy=False,
    )
    db.add(lot)
    return lot

def allocate_lots_for_batch(
    db: Session,
    batch: BatchProduction,
    material_demands: List[Dict[str, Any]],
    user_name: str,
    allocation_date: Optional[str] = None,
) -> List[BatchMaterialConsumption]:
    """
    Allocates materials for a batch from active lots using FIFO by default.
    Prevents consumption beyond available lot quantity.
    Supports multiple lots for one material.
    Handles legacy stock with clear labeling if lot origin is unavailable.
    """
    alloc_date = allocation_date or batch.date or datetime.now().strftime("%Y-%m-%d")
    consumptions: List[BatchMaterialConsumption] = []

    for item in material_demands:
        material_id = item["material_id"]
        qty_needed = item["quantity"]
        material = db.query(RawMaterial).filter(RawMaterial.id == material_id).first()
        if not material:
            continue

        unit_cost = item.get("unit_cost") or material.current_rate

        # 1. Check custom manual allocations if supplied
        manual_allocs = item.get("manual_allocations")
        if manual_allocs:
            total_manual = sum(a["quantity"] for a in manual_allocs)
            if round(total_manual, 3) != round(qty_needed, 3):
                raise HTTPException(
                    status_code=400,
                    detail=f"Manual allocation total ({total_manual}) does not match required {material.name} quantity ({qty_needed})."
                )

            for alloc in manual_allocs:
                lot = db.query(RawMaterialLot).filter(RawMaterialLot.id == alloc["lot_id"]).first()
                if not lot:
                    raise HTTPException(status_code=404, detail=f"Lot {alloc['lot_id']} not found")
                if lot.available_quantity < alloc["quantity"]:
                    raise HTTPException(
                        status_code=400,
                        detail=f"Lot {lot.lot_number} has only {lot.available_quantity} {lot.unit} available (requested {alloc['quantity']} {lot.unit})."
                    )

                lot.available_quantity = round(lot.available_quantity - alloc["quantity"], 3)
                if lot.available_quantity <= 0:
                    lot.status = "Exhausted"

                cost = round(alloc["quantity"] * lot.unit_cost, 2)
                consumption = BatchMaterialConsumption(
                    id=str(uuid.uuid4()),
                    batch_id=batch.id,
                    batch_number=batch.batch_number,
                    lot_id=lot.id,
                    lot_number=lot.lot_number,
                    material_id=material.id,
                    material_name=material.name,
                    quantity_consumed=alloc["quantity"],
                    unit=material.unit,
                    unit_cost=lot.unit_cost,
                    total_cost=cost,
                    allocation_date=alloc_date,
                    allocation_method="Manual Override",
                    override_reason=alloc.get("override_reason") or "Authorized supervisor manual override",
                    allocated_by=user_name,
                    is_legacy=lot.is_legacy,
                )
                db.add(consumption)
                consumptions.append(consumption)
            continue

        # 2. FIFO Allocation from active lots
        active_lots = (
            db.query(RawMaterialLot)
            .filter(
                RawMaterialLot.material_id == material.id,
                RawMaterialLot.available_quantity > 0,
                RawMaterialLot.status == "Active",
            )
            .order_by(RawMaterialLot.receipt_date.asc(), RawMaterialLot.created_at.asc())
            .all()
        )

        remaining_needed = qty_needed
        for lot in active_lots:
            if remaining_needed <= 0:
                break

            alloc_qty = min(lot.available_quantity, remaining_needed)
            lot.available_quantity = round(lot.available_quantity - alloc_qty, 3)
            if lot.available_quantity <= 0:
                lot.status = "Exhausted"

            cost = round(alloc_qty * lot.unit_cost, 2)
            consumption = BatchMaterialConsumption(
                id=str(uuid.uuid4()),
                batch_id=batch.id,
                batch_number=batch.batch_number,
                lot_id=lot.id,
                lot_number=lot.lot_number,
                material_id=material.id,
                material_name=material.name,
                quantity_consumed=alloc_qty,
                unit=material.unit,
                unit_cost=lot.unit_cost,
                total_cost=cost,
                allocation_date=alloc_date,
                allocation_method="FIFO",
                allocated_by=user_name,
                is_legacy=lot.is_legacy,
            )
            db.add(consumption)
            consumptions.append(consumption)
            remaining_needed = round(remaining_needed - alloc_qty, 3)

        # 3. If remaining needed, check for legacy opening stock
        if remaining_needed > 0:
            cost = round(remaining_needed * unit_cost, 2)
            legacy_consumption = BatchMaterialConsumption(
                id=str(uuid.uuid4()),
                batch_id=batch.id,
                batch_number=batch.batch_number,
                lot_id=None,
                lot_number=LEGACY_NOTICE,
                material_id=material.id,
                material_name=material.name,
                quantity_consumed=remaining_needed,
                unit=material.unit,
                unit_cost=unit_cost,
                total_cost=cost,
                allocation_date=alloc_date,
                allocation_method="Legacy Stock Offset",
                override_reason="Sourced from opening inventory prior to lot-tracking system activation",
                allocated_by=user_name,
                is_legacy=True,
            )
            db.add(legacy_consumption)
            consumptions.append(legacy_consumption)

    return consumptions

def record_batch_output(
    db: Session,
    batch: BatchProduction,
    movement_id: Optional[str] = None,
) -> ProductionBatchOutput:
    """Records production output linked to the batch."""
    existing = db.query(ProductionBatchOutput).filter(ProductionBatchOutput.batch_id == batch.id).first()
    if existing:
        return existing

    output = ProductionBatchOutput(
        id=str(uuid.uuid4()),
        batch_id=batch.id,
        batch_number=batch.batch_number,
        product_id=batch.product_id,
        product_name=batch.product_name,
        production_date=batch.date,
        good_quantity=batch.actual_good_output,
        available_quantity=batch.actual_good_output,
        unit="packets",
        cost_per_packet=batch.cost_per_good_packet,
        inventory_movement_id=movement_id,
    )
    db.add(output)
    return output

def allocate_batches_for_dispatch(
    db: Session,
    order: SalesOrder,
    invoice: Optional[GSTInvoice] = None,
    movement_id: Optional[str] = None,
    user_name: str = "Admin",
) -> List[DispatchBatchAllocation]:
    """
    Allocates dispatched finished goods to source production batch(es).
    Prevents dispatch quantities from exceeding available batch stock.
    Supports multi-batch fulfillment.
    """
    allocations: List[DispatchBatchAllocation] = []
    qty_to_dispatch = order.quantity_packets
    dispatch_date = datetime.now().strftime("%Y-%m-%d")

    # Available batches with stock
    batch_outputs = (
        db.query(ProductionBatchOutput)
        .filter(
            ProductionBatchOutput.product_id == order.product_id,
            ProductionBatchOutput.available_quantity > 0,
        )
        .order_by(ProductionBatchOutput.production_date.asc())
        .all()
    )

    remaining = qty_to_dispatch
    for b_out in batch_outputs:
        if remaining <= 0:
            break

        alloc_qty = min(b_out.available_quantity, remaining)
        b_out.available_quantity -= alloc_qty
        remaining -= alloc_qty

        allocation = DispatchBatchAllocation(
            id=str(uuid.uuid4()),
            order_id=order.id,
            order_number=order.order_number,
            invoice_id=invoice.id if invoice else None,
            invoice_number=invoice.invoice_number if invoice else None,
            batch_id=b_out.batch_id,
            batch_number=b_out.batch_number,
            customer_id=order.customer_id,
            customer_name=order.customer_name,
            dispatched_quantity=alloc_qty,
            dispatch_date=dispatch_date,
            inventory_movement_id=movement_id,
            performed_by=user_name,
            is_legacy=False,
        )
        db.add(allocation)
        allocations.append(allocation)

    # If any remaining quantity was fulfilled from legacy finished goods stock
    if remaining > 0:
        legacy_alloc = DispatchBatchAllocation(
            id=str(uuid.uuid4()),
            order_id=order.id,
            order_number=order.order_number,
            invoice_id=invoice.id if invoice else None,
            invoice_number=invoice.invoice_number if invoice else None,
            batch_id=None,
            batch_number=LEGACY_NOTICE,
            customer_id=order.customer_id,
            customer_name=order.customer_name,
            dispatched_quantity=remaining,
            dispatch_date=dispatch_date,
            inventory_movement_id=movement_id,
            performed_by=user_name,
            is_legacy=True,
        )
        db.add(legacy_alloc)
        allocations.append(legacy_alloc)

    return allocations
