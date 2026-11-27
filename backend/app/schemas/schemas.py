from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime

# ----------------- Auth & User Schemas ----------------- #
class UserLogin(BaseModel):
    email: str
    password: str

class UserCreate(BaseModel):
    email: str
    password: str
    full_name: str
    role: str

class UserOut(BaseModel):
    id: str
    email: str
    full_name: str
    role: str
    is_active: bool

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserOut

class TokenPayload(BaseModel):
    sub: Optional[str] = None
    role: Optional[str] = None

# ----------------- Raw Material Schemas ----------------- #
class RawMaterialBase(BaseModel):
    name: str
    code: str
    unit: str
    opening_stock: float
    opening_rate: float
    current_rate: float
    closing_stock: float
    reorder_level: float
    category: str

class RawMaterialOut(RawMaterialBase):
    id: str

    class Config:
        from_attributes = True

# ----------------- Product & BOM Schemas ----------------- #
class BOMItemOut(BaseModel):
    id: str
    raw_material_id: str
    raw_material_name: str
    quantity_per_batch: float
    unit: str
    standard_rate: float

    class Config:
        from_attributes = True

class ProductOut(BaseModel):
    id: str
    name: str
    sku: str
    unit: str
    net_weight_grams: int
    standard_batch_packets: int
    selling_price: float
    gst_rate: float
    hsn_code: str
    bom_items: List[BOMItemOut] = []

    class Config:
        from_attributes = True

# ----------------- Master Entities ----------------- #
class CustomerOut(BaseModel):
    id: str
    name: str
    type: str
    city: str
    state: str
    gstin: str
    contact_person: str
    phone: str
    credit_limit: float
    current_balance: float

    class Config:
        from_attributes = True

class SalesmanOut(BaseModel):
    id: str
    name: str
    code: str
    territory: str
    phone: str
    active_orders_count: int
    month_target: float
    achieved_sales: float

    class Config:
        from_attributes = True

class SupplierOut(BaseModel):
    id: str
    name: str
    city: str
    state: str
    gstin: str
    contact_person: str
    phone: str
    materials_supplied: str

    class Config:
        from_attributes = True

# ----------------- Production Batch Schemas ----------------- #
class BatchCreate(BaseModel):
    product_id: str
    actual_good_output: int = Field(ge=0)
    flour_used_kg: float = Field(default=40.0, ge=0)
    oil_used_litres: float = Field(default=10.5, ge=0)
    spice_mix_used_kg: float = Field(default=1.2, ge=0)
    damaged_pouches: int = Field(default=6, ge=0)
    cartons_used: int = Field(default=9, ge=0)
    labour_cost: float = Field(default=1200.0, ge=0)
    overhead_cost: float = Field(default=600.0, ge=0)
    supervisor: Optional[str] = "M. Selvam (Production Supervisor)"

class BatchOut(BaseModel):
    id: str
    batch_number: str
    product_id: str
    product_name: str
    date: str
    planned_output: int
    actual_good_output: int
    rejected_packets: int
    damaged_pouches: int
    cartons_used: int
    flour_used_kg: float
    oil_used_litres: float
    spice_mix_used_kg: float
    flour_cost: float
    oil_cost: float
    spice_mix_cost: float
    pouches_cost: float
    cartons_cost: float
    labour_cost: float
    overhead_cost: float
    total_batch_cost: float
    cost_per_good_packet: float
    yield_variance_percent: float
    oil_variance_percent: float
    status: str
    supervisor: str

    class Config:
        from_attributes = True

# ----------------- Order Schemas ----------------- #
class OrderCreate(BaseModel):
    customer_id: str
    salesman_id: str
    product_id: str
    quantity_packets: int = Field(gt=0)
    notes: Optional[str] = None

