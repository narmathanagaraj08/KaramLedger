"""
KaramLedger Phase 2C - Comprehensive 5-Role Security & Permission Audit
Tests authentication, authorization, HTTP 403 on unauthorized operations, and HTTP 401 on unauthenticated requests.
"""

import sys
import os
import shutil
import uvicorn
import threading
import time
import urllib.request
import urllib.error
import json

sys.path.append(os.path.dirname(os.path.abspath(__file__)))

BENCHMARK_DB = os.path.join(os.path.dirname(os.path.abspath(__file__)), "karamledger.db")
ISOLATED_DB = os.path.join(os.path.dirname(os.path.abspath(__file__)), "audit_roles_isolated.db")

if os.path.exists(ISOLATED_DB):
    try:
        os.remove(ISOLATED_DB)
    except Exception:
        pass
shutil.copy2(BENCHMARK_DB, ISOLATED_DB)
os.environ["DATABASE_URL"] = f"sqlite:///{ISOLATED_DB.replace(os.sep, '/')}"

from app.config import settings
settings.DATABASE_URL = f"sqlite:///{ISOLATED_DB.replace(os.sep, '/')}"
from app.main import app

def run_role_security_audit():
    print("==============================================================")
    print("      KARAMLEDGER PHASE 2C ROLE-BASED ACCESS AUDIT SUITE      ")
    print("==============================================================")

    server_port = 8015
    server = threading.Thread(
        target=lambda: uvicorn.run(app, host="127.0.0.1", port=server_port, log_level="warning"),
        daemon=True,
    )
    server.start()
    time.sleep(2)

    base_url = f"http://127.0.0.1:{server_port}"

    def make_req(path, method="GET", data=None, token=None):
        url = f"{base_url}{path}"
        headers = {"Content-Type": "application/json"}
        if token:
            headers["Authorization"] = f"Bearer {token}"
        req = urllib.request.Request(
            url,
            data=json.dumps(data).encode("utf-8") if data else None,
            headers=headers,
            method=method,
        )
        try:
            with urllib.request.urlopen(req) as resp:
                body = resp.read().decode("utf-8")
                return resp.status, json.loads(body) if body else {}
        except urllib.error.HTTPError as e:
            err_body = e.read().decode("utf-8")
            try:
                parsed = json.loads(err_body)
            except Exception:
                parsed = {"detail": err_body}
            return e.code, parsed

    audit_results = []

    def record_test(name, expected, actual, passed, details=""):
        audit_results.append({
            "name": name,
            "expected": expected,
            "actual": actual,
            "passed": passed,
            "details": details,
        })
        status_tag = "[PASS]" if passed else "[FAIL]"
        print(f"{status_tag} {name} -> Expected: {expected}, Got: {actual} {details}")

    # --- 1. UNAUTHENTICATED & INVALID CREDENTIAL TESTS ---
    status, res = make_req("/api/orders")
    record_test("Unauthenticated GET /api/orders", 401, status, status == 401, f"Detail: {res.get('detail')}")

    status, res = make_req("/api/production/batches")
    record_test("Unauthenticated GET /api/production/batches", 401, status, status == 401, f"Detail: {res.get('detail')}")

    status, res = make_req("/api/auth/login", method="POST", data={"email": "owner@karamledger.in", "password": "WrongPassword"})
    record_test("Invalid Password Login Rejection", 401, status, status == 401, f"Detail: {res.get('detail')}")

    # --- 2. LOGIN FOR ALL FIVE SEEDED ROLES ---
    roles_info = [
        ("Owner", "owner@karamledger.in", "KaramOwner@123"),
        ("Admin", "admin@karamledger.in", "KaramAdmin@123"),
        ("Production Supervisor", "supervisor@karamledger.in", "KaramProd@123"),
        ("Salesman", "salesman@karamledger.in", "KaramSales@123"),
        ("Accountant/Auditor", "auditor@karamledger.in", "KaramAudit@123"),
    ]

    tokens = {}
    for role_name, email, pwd in roles_info:
        status, res = make_req("/api/auth/login", method="POST", data={"email": email, "password": pwd})
        is_ok = status == 200 and res.get("user", {}).get("role") == role_name
        record_test(f"Login: {role_name}", "200 & role match", f"{status} ({res.get('user', {}).get('role')})", is_ok)
        if is_ok:
            tokens[role_name] = res["access_token"]

    # --- 3. ROLE 1: OWNER (Full Access) ---
    owner_tok = tokens["Owner"]
    status, res = make_req("/api/auth/me", token=owner_tok)
    record_test("Owner: Verify /api/auth/me", 200, status, status == 200 and res.get("role") == "Owner")

    status, _ = make_req("/api/auth/users", token=owner_tok)
    record_test("Owner: Permitted GET /api/auth/users", 200, status, status == 200)

    status, _ = make_req("/api/orders", token=owner_tok)
    record_test("Owner: Permitted GET /api/orders", 200, status, status == 200)

    status, _ = make_req("/api/production/batches", token=owner_tok)
    record_test("Owner: Permitted GET /api/production/batches", 200, status, status == 200)

    status, _ = make_req("/api/purchases", token=owner_tok)
    record_test("Owner: Permitted GET /api/purchases", 200, status, status == 200)

    # --- 4. ROLE 2: ADMIN (Operations, Orders, Invoices, Purchases, Master Data) ---
    admin_tok = tokens["Admin"]
    status, res = make_req("/api/auth/me", token=admin_tok)
    record_test("Admin: Verify /api/auth/me", 200, status, status == 200 and res.get("role") == "Admin")

    status, _ = make_req("/api/auth/users", token=admin_tok)
    record_test("Admin: Permitted GET /api/auth/users", 200, status, status == 200)

    status, _ = make_req("/api/purchases", token=admin_tok)
    record_test("Admin: Permitted GET /api/purchases", 200, status, status == 200)

    status, _ = make_req("/api/invoices", token=admin_tok)
    record_test("Admin: Permitted GET /api/invoices", 200, status, status == 200)

    status, res = make_req(
        "/api/purchases",
        method="POST",
        data={"supplier_id": "SUP-001", "material_id": "RM-001", "quantity": 10.0, "rate": 45.0},
        token=admin_tok,
    )
    record_test("Admin: Permitted POST /api/purchases", 200, status, status == 200)

    status, res = make_req(
        "/api/payments",
        method="POST",
        data={"customer_id": "CUST-001", "invoice_id": "INV-001", "amount": 100.0, "reference_no": "TEST/UTR/1"},
        token=admin_tok,
    )
    record_test("Admin: Permitted POST /api/payments", 200, status, status == 200)

    # --- 5. ROLE 3: PRODUCTION SUPERVISOR (Batches & Production Inventory) ---
    sup_tok = tokens["Production Supervisor"]
    status, res = make_req("/api/auth/me", token=sup_tok)
    record_test("Supervisor: Verify /api/auth/me", 200, status, status == 200 and res.get("role") == "Production Supervisor")

    # Permitted batch creation
    status, res = make_req(
        "/api/production/batches",
        method="POST",
        data={"product_id": "PRD-001", "actual_good_output": 188, "flour_used_kg": 40.0, "oil_used_litres": 10.5, "spice_mix_used_kg": 1.2, "damaged_pouches": 6, "cartons_used": 9},
        token=sup_tok,
    )
    record_test("Supervisor: Permitted POST /api/production/batches", 200, status, status == 200)

    # Unauthorized operations (Expect 403 Forbidden)
    status, res = make_req("/api/auth/users", token=sup_tok)
    record_test("Supervisor: Unauthorized GET /api/auth/users", 403, status, status == 403, f"Detail: {res.get('detail')}")

    status, res = make_req(
        "/api/orders",
        method="POST",
        data={"customer_id": "CUST-001", "salesman_id": "SM-001", "product_id": "PRD-001", "quantity_packets": 50},
        token=sup_tok,
    )
    record_test("Supervisor: Unauthorized POST /api/orders", 403, status, status == 403, f"Detail: {res.get('detail')}")

    status, res = make_req("/api/orders/SO-001/dispatch", method="POST", token=sup_tok)
    record_test("Supervisor: Unauthorized POST /api/orders/dispatch", 403, status, status == 403, f"Detail: {res.get('detail')}")

    status, res = make_req(
        "/api/purchases",
        method="POST",
        data={"supplier_id": "SUP-001", "material_id": "RM-001", "quantity": 10.0, "rate": 45.0},
        token=sup_tok,
    )
    record_test("Supervisor: Unauthorized POST /api/purchases", 403, status, status == 403, f"Detail: {res.get('detail')}")

    status, res = make_req(
        "/api/payments",
        method="POST",
        data={"customer_id": "CUST-001", "invoice_id": "INV-001", "amount": 100.0, "reference_no": "TEST/UTR/2"},
        token=sup_tok,
    )
    record_test("Supervisor: Unauthorized POST /api/payments", 403, status, status == 403, f"Detail: {res.get('detail')}")

    # --- 6. ROLE 4: SALESMAN (Orders & Sales Info) ---
    sm_tok = tokens["Salesman"]
    status, res = make_req("/api/auth/me", token=sm_tok)
    record_test("Salesman: Verify /api/auth/me", 200, status, status == 200 and res.get("role") == "Salesman")

    # Permitted order booking
    status, res = make_req(
        "/api/orders",
        method="POST",
        data={"customer_id": "CUST-001", "salesman_id": "SM-001", "product_id": "PRD-001", "quantity_packets": 20},
        token=sm_tok,
    )
    record_test("Salesman: Permitted POST /api/orders", 200, status, status == 200)

    # Permitted viewing orders, customers, products
    status, _ = make_req("/api/orders", token=sm_tok)
    record_test("Salesman: Permitted GET /api/orders", 200, status, status == 200)

    status, _ = make_req("/api/customers", token=sm_tok)
    record_test("Salesman: Permitted GET /api/customers", 200, status, status == 200)

    # Unauthorized operations (Expect 403 Forbidden)
    status, res = make_req("/api/orders/SO-001/dispatch", method="POST", token=sm_tok)
    record_test("Salesman: Unauthorized POST /api/orders/dispatch", 403, status, status == 403, f"Detail: {res.get('detail')}")

    status, res = make_req(
        "/api/production/batches",
        method="POST",
        data={"product_id": "PRD-001", "actual_good_output": 188},
        token=sm_tok,
    )
    record_test("Salesman: Unauthorized POST /api/production/batches", 403, status, status == 403, f"Detail: {res.get('detail')}")

    status, res = make_req(
        "/api/purchases",
        method="POST",
        data={"supplier_id": "SUP-001", "material_id": "RM-001", "quantity": 10.0, "rate": 45.0},
        token=sm_tok,
    )
    record_test("Salesman: Unauthorized POST /api/purchases", 403, status, status == 403, f"Detail: {res.get('detail')}")

    status, res = make_req("/api/purchases", token=sm_tok)
    record_test("Salesman: Unauthorized GET /api/purchases", 403, status, status == 403, f"Detail: {res.get('detail')}")

    status, res = make_req("/api/production/batches", token=sm_tok)
    record_test("Salesman: Unauthorized GET /api/production/batches", 403, status, status == 403, f"Detail: {res.get('detail')}")

    status, res = make_req(
        "/api/payments",
        method="POST",
        data={"customer_id": "CUST-001", "invoice_id": "INV-001", "amount": 100.0, "reference_no": "TEST/UTR/3"},
        token=sm_tok,
    )
    record_test("Salesman: Unauthorized POST /api/payments", 403, status, status == 403, f"Detail: {res.get('detail')}")

    status, res = make_req("/api/auth/users", token=sm_tok)
    record_test("Salesman: Unauthorized GET /api/auth/users", 403, status, status == 403, f"Detail: {res.get('detail')}")

    # --- 7. ROLE 5: ACCOUNTANT/AUDITOR (Read-Only Financials, Invoices, Reports) ---
    aud_tok = tokens["Accountant/Auditor"]
    status, res = make_req("/api/auth/me", token=aud_tok)
    record_test("Auditor: Verify /api/auth/me", 200, status, status == 200 and res.get("role") == "Accountant/Auditor")

    # Permitted read-only access
    status, _ = make_req("/api/invoices", token=aud_tok)
    record_test("Auditor: Permitted GET /api/invoices", 200, status, status == 200)

    status, _ = make_req("/api/payments", token=aud_tok)
    record_test("Auditor: Permitted GET /api/payments", 200, status, status == 200)

    status, _ = make_req("/api/reports/audit-certificate", token=aud_tok)
    record_test("Auditor: Permitted GET /api/reports/audit-certificate", 200, status, status == 200)

    status, _ = make_req("/api/inventory/movements", token=aud_tok)
    record_test("Auditor: Permitted GET /api/inventory/movements", 200, status, status == 200)

    status, _ = make_req("/api/purchases", token=aud_tok)
    record_test("Auditor: Permitted GET /api/purchases", 200, status, status == 200)

    # Unauthorized write/modify operations (Expect 403 Forbidden)
    status, res = make_req(
        "/api/payments",
        method="POST",
        data={"customer_id": "CUST-001", "invoice_id": "INV-001", "amount": 500.0, "reference_no": "AUDIT/TEST/4"},
        token=aud_tok,
    )
    record_test("Auditor: Unauthorized POST /api/payments (Read-Only Guard)", 403, status, status == 403, f"Detail: {res.get('detail')}")

    status, res = make_req(
        "/api/orders",
        method="POST",
        data={"customer_id": "CUST-001", "salesman_id": "SM-001", "product_id": "PRD-001", "quantity_packets": 10},
        token=aud_tok,
    )
    record_test("Auditor: Unauthorized POST /api/orders", 403, status, status == 403, f"Detail: {res.get('detail')}")

    status, res = make_req("/api/orders/SO-001/dispatch", method="POST", token=aud_tok)
    record_test("Auditor: Unauthorized POST /api/orders/dispatch", 403, status, status == 403, f"Detail: {res.get('detail')}")

    status, res = make_req(
        "/api/production/batches",
        method="POST",
        data={"product_id": "PRD-001", "actual_good_output": 188},
        token=aud_tok,
    )
    record_test("Auditor: Unauthorized POST /api/production/batches", 403, status, status == 403, f"Detail: {res.get('detail')}")

    status, res = make_req(
        "/api/purchases",
        method="POST",
        data={"supplier_id": "SUP-001", "material_id": "RM-001", "quantity": 10.0, "rate": 45.0},
        token=aud_tok,
    )
    record_test("Auditor: Unauthorized POST /api/purchases", 403, status, status == 403, f"Detail: {res.get('detail')}")

    status, res = make_req("/api/auth/users", token=aud_tok)
    record_test("Auditor: Unauthorized GET /api/auth/users", 403, status, status == 403, f"Detail: {res.get('detail')}")

    # Summary
    passed_cnt = sum(1 for r in audit_results if r["passed"])
    failed_cnt = sum(1 for r in audit_results if not r["passed"])
    total_cnt = len(audit_results)

    print("\n==============================================================")
    print(f"AUDIT SUMMARY: {passed_cnt}/{total_cnt} TESTS PASSED ({failed_cnt} FAILED)")
    print("==============================================================")

    return passed_cnt, failed_cnt

if __name__ == "__main__":
    passed, failed = run_role_security_audit()
    sys.exit(0 if failed == 0 else 1)
