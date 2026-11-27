from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Optional
from datetime import datetime
import uuid
import math
from app.database import get_db
from app.models.models import (
    BatchProduction,
    Product,
    RawMaterial,
    InventoryMovement,
    User,
    SalesOrder,
    BOMItem,
)
from app.schemas.schemas import (
    BatchCreate,
    BatchOut,
    ProductionPlanOut,
    MaterialRequirement,
    OrderDemandItem,
)
from app.services.costing_service import calculate_batch_cost, calculate_variances
from app.services.traceability_service import allocate_lots_for_batch, record_batch_output
from app.auth.dependencies import get_current_user, require_roles

router = APIRouter(prefix="/api/production", tags=["Production & Manufacturing"])

@router.get("/plan", response_model=ProductionPlanOut)
def get_production_plan(
    product_id: Optional[str] = Query(None),
    simulated_net_packets: Optional[int] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("Production Supervisor", "Admin", "Accountant/Auditor")),
):
    """
    Module 16: Smart Production Planner
    Calculates net production demand from pending/approved orders, reconciles live finished goods stock,
    computes BOM material requirements (with whole-unit packaging rounding for master cartons),
    evaluates production feasibility, and provides full-batch vs demand-based recommendations.
    Read-only calculation: does NOT issue materials or mutate inventory.
    """
    # 1. Product Selection
    if product_id:
        product = db.query(Product).filter(Product.id == product_id).first()
        if not product:
            raise HTTPException(status_code=404, detail="Product not found")
    else:
        product = db.query(Product).first()
        if not product:
            raise HTTPException(status_code=404, detail="No products configured in catalog")

    # 2. Demand: Pending and Approved unfulfilled sales orders (avoids cancelled/dispatched orders)
    active_orders = (
        db.query(SalesOrder)
        .filter(
            SalesOrder.product_id == product.id,
            SalesOrder.status.in_(["Pending", "Approved"]),
        )
        .order_by(SalesOrder.date.asc())
        .all()
    )

    total_demand = sum(o.quantity_packets for o in active_orders)

    order_demand_items = [
        OrderDemandItem(
            order_id=o.id,
            order_number=o.order_number,
            date=o.date,
            customer_id=o.customer_id,
            customer_name=o.customer_name,
            quantity_packets=o.quantity_packets,
            status=o.status,
            notes=o.notes,
        )
        for o in active_orders
    ]

    # 3. Finished Goods Availability from perpetual inventory ledger
    fg_stock_val = (
        db.query(func.sum(InventoryMovement.quantity_change))
        .filter(
            InventoryMovement.item_type == "Finished Goods",
            InventoryMovement.item_id == product.id,
        )
        .scalar()
    )

    if fg_stock_val is None:
        # Fallback to general finished goods stock in movements
        fg_stock_val = (
            db.query(func.sum(InventoryMovement.quantity_change))
            .filter(InventoryMovement.item_type == "Finished Goods")
            .scalar()
            or 0.0
        )

    available_fg = max(0, int(fg_stock_val))

    # 4. Net Production Requirement (never negative; allows simulation for testing/what-if analysis)
    if simulated_net_packets is not None:
        net_production_required = max(0, simulated_net_packets)
        is_stock_sufficient = net_production_required == 0
    else:
        net_production_required = max(0, total_demand - available_fg)
        is_stock_sufficient = available_fg >= total_demand

    # 5. BOM Material Requirements with Whole-Unit Carton Rounding
    bom_items = db.query(BOMItem).filter(BOMItem.product_id == product.id).all()
    material_requirements: List[MaterialRequirement] = []
    total_est_cost = 0.0
    producible_limits = []

    std_batch_size = product.standard_batch_packets or 200

    for bom in bom_items:
        rm = db.query(RawMaterial).filter(RawMaterial.id == bom.raw_material_id).first()
        rm_name = rm.name if rm else bom.raw_material_name
        rm_code = rm.code if rm else ""

        unit_req = bom.quantity_per_batch / std_batch_size
        theoretical_qty = round(unit_req * net_production_required, 3)

        # Whole-unit packaging calculation for Corrugated Master Cartons (20 pkts/box capacity)
        is_carton = "carton" in rm_name.lower() or "carton" in bom.raw_material_name.lower() or rm_code == "PM-CARTON-20"
        if is_carton:
            pack_capacity = 20
            # Ceiling calculation for physical whole cartons: CEILING(packets / 20)
            req_qty = float(math.ceil(net_production_required / pack_capacity)) if net_production_required > 0 else 0.0
            is_whole_unit = True
        else:
            pack_capacity = None
            is_whole_unit = False
            req_qty = theoretical_qty

        avail_stock = rm.closing_stock if rm else 0.0
        shortage = max(0.0, round(req_qty - avail_stock, 3))
        sufficient = shortage == 0.0
        current_rate = rm.current_rate if rm else bom.standard_rate
        est_cost = round(req_qty * current_rate, 2)
        total_est_cost += est_cost

        if unit_req > 0 and avail_stock > 0:
            if is_carton and pack_capacity:
                producible_limits.append(int(avail_stock * pack_capacity))
            else:
                producible_limits.append(int(avail_stock / unit_req))
        elif unit_req > 0:
            producible_limits.append(0)

        material_requirements.append(
            MaterialRequirement(
                material_id=bom.raw_material_id,
                material_name=rm_name,
                material_code=rm_code,
                unit=bom.unit,
                quantity_per_batch=bom.quantity_per_batch,
                required_quantity=req_qty,
                theoretical_quantity=theoretical_qty,
                available_stock=avail_stock,
                shortage_quantity=shortage,
                is_sufficient=sufficient,
                estimated_cost=est_cost,
                is_whole_unit=is_whole_unit,
                pack_capacity=pack_capacity,
            )
        )

    # 6. Production Feasibility & Recommendation (Full Standard Batch vs Demand Deficit)
    max_producible = min(producible_limits) if producible_limits else 0
    recommended_full_batches = math.ceil(net_production_required / std_batch_size) if net_production_required > 0 else 0
    full_batch_output = recommended_full_batches * std_batch_size
    surplus_buffer_packets = max(0, full_batch_output - net_production_required)
    supports_partial_batch = False  # Factory machinery operates on fixed recipe batches of 200 packets

    if is_stock_sufficient:
        feasibility_status = "Finished goods already sufficient"
        feasibility_summary = (
            f"Current warehouse inventory of {available_fg} packets covers all outstanding customer demand "
            f"({total_demand} packets). No immediate manufacturing run required."
        )
        batch_explanation = (
            f"Existing inventory of {available_fg} packets is sufficient to fulfill all committed orders. "
            f"Surplus stock remaining after dispatch will be {available_fg - total_demand} packets."
        )
    elif all(m.is_sufficient for m in material_requirements):
        feasibility_status = "Production can proceed"
        feasibility_summary = (
            f"Sufficient raw materials in store inventory to manufacture the net requirement of {net_production_required} packets."
        )
        if surplus_buffer_packets > 0:
            batch_explanation = (
                f"Demand-based requirement: {net_production_required} packets. "
                f"Standard machine batch size: {std_batch_size} packets. "
                f"The factory equipment requires full standard batches. "
                f"Recommendation: Schedule {recommended_full_batches} full batch ({full_batch_output} pkts), "
                f"which fulfills the {net_production_required}-packet order requirement and yields {surplus_buffer_packets} buffer packets for warehouse inventory. "
                f"(Exact demand-based requirement of {net_production_required} packets is shown for material simulation; partial batch runs are not standard on calibrated equipment)."
            )
        elif net_production_required == std_batch_size:
            batch_explanation = (
                f"Net demand requirement of {net_production_required} packets exactly matches the factory standard batch size ({std_batch_size} packets). "
                f"Schedule 1 full batch."
            )
        else:
            batch_explanation = (
                f"Net demand of {net_production_required} packets requires {recommended_full_batches} standard batches ({full_batch_output} pkts). "
                f"Resulting warehouse buffer: {surplus_buffer_packets} packets."
            )
    elif max_producible > 0:
        feasibility_status = "Production can proceed partially"
        feasibility_summary = (
            f"Raw material inventory allows producing up to {max_producible} packets (partial fulfillment of {net_production_required} pkts requirement). "
            f"Procurement required for remaining quantity."
        )
        batch_explanation = (
            f"Store stocks can support a partial run of up to {max_producible} packets. "
            f"Shortages in critical materials block manufacturing the full {net_production_required} packets requirement. "
            f"Initiate Purchase Orders for deficit items."
        )
    else:
        feasibility_status = "Production blocked due to material shortage"
        feasibility_summary = (
            f"Critical raw material stockout prevents scheduling production. Procurement purchase orders required."
        )
        batch_explanation = (
            f"Zero or insufficient stock for critical raw materials. "
            f"Create Purchase Orders in the Purchases module before scheduling this production run."
        )

    return ProductionPlanOut(
        product_id=product.id,
        product_name=product.name,
        product_sku=product.sku,
        standard_batch_size=std_batch_size,
        total_outstanding_demand=total_demand,
        available_finished_goods=available_fg,
        net_production_required=net_production_required,
        is_stock_sufficient=is_stock_sufficient,
        feasibility_status=feasibility_status,
        feasibility_summary=feasibility_summary,
        recommended_quantity=full_batch_output if not supports_partial_batch and net_production_required > 0 else net_production_required,
        recommended_full_batches=recommended_full_batches,
        full_batch_output=full_batch_output,
        surplus_buffer_packets=surplus_buffer_packets,
        supports_partial_batch=supports_partial_batch,
        batch_explanation=batch_explanation,
        max_producible_packets=max_producible,
        demanding_orders=order_demand_items,
        material_requirements=material_requirements,
        total_estimated_material_cost=round(total_est_cost, 2),
    )

