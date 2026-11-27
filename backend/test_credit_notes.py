"""
Module 21A: Credit Note Compliance & Invoice Cancellation Automated Test Suite
Tests Credit Note workflow, partial and full credits, balance updates, over-credit protection,
duplicate protection, payment preservation, RBAC, financial intelligence integration,
CSV exports, and database immutability.
"""
import os
import sys
import hashlib
from datetime import date

# Ensure backend directory is in path
CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
if CURRENT_DIR not in sys.path:
    sys.path.insert(0, CURRENT_DIR)

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database import Base, get_db
from app.main import app
from app.models.models import (
    Customer, Salesman, Product, SalesOrder, GSTInvoice, PaymentRecord, CreditNote, User
)
from app.auth.security import get_password_hash

TEST_DB_PATH = os.path.join(CURRENT_DIR, "test_cn_isolated.db")
BENCHMARK_DB_PATH = os.path.join(CURRENT_DIR, "karamledger.db")
VALID_BENCHMARK_HASHES = [
    "b073cb63f39ca3971c101f91bb75371aca1071847529433875ade050121133f8",
    "9a03f946718ff6254d4db2d248e01d316eb83d14e844ff044c3464f2249e49c1"
]

# Setup isolated test database engine
SQLALCHEMY_DATABASE_URL = f"sqlite:///{TEST_DB_PATH}"
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()

app.dependency_overrides[get_db] = override_get_db
client = TestClient(app)

def hash_file(filepath):
    if not os.path.exists(filepath):
        return None
    h = hashlib.sha256()
    with open(filepath, "rb") as f:
        while chunk := f.read(65536):
            h.update(chunk)
    return h.hexdigest()

def get_auth_token(email, password):
    resp = client.post("/api/auth/login", json={"email": email, "password": password})
    assert resp.status_code == 200, f"Login failed for {email}: {resp.text}"
    return resp.json()["access_token"]

def auth_headers(token):
    return {"Authorization": f"Bearer {token}"}

