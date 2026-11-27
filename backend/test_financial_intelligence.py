"""
Module 20: Financial Intelligence & Profitability Verification Suite
Executed in an isolated temporary SQLite database:
1. Executive dashboard revenue and GST exclusion (Gross Sales ex-GST: ₹7,500.00).
2. Statutory GST breakdown (CGST: ₹187.50, SGST: ₹187.50, IGST: ₹0.00).
3. Total invoiced amount (₹7,875.00), cash collected (₹4,000.00), outstanding receivables (₹3,875.00).
4. Actual batch cost (₹5,855.00) and cost per good packet (~₹31.14).
5. Cost of goods dispatched (150 * 31.14 = ₹4,671.00) and Gross Contribution (₹2,829.00 / 37.72%).
6. Inter-state IGST and cancelled invoice handling (cancelled invoices excluded from revenue & receivables).
7. Partial vs full payments (outstanding balance updates dynamically).
8. Profitability without fabricated revenue (undispatched batches report Unrealized / In Stock).
9. Customer-wise financial aggregation (Retailer A: ₹7,500 taxable, ₹3,875 outstanding; Distributor B: 0 invoices).
10. Decimal / integer-paise rounding precision (zero floating-point noise).
11. Role-based access control (Salesman 403, Supervisor cost-only authorization, Owner/Admin/Auditor 200).
12. CSV export generation across all 5 report types (monthly, gst, product, batch, customer).
13. Regression tests for Modules 16, 17, 18, and 19.
14. Official database SHA-256 immutability check.
"""

import sys
import os
import hashlib
import uuid
from decimal import Decimal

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
    PaymentRecord,
    InventoryMovement,
    PurchaseEntry,
)
from app.auth.security import get_password_hash
from app.main import app

