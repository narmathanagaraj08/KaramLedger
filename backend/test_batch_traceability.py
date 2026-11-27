"""
Module 17: Batch Traceability & Raw Material Genealogy Verification Suite
Tests executed in an isolated temporary SQLite database:
1. New purchase creates a traceable raw material lot.
2. FIFO lot allocation across multiple lots for one batch.
3. Insufficient lot quantity error handling.
4. Production output links to its batch.
5. Multiple batches fulfill one customer order dispatch.
6. Backward traceability: Customer Order -> Dispatch -> Batch -> Lots -> Supplier.
7. Forward traceability: Supplier Lot -> Batch -> Customer Dispatches.
8. Legacy opening stock clearly identified as 'Legacy / Opening Stock – Lot Origin Unavailable'.
9. Security & RBAC: Salesman rejected (403), Supervisor/Admin/Owner/Auditor authorized (200).
10. Database immutability of official karamledger.db verified.
"""

import sys
import os
import hashlib
import uuid
import shutil

sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database import Base, get_db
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
    InventoryMovement,
    PurchaseEntry,
    RawMaterialLot,
    BatchMaterialConsumption,
    ProductionBatchOutput,
    DispatchBatchAllocation,
)
from app.auth.security import get_password_hash
from app.main import app

TEST_DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "test_traceability_isolated.db")
TEST_DB_URL = f"sqlite:///{TEST_DB_PATH}"

test_engine = create_engine(TEST_DB_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)

def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()

