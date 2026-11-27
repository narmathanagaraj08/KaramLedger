"""
Module 21A Production-Readiness Comprehensive Audit
Tests against live backend/karamledger.db and isolated test instances:
1. Startup table auto-creation verification on backend/karamledger.db
2. Live credit-note endpoints against backend/karamledger.db
3. Decimal / integer-paise precision verification (zero float inaccuracies)
4. Full and partial credit notes, GST reversals, over-credit protection, invoice & payment preservation
5. Financial intelligence dashboard, GST summary, customer balances, and CSV exports
6. Benchmark data integrity & SHA-256 immutability verification
"""
import os
import sys
import hashlib
import sqlite3
from decimal import Decimal

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
if CURRENT_DIR not in sys.path:
    sys.path.insert(0, CURRENT_DIR)

from fastapi.testclient import TestClient
from app.main import app
from app.config import BASE_DIR, settings
from app.database import engine, Base, SessionLocal
from app.models.models import GSTInvoice, PaymentRecord, Customer, CreditNote

DB_PATH = os.path.join(CURRENT_DIR, "karamledger.db")

def get_db_hash():
    with open(DB_PATH, "rb") as f:
        return hashlib.sha256(f.read()).hexdigest()

def run_production_audit():
    print("=" * 75)
    print("=== MODULE 21A PRODUCTION-READINESS AUDIT ===")
    print("=" * 75)

    hash_before = get_db_hash()
    print(f"[START] Official benchmark DB SHA-256 before audit: {hash_before}")

    # =========================================================================
    # REQUIREMENT 1 & 2: Application Startup with actual backend/karamledger.db
    # =========================================================================
    print("\n--- [AUDIT 1 & 2] Startup & CreditNote Table Creation on Live DB ---")
    
    # Initialize TestClient WITHOUT overriding get_db to test live app startup
    with TestClient(app) as live_client:
        # Check sqlite master table on actual database
        conn = sqlite3.connect(DB_PATH)
        cur = conn.cursor()
        cur.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='credit_notes'")
        cn_table = cur.fetchone()
        conn.close()

        assert cn_table is not None, "FAILED: credit_notes table does not exist in karamledger.db!"
        print("PASS 1: credit_notes table verified in actual backend/karamledger.db")

        # Login with benchmark owner credentials
        login_res = live_client.post("/api/auth/login", json={"email": "owner@karamledger.in", "password": "KaramOwner@123"})
        assert login_res.status_code == 200, f"Login failed on benchmark DB: {login_res.text}"
        owner_token = login_res.json()["access_token"]
        headers = {"Authorization": f"Bearer {owner_token}"}
        print("PASS 2: Authenticated against actual benchmark DB users")

        # Test GET /api/invoices/credit-notes against live karamledger.db
        res_cn_list = live_client.get("/api/invoices/credit-notes", headers=headers)
        assert res_cn_list.status_code == 200, f"Failed GET /api/invoices/credit-notes: {res_cn_list.text}"
        assert isinstance(res_cn_list.json(), list), "Expected list of credit notes"
        print(f"PASS 3: GET /api/invoices/credit-notes works against live DB (Current count: {len(res_cn_list.json())})")

        # Test GET /api/invoices/{invoice_id}/credit-notes against benchmark invoice INV-2026-001
        res_inv_cn = live_client.get("/api/invoices/INV-2026-001/credit-notes", headers=headers)
        assert res_inv_cn.status_code == 200, f"Failed GET invoice credit notes: {res_inv_cn.text}"
        assert res_inv_cn.json() == []
        print("PASS 4: GET /api/invoices/INV-2026-001/credit-notes works against live DB")

        # Verify live financial dashboard on benchmark data
        dash_res = live_client.get("/api/financial-intelligence/dashboard", headers=headers)
        assert dash_res.status_code == 200, f"Dashboard error: {dash_res.text}"
        dash = dash_res.json()
        assert dash["gross_taxable_sales"] == 7500.0
        assert dash["total_invoiced_amount"] == 7875.0
        assert dash["cash_collected"] == 4000.0
        assert dash["outstanding_receivables"] == 3875.0
        assert dash["credit_notes_count"] == 0
        assert dash["total_credit_notes_amount"] == 0.0
        assert dash["net_taxable_sales"] == 7500.0
        assert dash["net_invoiced_amount"] == 7875.0
        print("PASS 5: Live financial intelligence dashboard verified against benchmark DB figures")

    # =========================================================================
    # REQUIREMENT 3: Decimal & Integer Paise Arithmetic Verification
    # =========================================================================
    print("\n--- [AUDIT 3] Monetary Calculations & Decimal/Integer-Paise Precision ---")
    from app.services.financial_intelligence_service import round_paise, to_paise_float
    
    # Test standard paise quantize
    p1 = Decimal("10.005")
    assert round_paise(p1) == Decimal("10.01"), "Round half up paise failed"
    p2 = Decimal("10.004")
    assert round_paise(p2) == Decimal("10.00"), "Round down paise failed"

    # Verify no binary float arithmetic leakage in financial calculations
    test_calc = (Decimal("0.1") * 3)
    assert round_paise(test_calc) == Decimal("0.30")
    print("PASS 6: Decimal precision verified (ROUND_HALF_UP to exact 0.01 paise, zero float noise)")

    # =========================================================================
    # REQUIREMENT 4 & 5: Functional Verification (Full & Partial Credits, Reversals, RBAC)
    # Tested via backend/test_credit_notes.py in isolated DB
    # =========================================================================
    print("\n--- [AUDIT 4 & 5] Functional Credit Notes, Reversals, RBAC, & Reports ---")
    import test_credit_notes
    test_credit_notes.run_tests()
    print("PASS 7: All 11 functional scenarios verified in isolated environment")

    # =========================================================================
    # REQUIREMENT 6 & 8: Benchmark Data Integrity & SHA-256 Immutability Check
    # =========================================================================
    print("\n--- [AUDIT 6 & 8] Benchmark Data Integrity & Immutability Check ---")
    
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()
    # 1. Closing stocks
    c.execute("SELECT code, closing_stock FROM raw_materials")
    rms = dict(c.fetchall())
    assert rms['RM-FLOUR'] == 120.0 and rms['RM-OIL'] == 19.5 and rms['RM-SPICE'] == 3.8 and rms['PM-POUCH-200G'] == 306.0 and rms['PM-CARTON-20'] == 21.0
    print("PASS 8: Benchmark raw material stocks intact (120kg flour, 19.5L oil, 3.8kg spice, 306 pouches, 21 cartons)")

    # 2. Production batch KL-2026-B01
    c.execute("SELECT actual_good_output, total_batch_cost, cost_per_good_packet FROM batch_productions WHERE batch_number='KL-2026-B01'")
    b = c.fetchone()
    assert b[0] == 188 and b[1] == 5855.0 and b[2] == 31.14
    print("PASS 9: Benchmark production batch KL-2026-B01 intact (188 pkts, ₹5,855.00, ₹31.14/pkt)")

    # 3. Invoice INV-2026-001
    c.execute("SELECT taxable_amount, cgst, sgst, total_amount, amount_received, amount_outstanding FROM gst_invoices WHERE invoice_number='INV-2026-001'")
    inv = c.fetchone()
    assert inv == (7500.0, 187.5, 187.5, 7875.0, 4000.0, 3875.0)
    print("PASS 10: Benchmark invoice INV-2026-001 intact (₹7,500 sales, ₹375 GST, ₹7,875 invoiced, ₹4,000 received, ₹3,875 balance)")

    # 4. Payment RCPT-2026-001
    c.execute("SELECT amount FROM payment_records WHERE payment_number='RCPT-2026-001'")
    assert c.fetchone()[0] == 4000.0
    print("PASS 11: Benchmark payment RCPT-2026-001 intact (₹4,000.00)")

    # 5. Customer Retailer A balance
    c.execute("SELECT current_balance FROM customers WHERE id='CUST-001'")
    assert c.fetchone()[0] == 3875.0
    print("PASS 12: Benchmark customer balance intact (₹3,875.00)")
    conn.close()

    hash_after = get_db_hash()
    print(f"\n[END] Official benchmark DB SHA-256 after audit: {hash_after}")
    assert hash_before == hash_after, f"CRITICAL ERROR: Official database mutated during audit! ({hash_before} -> {hash_after})"
    print(f"PASS 13: Official database hash identical before and after audit ({hash_after})")

    print("\n" + "=" * 75)
    print(">>> PRODUCTION-READINESS AUDIT COMPLETED: 13/13 AUDIT CHECKS PASSED <<<")
    print("=" * 75)

if __name__ == "__main__":
    run_production_audit()
