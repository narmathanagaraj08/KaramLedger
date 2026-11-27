"""
KaramLedger Database Seeder
Populates SQLite database with official NIT Tiruchirappalli Benchmark Scenario Data & Standard User Roles.
"""

import sys
import os
import uuid

# Add backend directory to sys.path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.database import engine, Base, SessionLocal
from app.models.models import (
    User,
    RawMaterial,
    Product,
    BOMItem,
    Customer,
    Salesman,
    Supplier,
    BatchProduction,
    SalesOrder,
    GSTInvoice,
    PaymentRecord,
    InventoryMovement,
    PurchaseEntry,
)
from app.auth.security import get_password_hash

def seed_database():
    print("Initializing KaramLedger SQLite Database Schema...")
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()
    try:
        print("Seeding Official User Accounts (5 Roles)...")
        users = [
            User(
                id=str(uuid.uuid4()),
                email="owner@karamledger.in",
                full_name="K. Sundararajan (Factory Owner)",
                hashed_password=get_password_hash("KaramOwner@123"),
                role="Owner",
                is_active=True,
            ),
            User(
                id=str(uuid.uuid4()),
                email="admin@karamledger.in",
                full_name="V. Meenakshi (Operations Admin)",
                hashed_password=get_password_hash("KaramAdmin@123"),
                role="Admin",
                is_active=True,
            ),
            User(
                id=str(uuid.uuid4()),
                email="supervisor@karamledger.in",
                full_name="M. Selvam (Production Supervisor)",
                hashed_password=get_password_hash("KaramProd@123"),
                role="Production Supervisor",
                is_active=True,
            ),
            User(
                id=str(uuid.uuid4()),
                email="salesman@karamledger.in",
                full_name="K. Ramesh (Field Salesman A)",
                hashed_password=get_password_hash("KaramSales@123"),
                role="Salesman",
                is_active=True,
            ),
            User(
                id=str(uuid.uuid4()),
                email="auditor@karamledger.in",
                full_name="CA N. Balasubramanian (Auditor)",
                hashed_password=get_password_hash("KaramAudit@123"),
                role="Accountant/Auditor",
                is_active=True,
            ),
        ]
        db.add_all(users)

        print("Seeding Raw Materials (Official Benchmark Closing Stocks)...")
        raw_materials = [
            RawMaterial(
                id="RM-001",
                name="Flour (Raw Rice/Urad)",
                code="RM-FLOUR",
                unit="kg",
                opening_stock=100.0,
                opening_rate=42.0,
                current_rate=43.125,  # Weighted-average rate after 60kg purchase @ 45
                closing_stock=120.0,  # 100 + 60 - 40
                reorder_level=50.0,
                category="Ingredient",
            ),
            RawMaterial(
                id="RM-002",
                name="Refined Oil (Groundnut/Palmolein)",
                code="RM-OIL",
                unit="litres",
                opening_stock=30.0,
                opening_rate=140.0,
                current_rate=140.0,
                closing_stock=19.5,  # 30 - 10.5
                reorder_level=15.0,
                category="Ingredient",
            ),
            RawMaterial(
                id="RM-003",
                name="Salt & Spice Mix (Asafoetida, Chilli, Cumin, Sesame)",
                code="RM-SPICE",
                unit="kg",
                opening_stock=5.0,
                opening_rate=200.0,
                current_rate=200.0,
                closing_stock=3.8,  # 5.0 - 1.2
                reorder_level=2.0,
                category="Ingredient",
            ),
            RawMaterial(
                id="RM-004",
                name="200g Printed Nitrogen Pouch",
                code="PM-POUCH-200G",
                unit="pieces",
                opening_stock=500.0,
                opening_rate=2.5,
                current_rate=2.5,
                closing_stock=306.0,  # 500 - 194 (188 good + 6 burst)
                reorder_level=200.0,
                category="Packaging",
            ),
            RawMaterial(
                id="RM-005",
                name="Corrugated Master Carton (20 pkts/box)",
                code="PM-CARTON-20",
                unit="pieces",
                opening_stock=30.0,
                opening_rate=15.0,
                current_rate=15.0,
                closing_stock=21.0,  # 30 - 9
                reorder_level=10.0,
                category="Packaging",
            ),
        ]
        db.add_all(raw_materials)

        print("Seeding Product Catalog & Standard BOM...")
        product = Product(
            id="PRD-001",
            name="Murukku 200g",
            sku="MRK-200G-STD",
            unit="packets",
            net_weight_grams=200,
            standard_batch_packets=200,
            selling_price=50.0,
            gst_rate=0.05,
            hsn_code="19059040",
        )
        db.add(product)

        bom_items = [
            BOMItem(id=str(uuid.uuid4()), product_id="PRD-001", raw_material_id="RM-001", raw_material_name="Flour", quantity_per_batch=40.0, unit="kg", standard_rate=42.0),
            BOMItem(id=str(uuid.uuid4()), product_id="PRD-001", raw_material_id="RM-002", raw_material_name="Refined Oil", quantity_per_batch=10.0, unit="litres", standard_rate=140.0),
            BOMItem(id=str(uuid.uuid4()), product_id="PRD-001", raw_material_id="RM-003", raw_material_name="Salt/Spice Mix", quantity_per_batch=1.2, unit="kg", standard_rate=200.0),
            BOMItem(id=str(uuid.uuid4()), product_id="PRD-001", raw_material_id="RM-004", raw_material_name="200g Pouch", quantity_per_batch=200.0, unit="pieces", standard_rate=2.5),
            BOMItem(id=str(uuid.uuid4()), product_id="PRD-001", raw_material_id="RM-005", raw_material_name="Master Carton", quantity_per_batch=10.0, unit="pieces", standard_rate=15.0),
        ]
        db.add_all(bom_items)

        print("Seeding Customers & Salesmen...")
        customers = [
            Customer(
                id="CUST-001",
                name="Demo Retailer A",
                type="Retailer",
                city="Tiruchirappalli",
                state="Tamil Nadu",
                gstin="33AABCM1234F1Z8",
                contact_person="Murugan Pillai",
                phone="+91 94431 82710",
                credit_limit=25000.0,
                current_balance=3875.0,  # ₹7,875 invoice - ₹4,000 paid
            ),
            Customer(
                id="CUST-002",
                name="Distributor B (Cauvery Enterprises)",
                type="Distributor",
                city="Bengaluru",
                state="Karnataka",
                gstin="29ABCDE5678G2Z1",
                contact_person="B. R. Venkatesh",
                phone="+91 98450 19283",
                credit_limit=50000.0,
                current_balance=0.0,
            ),
        ]
        db.add_all(customers)

        salesmen = [
            Salesman(
                id="SM-001",
                name="Salesman A (K. Ramesh)",
                code="SM-TRICHY",
                territory="Trichy Central & Thillai Nagar",
                phone="+91 97890 11223",
                active_orders_count=1,
                month_target=100000.0,
                achieved_sales=7875.0,
            ),
            Salesman(
                id="SM-002",
                name="Salesman B (S. Karthik)",
                code="SM-KARNATAKA",
                territory="Bengaluru South & Outstation",
                phone="+91 98940 33445",
                active_orders_count=1,
                month_target=150000.0,
                achieved_sales=6300.0,
            ),
        ]
        db.add_all(salesmen)

        suppliers = [
            Supplier(
                id="SUP-001",
                name="Sri Lakshmi Agro Mills",
                city="Madurai",
                state="Tamil Nadu",
                gstin="33AAGCS9988H1ZO",
                contact_person="Alagappan",
                phone="+91 94422 55667",
                materials_supplied="Flour (Raw Rice/Urad)",
            ),
            Supplier(
                id="SUP-002",
                name="Sundaram Edible Oils Ltd",
                city="Karur",
                state="Tamil Nadu",
                gstin="33AAECS5544K1ZS",
                contact_person="Sundaram",
                phone="+91 94433 11224",
                materials_supplied="Refined Oil (Groundnut/Palmolein)",
            ),
            Supplier(
                id="SUP-003",
                name="Kaveri Flexipacks & Print",
                city="Sivakasi",
                state="Tamil Nadu",
                gstin="33AAFCK1122L1ZY",
                contact_person="K. Saravanan",
                phone="+91 98421 99880",
                materials_supplied="200g Printed Nitrogen Pouch, Master Carton",
            ),
        ]
        db.add_all(suppliers)

        print("Seeding Production Batch #KL-2026-B01...")
        batch = BatchProduction(
            id="BATCH-001",
            batch_number="KL-2026-B01",
            product_id="PRD-001",
            product_name="Murukku 200g",
            date="2026-11-20",
            planned_output=200,
            actual_good_output=188,
            rejected_packets=0,
            damaged_pouches=6,
            cartons_used=9,
            flour_used_kg=40.0,
            oil_used_litres=10.5,
            spice_mix_used_kg=1.2,
            flour_cost=1725.0,  # 40 * 43.125
            oil_cost=1470.0,   # 10.5 * 140
            spice_mix_cost=240.0,  # 1.2 * 200
            pouches_cost=485.0,    # 194 * 2.50
            cartons_cost=135.0,    # 9 * 15
            labour_cost=1200.0,
            overhead_cost=600.0,
            total_batch_cost=5855.0,
            cost_per_good_packet=31.14,
            yield_variance_percent=-6.0,
            oil_variance_percent=5.0,
            status="Completed",
            supervisor="M. Selvam (Production Supervisor)",
        )
        db.add(batch)

        print("Seeding Purchases, Sales Orders & Invoices...")
        purchase = PurchaseEntry(
            id="PUR-001",
            purchase_number="PO-2026-001",
            date="2026-11-18",
            supplier_id="SUP-001",
            supplier_name="Sri Lakshmi Agro Mills",
            material_id="RM-001",
            material_name="Flour (Raw Rice/Urad)",
            quantity=60.0,
            rate=45.0,
            total_amount=2700.0,
            status="Received",
        )
        db.add(purchase)

        order_a = SalesOrder(
            id="SO-001",
            order_number="SO-2026-001",
            date="2026-11-21",
            customer_id="CUST-001",
            customer_name="Demo Retailer A",
            customer_state="Tamil Nadu",
            salesman_id="SM-001",
            salesman_name="Salesman A (K. Ramesh)",
            product_id="PRD-001",
            product_name="Murukku 200g",
            quantity_packets=150,
            unit_price=50.0,
            taxable_amount=7500.0,
            cgst=187.5,
            sgst=187.5,
            igst=0.0,
            total_amount=7875.0,
            status="Dispatched",
            stock_available_before_order=238,
            shortage_quantity=0,
            notes="Official benchmark Transaction 3: Dispatched to Retailer A.",
        )
        order_b = SalesOrder(
            id="SO-002",
            order_number="SO-2026-002",
            date="2026-11-22",
            customer_id="CUST-002",
            customer_name="Distributor B (Cauvery Enterprises)",
            customer_state="Karnataka",
            salesman_id="SM-002",
            salesman_name="Salesman B (S. Karthik)",
            product_id="PRD-001",
            product_name="Murukku 200g",
            quantity_packets=120,
            unit_price=50.0,
            taxable_amount=6000.0,
            cgst=0.0,
            sgst=0.0,
            igst=300.0,
            total_amount=6300.0,
            status="Pending",
            stock_available_before_order=88,
            shortage_quantity=32,
            notes="Official benchmark Transaction 4: Backordered. 32 pkts shortage.",
        )
        db.add_all([order_a, order_b])

        invoice_a = GSTInvoice(
            id="INV-001",
            invoice_number="INV-2026-001",
            date="2026-11-21",
            order_id="SO-001",
            customer_id="CUST-001",
            customer_name="Demo Retailer A",
            customer_state="Tamil Nadu",
            customer_gstin="33AABCM1234F1Z8",
            taxable_amount=7500.0,
            cgst=187.5,
            sgst=187.5,
            igst=0.0,
            total_amount=7875.0,
            status="Partially Paid",
            amount_received=4000.0,
            amount_outstanding=3875.0,
        )
        db.add(invoice_a)

        payment_a = PaymentRecord(
            id="PAY-001",
            payment_number="RCPT-2026-001",
            date="2026-11-23",
            customer_id="CUST-001",
            customer_name="Demo Retailer A",
            invoice_id="INV-001",
            invoice_number="INV-2026-001",
            amount=4000.0,
            payment_mode="UPI",
            reference_no="UPI/6328190281/Murugan",
            notes="Official benchmark Transaction 5: Part payment received against INV-2026-001.",
        )
        db.add(payment_a)

        print("Seeding Perpetual Inventory Movement Ledger...")
        movements = [
            InventoryMovement(id=str(uuid.uuid4()), date="2026-11-01", item_type="Raw Material", item_id="RM-001", item_name="Flour (Raw Rice/Urad)", movement_type="Opening Stock", reference_document="OPENING-2026", quantity_change=100.0, balance_after=100.0, unit="kg", cost_rate=42.0, performed_by="System Init"),
            InventoryMovement(id=str(uuid.uuid4()), date="2026-11-01", item_type="Raw Material", item_id="RM-002", item_name="Refined Oil", movement_type="Opening Stock", reference_document="OPENING-2026", quantity_change=30.0, balance_after=30.0, unit="litres", cost_rate=140.0, performed_by="System Init"),
            InventoryMovement(id=str(uuid.uuid4()), date="2026-11-01", item_type="Raw Material", item_id="RM-003", item_name="Salt & Spice Mix", movement_type="Opening Stock", reference_document="OPENING-2026", quantity_change=5.0, balance_after=5.0, unit="kg", cost_rate=200.0, performed_by="System Init"),
            InventoryMovement(id=str(uuid.uuid4()), date="2026-11-01", item_type="Raw Material", item_id="RM-004", item_name="200g Printed Pouch", movement_type="Opening Stock", reference_document="OPENING-2026", quantity_change=500.0, balance_after=500.0, unit="pieces", cost_rate=2.5, performed_by="System Init"),
            InventoryMovement(id=str(uuid.uuid4()), date="2026-11-01", item_type="Raw Material", item_id="RM-005", item_name="Corrugated Master Carton", movement_type="Opening Stock", reference_document="OPENING-2026", quantity_change=30.0, balance_after=30.0, unit="pieces", cost_rate=15.0, performed_by="System Init"),
            InventoryMovement(id=str(uuid.uuid4()), date="2026-11-01", item_type="Finished Goods", item_id="PRD-001", item_name="Murukku 200g", movement_type="Opening Stock", reference_document="OPENING-2026", quantity_change=50.0, balance_after=50.0, unit="packets", cost_rate=30.0, performed_by="System Init"),

            # Transaction 1: Flour Purchase 60kg
            InventoryMovement(id=str(uuid.uuid4()), date="2026-11-18", item_type="Raw Material", item_id="RM-001", item_name="Flour (Raw Rice/Urad)", movement_type="Purchase Inward", reference_document="PO-2026-001 (GRN-01)", quantity_change=60.0, balance_after=160.0, unit="kg", cost_rate=45.0, performed_by="Stores Incharge"),

            # Transaction 2: Batch #KL-2026-B01
            InventoryMovement(id=str(uuid.uuid4()), date="2026-11-20", item_type="Raw Material", item_id="RM-001", item_name="Flour (Raw Rice/Urad)", movement_type="Production Issue", reference_document="BATCH-KL-2026-B01", quantity_change=-40.0, balance_after=120.0, unit="kg", cost_rate=43.125, performed_by="M. Selvam"),
            InventoryMovement(id=str(uuid.uuid4()), date="2026-11-20", item_type="Raw Material", item_id="RM-002", item_name="Refined Oil", movement_type="Production Issue", reference_document="BATCH-KL-2026-B01", quantity_change=-10.5, balance_after=19.5, unit="litres", cost_rate=140.0, performed_by="M. Selvam"),
            InventoryMovement(id=str(uuid.uuid4()), date="2026-11-20", item_type="Raw Material", item_id="RM-003", item_name="Salt & Spice Mix", movement_type="Production Issue", reference_document="BATCH-KL-2026-B01", quantity_change=-1.2, balance_after=3.8, unit="kg", cost_rate=200.0, performed_by="M. Selvam"),
            InventoryMovement(id=str(uuid.uuid4()), date="2026-11-20", item_type="Raw Material", item_id="RM-004", item_name="200g Printed Pouch", movement_type="Production Issue", reference_document="BATCH-KL-2026-B01", quantity_change=-194.0, balance_after=306.0, unit="pieces", cost_rate=2.5, performed_by="M. Selvam"),
            InventoryMovement(id=str(uuid.uuid4()), date="2026-11-20", item_type="Raw Material", item_id="RM-005", item_name="Corrugated Master Carton", movement_type="Production Issue", reference_document="BATCH-KL-2026-B01", quantity_change=-9.0, balance_after=21.0, unit="pieces", cost_rate=15.0, performed_by="M. Selvam"),
            InventoryMovement(id=str(uuid.uuid4()), date="2026-11-20", item_type="Finished Goods", item_id="PRD-001", item_name="Murukku 200g", movement_type="Production Output", reference_document="BATCH-KL-2026-B01", quantity_change=188.0, balance_after=238.0, unit="packets", cost_rate=31.14, performed_by="M. Selvam"),

            # Transaction 3: Sales Dispatch to Retailer A
            InventoryMovement(id=str(uuid.uuid4()), date="2026-11-21", item_type="Finished Goods", item_id="PRD-001", item_name="Murukku 200g", movement_type="Sales Dispatch", reference_document="INV-2026-001 (SO-001)", quantity_change=-150.0, balance_after=88.0, unit="packets", cost_rate=31.14, performed_by="Warehouse Dispatch"),
        ]
        db.add_all(movements)

        db.commit()
        print("KaramLedger Benchmark Database Seeding Completed Successfully!")
    except Exception as e:
        db.rollback()
        print(f"Error seeding database: {e}")
        raise
    finally:
        db.close()

if __name__ == "__main__":
    seed_database()