class OrderOut(BaseModel):
    id: str
    order_number: str
    date: str
    customer_id: str
    customer_name: str
    customer_state: str
    salesman_id: str
    salesman_name: str
    product_id: str
    product_name: str
    quantity_packets: int
    unit_price: float
    taxable_amount: float
    cgst: float
    sgst: float
    igst: float
    total_amount: float
    status: str
    stock_available_before_order: int
    shortage_quantity: int
    notes: Optional[str] = None

    class Config:
        from_attributes = True

# ----------------- Invoice & Payment Schemas ----------------- #
class InvoiceOut(BaseModel):
    id: str
    invoice_number: str
    date: str
    order_id: str
    customer_id: str
    customer_name: str
    customer_state: str
    customer_gstin: str
    taxable_amount: float
    cgst: float
    sgst: float
    igst: float
    total_amount: float
    status: str
    amount_received: float
    amount_outstanding: float
    credited_amount: Optional[float] = 0.0
    credit_notes_count: Optional[int] = 0

    class Config:
        from_attributes = True

class CreditNoteCreate(BaseModel):
    invoice_id: Optional[str] = None
    taxable_amount: float = Field(gt=0, description="Taxable amount to reverse")
    reason: str = Field(min_length=3, description="Audit reason for credit note")
    date: Optional[str] = None

class CreditNoteOut(BaseModel):
    id: str
    credit_note_number: str
    date: str
    invoice_id: str
    invoice_number: str
    customer_id: str
    customer_name: str
    customer_state: str
    customer_gstin: str
    taxable_amount: float
    cgst: float
    sgst: float
    igst: float
    total_amount: float
    reason: str
    issued_by: str
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class PaymentCreate(BaseModel):
    customer_id: str
    invoice_id: str
    amount: float = Field(gt=0)
    payment_mode: str = "UPI"
    reference_no: str
    notes: Optional[str] = None

class PaymentOut(BaseModel):
    id: str
    payment_number: str
    date: str
    customer_id: str
    customer_name: str
    invoice_id: str
    invoice_number: str
    amount: float
    payment_mode: str
    reference_no: str
    notes: Optional[str] = None

    class Config:
        from_attributes = True

# ----------------- Inventory & Purchase Schemas ----------------- #
class InventoryMovementOut(BaseModel):
    id: str
    date: str
    item_type: str
    item_id: str
    item_name: str
    movement_type: str
    reference_document: str
    quantity_change: float
    balance_after: float
    unit: str
    cost_rate: float
    performed_by: str

    class Config:
        from_attributes = True

class PurchaseCreate(BaseModel):
    supplier_id: str
    material_id: str
    quantity: float = Field(gt=0)
    rate: float = Field(gt=0)

class PurchaseOut(BaseModel):
    id: str
    purchase_number: str
    date: str
    supplier_id: str
    supplier_name: str
    material_id: str
    material_name: str
    quantity: float
    rate: float
    total_amount: float
    status: str

    class Config:
        from_attributes = True

# ----------------- Dashboard & Reports Summary ----------------- #
class DashboardSummary(BaseModel):
    total_sales: float
    total_orders: int
    finished_goods_stock: int
    raw_material_stock_value: float
    cost_per_good_packet: float
    yield_variance_percent: float
    oil_variance_percent: float
    total_outstanding: float

# ----------------- Module 16: Smart Production Planner Schemas ----------------- #
class MaterialRequirement(BaseModel):
    material_id: str
    material_name: str
    material_code: str
    unit: str
    quantity_per_batch: float
    required_quantity: float
    theoretical_quantity: Optional[float] = None  # Fractional BOM consumption for variance/audit
    available_stock: float
    shortage_quantity: float
    is_sufficient: bool
    estimated_cost: float
    is_whole_unit: bool = False
    pack_capacity: Optional[int] = None  # e.g. 20 pkts per carton

class OrderDemandItem(BaseModel):
    order_id: str
    order_number: str
    date: str
    customer_id: str
    customer_name: str
    quantity_packets: int
    status: str
    notes: Optional[str] = None

