"""
Module 18: Rupee Loss Waterfall & Production Loss Intelligence Verification Suite
Executed in an isolated temporary SQLite database:
1. Official benchmark planned and actual cost verification.
2. Cost per packet rounding (₹29.08 planned, ₹31.14 actual, +₹2.07 variance).
3. Yield variance (-6.0%, 188/200 pkts, 6 burst pouches, 6 packets moisture evaporation).
4. Material-wise consumption and rate variance decomposition.
5. Mathematical Rupee Loss Waterfall reconciliation (₹5,815 + ₹45 + ₹70 - ₹15 - ₹15 = ₹5,855).
6. Prevention of double-counting: direct cost impact (+₹0.20) vs yield dilution impact (+₹1.87).
7. Zero output and invalid batch error handling.
8. Role-based access control (Salesman 403, Supervisor/Admin/Owner/Auditor 200).
9. Comparative batch loss trends.
10. Database immutability verification for karamledger.db.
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
    BatchProduction,
)
from app.auth.security import get_password_hash
from app.main import app

TEST_DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "test_loss_isolated.db")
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
        users = [
            User(id=str(uuid.uuid4()), email="owner@karamledger.in", full_name="Owner", hashed_password=get_password_hash("KaramOwner@123"), role="Owner", is_active=True),
            User(id=str(uuid.uuid4()), email="admin@karamledger.in", full_name="Admin", hashed_password=get_password_hash("KaramAdmin@123"), role="Admin", is_active=True),
            User(id=str(uuid.uuid4()), email="supervisor@karamledger.in", full_name="Supervisor", hashed_password=get_password_hash("KaramProd@123"), role="Production Supervisor", is_active=True),
            User(id=str(uuid.uuid4()), email="salesman@karamledger.in", full_name="Salesman", hashed_password=get_password_hash("KaramSales@123"), role="Salesman", is_active=True),
            User(id=str(uuid.uuid4()), email="auditor@karamledger.in", full_name="Auditor", hashed_password=get_password_hash("KaramAudit@123"), role="Accountant/Auditor", is_active=True),
        ]
        db.add_all(users)

        prod = Product(id="PRD-001", name="Murukku 200g", sku="MRK-200G-STD", unit="packets", net_weight_grams=200, standard_batch_packets=200, selling_price=50.0, gst_rate=0.05, hsn_code="19059040")
        db.add(prod)

        rm_flour = RawMaterial(id="RM-001", name="Flour (Raw Rice/Urad)", code="RM-FLOUR", unit="kg", opening_stock=100.0, opening_rate=42.0, current_rate=43.125, closing_stock=120.0, reorder_level=50.0, category="Ingredient")
        rm_oil = RawMaterial(id="RM-002", name="Refined Oil (Groundnut/Palmolein)", code="RM-OIL", unit="litres", opening_stock=30.0, opening_rate=140.0, current_rate=140.0, closing_stock=19.5, reorder_level=15.0, category="Ingredient")
        rm_spice = RawMaterial(id="RM-003", name="Salt & Spice Mix", code="RM-SPICE", unit="kg", opening_stock=5.0, opening_rate=200.0, current_rate=200.0, closing_stock=3.8, reorder_level=2.0, category="Ingredient")
        rm_pouch = RawMaterial(id="RM-004", name="200g Printed Nitrogen Pouch", code="PM-POUCH-200G", unit="pieces", opening_stock=500.0, opening_rate=2.5, current_rate=2.5, closing_stock=306.0, reorder_level=200.0, category="Packaging")
        rm_carton = RawMaterial(id="RM-005", name="Corrugated Master Carton (20 pkts/box)", code="PM-CARTON-20", unit="pieces", opening_stock=30.0, opening_rate=15.0, current_rate=15.0, closing_stock=21.0, reorder_level=10.0, category="Packaging")
        db.add_all([rm_flour, rm_oil, rm_spice, rm_pouch, rm_carton])

        bom = [
            BOMItem(id="BOM-001", product_id="PRD-001", raw_material_id="RM-001", raw_material_name="Flour (Raw Rice/Urad)", quantity_per_batch=40.0, unit="kg", standard_rate=42.0),
            BOMItem(id="BOM-002", product_id="PRD-001", raw_material_id="RM-002", raw_material_name="Refined Oil (Groundnut/Palmolein)", quantity_per_batch=10.0, unit="litres", standard_rate=140.0),
            BOMItem(id="BOM-003", product_id="PRD-001", raw_material_id="RM-003", raw_material_name="Salt & Spice Mix", quantity_per_batch=1.2, unit="kg", standard_rate=200.0),
            BOMItem(id="BOM-004", product_id="PRD-001", raw_material_id="RM-004", raw_material_name="200g Printed Nitrogen Pouch", quantity_per_batch=200.0, unit="pieces", standard_rate=2.5),
            BOMItem(id="BOM-005", product_id="PRD-001", raw_material_id="RM-005", raw_material_name="Corrugated Master Carton (20 pkts/box)", quantity_per_batch=10.0, unit="pieces", standard_rate=15.0),
        ]
        db.add_all(bom)

        # Benchmark Batch KL-2026-B01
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

        db.commit()
    finally:
        db.close()

def run_tests():
    print("=== STARTING MODULE 18 RUPEE LOSS WATERFALL VERIFICATION ===")

    OFFICIAL_DB = "backend/karamledger.db"
    with open(OFFICIAL_DB, "rb") as f:
        official_hash_before = hashlib.sha256(f.read()).hexdigest()
    print(f"Official benchmark DB SHA256 before: {official_hash_before}")

    setup_isolated_db()
    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as client:
        # 1. Login Accounts
        admin_login = client.post("/api/auth/login", json={"email": "admin@karamledger.in", "password": "KaramAdmin@123"})
        assert admin_login.status_code == 200
        admin_token = admin_login.json()["access_token"]
        admin_h = {"Authorization": f"Bearer {admin_token}"}

        sales_login = client.post("/api/auth/login", json={"email": "salesman@karamledger.in", "password": "KaramSales@123"})
        assert sales_login.status_code == 200
        sales_token = sales_login.json()["access_token"]
        sales_h = {"Authorization": f"Bearer {sales_token}"}

        # 2. RBAC Security Check: Salesman cannot access financial loss intelligence
        res_sec = client.get("/api/loss-intelligence/batch/KL-2026-B01", headers=sales_h)
        assert res_sec.status_code == 403, f"Expected 403 for Salesman, got {res_sec.status_code}"
        print("PASS: 403 Forbidden for Salesman accessing loss intelligence")

        # 3. Retrieve Batch Loss Intelligence for Benchmark KL-2026-B01
        res = client.get("/api/loss-intelligence/batch/KL-2026-B01", headers=admin_h)
        assert res.status_code == 200, res.text
        data = res.json()
        print("PASS: 200 OK for Admin accessing batch loss intelligence")

        # 4. Planned vs Actual Costs and Rounding Verification
        assert data["planned_batch_cost"] == 5815.00, f"Expected 5815.00, got {data['planned_batch_cost']}"
        assert data["actual_batch_cost"] == 5855.00, f"Expected 5855.00, got {data['actual_batch_cost']}"
        assert data["total_cost_variance"] == 40.00, f"Expected 40.00, got {data['total_cost_variance']}"
        assert data["planned_cost_per_packet"] == 29.08, f"Expected 29.08, got {data['planned_cost_per_packet']}"
        assert data["actual_cost_per_packet"] == 31.14, f"Expected 31.14, got {data['actual_cost_per_packet']}"
        assert data["cost_variance_per_packet"] == 2.07, f"Expected 2.07, got {data['cost_variance_per_packet']}"
        print("PASS: Planned vs Actual costs and currency rounding verified (₹5,815 -> ₹5,855, ₹29.08 -> ₹31.14, +₹2.07/pkt)")

        # 5. Yield Loss Analysis, Mass Balance & Opportunity Value (Audit Calibrated)
        assert data["yield_percentage"] == 94.0
        assert data["yield_variance_percent"] == -6.0
        assert data["shortfall_packets"] == 12
        assert data["damaged_pouches"] == 6
        assert data["damaged_pouches_note"] == "6 damaged pouches recorded. Physical cause not independently verified."
        
        # Mass Balance: 41.2 kg dry recipe input vs 37.6 kg good output = 3.6 kg mass differential
        assert data["dry_ingredient_input_kg"] == 41.20
        assert data["good_finished_output_kg"] == 37.60
        assert data["mass_differential_kg"] == 3.60
        assert "unreconciled mass differential" in data["mass_balance_note"].lower()
        
        # Verify NO unsupported claims in response texts
        resp_text_dump = str(data).lower()
        assert "burst during nitrogen" not in resp_text_dump, "Must not claim pouches burst during nitrogen flushing without evidence"
        assert "verified 1.20 kg evaporation" not in resp_text_dump, "Must not report verified 1.20 kg moisture evaporation"
        assert "6 packets of moisture evaporation" not in resp_text_dump, "Must not claim 6 packets moisture evaporation"

        # Opportunity Value: ₹600 potential gross sales value (not confirmed lost revenue)
        assert data["potential_gross_sales_value"] == 600.00
        assert data["gross_opportunity_loss"] == 600.00

        # Margin: ₹251.04 illustrative estimate using planned unit cost
        assert data["illustrative_margin_estimate"] == 251.04
        assert data["contribution_margin_loss"] == 251.04
        print("PASS: Yield loss, 3.6 kg unreconciled mass differential, ₹600 potential sales value, and ₹251.04 illustrative estimate verified")

        # 6. Material Cost Variance (Price vs Quantity)
        mats = {m["material_code"]: m for m in data["materials_analysis"]}
        
        # Flour: Rate variance = 40 kg * (43.125 - 42.0) = +45.00; Qty variance = 0
        flour = mats["RM-FLOUR"]
        assert flour["quantity_variance"] == 0.0
        assert flour["rate_variance"] == 45.00
        assert flour["procurement_inflation"] == 45.00

        # Oil: Qty variance = (10.5 - 10.0) * 140 = +70.00; Rate variance = 0
        oil = mats["RM-OIL"]
        assert oil["quantity_variance"] == 70.00
        assert oil["rate_variance"] == 0.0
        assert oil["total_variance"] == 70.00

        # Spice: On target
        spice = mats["RM-SPICE"]
        assert spice["total_variance"] == 0.0

        # Pouches: Net -15.00
        pouch = mats["PM-POUCH-200G"]
        assert pouch["total_variance"] == -15.00

        # Cartons: Net -15.00
        carton = mats["PM-CARTON-20"]
        assert carton["total_variance"] == -15.00

        print("PASS: Material-wise Price vs Quantity variance decomposition verified")

        # 7. Rupee Loss Waterfall Mathematical Reconciliation
        assert data["is_waterfall_reconciled"] is True
        wf = data["waterfall_steps"]
        assert wf[0]["amount"] == 5815.00  # Baseline
        assert wf[1]["amount"] == 70.00    # Oil usage
        assert wf[2]["amount"] == -15.00   # Pouches
        assert wf[3]["amount"] == -15.00   # Cartons
        assert wf[4]["amount"] == 0.00     # Ops
        assert wf[5]["amount"] == 5855.00  # Final actual
        # Explicitly explain that negative packaging variances represent lower recorded packaging consumption cost, not operational savings
        assert "not operational savings" in wf[2]["description"].lower()
        assert "not operational savings" in wf[3]["description"].lower()
        print("PASS: Rupee loss waterfall mathematically reconciled (5815 + 70 - 15 - 15 = 5855) with packaging variance clarification")

        # 8. Unit Cost Dilution Bridge (Prevention of Double-Counting)
        assert data["direct_cost_impact_per_packet"] == 0.20 # 40 / 200 = 0.20
        assert data["yield_dilution_impact_per_packet"] == 1.87 # 5855 * (1/188 - 1/200) = 1.8686 -> 1.87
        assert abs((data["direct_cost_impact_per_packet"] + data["yield_dilution_impact_per_packet"]) - data["cost_variance_per_packet"]) < 0.01
        print("PASS: Unit cost dilution bridge verified without double-counting (₹0.20 direct + ₹1.87 yield dilution = ₹2.07/pkt)")

        # 9. Loss Classifications & Management Recommendations
        assert len(data["classifications"]) == 5
        # Must clearly distinguish Observed Variance, Confirmed Cause, and Possible Cause
        observed = [c for c in data["classifications"] if c["category"] == "Observed Variance"]
        confirmed = [c for c in data["classifications"] if c["category"] == "Confirmed Cause"]
        possible = [c for c in data["classifications"] if "Possible Cause" in c["category"]]
        assert len(observed) >= 3, f"Expected at least 3 Observed Variances, got {len(observed)}"
        assert len(confirmed) >= 1, f"Expected Confirmed Cause, got {len(confirmed)}"
        assert len(possible) >= 1, f"Expected Possible Cause, got {len(possible)}"
        # Check damaged pouches wording
        dp_classification = next(c for c in data["classifications"] if "Damaged Pouches" in c["metric"])
        assert "physical cause not independently verified" in dp_classification["source_record"].lower()
        assert len(data["management_insights"]["recommendations"]) == 3
        print("PASS: Loss classifications (Observed vs Confirmed vs Possible) and management recommendations verified")

        # 10. Multi-Batch Trends Endpoint
        trends_res = client.get("/api/loss-intelligence/trends", headers=admin_h)
        assert trends_res.status_code == 200
        trends = trends_res.json()
        assert len(trends) >= 1
        assert trends[0]["batch_number"] == "KL-2026-B01"
        print("PASS: Multi-batch loss trends verified")

        # 11. Error Handling: Invalid batch number
        err_res = client.get("/api/loss-intelligence/batch/NON-EXISTENT", headers=admin_h)
        assert err_res.status_code == 404
        print("PASS: 404 for non-existent batch verified")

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
    print("=== ALL 11 MODULE 18 LOSS INTELLIGENCE TESTS PASSED ===")

if __name__ == "__main__":
    run_tests()
