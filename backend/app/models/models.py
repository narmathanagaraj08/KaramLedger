from sqlalchemy import Column, Integer, String, Float, Boolean, ForeignKey, Text, DateTime
from sqlalchemy.orm import relationship
from datetime import datetime
from app.database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(String, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    full_name = Column(String, nullable=False)
    hashed_password = Column(String, nullable=False)
    role = Column(String, nullable=False)  # Owner, Admin, Salesman, Production Supervisor, Accountant/Auditor
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

class RawMaterial(Base):
    __tablename__ = "raw_materials"

    id = Column(String, primary_key=True, index=True)
    name = Column(String, nullable=False)
    code = Column(String, unique=True, index=True, nullable=False)
    unit = Column(String, nullable=False)  # kg, litres, pieces
    opening_stock = Column(Float, nullable=False)
    opening_rate = Column(Float, nullable=False)
    current_rate = Column(Float, nullable=False)  # Weighted average
    closing_stock = Column(Float, nullable=False)
    reorder_level = Column(Float, nullable=False)
    category = Column(String, nullable=False)  # Ingredient, Packaging

class Product(Base):
    __tablename__ = "products"

    id = Column(String, primary_key=True, index=True)
    name = Column(String, nullable=False)
    sku = Column(String, unique=True, index=True, nullable=False)
    unit = Column(String, default="packets")
    net_weight_grams = Column(Integer, default=200)
    standard_batch_packets = Column(Integer, default=200)
    selling_price = Column(Float, default=50.0)  # Ex-GST
    gst_rate = Column(Float, default=0.05)  # 5%
    hsn_code = Column(String, default="19059040")

    bom_items = relationship("BOMItem", back_populates="product", cascade="all, delete-orphan")

class BOMItem(Base):
    __tablename__ = "bom_items"

    id = Column(String, primary_key=True, index=True)
    product_id = Column(String, ForeignKey("products.id"), nullable=False)
    raw_material_id = Column(String, ForeignKey("raw_materials.id"), nullable=False)
    raw_material_name = Column(String, nullable=False)
    quantity_per_batch = Column(Float, nullable=False)
    unit = Column(String, nullable=False)
    standard_rate = Column(Float, nullable=False)

    product = relationship("Product", back_populates="bom_items")

class Customer(Base):
    __tablename__ = "customers"

    id = Column(String, primary_key=True, index=True)
    name = Column(String, nullable=False)
    type = Column(String, default="Retailer")  # Retailer, Distributor
    city = Column(String, nullable=False)
    state = Column(String, nullable=False)  # Tamil Nadu, Karnataka
    gstin = Column(String, nullable=False)
    contact_person = Column(String, nullable=False)
    phone = Column(String, nullable=False)
    credit_limit = Column(Float, default=25000.0)
    current_balance = Column(Float, default=0.0)

class Salesman(Base):
    __tablename__ = "salesmen"

    id = Column(String, primary_key=True, index=True)
    name = Column(String, nullable=False)
    code = Column(String, unique=True, nullable=False)
    territory = Column(String, nullable=False)
    phone = Column(String, nullable=False)
    active_orders_count = Column(Integer, default=0)
    month_target = Column(Float, default=100000.0)
    achieved_sales = Column(Float, default=0.0)

class Supplier(Base):
    __tablename__ = "suppliers"

    id = Column(String, primary_key=True, index=True)
    name = Column(String, nullable=False)
    city = Column(String, nullable=False)
    state = Column(String, nullable=False)
    gstin = Column(String, nullable=False)
    contact_person = Column(String, nullable=False)
    phone = Column(String, nullable=False)
    materials_supplied = Column(String, nullable=False)  # JSON or comma-separated

class BatchProduction(Base):
    __tablename__ = "batch_productions"

    id = Column(String, primary_key=True, index=True)
    batch_number = Column(String, unique=True, index=True, nullable=False)
    product_id = Column(String, ForeignKey("products.id"), nullable=False)
    product_name = Column(String, nullable=False)
    date = Column(String, nullable=False)
    planned_output = Column(Integer, default=200)
    actual_good_output = Column(Integer, nullable=False)
    rejected_packets = Column(Integer, default=0)
    damaged_pouches = Column(Integer, default=0)
    cartons_used = Column(Integer, default=0)

    # Material issues
    flour_used_kg = Column(Float, nullable=False)
    oil_used_litres = Column(Float, nullable=False)
    spice_mix_used_kg = Column(Float, nullable=False)

    # Costs
    flour_cost = Column(Float, nullable=False)
    oil_cost = Column(Float, nullable=False)
    spice_mix_cost = Column(Float, nullable=False)
    pouches_cost = Column(Float, nullable=False)
    cartons_cost = Column(Float, nullable=False)
    labour_cost = Column(Float, default=1200.0)
    overhead_cost = Column(Float, default=600.0)
    total_batch_cost = Column(Float, nullable=False)
    cost_per_good_packet = Column(Float, nullable=False)

    # Variances
    yield_variance_percent = Column(Float, default=0.0)
    oil_variance_percent = Column(Float, default=0.0)
    status = Column(String, default="Completed")
    supervisor = Column(String, nullable=False)

class SalesOrder(Base):
    __tablename__ = "sales_orders"

    id = Column(String, primary_key=True, index=True)
    order_number = Column(String, unique=True, index=True, nullable=False)
    date = Column(String, nullable=False)
    customer_id = Column(String, ForeignKey("customers.id"), nullable=False)
    customer_name = Column(String, nullable=False)
    customer_state = Column(String, nullable=False)
    salesman_id = Column(String, ForeignKey("salesmen.id"), nullable=False)
    salesman_name = Column(String, nullable=False)
    product_id = Column(String, ForeignKey("products.id"), nullable=False)
    product_name = Column(String, nullable=False)
    quantity_packets = Column(Integer, nullable=False)
    unit_price = Column(Float, default=50.0)
    taxable_amount = Column(Float, nullable=False)
    cgst = Column(Float, default=0.0)
    sgst = Column(Float, default=0.0)
    igst = Column(Float, default=0.0)
    total_amount = Column(Float, nullable=False)
    status = Column(String, default="Pending")  # Pending, Approved, Invoiced, Dispatched, Rejected
    stock_available_before_order = Column(Integer, default=0)
    shortage_quantity = Column(Integer, default=0)
    notes = Column(Text, nullable=True)

class GSTInvoice(Base):
    __tablename__ = "gst_invoices"

    id = Column(String, primary_key=True, index=True)
    invoice_number = Column(String, unique=True, index=True, nullable=False)
    date = Column(String, nullable=False)
    order_id = Column(String, ForeignKey("sales_orders.id"), nullable=False)
    customer_id = Column(String, ForeignKey("customers.id"), nullable=False)
    customer_name = Column(String, nullable=False)
    customer_state = Column(String, nullable=False)
    customer_gstin = Column(String, nullable=False)
    taxable_amount = Column(Float, nullable=False)
    cgst = Column(Float, default=0.0)
    sgst = Column(Float, default=0.0)
    igst = Column(Float, default=0.0)
    total_amount = Column(Float, nullable=False)
    status = Column(String, default="Partially Paid")  # Paid, Partially Paid, Unpaid
    amount_received = Column(Float, default=0.0)
    amount_outstanding = Column(Float, default=0.0)

class PaymentRecord(Base):
    __tablename__ = "payment_records"

    id = Column(String, primary_key=True, index=True)
    payment_number = Column(String, unique=True, index=True, nullable=False)
    date = Column(String, nullable=False)
    customer_id = Column(String, ForeignKey("customers.id"), nullable=False)
    customer_name = Column(String, nullable=False)
    invoice_id = Column(String, ForeignKey("gst_invoices.id"), nullable=False)
    invoice_number = Column(String, nullable=False)
    amount = Column(Float, nullable=False)
    payment_mode = Column(String, default="UPI")  # UPI, NEFT/RTGS, Cheque, Cash
    reference_no = Column(String, nullable=False)
    notes = Column(String, nullable=True)

class CreditNote(Base):
    __tablename__ = "credit_notes"

    id = Column(String, primary_key=True, index=True)
    credit_note_number = Column(String, unique=True, index=True, nullable=False)
    date = Column(String, nullable=False)
    invoice_id = Column(String, ForeignKey("gst_invoices.id"), nullable=False)
    invoice_number = Column(String, nullable=False)
    customer_id = Column(String, ForeignKey("customers.id"), nullable=False)
    customer_name = Column(String, nullable=False)
    customer_state = Column(String, nullable=False)
    customer_gstin = Column(String, nullable=False)
    taxable_amount = Column(Float, nullable=False)
    cgst = Column(Float, default=0.0)
    sgst = Column(Float, default=0.0)
    igst = Column(Float, default=0.0)
    total_amount = Column(Float, nullable=False)
    reason = Column(String, nullable=False)
    issued_by = Column(String, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

class InventoryMovement(Base):
    __tablename__ = "inventory_movements"

    id = Column(String, primary_key=True, index=True)
    date = Column(String, nullable=False)
    item_type = Column(String, nullable=False)  # Raw Material, Finished Goods
    item_id = Column(String, nullable=False)
    item_name = Column(String, nullable=False)
    movement_type = Column(String, nullable=False)  # Opening Stock, Purchase Inward, Production Issue, Production Output, Sales Dispatch
    reference_document = Column(String, nullable=False)
    quantity_change = Column(Float, nullable=False)
    balance_after = Column(Float, nullable=False)
    unit = Column(String, nullable=False)
    cost_rate = Column(Float, default=0.0)
    performed_by = Column(String, nullable=False)

class PurchaseEntry(Base):
    __tablename__ = "purchases"

    id = Column(String, primary_key=True, index=True)
    purchase_number = Column(String, unique=True, index=True, nullable=False)
    date = Column(String, nullable=False)
    supplier_id = Column(String, ForeignKey("suppliers.id"), nullable=False)
    supplier_name = Column(String, nullable=False)
    material_id = Column(String, ForeignKey("raw_materials.id"), nullable=False)
    material_name = Column(String, nullable=False)
    quantity = Column(Float, nullable=False)
    rate = Column(Float, nullable=False)
    total_amount = Column(Float, nullable=False)
    status = Column(String, default="Received")

# ----------------- Module 17: Traceability & Genealogy Models ----------------- #

class RawMaterialLot(Base):
    __tablename__ = "raw_material_lots"

    id = Column(String, primary_key=True, index=True)
    lot_number = Column(String, unique=True, index=True, nullable=False)
    material_id = Column(String, ForeignKey("raw_materials.id"), nullable=False)
    material_name = Column(String, nullable=False)
    supplier_id = Column(String, ForeignKey("suppliers.id"), nullable=True)
    supplier_name = Column(String, nullable=True)
    purchase_id = Column(String, ForeignKey("purchases.id"), nullable=True)
    purchase_number = Column(String, nullable=True)
    receipt_date = Column(String, nullable=False)
    received_quantity = Column(Float, nullable=False)
    available_quantity = Column(Float, nullable=False)
    unit = Column(String, nullable=False)
    unit_cost = Column(Float, nullable=False)
    mfg_date = Column(String, nullable=True)
    expiry_date = Column(String, nullable=True)
    status = Column(String, default="Active")  # Active, Exhausted, Quarantine
    is_legacy = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

class BatchMaterialConsumption(Base):
    __tablename__ = "batch_material_consumptions"

    id = Column(String, primary_key=True, index=True)
    batch_id = Column(String, ForeignKey("batch_productions.id"), nullable=False)
    batch_number = Column(String, index=True, nullable=False)
    lot_id = Column(String, ForeignKey("raw_material_lots.id"), nullable=True)
    lot_number = Column(String, index=True, nullable=False)
    material_id = Column(String, ForeignKey("raw_materials.id"), nullable=False)
    material_name = Column(String, nullable=False)
    quantity_consumed = Column(Float, nullable=False)
    unit = Column(String, nullable=False)
    unit_cost = Column(Float, nullable=False)
    total_cost = Column(Float, nullable=False)
    inventory_movement_id = Column(String, nullable=True)
    allocation_date = Column(String, nullable=False)
    allocation_method = Column(String, default="FIFO")  # FIFO, Manual Override, Legacy
    override_reason = Column(String, nullable=True)
    allocated_by = Column(String, nullable=False)
    is_legacy = Column(Boolean, default=False)

class ProductionBatchOutput(Base):
    __tablename__ = "production_batch_outputs"

    id = Column(String, primary_key=True, index=True)
    batch_id = Column(String, ForeignKey("batch_productions.id"), unique=True, nullable=False)
    batch_number = Column(String, unique=True, index=True, nullable=False)
    product_id = Column(String, ForeignKey("products.id"), nullable=False)
    product_name = Column(String, nullable=False)
    production_date = Column(String, nullable=False)
    good_quantity = Column(Integer, nullable=False)
    available_quantity = Column(Integer, nullable=False)
    unit = Column(String, default="packets")
    cost_per_packet = Column(Float, nullable=False)
    inventory_movement_id = Column(String, nullable=True)

class DispatchBatchAllocation(Base):
    __tablename__ = "dispatch_batch_allocations"

    id = Column(String, primary_key=True, index=True)
    order_id = Column(String, ForeignKey("sales_orders.id"), nullable=False)
    order_number = Column(String, index=True, nullable=False)
    invoice_id = Column(String, ForeignKey("gst_invoices.id"), nullable=True)
    invoice_number = Column(String, nullable=True)
    batch_id = Column(String, ForeignKey("batch_productions.id"), nullable=True)
    batch_number = Column(String, index=True, nullable=False)
    customer_id = Column(String, ForeignKey("customers.id"), nullable=False)
    customer_name = Column(String, nullable=False)
    dispatched_quantity = Column(Integer, nullable=False)
    dispatch_date = Column(String, nullable=False)
    inventory_movement_id = Column(String, nullable=True)
    performed_by = Column(String, nullable=False)
    is_legacy = Column(Boolean, default=False)