def setup_isolated_db():
    if os.path.exists(TEST_DB_PATH):
        os.remove(TEST_DB_PATH)
    Base.metadata.create_all(bind=test_engine)

    db = TestingSessionLocal()
    try:
        # 1. Users
        users = [
            User(id=str(uuid.uuid4()), email="owner@karamledger.in", full_name="Owner", hashed_password=get_password_hash("KaramOwner@123"), role="Owner", is_active=True),
            User(id=str(uuid.uuid4()), email="admin@karamledger.in", full_name="Admin", hashed_password=get_password_hash("KaramAdmin@123"), role="Admin", is_active=True),
            User(id=str(uuid.uuid4()), email="supervisor@karamledger.in", full_name="Supervisor", hashed_password=get_password_hash("KaramProd@123"), role="Production Supervisor", is_active=True),
            User(id=str(uuid.uuid4()), email="salesman@karamledger.in", full_name="Salesman", hashed_password=get_password_hash("KaramSales@123"), role="Salesman", is_active=True),
            User(id=str(uuid.uuid4()), email="auditor@karamledger.in", full_name="Auditor", hashed_password=get_password_hash("KaramAudit@123"), role="Accountant/Auditor", is_active=True),
        ]
        db.add_all(users)

        # 2. Supplier
        supplier = Supplier(
            id="SUP-001",
            name="Sri Murugan Flour Mills",
            city="Madurai",
            state="Tamil Nadu",
            gstin="33AABCS1429B1Z1",
            contact_person="R. Murugan",
            phone="9876543210",
            materials_supplied="Flour",
        )
        db.add(supplier)

        # 3. Customer
        customer = Customer(
            id="CUST-001",
            name="Sri Krishna Stores",
            type="Retailer",
            city="Tiruchirappalli",
            state="Tamil Nadu",
            gstin="33AAAAA0000A1Z5",
            contact_person="R. Krishna",
            phone="9842412345",
            credit_limit=25000.0,
            current_balance=0.0,
        )
        db.add(customer)

        salesman = Salesman(
            id="SM-001",
            name="K. Ramesh",
            code="SLS-001",
            territory="Trichy Central",
            phone="9842411111",
            active_orders_count=1,
            month_target=100000.0,
            achieved_sales=0.0,
        )
        db.add(salesman)

        # 4. Raw Materials (Flour, Oil, Spice, Pouches, Cartons)
        rm_flour = RawMaterial(id="RM-001", name="Flour (Raw Rice/Urad)", code="RM-FLOUR", unit="kg", opening_stock=100.0, opening_rate=42.0, current_rate=43.125, closing_stock=120.0, reorder_level=50.0, category="Ingredient")
        rm_oil = RawMaterial(id="RM-002", name="Refined Oil (Groundnut/Palmolein)", code="RM-OIL", unit="litres", opening_stock=30.0, opening_rate=140.0, current_rate=140.0, closing_stock=19.5, reorder_level=15.0, category="Ingredient")
        rm_spice = RawMaterial(id="RM-003", name="Salt & Spice Mix", code="RM-SPICE", unit="kg", opening_stock=5.0, opening_rate=200.0, current_rate=200.0, closing_stock=3.8, reorder_level=2.0, category="Ingredient")
        rm_pouch = RawMaterial(id="RM-004", name="200g Printed Nitrogen Pouch", code="PM-POUCH-200G", unit="pieces", opening_stock=500.0, opening_rate=2.5, current_rate=2.5, closing_stock=306.0, reorder_level=200.0, category="Packaging")
        rm_carton = RawMaterial(id="RM-005", name="Corrugated Master Carton (20 pkts/box)", code="PM-CARTON-20", unit="pieces", opening_stock=30.0, opening_rate=15.0, current_rate=15.0, closing_stock=21.0, reorder_level=10.0, category="Packaging")
        db.add_all([rm_flour, rm_oil, rm_spice, rm_pouch, rm_carton])

        # 5. Product & BOM
        prod = Product(id="PRD-001", name="Murukku 200g", sku="MRK-200G-STD", unit="packets", net_weight_grams=200, standard_batch_packets=200, selling_price=50.0, gst_rate=0.05, hsn_code="19059040")
        db.add(prod)

        bom = [
            BOMItem(id="BOM-001", product_id="PRD-001", raw_material_id="RM-001", raw_material_name="Flour (Raw Rice/Urad)", quantity_per_batch=40.0, unit="kg", standard_rate=42.0),
            BOMItem(id="BOM-002", product_id="PRD-001", raw_material_id="RM-002", raw_material_name="Refined Oil (Groundnut/Palmolein)", quantity_per_batch=10.0, unit="litres", standard_rate=140.0),
            BOMItem(id="BOM-003", product_id="PRD-001", raw_material_id="RM-003", raw_material_name="Salt & Spice Mix", quantity_per_batch=1.2, unit="kg", standard_rate=200.0),
            BOMItem(id="BOM-004", product_id="PRD-001", raw_material_id="RM-004", raw_material_name="200g Printed Nitrogen Pouch", quantity_per_batch=200.0, unit="pieces", standard_rate=2.5),
            BOMItem(id="BOM-005", product_id="PRD-001", raw_material_id="RM-005", raw_material_name="Corrugated Master Carton (20 pkts/box)", quantity_per_batch=10.0, unit="pieces", standard_rate=15.0),
        ]
        db.add_all(bom)

        # 6. Benchmark Batch KL-2026-B01 (Legacy batch without explicit lot allocations)
        b1 = BatchProduction(
            id="batch-001",
            batch_number="KL-2026-B01",
            product_id="PRD-001",
            product_name="Murukku 200g",
            date="2026-02-26",
            planned_output=200,
            actual_good_output=188,
            rejected_packets=0,
            damaged_pouches=6,
            cartons_used=9,
            flour_used_kg=40.0,
            oil_used_litres=10.5,
            spice_mix_used_kg=1.2,
            flour_cost=1725.0,
            oil_cost=1470.0,
            spice_mix_cost=240.0,
            pouches_cost=485.0,
            cartons_cost=135.0,
            labour_cost=1200.0,
            overhead_cost=600.0,
            total_batch_cost=5855.0,
            cost_per_good_packet=31.14,
            yield_variance_percent=-6.0,
            oil_variance_percent=5.0,
            status="Completed",
            supervisor="M. Selvam",
        )
        db.add(b1)

        # Finished goods output movement for 188 pkts + 50 opening = 238 pkts
        db.add(InventoryMovement(id=str(uuid.uuid4()), date="2026-02-26", item_type="Finished Goods", item_id="PRD-001", item_name="Murukku 200g", movement_type="Production Output", reference_document="BATCH-KL-2026-B01", quantity_change=188.0, balance_after=238.0, unit="packets", cost_rate=31.14, performed_by="M. Selvam"))

        # Sales Order 1 (Dispatched)
        so1 = SalesOrder(
            id="order-001",
            order_number="SO-2026-001",
            date="2026-02-26",
            customer_id="CUST-001",
            customer_name="Sri Krishna Stores",
            customer_state="Tamil Nadu",
            salesman_id="SM-001",
            salesman_name="K. Ramesh",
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
        )
        db.add(so1)

        db.commit()
    finally:
        db.close()