@router.get("/batches", response_model=List[BatchOut])
def get_production_batches(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("Production Supervisor", "Admin", "Accountant/Auditor")),
):
    return db.query(BatchProduction).order_by(BatchProduction.date.desc()).all()

@router.post("/batches", response_model=BatchOut)
def create_production_batch(
    batch_in: BatchCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("Production Supervisor", "Admin")),
):
    product = db.query(Product).filter(Product.id == batch_in.product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    # Get materials
    flour = db.query(RawMaterial).filter(RawMaterial.code == "RM-FLOUR").first()
    oil = db.query(RawMaterial).filter(RawMaterial.code == "RM-OIL").first()
    spice = db.query(RawMaterial).filter(RawMaterial.code == "RM-SPICE").first()
    pouch = db.query(RawMaterial).filter(RawMaterial.code == "PM-POUCH-200G").first()
    carton = db.query(RawMaterial).filter(RawMaterial.code == "PM-CARTON-20").first()

    flour_rate = flour.current_rate if flour else 43.125
    oil_rate = oil.current_rate if oil else 140.0
    spice_rate = spice.current_rate if spice else 200.0
    pouch_rate = pouch.current_rate if pouch else 2.5
    carton_rate = carton.current_rate if carton else 15.0

    # Check stock sufficiency for all raw materials before proceeding
    pouches_count = batch_in.actual_good_output + batch_in.damaged_pouches

    if flour and flour.closing_stock < batch_in.flour_used_kg:
        raise HTTPException(
            status_code=400,
            detail=f"Insufficient Flour stock: available {flour.closing_stock} kg, required {batch_in.flour_used_kg} kg"
        )
    if oil and oil.closing_stock < batch_in.oil_used_litres:
        raise HTTPException(
            status_code=400,
            detail=f"Insufficient Oil stock: available {oil.closing_stock} L, required {batch_in.oil_used_litres} L"
        )
    if spice and spice.closing_stock < batch_in.spice_mix_used_kg:
        raise HTTPException(
            status_code=400,
            detail=f"Insufficient Spice Mix stock: available {spice.closing_stock} kg, required {batch_in.spice_mix_used_kg} kg"
        )
    if pouch and pouch.closing_stock < pouches_count:
        raise HTTPException(
            status_code=400,
            detail=f"Insufficient Pouches stock: available {pouch.closing_stock} pieces, required {pouches_count} pieces"
        )
    if carton and carton.closing_stock < batch_in.cartons_used:
        raise HTTPException(
            status_code=400,
            detail=f"Insufficient Cartons stock: available {carton.closing_stock} pieces, required {batch_in.cartons_used} pieces"
        )

    cost_data = calculate_batch_cost(
        flour_kg=batch_in.flour_used_kg,
        flour_rate=flour_rate,
        oil_litres=batch_in.oil_used_litres,
        oil_rate=oil_rate,
        spice_kg=batch_in.spice_mix_used_kg,
        spice_rate=spice_rate,
        pouches_count=pouches_count,
        pouch_rate=pouch_rate,
        cartons_count=batch_in.cartons_used,
        carton_rate=carton_rate,
        labour_cost=batch_in.labour_cost,
        overhead_cost=batch_in.overhead_cost,
    )

    variances = calculate_variances(
        actual_good_output=batch_in.actual_good_output,
        planned_output=200,
        actual_oil_litres=batch_in.oil_used_litres,
        planned_oil_litres=10.0,
    )

    cost_per_pkt = (
        cost_data["total_batch_cost"] / batch_in.actual_good_output
        if batch_in.actual_good_output > 0
        else 0.0
    )

    batch_count = db.query(BatchProduction).count() + 1
    batch_number = f"KL-2026-B{str(batch_count).zfill(2)}"
    now_date = datetime.now().strftime("%Y-%m-%d")

    supervisor_name = batch_in.supervisor or current_user.full_name

    new_batch = BatchProduction(
        id=str(uuid.uuid4()),
        batch_number=batch_number,
        product_id=product.id,
        product_name=product.name,
        date=now_date,
        planned_output=200,
        actual_good_output=batch_in.actual_good_output,
        rejected_packets=0,
        damaged_pouches=batch_in.damaged_pouches,
        cartons_used=batch_in.cartons_used,
        flour_used_kg=batch_in.flour_used_kg,
        oil_used_litres=batch_in.oil_used_litres,
        spice_mix_used_kg=batch_in.spice_mix_used_kg,
        flour_cost=cost_data["flour_cost"],
        oil_cost=cost_data["oil_cost"],
        spice_mix_cost=cost_data["spice_mix_cost"],
        pouches_cost=cost_data["pouches_cost"],
        cartons_cost=cost_data["cartons_cost"],
        labour_cost=cost_data["labour_cost"],
        overhead_cost=cost_data["overhead_cost"],
        total_batch_cost=cost_data["total_batch_cost"],
        cost_per_good_packet=round(cost_per_pkt, 2),
        yield_variance_percent=variances["yield_variance_percent"],
        oil_variance_percent=variances["oil_variance_percent"],
        status="Completed",
        supervisor=supervisor_name,
    )
    db.add(new_batch)

    from sqlalchemy import func

    # Deduct raw materials and record perpetual inventory ledger movements
    rm_updates = [
        (flour, batch_in.flour_used_kg, "Flour (Raw Rice/Urad)"),
        (oil, batch_in.oil_used_litres, "Refined Oil (Groundnut/Palmolein)"),
        (spice, batch_in.spice_mix_used_kg, "Salt & Spice Mix"),
        (pouch, float(pouches_count), "200g Printed Nitrogen Pouch"),
        (carton, float(batch_in.cartons_used), "Corrugated Master Carton (20 pkts/box)"),
    ]

    for rm_item, used_qty, rm_label in rm_updates:
        if rm_item and used_qty > 0:
            rm_item.closing_stock = round(rm_item.closing_stock - used_qty, 2)
            db.add(
                InventoryMovement(
                    id=str(uuid.uuid4()),
                    date=now_date,
                    item_type="Raw Material",
                    item_id=rm_item.id,
                    item_name=rm_item.name or rm_label,
                    movement_type="Production Issue",
                    reference_document=f"BATCH-{batch_number}",
                    quantity_change=-float(used_qty),
                    balance_after=rm_item.closing_stock,
                    unit=rm_item.unit,
                    cost_rate=rm_item.current_rate,
                    performed_by=supervisor_name,
                )
            )

    # Calculate dynamic finished goods inventory before and after
    fg_current = db.query(func.sum(InventoryMovement.quantity_change)).filter(
        InventoryMovement.item_type == "Finished Goods"
    ).scalar() or 0.0
    fg_new_balance = round(fg_current + batch_in.actual_good_output, 2)

    # Record finished goods output in inventory movement
    fg_mov = InventoryMovement(
        id=str(uuid.uuid4()),
        date=now_date,
        item_type="Finished Goods",
        item_id=product.id,
        item_name=product.name,
        movement_type="Production Output",
        reference_document=f"BATCH-{batch_number}",
        quantity_change=float(batch_in.actual_good_output),
        balance_after=fg_new_balance,
        unit="packets",
        cost_rate=round(cost_per_pkt, 2),
        performed_by=supervisor_name,
    )
    db.add(fg_mov)

    # Module 17: Lot-level consumption allocation & finished goods batch output linking
    material_demands = [
        {"material_id": flour.id, "quantity": batch_in.flour_used_kg, "unit_cost": flour_rate} if flour else None,
        {"material_id": oil.id, "quantity": batch_in.oil_used_litres, "unit_cost": oil_rate} if oil else None,
        {"material_id": spice.id, "quantity": batch_in.spice_mix_used_kg, "unit_cost": spice_rate} if spice else None,
        {"material_id": pouch.id, "quantity": float(pouches_count), "unit_cost": pouch_rate} if pouch else None,
        {"material_id": carton.id, "quantity": float(batch_in.cartons_used), "unit_cost": carton_rate} if carton else None,
    ]
    material_demands = [m for m in material_demands if m and m["quantity"] > 0]
    allocate_lots_for_batch(db, new_batch, material_demands, supervisor_name, now_date)
    record_batch_output(db, new_batch, movement_id=fg_mov.id)

    db.commit()
    db.refresh(new_batch)
    return new_batch