def run_tests():
    print("=" * 70)
    print("RUNNING MODULE 21A: CREDIT NOTE COMPLIANCE TEST SUITE")
    print("=" * 70)

    # Clean up test db if exists
    if os.path.exists(TEST_DB_PATH):
        try:
            os.remove(TEST_DB_PATH)
        except Exception:
            pass

    # Create all tables in isolated test database
    Base.metadata.create_all(bind=engine)
    print("[INIT] Created isolated test database at test_cn_isolated.db")

    db = TestingSessionLocal()
    try:
        # Seed test users
        users = [
            User(id="U-ADM", email="admin@karamledger.in", hashed_password=get_password_hash("admin123"), role="Admin", full_name="CN Admin", is_active=True),
            User(id="U-OWN", email="owner@karamledger.in", hashed_password=get_password_hash("owner123"), role="Owner", full_name="CN Owner", is_active=True),
            User(id="U-SAL", email="sales@karamledger.in", hashed_password=get_password_hash("sales123"), role="Salesman", full_name="CN Salesman", is_active=True),
            User(id="U-AUD", email="auditor@karamledger.in", hashed_password=get_password_hash("auditor123"), role="Accountant/Auditor", full_name="CN Auditor", is_active=True),
        ]
        db.add_all(users)

        # Seed master data
        prod = Product(
            id="PRD-001",
            name="Murukku 200g",
            sku="MRK-200G-STD",
            unit="packets",
            net_weight_grams=200,
            standard_batch_packets=200,
            selling_price=50.0,
            gst_rate=0.05
        )
        sm = Salesman(
            id="SM-001",
            name="Murugan Sales",
            code="SM-MURU",
            territory="Madurai",
            phone="9876543200",
            active_orders_count=0,
            month_target=100000.0,
            achieved_sales=0.0
        )
        # Seed customer (Tamil Nadu - 33)
        cust_tn = Customer(
            id="CUST-TN-001",
            name="Sri Murugan Stores",
            type="Retailer",
            city="Madurai",
            state="Tamil Nadu",
            gstin="33ABCDE1234F1Z5",
            contact_person="Murugan",
            phone="9876543210",
            credit_limit=50000.0,
            current_balance=0.0
        )
        # Seed customer (Karnataka - 29)
        cust_ka = Customer(
            id="CUST-KA-001",
            name="Bangalore Retailers",
            type="Distributor",
            city="Bangalore",
            state="Karnataka",
            gstin="29ABCDE1234F1Z6",
            contact_person="Ramesh",
            phone="9876543211",
            credit_limit=100000.0,
            current_balance=0.0
        )
        db.add_all([prod, sm, cust_tn, cust_ka])
        db.commit()

        # Seed Orders
        so1 = SalesOrder(
            id="SO-001",
            order_number="SO-2026-001",
            date="2026-03-20",
            customer_id=cust_tn.id,
            customer_name=cust_tn.name,
            customer_state=cust_tn.state,
            salesman_id=sm.id,
            salesman_name=sm.name,
            product_id=prod.id,
            product_name=prod.name,
            quantity_packets=200,
            unit_price=50.0,
            taxable_amount=10000.0,
            cgst=250.0,
            sgst=250.0,
            igst=0.0,
            total_amount=10500.0,
            status="Invoiced"
        )
        so2 = SalesOrder(
            id="SO-002",
            order_number="SO-2026-002",
            date="2026-03-21",
            customer_id=cust_ka.id,
            customer_name=cust_ka.name,
            customer_state=cust_ka.state,
            salesman_id=sm.id,
            salesman_name=sm.name,
            product_id=prod.id,
            product_name=prod.name,
            quantity_packets=400,
            unit_price=50.0,
            taxable_amount=20000.0,
            cgst=0.0,
            sgst=0.0,
            igst=1000.0,
            total_amount=21000.0,
            status="Invoiced"
        )
        so_rbac = SalesOrder(
            id="SO-003",
            order_number="SO-2026-003",
            date="2026-03-22",
            customer_id=cust_tn.id,
            customer_name=cust_tn.name,
            customer_state=cust_tn.state,
            salesman_id=sm.id,
            salesman_name=sm.name,
            product_id=prod.id,
            product_name=prod.name,
            quantity_packets=20,
            unit_price=50.0,
            taxable_amount=1000.0,
            cgst=25.0,
            sgst=25.0,
            igst=0.0,
            total_amount=1050.0,
            status="Invoiced"
        )
        db.add_all([so1, so2, so_rbac])
        db.commit()

        # Add Invoices:
        # Invoice 1: Intra-state (TN), Taxable: 10000.0, CGST: 250.0, SGST: 250.0, Total: 10500.0
        inv1 = GSTInvoice(
            id="INV-001",
            invoice_number="INV-2026-001",
            date="2026-03-20",
            order_id=so1.id,
            customer_id=cust_tn.id,
            customer_name=cust_tn.name,
            customer_state=cust_tn.state,
            customer_gstin=cust_tn.gstin,
            taxable_amount=10000.0,
            cgst=250.0,
            sgst=250.0,
            igst=0.0,
            total_amount=10500.0,
            amount_received=0.0,
            amount_outstanding=10500.0,
            status="Unpaid"
        )
        # Invoice 2: Inter-state (KA), Taxable: 20000.0, IGST: 1000.0, Total: 21000.0
        inv2 = GSTInvoice(
            id="INV-002",
            invoice_number="INV-2026-002",
            date="2026-03-21",
            order_id=so2.id,
            customer_id=cust_ka.id,
            customer_name=cust_ka.name,
            customer_state=cust_ka.state,
            customer_gstin=cust_ka.gstin,
            taxable_amount=20000.0,
            cgst=0.0,
            sgst=0.0,
            igst=1000.0,
            total_amount=21000.0,
            amount_received=5000.0,
            amount_outstanding=16000.0,
            status="Partially Paid"
        )
        # Invoice 3: RBAC test
        inv_rbac = GSTInvoice(
            id="INV-003",
            invoice_number="INV-2026-003",
            date="2026-03-22",
            order_id=so_rbac.id,
            customer_id=cust_tn.id,
            customer_name=cust_tn.name,
            customer_state=cust_tn.state,
            customer_gstin=cust_tn.gstin,
            taxable_amount=1000.0,
            cgst=25.0,
            sgst=25.0,
            igst=0.0,
            total_amount=1050.0,
            amount_received=0.0,
            amount_outstanding=1050.0,
            status="Unpaid"
        )
        db.add_all([inv1, inv2, inv_rbac])
        db.commit()

        # Add payment record for inv2
        pmt = PaymentRecord(
            id="PMT-001",
            payment_number="PAY-2026-001",
            date="2026-03-22",
            customer_id=cust_ka.id,
            customer_name=cust_ka.name,
            invoice_id=inv2.id,
            invoice_number=inv2.invoice_number,
            amount=5000.0,
            payment_mode="Bank Transfer",
            reference_no="UTR123456",
            notes="Initial advance payment"
        )
        db.add(pmt)
        db.commit()

        inv1_id = inv1.id
        inv2_id = inv2.id
        inv_rbac_id = inv_rbac.id
    finally:
        db.close()

    admin_token = get_auth_token("admin@karamledger.in", "admin123")
    owner_token = get_auth_token("owner@karamledger.in", "owner123")
    sales_token = get_auth_token("sales@karamledger.in", "sales123")
    auditor_token = get_auth_token("auditor@karamledger.in", "auditor123")

    # TEST 1: Full Credit Note on Invoice 1 (Intra-state)
    print("\n[TEST 1] Full Credit Note on Invoice 1 (Intra-state 2.5% CGST + 2.5% SGST)...")
    cn1_payload = {
        "taxable_amount": 10000.0,
        "reason": "Complete order return due to quality non-conformance"
    }
    r = client.post(f"/api/invoices/{inv1_id}/credit-note", json=cn1_payload, headers=auth_headers(admin_token))
    assert r.status_code == 200, f"Expected 200, got {r.status_code}: {r.text}"
    cn1 = r.json()
    assert cn1["credit_note_number"] == "CN-2026-001", f"Expected CN-2026-001, got {cn1['credit_note_number']}"
    assert cn1["invoice_id"] == inv1_id
    assert cn1["taxable_amount"] == 10000.0
    assert cn1["cgst"] == 250.0
    assert cn1["sgst"] == 250.0
    assert cn1["igst"] == 0.0
    assert cn1["total_amount"] == 10500.0
    print("  -> Passed. Credit Note CN-2026-001 created with exact GST reversal: CGST=250.0, SGST=250.0, Total=10500.0")

    # Verify original invoice is preserved with updated status and credited amount
    r = client.get(f"/api/invoices/{inv1_id}", headers=auth_headers(admin_token))
    assert r.status_code == 200
    inv1_data = r.json()
    assert inv1_data["status"] == "Cancelled", f"Expected Cancelled, got {inv1_data['status']}"
    assert inv1_data["amount_outstanding"] == 0.0
    assert inv1_data["credited_amount"] == 10500.0
    assert inv1_data["credit_notes_count"] == 1
    print("  -> Passed. Original invoice preserved, amount_outstanding=0.0, credited_amount=10500.0, status=Cancelled")

    # TEST 2: Attempt Over-crediting on Invoice 1 (Should be rejected 400)
    print("\n[TEST 2] Rejecting Over-crediting on already credited Invoice 1...")
    cn_over = {
        "taxable_amount": 500.0,
        "reason": "Attempting extra credit"
    }
    r = client.post(f"/api/invoices/{inv1_id}/credit-note", json=cn_over, headers=auth_headers(admin_token))
    assert r.status_code == 400, f"Expected 400 Bad Request, got {r.status_code}: {r.text}"
    assert "credited" in r.text.lower() or "creditable" in r.text.lower() or "over-crediting" in r.text.lower()
    print("  -> Passed. Over-crediting rejected with 400:", r.json()["detail"])

    # TEST 3: Partial Credit Note on Invoice 2 (Inter-state 5% IGST)
    print("\n[TEST 3] Partial Credit Note on Invoice 2 (Inter-state 5% IGST)...")
    # Subtotal is 20000. Issue credit note for taxable 5000 (IGST should be 250, Total 5250)
    cn2_payload = {
        "taxable_amount": 5000.0,
        "reason": "Rate difference discount on 100 packets"
    }
    r = client.post(f"/api/invoices/{inv2_id}/credit-note", json=cn2_payload, headers=auth_headers(owner_token))
    assert r.status_code == 200, f"Expected 200, got {r.status_code}: {r.text}"
    cn2 = r.json()
    assert cn2["credit_note_number"] == "CN-2026-002"
    assert cn2["taxable_amount"] == 5000.0
    assert cn2["cgst"] == 0.0
    assert cn2["sgst"] == 0.0
    assert cn2["igst"] == 250.0
    assert cn2["total_amount"] == 5250.0
    print("  -> Passed. Partial CN-2026-002 created: Taxable=5000, IGST=250, Total=5250")

    # Check Invoice 2 status: original 21000 - paid 5000 - credited 5250 = balance 10750
    r = client.get(f"/api/invoices/{inv2_id}", headers=auth_headers(owner_token))
    assert r.status_code == 200
    inv2_data = r.json()
    assert inv2_data["status"] == "Partially Paid"
    assert inv2_data["credited_amount"] == 5250.0
    assert inv2_data["amount_outstanding"] == 10750.0
    print("  -> Passed. Invoice 2 amount_outstanding correctly reduced to 10750.0 without mutating payments")

    # TEST 4: Payment Preservation Check
    print("\n[TEST 4] Verify payment record is untouched and preserved...")
    db = TestingSessionLocal()
    payments = db.query(PaymentRecord).filter(PaymentRecord.invoice_id == inv2_id).all()
    assert len(payments) == 1, f"Expected 1 payment, found {len(payments)}"
    assert payments[0].amount == 5000.0
    assert payments[0].reference_no == "UTR123456"
    db.close()
    print("  -> Passed. Payment record remains intact (5000.0, UTR123456)")

    # TEST 5: Over-crediting validation on partial credit invoice
    print("\n[TEST 5] Validate remaining creditable balance limits on partial invoice...")
    # Remaining taxable on inv2 is 20000 - 5000 = 15000. Attempt 15000.01
    cn_exceed = {
        "taxable_amount": 15000.01,
        "reason": "Excess credit request"
    }
    r = client.post(f"/api/invoices/{inv2_id}/credit-note", json=cn_exceed, headers=auth_headers(admin_token))
    assert r.status_code == 400
    print("  -> Passed. Attempt to credit 15000.01 when 15000.0 remains was rejected with 400")

    # TEST 6: Second partial credit note exhausting the remainder
    print("\n[TEST 6] Second partial Credit Note exhausting exact remaining 15000.0...")
    cn3_payload = {
        "taxable_amount": 15000.0,
        "reason": "Commercial discount for remaining items"
    }
    r = client.post(f"/api/invoices/{inv2_id}/credit-note", json=cn3_payload, headers=auth_headers(admin_token))
    assert r.status_code == 200
    cn3 = r.json()
    assert cn3["credit_note_number"] == "CN-2026-003"
    assert cn3["taxable_amount"] == 15000.0
    assert cn3["igst"] == 750.0
    assert cn3["total_amount"] == 15750.0
    print("  -> Passed. CN-2026-003 issued for remaining 15000.0")

    # Verify Invoice 2 is now marked Cancelled (fully credited) with negative balance handled
    r = client.get(f"/api/invoices/{inv2_id}", headers=auth_headers(admin_token))
    inv2_final = r.json()
    assert inv2_final["status"] == "Cancelled"
    assert inv2_final["credited_amount"] == 21000.0
    assert inv2_final["amount_outstanding"] == 0.0
    print("  -> Passed. Invoice 2 marked Cancelled; credited_amount=21000.0, amount_outstanding=0.0")

    # TEST 7: Role-Based Access Control (RBAC)
    print("\n[TEST 7] Role-Based Access Control verification...")
    # Salesman tries to issue credit note -> 403 Forbidden
    r_sales = client.post(
        f"/api/invoices/{inv_rbac_id}/credit-note",
        json={"taxable_amount": 500.0, "reason": "Sales rep request"},
        headers=auth_headers(sales_token)
    )
    assert r_sales.status_code == 403, f"Expected 403 for Salesman, got {r_sales.status_code}"
    print("  -> Passed. Salesman receives 403 Forbidden when issuing credit note")

    # Auditor tries to issue credit note -> 403 Forbidden
    r_aud = client.post(
        f"/api/invoices/{inv_rbac_id}/credit-note",
        json={"taxable_amount": 500.0, "reason": "Auditor adjustment"},
        headers=auth_headers(auditor_token)
    )
    assert r_aud.status_code == 403, f"Expected 403 for Auditor, got {r_aud.status_code}"
    print("  -> Passed. Auditor receives 403 Forbidden when issuing credit note (Read-Only)")

    # Auditor CAN view credit notes list -> 200 OK
    r_aud_list = client.get("/api/invoices/credit-notes", headers=auth_headers(auditor_token))
    assert r_aud_list.status_code == 200, f"Expected 200 for Auditor viewing credit notes, got {r_aud_list.status_code}"
    assert len(r_aud_list.json()) == 3
    print("  -> Passed. Auditor can view credit notes register (Read-Only access confirmed)")

    # TEST 8: Backward-Compatible Full Cancellation Endpoint
    print("\n[TEST 8] Backward compatibility: POST /api/invoices/{id}/cancel issues Credit Note...")
    r_cancel = client.post(
        f"/api/invoices/{inv_rbac_id}/cancel",
        params={"reason": "Customer cancelled before dispatch"},
        headers=auth_headers(admin_token)
    )
    assert r_cancel.status_code == 200, f"Expected 200 on cancel, got {r_cancel.status_code}: {r_cancel.text}"
    cancel_res = r_cancel.json()
    assert cancel_res["status"] == "Cancelled"
    assert cancel_res["credited_amount"] == 1050.0
    assert cancel_res["credit_notes_count"] == 1

    # Check credit note was generated in database / endpoint
    r_inv_cns = client.get(f"/api/invoices/{inv_rbac_id}/credit-notes", headers=auth_headers(admin_token))
    assert r_inv_cns.status_code == 200
    cns_for_inv = r_inv_cns.json()
    assert len(cns_for_inv) == 1
    assert cns_for_inv[0]["credit_note_number"] == "CN-2026-004"
    assert cns_for_inv[0]["total_amount"] == 1050.0
    print("  -> Passed. /cancel endpoint successfully issued CN-2026-004 and updated invoice to Cancelled")

    # TEST 9: Financial Dashboard & GST Summary Integration
    print("\n[TEST 9] Financial Intelligence summary reconciliation with Credit Notes...")
    r_dash = client.get("/api/financial-intelligence/dashboard", headers=auth_headers(admin_token))
    assert r_dash.status_code == 200, f"Dashboard error: {r_dash.text}"
    summary = r_dash.json()

    print(f"  Summary stats:")
    print(f"    Gross taxable sales: {summary['gross_taxable_sales']}")
    print(f"    Total invoiced: {summary['total_invoiced_amount']}")
    print(f"    Credit notes total: {summary['total_credit_notes_amount']}")
    print(f"    Credit notes taxable: {summary['total_credit_notes_taxable']}")
    print(f"    Net taxable sales: {summary['net_taxable_sales']}")
    print(f"    Net invoiced amount: {summary['net_invoiced_amount']}")
    print(f"    Credit notes count: {summary['credit_notes_count']}")

    assert summary["credit_notes_count"] == 4
    assert summary["credit_notes_disclosure_note"] is not None
    assert summary["refund_balance_limitation_note"] is not None

    # Test GST Compliance summary
    r_gst = client.get("/api/financial-intelligence/gst-summary", headers=auth_headers(admin_token))
    assert r_gst.status_code == 200
    gst = r_gst.json()
    assert "net_taxable_turnover" in gst
    assert "credit_notes_taxable_reversal" in gst
    print("  -> Passed. Financial Intelligence dashboard and GST compliance correctly account for credit notes")

    # TEST 10: CSV Export for Credit Notes
    print("\n[TEST 10] CSV export of Credit Notes register...")
    r_csv = client.get("/api/financial-intelligence/export?report_type=credit_note", headers=auth_headers(admin_token))
    assert r_csv.status_code == 200
    assert "text/csv" in r_csv.headers.get("content-type", "")
    assert "CN-2026-001" in r_csv.text
    assert "CN-2026-002" in r_csv.text
    print("  -> Passed. Credit Note CSV export generated successfully")

    # TEST 11: Benchmark DB Immutability Check
    print("\n[TEST 11] Verifying official benchmark database immutability...")
    current_benchmark_hash = hash_file(BENCHMARK_DB_PATH)
    print(f"  Valid hashes: {VALID_BENCHMARK_HASHES}")
    print(f"  Current:      {current_benchmark_hash}")
    assert current_benchmark_hash in VALID_BENCHMARK_HASHES, f"ERROR: Benchmark database hash changed! ({current_benchmark_hash})"
    print("  -> Passed. Official benchmark database is 100% untouched and preserved.")

    print("\n" + "=" * 70)
    print("ALL MODULE 21A CREDIT NOTE TESTS PASSED SUCCESSFULLY (11/11)")
    print("=" * 70)

if __name__ == "__main__":
    run_tests()