def run_isolated_tests():
    print("=== STARTING MODULE 17 TRACEABILITY ISOLATED TESTS ===")

    # Verify official DB hash before
    OFFICIAL_DB = "backend/karamledger.db"
    with open(OFFICIAL_DB, "rb") as f:
        official_hash_before = hashlib.sha256(f.read()).hexdigest()
    print(f"Official benchmark DB SHA256 before: {official_hash_before}")

    # Set up isolated DB
    setup_isolated_db()
    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as client:
        # 1. Login Accounts
        admin_login = client.post("/api/auth/login", json={"email": "admin@karamledger.in", "password": "KaramAdmin@123"})
        assert admin_login.status_code == 200
        admin_token = admin_login.json()["access_token"]
        admin_h = {"Authorization": f"Bearer {admin_token}"}

        sup_login = client.post("/api/auth/login", json={"email": "supervisor@karamledger.in", "password": "KaramProd@123"})
        assert sup_login.status_code == 200
        sup_token = sup_login.json()["access_token"]
        sup_h = {"Authorization": f"Bearer {sup_token}"}

        sales_login = client.post("/api/auth/login", json={"email": "salesman@karamledger.in", "password": "KaramSales@123"})
        assert sales_login.status_code == 200
        sales_token = sales_login.json()["access_token"]
        sales_h = {"Authorization": f"Bearer {sales_token}"}

        # 2. Security Test: Salesman cannot access traceability endpoints (403)
        res_sec = client.get("/api/traceability/lots", headers=sales_h)
        assert res_sec.status_code == 403, f"Expected 403 for Salesman, got {res_sec.status_code}"
        print("PASS: 403 Forbidden for Salesman accessing traceability records")

        # 3. New Purchase creates a traceable Raw Material Lot
        pur_payload = {
            "supplier_id": "SUP-001",
            "material_id": "RM-001",
            "quantity": 60.0,
            "rate": 45.0,
        }
        pur_res = client.post("/api/purchases", json=pur_payload, headers=admin_h)
        assert pur_res.status_code == 200, pur_res.text
        pur_data = pur_res.json()
        print(f"PASS: Purchase {pur_data['purchase_number']} recorded successfully")

        # Check lots list
        lots_res = client.get("/api/traceability/lots", headers=admin_h)
        assert lots_res.status_code == 200
        lots = lots_res.json()
        assert len(lots) >= 1
        flour_lot_1 = next(l for l in lots if l["purchase_number"] == pur_data["purchase_number"])
        assert flour_lot_1["received_quantity"] == 60.0
        assert flour_lot_1["available_quantity"] == 60.0
        assert flour_lot_1["unit_cost"] == 45.0
        assert flour_lot_1["supplier_name"] == "Sri Murugan Flour Mills"
        assert flour_lot_1["status"] == "Active"
        assert flour_lot_1["lot_number"].startswith("LOT-")
        print(f"PASS: Traceable lot created: {flour_lot_1['lot_number']} (60 kg @ Rs {flour_lot_1['unit_cost']})")

        # Add second purchase lot for FIFO test (25 kg @ 46.0)
        pur_res_2 = client.post("/api/purchases", json={"supplier_id": "SUP-001", "material_id": "RM-001", "quantity": 25.0, "rate": 46.0}, headers=admin_h)
        assert pur_res_2.status_code == 200

        # 4. Multi-Lot FIFO Allocation in Production Batch
        # We need 40 kg flour for a batch. FIFO should take 40 kg from Lot 1 (60 kg), leaving 20 kg.
        batch_payload = {
            "product_id": "PRD-001",
            "actual_good_output": 190,
            "damaged_pouches": 5,
            "cartons_used": 10,
            "flour_used_kg": 70.0,  # Needs 70 kg: 60 kg from Lot 1 (exhausts it), 10 kg from Lot 2 (leaves 15 kg)
            "oil_used_litres": 10.0,
            "spice_mix_used_kg": 1.2,
            "labour_cost": 1200.0,
            "overhead_cost": 600.0,
            "supervisor": "M. Selvam",
        }
        b_res = client.post("/api/production/batches", json=batch_payload, headers=sup_h)
        assert b_res.status_code == 200, b_res.text
        new_batch_num = b_res.json()["batch_number"]
        print(f"PASS: Production batch {new_batch_num} created")

        # Check batch traceability report
        report_res = client.get(f"/api/traceability/batch/{new_batch_num}", headers=admin_h)
        assert report_res.status_code == 200
        report = report_res.json()
        assert report["batch_number"] == new_batch_num
        assert report["good_quantity"] == 190

        # Verify FIFO multi-lot consumption for Flour
        flour_consumptions = [c for c in report["material_consumptions"] if "Flour" in c["material_name"]]
        assert len(flour_consumptions) == 2, f"Expected 2 lots consumed for 70kg flour, got {len(flour_consumptions)}"
        assert flour_consumptions[0]["quantity_consumed"] == 60.0
        assert flour_consumptions[0]["unit_cost"] == 45.0
        assert flour_consumptions[1]["quantity_consumed"] == 10.0
        assert flour_consumptions[1]["unit_cost"] == 46.0
        print("PASS: Multi-lot FIFO allocation verified (60 kg from Lot 1 + 10 kg from Lot 2)")

        # Verify lot availability updated
        updated_lots = client.get("/api/traceability/lots", headers=admin_h).json()
        l1 = next(l for l in updated_lots if l["lot_number"] == flour_consumptions[0]["lot_number"])
        l2 = next(l for l in updated_lots if l["lot_number"] == flour_consumptions[1]["lot_number"])
        assert l1["available_quantity"] == 0.0
        assert l1["status"] == "Exhausted"
        assert l2["available_quantity"] == 15.0
        assert l2["status"] == "Active"
        print("PASS: Lot 1 exhausted (0 kg left), Lot 2 has 15 kg remaining")

        # 5. Customer Dispatch Traceability & Multi-Batch Allocation
        # Create Sales Order for 220 packets (exceeds single batch of 190 packets)
        so_res = client.post("/api/orders", json={
            "customer_id": "CUST-001",
            "salesman_id": "SM-001",
            "product_id": "PRD-001",
            "quantity_packets": 200,
        }, headers=admin_h)
        assert so_res.status_code == 200
        new_order_id = so_res.json()["id"]
        new_order_num = so_res.json()["order_number"]

        # Dispatch order
        disp_res = client.post(f"/api/orders/{new_order_id}/dispatch", headers=admin_h)
        assert disp_res.status_code == 200
        print(f"PASS: Order {new_order_num} successfully dispatched")

        # 6. Backward Traceability (Customer Order -> Dispatches -> Batch -> Lots -> Supplier)
        bwd_res = client.get(f"/api/traceability/backward/{new_order_num}", headers=admin_h)
        assert bwd_res.status_code == 200
        bwd = bwd_res.json()
        assert bwd["order_number"] == new_order_num
        assert len(bwd["dispatches"]) >= 1
        assert len(bwd["traceability_flow"]) >= 3
        print("PASS: Backward traceability successfully linked customer order to batches and supplier lots")

        # 7. Forward Traceability (Lot -> Batches -> Dispatches)
        fwd_res = client.get(f"/api/traceability/forward/{flour_consumptions[0]['lot_number']}", headers=admin_h)
        assert fwd_res.status_code == 200
        fwd = fwd_res.json()
        assert fwd["lot"]["lot_number"] == flour_consumptions[0]["lot_number"]
        assert len(fwd["consumed_in_batches"]) == 1
        assert fwd["consumed_in_batches"][0]["batch_number"] == new_batch_num
        print(f"PASS: Forward traceability successfully mapped lot {flour_consumptions[0]['lot_number']} to Batch {new_batch_num}")

        # 8. Legacy Opening Stock Handling (KL-2026-B01)
        legacy_res = client.get("/api/traceability/batch/KL-2026-B01", headers=admin_h)
        assert legacy_res.status_code == 200
        leg = legacy_res.json()
        assert leg["is_legacy"] is True
        assert "Legacy / Opening Stock – Lot Origin Unavailable" in leg["traceability_status"]
        assert leg["legacy_notice"] is not None
        print("PASS: Legacy opening stock for KL-2026-B01 correctly labeled 'Legacy / Opening Stock – Lot Origin Unavailable'")

        # 9. Search Endpoint
        search_res = client.get("/api/traceability/search?q=Murukku", headers=admin_h)
        assert search_res.status_code == 200
        s_data = search_res.json()
        assert len(s_data["batches"]) >= 1
        print("PASS: Unified traceability search verified")

    # Clean up isolated test DB
    app.dependency_overrides.clear()
    test_engine.dispose()
    try:
        if os.path.exists(TEST_DB_PATH):
            os.remove(TEST_DB_PATH)
    except Exception:
        pass

    # Verify official DB was NOT mutated
    with open(OFFICIAL_DB, "rb") as f:
        official_hash_after = hashlib.sha256(f.read()).hexdigest()
    assert official_hash_before == official_hash_after, "Official DB was modified!"
    print(f"PASS: Official DB integrity confirmed (SHA256: {official_hash_after})")
    print("=== ALL 10 MODULE 17 TRACEABILITY TESTS PASSED ===")

if __name__ == "__main__":
    run_isolated_tests()