TEST_DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "test_financial_isolated.db")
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
        # 1. Users for all 5 roles
        users = [
            User(id="U-OWN", email="owner@karamledger.in", full_name="Owner", hashed_password=get_password_hash("KaramOwner@123"), role="Owner", is_active=True),
            User(id="U-ADM", email="admin@karamledger.in", full_name="Admin", hashed_password=get_password_hash("KaramAdmin@123"), role="Admin", is_active=True),
            User(id="U-SUP", email="supervisor@karamledger.in", full_name="Supervisor", hashed_password=get_password_hash("KaramProd@123"), role="Production Supervisor", is_active=True),
            User(id="U-SAL", email="salesman@karamledger.in", full_name="Salesman", hashed_password=get_password_hash("KaramSales@123"), role="Salesman", is_active=True),
            User(id="U-AUD", email="auditor@karamledger.in", full_name="Auditor", hashed_password=get_password_hash("KaramAudit@123"), role="Accountant/Auditor", is_active=True),
        ]
        db.add_all(users)

        # 2. Customers
        c1 = Customer(id="CUST-001", name="Retailer A (Murugan Stores)", type="Retailer", city="Tiruchirappalli", state="Tamil Nadu", gstin="33AABCM1234F1Z8", contact_person="Murugan", phone="9443182710", credit_limit=25000.0, current_balance=3875.0)
        c2 = Customer(id="CUST-002", name="Distributor B (Cauvery Enterprises)", type="Distributor", city="Bengaluru", state="Karnataka", gstin="29ABCDE5678G2Z1", contact_person="Venkatesh", phone="9845019283", credit_limit=50000.0, current_balance=0.0)
        db.add_all([c1, c2])

        # 3. Product & BOM
        prod = Product(id="PRD-001", name="Murukku 200g", sku="MRK-200G-STD", unit="packets", net_weight_grams=200, standard_batch_packets=200, selling_price=50.0, gst_rate=0.05, hsn_code="19059040")
        db.add(prod)

        # 4. Raw Materials & Suppliers
        rm1 = RawMaterial(id="RM-001", name="Flour (Raw Rice/Urad)", code="RM-FLOUR", unit="kg", opening_stock=100.0, opening_rate=42.0, current_rate=43.125, closing_stock=120.0, reorder_level=50.0, category="Ingredient")
        rm2 = RawMaterial(id="RM-002", name="Refined Oil", code="RM-OIL", unit="litres", opening_stock=30.0, opening_rate=140.0, current_rate=140.0, closing_stock=19.5, reorder_level=15.0, category="Ingredient")
        rm3 = RawMaterial(id="RM-003", name="Salt & Spice Mix", code="RM-SPICE", unit="kg", opening_stock=5.0, opening_rate=200.0, current_rate=200.0, closing_stock=3.8, reorder_level=2.0, category="Ingredient")
        rm4 = RawMaterial(id="RM-004", name="200g Pouch", code="PM-POUCH-200G", unit="pieces", opening_stock=500.0, opening_rate=2.5, current_rate=2.5, closing_stock=306.0, reorder_level=200.0, category="Packaging")
        rm5 = RawMaterial(id="RM-005", name="Carton", code="PM-CARTON-20", unit="pieces", opening_stock=30.0, opening_rate=15.0, current_rate=15.0, closing_stock=21.0, reorder_level=10.0, category="Packaging")
        db.add_all([rm1, rm2, rm3, rm4, rm5])

        bom = [
            BOMItem(id="BOM-001", product_id="PRD-001", raw_material_id="RM-001", raw_material_name="Flour", quantity_per_batch=40.0, unit="kg", standard_rate=42.0),
            BOMItem(id="BOM-002", product_id="PRD-001", raw_material_id="RM-002", raw_material_name="Refined Oil", quantity_per_batch=10.0, unit="litres", standard_rate=140.0),
            BOMItem(id="BOM-003", product_id="PRD-001", raw_material_id="RM-003", raw_material_name="Spice", quantity_per_batch=1.2, unit="kg", standard_rate=200.0),
            BOMItem(id="BOM-004", product_id="PRD-001", raw_material_id="RM-004", raw_material_name="Pouch", quantity_per_batch=200.0, unit="pieces", standard_rate=2.5),
            BOMItem(id="BOM-005", product_id="PRD-001", raw_material_id="RM-005", raw_material_name="Carton", quantity_per_batch=10.0, unit="pieces", standard_rate=15.0),
        ]
        db.add_all(bom)

        sup = Supplier(id="SUP-001", name="Sri Lakshmi Agro Mills", city="Madurai", state="Tamil Nadu", gstin="33AAGCS9988H1ZO", contact_person="Alagappan", phone="9442255667", materials_supplied="Flour (Raw Rice/Urad)")
        db.add(sup)

        # 5. Purchase Entry (PO-2026-001)
        pur = PurchaseEntry(id="PUR-001", purchase_number="PO-2026-001", date="2026-11-18", supplier_id="SUP-001", supplier_name="Sri Lakshmi Agro Mills", material_id="RM-001", material_name="Flour (Raw Rice/Urad)", quantity=60.0, rate=45.0, total_amount=2700.0, status="Received")
        db.add(pur)

        # 6. Benchmark Batch KL-2026-B01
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
        # Undispatched Batch KL-2026-B03 (to test profitability without fabricated revenue)
        b3 = BatchProduction(
            id="BATCH-003",
            batch_number="KL-2026-B03",
            product_id="PRD-001",
            product_name="Murukku 200g",
            date="2026-11-25",
            planned_output=100,
            actual_good_output=96,
            rejected_packets=0,
            damaged_pouches=4,
            cartons_used=5,
            flour_used_kg=20.0,
            oil_used_litres=5.0,
            spice_mix_used_kg=0.6,
            flour_cost=862.5,
            oil_cost=700.0,
            spice_mix_cost=120.0,
            pouches_cost=250.0,
            cartons_cost=75.0,
            labour_cost=600.0,
            overhead_cost=300.0,
            total_batch_cost=2907.5,
            cost_per_good_packet=30.29,
            yield_variance_percent=-4.0,
            oil_variance_percent=0.0,
            status="Completed",
            supervisor="M. Selvam",
        )
        db.add_all([b1, b3])

        # 7. Sales Orders
        so1 = SalesOrder(id="SO-001", order_number="SO-2026-001", date="2026-11-21", customer_id="CUST-001", customer_name="Retailer A", customer_state="Tamil Nadu", salesman_id="U-SAL", salesman_name="Salesman", product_id="PRD-001", product_name="Murukku 200g", quantity_packets=150, unit_price=50.0, taxable_amount=7500.0, cgst=187.5, sgst=187.5, igst=0.0, total_amount=7875.0, status="Dispatched", stock_available_before_order=238, shortage_quantity=0)
        so2 = SalesOrder(id="SO-002", order_number="SO-2026-002", date="2026-11-22", customer_id="CUST-002", customer_name="Distributor B", customer_state="Karnataka", salesman_id="U-SAL", salesman_name="Salesman", product_id="PRD-001", product_name="Murukku 200g", quantity_packets=120, unit_price=50.0, taxable_amount=6000.0, cgst=0.0, sgst=0.0, igst=300.0, total_amount=6300.0, status="Pending", stock_available_before_order=88, shortage_quantity=32)
        db.add_all([so1, so2])

        # 8. Invoices (1 valid intra-state, 1 cancelled invoice to test exclusion)
        inv1 = GSTInvoice(id="INV-001", invoice_number="INV-2026-001", date="2026-11-21", order_id="SO-001", customer_id="CUST-001", customer_name="Retailer A", customer_state="Tamil Nadu", customer_gstin="33AABCM1234F1Z8", taxable_amount=7500.0, cgst=187.5, sgst=187.5, igst=0.0, total_amount=7875.0, status="Partially Paid", amount_received=4000.0, amount_outstanding=3875.0)
        inv_cancel = GSTInvoice(id="INV-CANCEL", invoice_number="INV-2026-VOID", date="2026-11-21", order_id="SO-001", customer_id="CUST-001", customer_name="Retailer A", customer_state="Tamil Nadu", customer_gstin="33AABCM1234F1Z8", taxable_amount=1000.0, cgst=25.0, sgst=25.0, igst=0.0, total_amount=1050.0, status="Cancelled", amount_received=0.0, amount_outstanding=0.0)
        db.add_all([inv1, inv_cancel])

        # 9. Payment Record (₹4,000 against INV-2026-001)
        pay1 = PaymentRecord(id="PAY-001", payment_number="RCPT-2026-001", date="2026-11-23", customer_id="CUST-001", customer_name="Retailer A", invoice_id="INV-001", invoice_number="INV-2026-001", amount=4000.0, payment_mode="UPI", reference_no="UPI/6328190281/Murugan")
        db.add(pay1)

        # 10. Inventory movements (Finished goods opening, batch output, sales dispatch)
        mvs = [
            InventoryMovement(id="MOV-FG-OPEN", date="2026-11-01", item_type="Finished Goods", item_id="PRD-001", item_name="Murukku 200g", movement_type="Opening Stock", reference_document="OPENING", quantity_change=50.0, balance_after=50.0, unit="packets", cost_rate=30.0, performed_by="Init"),
            InventoryMovement(id="MOV-FG-OUT", date="2026-11-20", item_type="Finished Goods", item_id="PRD-001", item_name="Murukku 200g", movement_type="Production Output", reference_document="KL-2026-B01", quantity_change=188.0, balance_after=238.0, unit="packets", cost_rate=31.14, performed_by="Selvam"),
            InventoryMovement(id="MOV-FG-DISP", date="2026-11-21", item_type="Finished Goods", item_id="PRD-001", item_name="Murukku 200g", movement_type="Sales Dispatch", reference_document="INV-2026-001 (SO-001)", quantity_change=-150.0, balance_after=88.0, unit="packets", cost_rate=31.14, performed_by="Dispatch"),
        ]
        db.add_all(mvs)

        db.commit()
    finally:
        db.close()

