"""
Automated Verification for Module 16: Smart Production Planner
Includes Whole-Unit Carton Rounding and Batch Recommendation Tests
"""

import sys
import os
import hashlib

sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from fastapi.testclient import TestClient
from app.main import app

def run_tests():
    print("=== MODULE 16 SMART PRODUCTION PLANNER VERIFICATION ===")

    DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "karamledger.db")
    initial_hash = hashlib.sha256(open(DB_PATH, "rb").read()).hexdigest()
    print(f"Database SHA-256 at start: {initial_hash}")

    with TestClient(app) as client:
        # 1. Test unauthenticated request (401)
        res = client.get("/api/production/plan")
        assert res.status_code == 401, f"Expected 401, got {res.status_code}"
        print("PASS: 401 Unauthorized for unauthenticated request")

        # 2. Test Salesman role (403 Forbidden)
        res = client.post("/api/auth/login", json={"email": "salesman@karamledger.in", "password": "KaramSales@123"})
        assert res.status_code == 200, f"Login failed: {res.text}"
        sales_token = res.json()["access_token"]
        
        res = client.get("/api/production/plan", headers={"Authorization": f"Bearer {sales_token}"})
        assert res.status_code == 403, f"Expected 403, got {res.status_code}"
        print("PASS: 403 Forbidden for Salesman role")

        # 3. Test Production Supervisor (200 OK)
        res = client.post("/api/auth/login", json={"email": "supervisor@karamledger.in", "password": "KaramProd@123"})
        assert res.status_code == 200
        sup_token = res.json()["access_token"]

        headers = {"Authorization": f"Bearer {sup_token}"}
        res = client.get("/api/production/plan", headers=headers)
        assert res.status_code == 200, f"Expected 200, got {res.status_code}"
        plan_data = res.json()
        print("PASS: 200 OK for Production Supervisor")

        # 4. Verify Benchmark Plan Data (32 packets net requirement)
        assert plan_data["product_name"] == "Murukku 200g"
        assert plan_data["total_outstanding_demand"] == 120, f"Expected 120 demand, got {plan_data['total_outstanding_demand']}"
        assert plan_data["available_finished_goods"] == 88, f"Expected 88 FG, got {plan_data['available_finished_goods']}"
        assert plan_data["net_production_required"] == 32, f"Expected 32 net req, got {plan_data['net_production_required']}"
        assert plan_data["feasibility_status"] == "Production can proceed"
        assert plan_data["standard_batch_size"] == 200
        assert plan_data["recommended_full_batches"] == 1
        assert plan_data["full_batch_output"] == 200
        assert plan_data["surplus_buffer_packets"] == 168
        assert plan_data["supports_partial_batch"] is False
        
        # Verify orders in demand
        assert len(plan_data["demanding_orders"]) == 1
        assert plan_data["demanding_orders"][0]["order_number"] == "SO-2026-002"
        assert plan_data["demanding_orders"][0]["quantity_packets"] == 120
        print("PASS: Unfulfilled sales order demand isolated correctly (SO-2026-002: 120 pkts)")

        # Verify materials for 32 packets with WHOLE-UNIT CARTON ROUNDING
        materials = {m["material_name"]: m for m in plan_data["material_requirements"]}
        flour = next(m for k, m in materials.items() if "Flour" in k)
        oil = next(m for k, m in materials.items() if "Oil" in k)
        spice = next(m for k, m in materials.items() if "Spice" in k)
        pouch = next(m for k, m in materials.items() if "Pouch" in k)
        carton = next(m for k, m in materials.items() if "Carton" in k)

        # Flour: 32 * (40/200) = 6.4 kg @ 43.125 = 276.00
        assert abs(flour["required_quantity"] - 6.4) < 0.001
        assert abs(flour["estimated_cost"] - 276.00) < 0.01

        # Oil: 32 * (10/200) = 1.6 L @ 140 = 224.00
        assert abs(oil["required_quantity"] - 1.6) < 0.001
        assert abs(oil["estimated_cost"] - 224.00) < 0.01

        # Spice: 32 * (1.2/200) = 0.192 kg @ 200 = 38.40
        assert abs(spice["required_quantity"] - 0.192) < 0.001
        assert abs(spice["estimated_cost"] - 38.40) < 0.01

        # Pouches: 32 pcs @ 2.50 = 80.00
        assert abs(pouch["required_quantity"] - 32.0) < 0.001
        assert abs(pouch["estimated_cost"] - 80.00) < 0.01

        # Cartons: CEILING(32 / 20) = 2 physical cartons (theoretical: 1.6)
        assert carton["required_quantity"] == 2.0, f"Expected 2.0 whole cartons, got {carton['required_quantity']}"
        assert abs(carton["theoretical_quantity"] - 1.6) < 0.001, f"Expected 1.6 theoretical cartons, got {carton['theoretical_quantity']}"
        assert carton["is_whole_unit"] is True
        assert carton["pack_capacity"] == 20
        # Carton cost: 2 cartons * ₹15 = ₹30.00
        assert abs(carton["estimated_cost"] - 30.00) < 0.01, f"Expected carton cost 30.00, got {carton['estimated_cost']}"

        # Total estimated cost: 276 + 224 + 38.40 + 80 + 30 = 648.40
        assert abs(plan_data["total_estimated_material_cost"] - 648.40) < 0.01, (
            f"Expected total estimated cost ₹648.40, got ₹{plan_data['total_estimated_material_cost']}"
        )
        print("PASS: 32-packet benchmark test verified (Carton: 2 whole units @ ₹30.00, Total Material Cost: ₹648.40)")

        # 5. Whole-Carton Rounding Tests for 1, 20, 21, 32, and 200 packets
        test_cases = [
            (1, 1.0, 0.05, 15.00),     # CEILING(1 / 20) = 1
            (20, 1.0, 1.00, 15.00),    # CEILING(20 / 20) = 1
            (21, 2.0, 1.05, 30.00),    # CEILING(21 / 20) = 2
            (32, 2.0, 1.60, 30.00),    # CEILING(32 / 20) = 2
            (200, 10.0, 10.00, 150.00) # CEILING(200 / 20) = 10
        ]

        for pkts, expected_cartons, expected_theor, expected_cost in test_cases:
            res_sim = client.get(f"/api/production/plan?simulated_net_packets={pkts}", headers=headers)
            assert res_sim.status_code == 200
            data_sim = res_sim.json()
            assert data_sim["net_production_required"] == pkts
            sim_carton = next(m for m in data_sim["material_requirements"] if "Carton" in m["material_name"])
            
            assert sim_carton["required_quantity"] == expected_cartons, (
                f"For {pkts} pkts: expected {expected_cartons} cartons, got {sim_carton['required_quantity']}"
            )
            assert abs(sim_carton["theoretical_quantity"] - expected_theor) < 0.001, (
                f"For {pkts} pkts: expected {expected_theor} theoretical, got {sim_carton['theoretical_quantity']}"
            )
            assert abs(sim_carton["estimated_cost"] - expected_cost) < 0.01, (
                f"For {pkts} pkts: expected {expected_cost} cost, got {sim_carton['estimated_cost']}"
            )
            print(f"PASS: Whole-carton test for {pkts} pkts -> {expected_cartons} carton(s) (theor: {expected_theor}, cost: ₹{expected_cost})")

        # 6. Admin & Auditor verification
        res_admin = client.post("/api/auth/login", json={"email": "admin@karamledger.in", "password": "KaramAdmin@123"})
        admin_token = res_admin.json()["access_token"]
        assert client.get("/api/production/plan", headers={"Authorization": f"Bearer {admin_token}"}).status_code == 200
        print("PASS: 200 OK for Admin role")

        res_auditor = client.post("/api/auth/login", json={"email": "auditor@karamledger.in", "password": "KaramAudit@123"})
        auditor_token = res_auditor.json()["access_token"]
        assert client.get("/api/production/plan", headers={"Authorization": f"Bearer {auditor_token}"}).status_code == 200
        print("PASS: 200 OK for Auditor role")

    # 7. Database immutability
    final_hash = hashlib.sha256(open(DB_PATH, "rb").read()).hexdigest()
    assert initial_hash == final_hash, "Database was altered during test!"
    print(f"PASS: Database immutability confirmed (SHA-256: {final_hash})")
    print("=== ALL PRODUCTION PLANNER & WHOLE-CARTON TESTS PASSED ===")

if __name__ == "__main__":
    run_tests()
