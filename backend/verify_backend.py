import sys
import os
import uvicorn
import threading
import time
import urllib.request
import urllib.error
import json

# Ensure backend directory is in path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.main import app

def run_tests():
    print("=== KARAMLEDGER BACKEND VERIFICATION SUITE ===")
    
    server_port = 8010
    server = threading.Thread(
        target=lambda: uvicorn.run(app, host="127.0.0.1", port=server_port, log_level="warning"),
        daemon=True,
    )
    server.start()
    time.sleep(2)

    base_url = f"http://127.0.0.1:{server_port}"

    # Helper request function
    def make_request(path, method="GET", data=None, token=None):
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
                parsed_err = json.loads(err_body)
            except Exception:
                parsed_err = {"detail": err_body}
            return e.code, parsed_err

    # Test 1: Health Check
    status, res = make_request("/api/health")
    assert status == 200, f"Health check failed: {res}"
    print("[PASS] 1. System Health Check: OK")

    # Test 2: Unauthenticated Access Protected Endpoint
    status, res = make_request("/api/orders")
    assert status == 401, f"Expected 401 Unauthorized for unprotected request, got {status}: {res}"
    print(f"[PASS] 2. Protected Route Rejection: 401 Unauthorized confirmed ({res.get('detail')})")

    # Test 3: Incorrect Password Rejection
    status, res = make_request(
        "/api/auth/login",
        method="POST",
        data={"email": "owner@karamledger.in", "password": "WrongPassword999"},
    )
    assert status == 401, f"Expected 401 for wrong password, got {status}: {res}"
    print(f"[PASS] 3. Invalid Password Rejection: 401 Unauthorized confirmed ({res.get('detail')})")

    # Test 4: All 5 Seeded User Roles Login
    roles_credentials = [
        ("Owner", "owner@karamledger.in", "KaramOwner@123"),
        ("Admin", "admin@karamledger.in", "KaramAdmin@123"),
        ("Production Supervisor", "supervisor@karamledger.in", "KaramProd@123"),
        ("Salesman", "salesman@karamledger.in", "KaramSales@123"),
        ("Accountant/Auditor", "auditor@karamledger.in", "KaramAudit@123"),
    ]

    tokens = {}
    for role_name, email, password in roles_credentials:
        status, res = make_request("/api/auth/login", method="POST", data={"email": email, "password": password})
        assert status == 200, f"Login failed for {role_name}: {res}"
        assert res["user"]["role"] == role_name, f"Role mismatch for {role_name}"
        tokens[role_name] = res["access_token"]
        print(f"[PASS] 4. Login Verified: Role '{role_name}' -> Token received, user: {res['user']['full_name']}")

    # Test 5: Role-Based Authorization Enforcement
    # Salesman tries to launch a batch -> Must receive 403 Forbidden!
    salesman_token = tokens["Salesman"]
    status, res = make_request(
        "/api/production/batches",
        method="POST",
        data={"product_id": "PRD-001", "actual_good_output": 188},
        token=salesman_token,
    )
    assert status == 403, f"Expected 403 Forbidden for Salesman creating batch, got {status}: {res}"
    print(f"[PASS] 5. Role Restriction Guard: Salesman rejected from batch creation with 403 Forbidden ({res.get('detail')})")

    # Test 6: Authorized Production Supervisor creating a batch
    supervisor_token = tokens["Production Supervisor"]
    status, res = make_request(
        "/api/production/batches",
        method="POST",
        data={
            "product_id": "PRD-001",
            "actual_good_output": 188,
            "flour_used_kg": 40.0,
            "oil_used_litres": 10.5,
            "spice_mix_used_kg": 1.2,
            "damaged_pouches": 6,
            "cartons_used": 9,
        },
        token=supervisor_token,
    )
    assert status == 200, f"Supervisor batch creation failed: {res}"
    print(f"[PASS] 6. Authorized Batch Execution: Batch {res['batch_number']} cost Rs {res['total_batch_cost']} (Unit: Rs {res['cost_per_good_packet']}/pkt)")

    # Test 7: Retrieve Real Benchmark Database Records
    owner_token = tokens["Owner"]
    status, rm_data = make_request("/api/raw-materials", token=owner_token)
    assert status == 200, f"Raw materials query failed: {rm_data}"
    flour = next(m for m in rm_data if m["code"] == "RM-FLOUR")
    print(f"[PASS] 7. Database Retrieval: Flour Closing = {flour['closing_stock']} kg, Rate = Rs {flour['current_rate']}/kg")

    status, orders_data = make_request("/api/orders", token=owner_token)
    assert status == 200
    order_b = next(o for o in orders_data if o["order_number"] == "SO-2026-002")
    assert order_b["shortage_quantity"] == 32
    print(f"[PASS] 8. Order Shortage Verification: Distributor B Shortage = {order_b['shortage_quantity']} packets")

    status, cert_data = make_request("/api/reports/audit-certificate", token=owner_token)
    assert status == 200
    print(f"[PASS] 9. Audit Certificate: Status = {cert_data['benchmark_audit_status']}")

    print("\n>>> ALL 9 BACKEND VERIFICATION CHECKS PASSED WITH REAL DB & JWT SECURITY! <<<")

if __name__ == "__main__":
    run_tests()