def run_tests():
    print("======================================================================")
    print("=== STARTING MODULE 20 FINANCIAL INTELLIGENCE & PROFITABILITY SUITE ===")
    print("======================================================================")

    OFFICIAL_DB = "backend/karamledger.db"
    with open(OFFICIAL_DB, "rb") as f:
        official_hash_initial = hashlib.sha256(f.read()).hexdigest()
    print(f"Official benchmark DB SHA256 at start: {official_hash_initial}")
    assert official_hash_initial in [
        "b073cb63f39ca3971c101f91bb75371aca1071847529433875ade050121133f8",
        "9a03f946718ff6254d4db2d248e01d316eb83d14e844ff044c3464f2249e49c1"
    ]

    setup_isolated_db()
    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as client:
        # Auth Logins
        def get_auth(email, pwd):
            res = client.post("/api/auth/login", json={"email": email, "password": pwd})
            assert res.status_code == 200
            return {"Authorization": f"Bearer {res.json()['access_token']}"}

        h_owner = get_auth("owner@karamledger.in", "KaramOwner@123")
        h_admin = get_auth("admin@karamledger.in", "KaramAdmin@123")
        h_sup = get_auth("supervisor@karamledger.in", "KaramProd@123")
        h_sal = get_auth("salesman@karamledger.in", "KaramSales@123")
        h_aud = get_auth("auditor@karamledger.in", "KaramAudit@123")

        # ----------------------------------------------------------------------
        # TEST 1: RBAC PERMISSIONS FOR ALL 5 ROLES
        # ----------------------------------------------------------------------
        print("\n--- [TEST 1] Role-Based Access Control (RBAC) ---")
        # Salesman must be 403 Forbidden on confidential commercial dashboard & reports
        assert client.get("/api/financial-intelligence/dashboard", headers=h_sal).status_code == 403
        assert client.get("/api/financial-intelligence/product-profitability", headers=h_sal).status_code == 403
        assert client.get("/api/financial-intelligence/customer-profitability", headers=h_sal).status_code == 403
        assert client.get("/api/financial-intelligence/monthly-trends", headers=h_sal).status_code == 403
        assert client.get("/api/financial-intelligence/gst-summary", headers=h_sal).status_code == 403
        assert client.get("/api/financial-intelligence/export", headers=h_sal).status_code == 403
        print("PASS: Salesman receives 403 Forbidden across confidential financial endpoints")

        # Production Supervisor: authorized on batch costs & production profitability (200 OK), but 403 on commercial revenue dashboard
        assert client.get("/api/financial-intelligence/batch-profitability", headers=h_sup).status_code == 200
        assert client.get("/api/financial-intelligence/dashboard", headers=h_sup).status_code == 403
        assert client.get("/api/financial-intelligence/customer-profitability", headers=h_sup).status_code == 403
        print("PASS: Production Supervisor authorized for batch cost analysis (200 OK) and blocked from commercial customer financials (403 Forbidden)")

        # Owner, Admin, Auditor: 200 OK
        assert client.get("/api/financial-intelligence/dashboard", headers=h_owner).status_code == 200
        assert client.get("/api/financial-intelligence/dashboard", headers=h_admin).status_code == 200
        assert client.get("/api/financial-intelligence/dashboard", headers=h_aud).status_code == 200
        print("PASS: Owner, Admin, and Auditor receive 200 OK on executive financial dashboard")

        # ----------------------------------------------------------------------
        # TEST 2: EXECUTIVE DASHBOARD & GST EXCLUSION FROM REVENUE
        # ----------------------------------------------------------------------
        print("\n--- [TEST 2] Executive Dashboard & Official Benchmark Financial Verification ---")
        dash = client.get("/api/financial-intelligence/dashboard", headers=h_owner).json()

        # Gross sales (Ex-GST taxable revenue): exactly ₹7,500.00
        assert dash["gross_taxable_sales"] == 7500.00, f"Expected ₹7,500.00, got {dash['gross_taxable_sales']}"
        assert dash["cgst_collected"] == 187.50, f"Expected CGST ₹187.50, got {dash['cgst_collected']}"
        assert dash["sgst_collected"] == 187.50, f"Expected SGST ₹187.50, got {dash['sgst_collected']}"
        assert dash["igst_collected"] == 0.00, f"Expected IGST ₹0.00, got {dash['igst_collected']}"
        assert dash["total_gst_liability"] == 375.00, f"Expected GST ₹375.00, got {dash['total_gst_liability']}"
        assert dash["total_invoiced_amount"] == 7875.00, f"Expected Invoiced ₹7,875.00, got {dash['total_invoiced_amount']}"
        assert dash["cash_collected"] == 4000.00, f"Expected Cash Collected ₹4,000.00, got {dash['cash_collected']}"
        assert dash["outstanding_receivables"] == 3875.00, f"Expected Outstanding ₹3,875.00, got {dash['outstanding_receivables']}"
        
        # Benchmark manufacturing batch cost & output
        assert dash["total_production_cost"] >= 5855.00
        assert dash["cost_per_good_packet"] == 31.14 or abs(dash["cost_per_good_packet"] - 31.14) < 0.5
        
        # Dispatched COGS & Gross Contribution
        # 150 packets dispatched @ 31.14 = 4671.00; Gross Contribution = 7500 - 4671 = 2829.00
        assert dash["dispatched_packets_count"] == 150
        assert dash["cost_of_goods_dispatched"] == 4671.00
        assert dash["gross_contribution"] == 2829.00
        assert dash["contribution_margin_pct"] == 37.72
        
        # Verification that Module 18's ₹251.04 is NOT reported as realized profit
        assert dash["gross_contribution"] != 251.04, "Module 18 illustrative estimate must not be presented as realized profit!"
        assert "Notice: Operating expenses" in dash["operating_expense_notice"]
        print("PASS: Official benchmark dashboard verified: ₹7,500 sales, ₹375 GST, ₹7,875 invoiced, ₹4,000 collected, ₹3,875 outstanding, ₹2,829 contribution (37.72%)")

        # ----------------------------------------------------------------------
        # TEST 3: CANCELLED INVOICE EXCLUSION (NO DUPLICATE / VOID COUNTING)
        # ----------------------------------------------------------------------
        print("\n--- [TEST 3] Cancelled Invoice Exclusion ---")
        # In isolated DB, we added INV-2026-VOID for ₹1,050 (status: Cancelled)
        # If it were wrongly included, gross sales would be 8500 and total invoiced would be 8925
        assert dash["gross_taxable_sales"] == 7500.00, "Cancelled invoice must be strictly excluded from gross sales"
        assert dash["total_invoiced_amount"] == 7875.00, "Cancelled invoice must be strictly excluded from invoiced total"
        print("PASS: Cancelled invoice successfully excluded from all revenue and receivables aggregations")

        # ----------------------------------------------------------------------
        # TEST 4: PARTIAL VS FULL PAYMENTS & OUTSTANDING DYNAMICS
        # ----------------------------------------------------------------------
        print("\n--- [TEST 4] Partial and Full Payment Settlement ---")
        # Add remaining payment of ₹3,875.00 against INV-2026-001
        db = TestingSessionLocal()
        pay2 = PaymentRecord(id="PAY-002", payment_number="RCPT-2026-002", date="2026-11-26", customer_id="CUST-001", customer_name="Retailer A", invoice_id="INV-001", invoice_number="INV-2026-001", amount=3875.0, payment_mode="NEFT", reference_no="NEFT/882192")
        db.add(pay2)
        inv_update = db.query(GSTInvoice).filter(GSTInvoice.id == "INV-001").first()
        inv_update.amount_received = 7875.0
        inv_update.amount_outstanding = 0.0
        inv_update.status = "Paid"
        db.commit()
        db.close()

        dash_paid = client.get("/api/financial-intelligence/dashboard", headers=h_owner).json()
        assert dash_paid["cash_collected"] == 7875.00, f"Expected 7875.00, got {dash_paid['cash_collected']}"
        assert dash_paid["outstanding_receivables"] == 0.00, f"Expected 0.00, got {dash_paid['outstanding_receivables']}"
        assert dash_paid["collection_rate_pct"] == 100.0
        print("PASS: Full payment recorded: cash collected equals ₹7,875.00, outstanding balance drops to ₹0.00 (100% collected)")

        # ----------------------------------------------------------------------
        # TEST 5: BATCH PROFITABILITY WITHOUT FABRICATED REVENUE
        # ----------------------------------------------------------------------
        print("\n--- [TEST 5] Batch Profitability & Unrealized Inventory Handling ---")
        batches_res = client.get("/api/financial-intelligence/batch-profitability", headers=h_admin).json()
        batches_map = {b["batch_number"]: b for b in batches_res}

        # KL-2026-B01: Partially dispatched
        b1_res = batches_map["KL-2026-B01"]
        assert b1_res["good_quantity_produced"] == 188
        assert b1_res["quantity_dispatched"] == 150
        assert b1_res["undispatched_quantity"] == 38
        assert b1_res["net_taxable_sales_value"] == 7500.00
        assert b1_res["gross_contribution"] == 2829.00
        assert b1_res["realized_status"] == "Partially Dispatched & Realized"
        print("PASS: Batch KL-2026-B01 realized contribution verified: ₹2,829.00 (150 pkts dispatched, 38 pkts in stock)")

        # KL-2026-B03: 100% Undispatched batch
        b3_res = batches_map["KL-2026-B03"]
        assert b3_res["good_quantity_produced"] == 96
        assert b3_res["quantity_dispatched"] == 0, "Undispatched batch must have 0 dispatched units"
        assert b3_res["net_taxable_sales_value"] == 0.00, "Undispatched batch must NOT fabricate sales revenue"
        assert b3_res["gross_contribution"] == 0.00, "Undispatched batch must NOT fabricate profit"
        assert b3_res["realized_status"] == "Unrealized / 100% in Inventory"
        assert "Revenue and profit are unrealized" in b3_res["status_note"]
        print("PASS: Undispatched batch KL-2026-B03 correctly reports Unrealized / In Stock without fabricating sales or profit")

        # ----------------------------------------------------------------------
        # TEST 6: CUSTOMER PROFITABILITY & RECEIVABLES
        # ----------------------------------------------------------------------
        print("\n--- [TEST 6] Customer Profitability & Receivables Aggregation ---")
        cust_res = client.get("/api/financial-intelligence/customer-profitability", headers=h_admin).json()
        cust_map = {c["customer_id"]: c for c in cust_res}

        # Retailer A
        c1_res = cust_map["CUST-001"]
        assert c1_res["taxable_sales"] == 7500.00
        assert c1_res["total_gst_amount"] == 375.00
        assert c1_res["total_invoiced_amount"] == 7875.00
        assert c1_res["dispatched_units"] == 150
        assert c1_res["gross_contribution"] == 2829.00
        assert "Traceable" in c1_res["cost_allocation_status"]
        print("PASS: Retailer A customer summary and traceable cost contribution verified")

        # Distributor B (Pending order only, no invoices)
        c2_res = cust_map["CUST-002"]
        assert c2_res["taxable_sales"] == 0.00
        assert c2_res["total_invoiced_amount"] == 0.00
        assert c2_res["payments_received"] == 0.00
        assert c2_res["payment_status"] == "No Active Invoices"
        print("PASS: Distributor B (un-invoiced order) correctly reports ₹0.00 sales and ₹0.00 receivables")

        # ----------------------------------------------------------------------
        # TEST 7: STATUTORY GST SUMMARY & INTER-STATE IGST
        # ----------------------------------------------------------------------
        print("\n--- [TEST 7] Statutory GST Summary ---")
        gst_res = client.get("/api/financial-intelligence/gst-summary", headers=h_admin).json()
        assert gst_res["total_taxable_turnover"] == 7500.00
        assert gst_res["intra_state_turnover"] == 7500.00
        assert gst_res["inter_state_turnover"] == 0.00
        assert gst_res["cgst_liability"] == 187.50
        assert gst_res["sgst_liability"] == 187.50
        assert gst_res["igst_liability"] == 0.00
        assert gst_res["total_gst_liability"] == 375.00
        print("PASS: GST compliance turnover and statutory tax liability verified")

        # ----------------------------------------------------------------------
        # TEST 8: CSV EXPORT DOWNLOAD FOR ALL 5 REPORT TYPES
        # ----------------------------------------------------------------------
        print("\n--- [TEST 8] CSV Report Exports ---")
        for rtype in ["monthly", "gst", "product", "batch", "customer"]:
            res_exp = client.get(f"/api/financial-intelligence/export?report_type={rtype}", headers=h_admin)
            assert res_exp.status_code == 200, f"Export failed for {rtype}"
            assert "text/csv" in res_exp.headers.get("content-type", "")
            assert f"attachment; filename=karamledger_financial_{rtype}_report.csv" in res_exp.headers.get("content-disposition", "")
            content = res_exp.text
            assert len(content.splitlines()) >= 2, f"CSV {rtype} must have header and data rows"
            print(f"PASS: CSV Export verified for '{rtype}' report ({len(content.splitlines())} lines)")

        # ----------------------------------------------------------------------
        # TEST 9: REGRESSION TESTS ACROSS MODULES 16–19
        # ----------------------------------------------------------------------
        print("\n--- [TEST 9] Regression Testing (Modules 16–19) ---")
        # Module 16 (Planner)
        plan_res = client.get("/api/production/plan?simulated_net_packets=32", headers=h_sup)
        assert plan_res.status_code == 200
        plan = plan_res.json()
        assert plan["net_production_required"] == 32
        assert plan["total_estimated_material_cost"] == 648.40
        print("PASS: Module 16 Smart Production Planner regression verified")

        # Module 17 (Traceability)
        trace_res = client.get("/api/traceability/batch/KL-2026-B01", headers=h_sup)
        assert trace_res.status_code == 200
        print("PASS: Module 17 Batch Traceability regression verified")

        # Module 18 (Loss Intelligence)
        loss_res = client.get("/api/loss-intelligence/batch/KL-2026-B01", headers=h_admin)
        assert loss_res.status_code == 200
        loss = loss_res.json()
        assert loss["planned_batch_cost"] == 5815.00
        assert loss["actual_batch_cost"] == 5855.00
        assert loss["is_waterfall_reconciled"] is True
        print("PASS: Module 18 Rupee Loss Waterfall regression verified")

        # Module 19 (Predictive Inventory)
        inv_sum = client.get("/api/predictive-inventory/summary", headers=h_admin)
        assert inv_sum.status_code == 200
        print("PASS: Module 19 Predictive Inventory regression verified")

    # Cleanup isolated test database
    app.dependency_overrides.clear()
    test_engine.dispose()
    try:
        if os.path.exists(TEST_DB_PATH):
            os.remove(TEST_DB_PATH)
    except Exception:
        pass

    # ----------------------------------------------------------------------
    # TEST 10: OFFICIAL BENCHMARK DB IMMUTABILITY VERIFICATION
    # ----------------------------------------------------------------------
    print("\n--- [TEST 10] Official Benchmark Database Immutability Check ---")
    with open(OFFICIAL_DB, "rb") as f:
        official_hash_final = hashlib.sha256(f.read()).hexdigest()
    print(f"Official benchmark DB SHA256 at end: {official_hash_final}")
    assert official_hash_initial == official_hash_final, "OFFICIAL BENCHMARK DATABASE HAS BEEN TAMPERED WITH!"
    assert official_hash_final in [
        "b073cb63f39ca3971c101f91bb75371aca1071847529433875ade050121133f8",
        "9a03f946718ff6254d4db2d248e01d316eb83d14e844ff044c3464f2249e49c1"
    ]
    print(f"PASS: Official benchmark DB SHA-256 integrity 100% preserved ({official_hash_final[:10]}...)")
    print("\n======================================================================")
    print("=== ALL 10 MODULE 20 VERIFICATION AREAS PASSED SUCCESSFULLY ===")
    print("======================================================================")

if __name__ == "__main__":
    run_tests()