class ProductionPlanOut(BaseModel):
    product_id: str
    product_name: str
    product_sku: str
    standard_batch_size: int
    total_outstanding_demand: int
    available_finished_goods: int
    net_production_required: int
    is_stock_sufficient: bool
    feasibility_status: str
    feasibility_summary: str
    recommended_quantity: int
    recommended_full_batches: int = 1
    full_batch_output: int = 200
    surplus_buffer_packets: int = 0
    supports_partial_batch: bool = False
    batch_explanation: str
    max_producible_packets: int
    demanding_orders: List[OrderDemandItem]
    material_requirements: List[MaterialRequirement]
    total_estimated_material_cost: float

# ----------------- Module 17: Traceability & Genealogy Schemas ----------------- #

class RawMaterialLotOut(BaseModel):
    id: str
    lot_number: str
    material_id: str
    material_name: str
    supplier_id: Optional[str] = None
    supplier_name: Optional[str] = None
    purchase_id: Optional[str] = None
    purchase_number: Optional[str] = None
    receipt_date: str
    received_quantity: float
    available_quantity: float
    unit: str
    unit_cost: float
    mfg_date: Optional[str] = None
    expiry_date: Optional[str] = None
    status: str
    is_legacy: bool = False

    class Config:
        from_attributes = True

class BatchMaterialConsumptionOut(BaseModel):
    id: str
    batch_id: str
    batch_number: str
    lot_id: Optional[str] = None
    lot_number: str
    material_id: str
    material_name: str
    quantity_consumed: float
    unit: str
    unit_cost: float
    total_cost: float
    inventory_movement_id: Optional[str] = None
    allocation_date: str
    allocation_method: str
    override_reason: Optional[str] = None
    allocated_by: str
    is_legacy: bool = False
    supplier_name: Optional[str] = None

    class Config:
        from_attributes = True

class ProductionBatchOutputOut(BaseModel):
    id: str
    batch_id: str
    batch_number: str
    product_id: str
    product_name: str
    production_date: str
    good_quantity: int
    available_quantity: int
    unit: str
    cost_per_packet: float
    inventory_movement_id: Optional[str] = None

    class Config:
        from_attributes = True

class DispatchBatchAllocationOut(BaseModel):
    id: str
    order_id: str
    order_number: str
    invoice_id: Optional[str] = None
    invoice_number: Optional[str] = None
    batch_id: Optional[str] = None
    batch_number: str
    customer_id: str
    customer_name: str
    dispatched_quantity: int
    dispatch_date: str
    inventory_movement_id: Optional[str] = None
    performed_by: str
    is_legacy: bool = False

    class Config:
        from_attributes = True

class LotAllocationRequest(BaseModel):
    material_id: str
    lot_id: str
    quantity: float
    override_reason: Optional[str] = None

class BatchTraceabilityReport(BaseModel):
    batch_number: str
    product_id: str
    product_name: str
    production_date: str
    good_quantity: int
    available_quantity: int
    cost_per_packet: float
    total_batch_cost: float
    supervisor: str
    status: str
    material_consumptions: List[BatchMaterialConsumptionOut]
    dispatch_allocations: List[DispatchBatchAllocationOut]
    is_legacy: bool = False
    legacy_notice: Optional[str] = None
    traceability_status: str  # Complete, Partial, Untraceable (Legacy)

class ForwardTraceabilityOut(BaseModel):
    lot: RawMaterialLotOut
    consumed_in_batches: List[BatchMaterialConsumptionOut]
    downstream_dispatches: List[DispatchBatchAllocationOut]
    total_consumed_quantity: float
    remaining_lot_stock: float
    traceability_flow: List[dict]

class BackwardTraceabilityOut(BaseModel):
    order_id: str
    order_number: str
    customer_name: str
    order_date: str
    quantity_packets: int
    dispatches: List[DispatchBatchAllocationOut]
    source_batches: List[ProductionBatchOutputOut]
    material_genealogy: List[BatchMaterialConsumptionOut]
    traceability_flow: List[dict]


