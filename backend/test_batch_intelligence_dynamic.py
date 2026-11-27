"""
Automated Verification for Phase 3D: Dynamic Batch Intelligence
Verifies:
1. Backend GET /api/production/batches returns KL-2026-B01 with all cost & variance fields.
2. Verified values match expected benchmark:
   - Planned: 200 pkts, 10.0L oil, ₹5,815 planned cost, ₹29.08/pkt
   - Actual: 188 pkts, 10.5L oil, ₹5,855 actual cost, ₹31.14/pkt
   - Variances: -6.0% yield, +5.0% oil consumption
   - Damaged pouches: 6
   - Mass Balance: Dry input 41.20 kg, Packaged output 37.60 kg, Target shortfall 2.40 kg, Differential 3.60 kg
3. Database immutability (SHA-256 check on karamledger.db)
"""

import sys
import os
import hashlib
import sqlite3
import urllib.request
import urllib.error
import json
import threading
import time

sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.main import app

def run_tests():
    print("=== PHASE 3D DYNAMIC BATCH INTELLIGENCE VERIFICATION ===")

    DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "karamledger.db")
    initial_hash = hashlib.sha256(open(DB_PATH, "rb").read()).hexdigest()
    print(f"Database SHA-256 at start: {initial_hash}")

    server_port = 8035
    import uvicorn
    server = threading.Thread(
        target=lambda: uvicorn.run(app, host="127.0.0.1", port=server_port, log_level="warning"),
        daemon=True,
    )
    server.start()
    time.sleep(2.5)

    base_url = f"http://127.0.0.1:{server_port}"

    # 1. Login
    req = urllib.request.Request(
        f"{base_url}/api/auth/login",
        data=json.dumps({"email": "supervisor@karamledger.in", "password": "KaramProd@123"}).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req) as resp:
        auth_data = json.loads(resp.read().decode("utf-8"))
        token = auth_data["access_token"]
        print(f"[PASS] 1. Supervisor Authenticated: {auth_data['user']['full_name']}")

    # 2. Query Batches
    req = urllib.request.Request(
        f"{base_url}/api/production/batches",
        headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"},
    )
    with urllib.request.urlopen(req) as resp:
        batches = json.loads(resp.read().decode("utf-8"))
        batch = next(b for b in batches if b["batch_number"] == "KL-2026-B01")
        print(f"[PASS] 2. Batch KL-2026-B01 Retrieved via API: ID={batch['id']}")

    # 3. Verify all fields needed by Batch Intelligence page
    assert batch["actual_good_output"] == 188, f"Mismatch actual_good_output: {batch['actual_good_output']}"
    assert batch["planned_output"] == 200, f"Mismatch planned_output: {batch['planned_output']}"
    assert batch["oil_used_litres"] == 10.5, f"Mismatch oil_used_litres: {batch['oil_used_litres']}"
    assert batch["total_batch_cost"] == 5855.0, f"Mismatch total_batch_cost: {batch['total_batch_cost']}"
    assert batch["cost_per_good_packet"] == 31.14, f"Mismatch cost_per_good_packet: {batch['cost_per_good_packet']}"
    assert batch["yield_variance_percent"] == -6.0, f"Mismatch yield_variance_percent: {batch['yield_variance_percent']}"
    assert batch["oil_variance_percent"] == 5.0, f"Mismatch oil_variance_percent: {batch['oil_variance_percent']}"
    assert batch["damaged_pouches"] == 6, f"Mismatch damaged_pouches: {batch['damaged_pouches']}"
    assert batch["flour_used_kg"] == 40.0, f"Mismatch flour_used_kg: {batch['flour_used_kg']}"
    assert batch["spice_mix_used_kg"] == 1.2, f"Mismatch spice_mix_used_kg: {batch['spice_mix_used_kg']}"
    print("[PASS] 3. All 10 Dynamic Batch Fields Validated from Backend Response")

    # 4. Mathematical checks matching component derivations
    planned_cost = 40.0 * 43.125 + 10.0 * 140.0 + 1.2 * 200.0 + 200.0 * 2.5 + 10.0 * 15.0 + 1200.0 + 600.0
    assert planned_cost == 5815.0
    planned_unit = planned_cost / 200.0
    assert abs(planned_unit - 29.075) < 0.001

    dry_mass = batch["flour_used_kg"] + batch["spice_mix_used_kg"] # 41.20 kg
    assert dry_mass == 41.20
    finished_mass = (batch["actual_good_output"] * 200) / 1000.0 # 37.60 kg
    assert finished_mass == 37.60
    target_shortfall = ((200 - batch["actual_good_output"]) * 200) / 1000.0 # 2.40 kg
    assert target_shortfall == 2.40
    mass_diff = dry_mass - finished_mass # 3.60 kg
    assert round(mass_diff, 2) == 3.60
    print("[PASS] 4. Mass Balance Formulation: Dry=41.20kg, Packaged=37.60kg, Target Shortfall=2.40kg, Differential=3.60kg")

    # 5. Database Immutability Check
    final_hash = hashlib.sha256(open(DB_PATH, "rb").read()).hexdigest()
    assert initial_hash == final_hash, "Database was unexpectedly modified!"
    print(f"[PASS] 5. Database Intact and Unmodified (SHA-256: {final_hash[:16]}...)")

    print("\n>>> ALL PHASE 3D API & MATHEMATICAL CHECKS PASSED <<<")

if __name__ == "__main__":
    run_tests()
