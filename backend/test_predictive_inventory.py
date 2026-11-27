"""
Module 19: Predictive Inventory & Reorder Intelligence Verification Suite
Executed in an isolated temporary SQLite database:
1. Reorder point calculations (ROP = ADC * Lead Time + Safety Stock).
2. Configurable safety stock and formula verification.
3. Supplier lead time (measured from PO delivery history vs configured estimates).
4. Insufficient history warning (data quality rule for limited benchmark data).
5. Zero consumption handling (prevents division by zero).
6. Negative stock prevention (safeguards stockout forecast and balances).
7. Duplicate alert avoidance (deduplication of low-stock, reorder-due, stockout-risk).
8. Role-based access control (Salesman 403, Supervisor/Admin/Owner/Auditor 200).
9. Auditor read-only safety.
10. Dynamic simulation endpoint without database mutation.
11. Regression testing across Modules 16, 17, and 18.
12. Database immutability check for official karamledger.db.
"""

import sys
import os
import hashlib
import uuid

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
    Supplier,
    BatchProduction,
    SalesOrder,
    GSTInvoice,
    InventoryMovement,
    PurchaseEntry,
)
from app.auth.security import get_password_hash
from app.main import app

TEST_DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "test_predictive_isolated.db")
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
        try:
            os.remove(TEST_DB_PATH)
        except Exception:
            pass
    Base.metadata.create_all(bind=test_engine)

    db = TestingSessionLocal()
    try:
        # Users
        users = [
            User(id=str(uuid.uuid4()), email="owner@karamledger.in", full_name="Owner", hashed_password=get_password_hash("KaramOwner@123"), role="Owner", is_active=True),
            User(id=str(uuid.uuid4()), email="admin@karamledger.in", full_name="Admin", hashed_password=get_password_hash("KaramAdmin@123"), role="Admin", is_active=True),
            User(id=str(uuid.uuid4()), email="supervisor@karamledger.in", full_name="Supervisor", hashed_password=get_password_hash("KaramProd@123"), role="Production Supervisor", is_active=True),
            User(id=str(uuid.uuid4()), email="salesman@karamledger.in", full_name="Salesman", hashed_password=get_password_hash("KaramSales@123"), role="Salesman", is_active=True),
            User(id=str(uuid.uuid4()), email="auditor@karamledger.in", full_name="Auditor", hashed_password=get_password_hash("KaramAudit@123"), role="Accountant/Auditor", is_active=True),
        ]
        db.add_all(users)

        # Suppliers
        sup_flour = Supplier(id="SUP-001", name="Sri Lakshmi Agro Mills", city="Madurai", state="Tamil Nadu", gstin="33AAGCS9988H1ZO", contact_person="Alagappan", phone="+91 94422 55667", materials_supplied="Flour (Raw Rice/Urad)")
        sup_oil = Supplier(id="SUP-002", name="Sundaram Edible Oils Ltd", city="Karur", state="Tamil Nadu", gstin="33AAECS5544K1ZS", contact_person="Sundaram", phone="+91 94433 11224", materials_supplied="Refined Oil (Groundnut/Palmolein)")
        sup_pack = Supplier(id="SUP-003", name="Kaveri Flexipacks & Print", city="Sivakasi", state="Tamil Nadu", gstin="33AAFCK1122L1ZY", contact_person="Saravanan", phone="+91 98421 99880", materials_supplied="200g Printed Nitrogen Pouch, Master Carton")
        db.add_all([sup_flour, sup_oil, sup_pack])

        # Raw Materials
        rm_flour = RawMaterial(id="RM-001", name="Flour (Raw Rice/Urad)", code="RM-FLOUR", unit="kg", opening_stock=100.0, opening_rate=42.0, current_rate=43.125, closing_stock=120.0, reorder_level=50.0, category="Ingredient")
        rm_oil = RawMaterial(id="RM-002", name="Refined Oil (Groundnut/Palmolein)", code="RM-OIL", unit="litres", opening_stock=30.0, opening_rate=140.0, current_rate=140.0, closing_stock=19.5, reorder_level=15.0, category="Ingredient")
        rm_spice = RawMaterial(id="RM-003", name="Salt & Spice Mix", code="RM-SPICE", unit="kg", opening_stock=5.0, opening_rate=200.0, current_rate=200.0, closing_stock=3.8, reorder_level=2.0, category="Ingredient")
        rm_pouch = RawMaterial(id="RM-004", name="200g Printed Nitrogen Pouch", code="PM-POUCH-200G", unit="pieces", opening_stock=500.0, opening_rate=2.5, current_rate=2.5, closing_stock=306.0, reorder_level=200.0, category="Packaging")
        rm_carton = RawMaterial(id="RM-005", name="Corrugated Master Carton (20 pkts/box)", code="PM-CARTON-20", unit="pieces", opening_stock=30.0, opening_rate=15.0, current_rate=15.0, closing_stock=21.0, reorder_level=10.0, category="Packaging")
        # Zero consumption item for edge case testing
        rm_zero = RawMaterial(id="RM-ZERO", name="Experimental Additive", code="RM-ZERO", unit="kg", opening_stock=10.0, opening_rate=100.0, current_rate=100.0, closing_stock=10.0, reorder_level=5.0, category="Ingredient")
        db.add_all([rm_flour, rm_oil, rm_spice, rm_pouch, rm_carton, rm_zero])

        # Product & BOM
        prod = Product(id="PRD-001", name="Murukku 200g", sku="MRK-200G-STD", unit="packets", net_weight_grams=200, standard_batch_packets=200, selling_price=50.0, gst_rate=0.05, hsn_code="19059040")
        db.add(prod)

        bom = [
            BOMItem(id="BOM-001", product_id="PRD-001", raw_material_id="RM-001", raw_material_name="Flour", quantity_per_batch=40.0, unit="kg", standard_rate=42.0),
            BOMItem(id="BOM-002", product_id="PRD-001", raw_material_id="RM-002", raw_material_name="Refined Oil", quantity_per_batch=10.0, unit="litres", standard_rate=140.0),
            BOMItem(id="BOM-003", product_id="PRD-001", raw_material_id="RM-003", raw_material_name="Salt/Spice Mix", quantity_per_batch=1.2, unit="kg", standard_rate=200.0),
            BOMItem(id="BOM-004", product_id="PRD-001", raw_material_id="RM-004", raw_material_name="200g Pouch", quantity_per_batch=200.0, unit="pieces", standard_rate=2.5),
            BOMItem(id="BOM-005", product_id="PRD-001", raw_material_id="RM-005", raw_material_name="Master Carton", quantity_per_batch=10.0, unit="pieces", standard_rate=15.0),
        ]
        db.add_all(bom)

        # Purchase Entry: PO-2026-001
        pur = PurchaseEntry(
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
        db.add(pur)

        # Batch KL-2026-B01
        b1 = BatchProduction(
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

        # Inventory Movements (Opening + Purchase Inward + Production Issue)
        mvs = [
            InventoryMovement(id="MOV-01", date="2026-11-01", item_type="Raw Material", item_id="RM-001", item_name="Flour", movement_type="Opening Stock", reference_document="OPENING", quantity_change=100.0, balance_after=100.0, unit="kg", cost_rate=42.0, performed_by="Init"),
            InventoryMovement(id="MOV-02", date="2026-11-01", item_type="Raw Material", item_id="RM-002", item_name="Oil", movement_type="Opening Stock", reference_document="OPENING", quantity_change=30.0, balance_after=30.0, unit="litres", cost_rate=140.0, performed_by="Init"),
            InventoryMovement(id="MOV-03", date="2026-11-01", item_type="Raw Material", item_id="RM-003", item_name="Spice", movement_type="Opening Stock", reference_document="OPENING", quantity_change=5.0, balance_after=5.0, unit="kg", cost_rate=200.0, performed_by="Init"),
            InventoryMovement(id="MOV-04", date="2026-11-01", item_type="Raw Material", item_id="RM-004", item_name="Pouch", movement_type="Opening Stock", reference_document="OPENING", quantity_change=500.0, balance_after=500.0, unit="pieces", cost_rate=2.5, performed_by="Init"),
            InventoryMovement(id="MOV-05", date="2026-11-01", item_type="Raw Material", item_id="RM-005", item_name="Carton", movement_type="Opening Stock", reference_document="OPENING", quantity_change=30.0, balance_after=30.0, unit="pieces", cost_rate=15.0, performed_by="Init"),
            InventoryMovement(id="MOV-FG-OPEN", date="2026-11-01", item_type="Finished Goods", item_id="PRD-001", item_name="Murukku 200g", movement_type="Opening Stock", reference_document="OPENING", quantity_change=50.0, balance_after=50.0, unit="packets", cost_rate=30.0, performed_by="Init"),
            
            # Purchase Inward
            InventoryMovement(id="MOV-06", date="2026-11-18", item_type="Raw Material", item_id="RM-001", item_name="Flour", movement_type="Purchase Inward", reference_document="PO-2026-001", quantity_change=60.0, balance_after=160.0, unit="kg", cost_rate=45.0, performed_by="Stores"),

            # Production Issues
            InventoryMovement(id="MOV-07", date="2026-11-20", item_type="Raw Material", item_id="RM-001", item_name="Flour", movement_type="Production Issue", reference_document="KL-2026-B01", quantity_change=-40.0, balance_after=120.0, unit="kg", cost_rate=43.125, performed_by="Selvam"),
            InventoryMovement(id="MOV-08", date="2026-11-20", item_type="Raw Material", item_id="RM-002", item_name="Oil", movement_type="Production Issue", reference_document="KL-2026-B01", quantity_change=-10.5, balance_after=19.5, unit="litres", cost_rate=140.0, performed_by="Selvam"),
            InventoryMovement(id="MOV-09", date="2026-11-20", item_type="Raw Material", item_id="RM-003", item_name="Spice", movement_type="Production Issue", reference_document="KL-2026-B01", quantity_change=-1.2, balance_after=3.8, unit="kg", cost_rate=200.0, performed_by="Selvam"),
            InventoryMovement(id="MOV-10", date="2026-11-20", item_type="Raw Material", item_id="RM-004", item_name="Pouch", movement_type="Production Issue", reference_document="KL-2026-B01", quantity_change=-194.0, balance_after=306.0, unit="pieces", cost_rate=2.5, performed_by="Selvam"),
            InventoryMovement(id="MOV-11", date="2026-11-20", item_type="Raw Material", item_id="RM-005", item_name="Carton", movement_type="Production Issue", reference_document="KL-2026-B01", quantity_change=-9.0, balance_after=21.0, unit="pieces", cost_rate=15.0, performed_by="Selvam"),

            # Finished Goods Movement
            InventoryMovement(id="MOV-12", date="2026-11-20", item_type="Finished Goods", item_id="PRD-001", item_name="Murukku 200g", movement_type="Production Output", reference_document="KL-2026-B01", quantity_change=188.0, balance_after=238.0, unit="packets", cost_rate=31.14, performed_by="Selvam"),
            InventoryMovement(id="MOV-13", date="2026-11-21", item_type="Finished Goods", item_id="PRD-001", item_name="Murukku 200g", movement_type="Sales Dispatch", reference_document="INV-001", quantity_change=-150.0, balance_after=88.0, unit="packets", cost_rate=31.14, performed_by="Dispatch"),
        ]
        db.add_all(mvs)

        # Pending Sales Order for Module 16 Planner check
        order_b = SalesOrder(
            id="SO-002",
            order_number="SO-2026-002",
            date="2026-11-22",
            customer_id="CUST-002",
            customer_name="Distributor B",
            customer_state="Karnataka",
            salesman_id="SM-002",
            salesman_name="Karthik",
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
        )
        db.add(order_b)

        db.commit()
    finally:
        db.close()

def run_tests():
    print("=== STARTING MODULE 19 PREDICTIVE INVENTORY & REORDER INTELLIGENCE TEST SUITE ===")

    OFFICIAL_DB = "backend/karamledger.db"
    with open(OFFICIAL_DB, "rb") as f:
        official_hash_before = hashlib.sha256(f.read()).hexdigest()
    print(f"Official benchmark DB SHA256 before: {official_hash_before}")

    setup_isolated_db()
    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as client:
        # 1. Login Accounts & Role Tokens
        admin_login = client.post("/api/auth/login", json={"email": "admin@karamledger.in", "password": "KaramAdmin@123"})
        assert admin_login.status_code == 200
        admin_h = {"Authorization": f"Bearer {admin_login.json()['access_token']}"}

        sales_login = client.post("/api/auth/login", json={"email": "salesman@karamledger.in", "password": "KaramSales@123"})
        assert sales_login.status_code == 200
        sales_h = {"Authorization": f"Bearer {sales_login.json()['access_token']}"}

        auditor_login = client.post("/api/auth/login", json={"email": "auditor@karamledger.in", "password": "KaramAudit@123"})
        assert auditor_login.status_code == 200
        auditor_h = {"Authorization": f"Bearer {auditor_login.json()['access_token']}"}

        # 2. RBAC Security Check: Salesman 403 Forbidden
        res_sec = client.get("/api/predictive-inventory/summary", headers=sales_h)
        assert res_sec.status_code == 403, f"Expected 403 for Salesman, got {res_sec.status_code}"
        print("PASS: 403 Forbidden for Salesman accessing predictive inventory")

        # 3. Enterprise Summary & Data Quality Warning
        res_sum = client.get("/api/predictive-inventory/summary", headers=admin_h)
        assert res_sum.status_code == 200
        summary_data = res_sum.json()
        assert summary_data["total_materials_tracked"] >= 5
        assert summary_data["is_benchmark_limited"] is True, "Must identify limited benchmark history"
        assert "Benchmark Scenario Notice" in summary_data["data_quality_notice"]
        print("PASS: Enterprise summary and insufficient benchmark history warning verified")

        # 4. Materials Reorder Matrix & ROP Calculation Formula
        res_mats = client.get("/api/predictive-inventory/materials", headers=admin_h)
        assert res_mats.status_code == 200
        mats = {m["material_code"]: m for m in res_mats.json()}
        
        flour = mats["RM-FLOUR"]
        # Formula check: ROP = ADC * LT + SS
        # In isolated DB: 40kg / 20 days = 2.0 kg/day; Lead Time = 1 day (PO-2026-001); Safety Stock = 50.0 kg
        expected_rop = round(flour["avg_daily_consumption"] * flour["lead_time_days"] + flour["safety_stock"], 2)
        assert flour["reorder_point"] == expected_rop, f"Expected {expected_rop}, got {flour['reorder_point']}"
        assert flour["lead_time_demand"] == round(flour["avg_daily_consumption"] * flour["lead_time_days"], 2)
        assert "Recorded Delivery History" in flour["lead_time_source"], "Flour must use PO-2026-001 delivery history"
        print(f"PASS: Flour ROP formula verified: {flour['reorder_point']} = ({flour['avg_daily_consumption']} * {flour['lead_time_days']}) + {flour['safety_stock']}")

        # 5. Supplier Lead Time (Measured vs Configured Estimate)
        oil = mats["RM-OIL"]
        assert "Configured Estimate" in oil["lead_time_source"], "Oil must be identified as Configured Estimate (no PO recorded)"
        assert oil["lead_time_days"] == 3
        print("PASS: Supplier Lead Time correctly distinguishes measured history from configured estimates")

        # 6. Safety Stock Configuration & Attribution
        assert flour["safety_stock"] == 50.0
        assert "Benchmark Policy" in flour["safety_stock_source"]
        assert oil["safety_stock"] == 15.0
        print("PASS: Safety stock values and source attribution verified")

        # 7. Stockout Forecast & Zero Division Safeguard
        zero_mat = mats["RM-ZERO"]
        assert zero_mat["avg_daily_consumption"] == 0.0
        assert zero_mat["days_of_supply"] is None, "Zero consumption must not divide by zero"
        assert "Indefinite" in zero_mat["expected_shortage_date"]
        print("PASS: Zero consumption handled safely without division by zero")

        # 8. Negative Stock Prevention & Shortage Projections
        for m in mats.values():
            assert m["current_stock"] >= 0.0, "Current stock must never be negative"
            if m["days_of_supply"] is not None:
                assert m["days_of_supply"] >= 0.0, "Days of supply must never be negative"
        print("PASS: Negative stock prevention verified across all materials")

        # 9. Deduplicated Active Alerts
        res_alerts = client.get("/api/predictive-inventory/alerts", headers=admin_h)
        assert res_alerts.status_code == 200
        alerts = res_alerts.json()
        alert_ids = [a["id"] for a in alerts]
        assert len(alert_ids) == len(set(alert_ids)), "Alerts must be strictly deduplicated"
        print(f"PASS: Active inventory alerts deduplication verified ({len(alerts)} unique alert(s))")

        # 10. Real-time In-Memory Simulation Endpoint
        sim_payload = {
            "material_id": "RM-001",
            "custom_safety_stock": 70.0,
            "custom_lead_time_days": 4,
            "custom_daily_consumption": 5.0,
        }
        res_sim = client.post("/api/predictive-inventory/simulate", json=sim_payload, headers=admin_h)
        assert res_sim.status_code == 200
        sim_res = res_sim.json()
        # Simulated ROP = 5.0 * 4 + 70.0 = 90.0 kg
        assert sim_res["reorder_point"] == 90.0, f"Expected 90.0, got {sim_res['reorder_point']}"
        assert sim_res["safety_stock"] == 70.0
        assert sim_res["lead_time_days"] == 4
        assert sim_res["avg_daily_consumption"] == 5.0
        # Verify database was NOT modified by simulation
        mat_after = client.get("/api/predictive-inventory/material/RM-001", headers=admin_h).json()
        assert mat_after["safety_stock"] == 50.0, "Simulation must not overwrite database values"
        print("PASS: Real-time simulation verified (ROP = 90.0 kg) without database mutation")

        # 11. Auditor Read-Only Access
        res_auditor = client.get("/api/predictive-inventory/materials", headers=auditor_h)
        assert res_auditor.status_code == 200, "Auditor must have read access"
        res_auditor_sim = client.post("/api/predictive-inventory/simulate", json=sim_payload, headers=auditor_h)
        assert res_auditor_sim.status_code == 200, "Auditor can execute in-memory simulation"
        print("PASS: Auditor read-only and simulation permissions verified")

        # 12. Regression Tests for Module 16 (Production Planner)
        plan_res = client.get("/api/production/plan?product_id=PRD-001", headers=admin_h)
        assert plan_res.status_code == 200
        plan = plan_res.json()
        assert plan["net_production_required"] == 32
        assert plan["total_estimated_material_cost"] == 648.40
        print("PASS: Module 16 Smart Production Planner regression verified")

        # 13. Regression Tests for Module 17 (Traceability)
        trace_res = client.get("/api/traceability/batch/KL-2026-B01", headers=admin_h)
        assert trace_res.status_code == 200
        print("PASS: Module 17 Batch Traceability regression verified")

        # 14. Regression Tests for Module 18 (Loss Intelligence)
        loss_res = client.get("/api/loss-intelligence/batch/KL-2026-B01", headers=admin_h)
        assert loss_res.status_code == 200
        loss = loss_res.json()
        assert loss["planned_batch_cost"] == 5815.00
        assert loss["actual_batch_cost"] == 5855.00
        assert loss["is_waterfall_reconciled"] is True
        print("PASS: Module 18 Loss Intelligence regression verified")

    # Cleanup isolated test database
    app.dependency_overrides.clear()
    test_engine.dispose()
    try:
        if os.path.exists(TEST_DB_PATH):
            os.remove(TEST_DB_PATH)
    except Exception:
        pass

    # Verify official DB integrity
    with open(OFFICIAL_DB, "rb") as f:
        official_hash_after = hashlib.sha256(f.read()).hexdigest()
    assert official_hash_before == official_hash_after, "Official DB was modified!"
    print(f"PASS: Official DB integrity confirmed (SHA256: {official_hash_after})")
    print("=== ALL 14 MODULE 19 VERIFICATION TESTS PASSED SUCCESSFULLY ===")

if __name__ == "__main__":
    run_tests()
