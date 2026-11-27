from fastapi.testclient import TestClient
from app.main import app

def test_api():
    with TestClient(app) as client:
        # 1. Health check
        res = client.get("/api/health")
        assert res.status_code == 200, res.text
        print("1. Health check passed:", res.json())

        # 2. Login test
        login_res = client.post("/api/auth/login", json={"email": "owner@karamledger.in", "password": "KaramOwner@123"})
        assert login_res.status_code == 200, login_res.text
        token_data = login_res.json()
        token = token_data["access_token"]
        print("2. Login successful! Role:", token_data["user"]["role"])

        # 3. Test authenticated endpoint /me
        me_res = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
        assert me_res.status_code == 200
        print("3. Auth /me verified:", me_res.json()["full_name"])

        # 4. Check benchmark raw materials
        rm_res = client.get("/api/raw-materials")
        assert rm_res.status_code == 200
        flour = next(m for m in rm_res.json() if m["code"] == "RM-FLOUR")
        print(f"4. Flour stock: {flour['closing_stock']} kg @ Rs {flour['current_rate']}/kg")
        assert flour["closing_stock"] == 120.0
        assert flour["current_rate"] == 43.125

        # 5. Check benchmark production batch
        batch_res = client.get("/api/production/batches")
        batch = batch_res.json()[0]
        print(f"5. Batch {batch['batch_number']}: Output {batch['actual_good_output']} pkts, Cost Rs {batch['total_batch_cost']}, Unit Cost Rs {batch['cost_per_good_packet']}")
        assert batch["actual_good_output"] == 188
        assert batch["total_batch_cost"] == 5855.0
        assert batch["cost_per_good_packet"] == 31.14

        # 6. Check orders and shortage
        orders_res = client.get("/api/orders")
        orders = orders_res.json()
        order_b = next(o for o in orders if o["order_number"] == "SO-2026-002")
        print(f"6. Order B Shortage: {order_b['shortage_quantity']} packets")
        assert order_b["shortage_quantity"] == 32

        # 7. Check audit certificate
        report_res = client.get("/api/reports/audit-certificate")
        assert report_res.status_code == 200
        print("7. Audit certificate:", report_res.json()["benchmark_audit_status"])

        print("\nALL 7 BACKEND API TESTS PASSED PERFECTLY!")

if __name__ == "__main__":
    test_api()
