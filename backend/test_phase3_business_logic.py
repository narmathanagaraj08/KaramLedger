"""
KaramLedger Phase 3 - End-to-End Business Logic & Workflow Audit Suite
Tests:
1. Official NIT Trichy Benchmark Verification (on pristine benchmark database)
2. Complete 12-step sequential business workflow (on isolated test database)
3. Accounting & inventory integrity rules
4. Critical edge cases (stock starvation, duplicate dispatch, excess payment, cross-state GST, etc.)
5. Inviolability of benchmark database (SHA-256 integrity check)
"""

import sys
import os
import shutil
import hashlib
import sqlite3
import threading
import time
import urllib.request
import urllib.error
import json

sys.path.append(os.path.dirname(os.path.abspath(__file__)))

BENCHMARK_DB = os.path.join(os.path.dirname(os.path.abspath(__file__)), "karamledger.db")
ISOLATED_DB = os.path.join(os.path.dirname(os.path.abspath(__file__)), "test_phase3_isolated.db")

def get_file_sha256(filepath):
    h = hashlib.sha256()
    with open(filepath, "rb") as f:
        while chunk := f.read(8192):
            h.update(chunk)
    return h.hexdigest()

def run_phase3_audit():
    print("=====================================================================")
    print("      KARAMLEDGER PHASE 3: END-TO-END BUSINESS LOGIC AUDIT SUITE     ")
    print("=====================================================================")

    # Step 0: Record SHA256 of benchmark database
    initial_hash = get_file_sha256(BENCHMARK_DB)
    print(f"[INIT] Benchmark database SHA256: {initial_hash}")

    # Copy benchmark DB to isolated test DB
    if os.path.exists(ISOLATED_DB):
        os.remove(ISOLATED_DB)
    shutil.copy2(BENCHMARK_DB, ISOLATED_DB)
    print(f"[INIT] Isolated test database created: {ISOLATED_DB}")

    # Point test environment to ISOLATED_DB
    os.environ["DATABASE_URL"] = f"sqlite:///{ISOLATED_DB.replace(os.sep, '/')}"

    # Re-import app and database with new env var
    from app.config import settings
    settings.DATABASE_URL = f"sqlite:///{ISOLATED_DB.replace(os.sep, '/')}"
    from app.database import engine
    from app.main import app

    server_port = 8025
    import uvicorn
    server = threading.Thread(
        target=lambda: uvicorn.run(app, host="127.0.0.1", port=server_port, log_level="warning"),
        daemon=True,
    )
    server.start()
    time.sleep(2.5)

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
                try:
                    data = json.loads(body) if body else {}
                except Exception:
                    data = body
                return resp.status, data
        except urllib.error.HTTPError as e:
            err_body = e.read().decode("utf-8")
            try:
                parsed = json.loads(err_body)
            except Exception:
                parsed = {"detail": err_body}
            return e.code, parsed

    test_results = []

    def record_test(category, name, passed, details=""):
        test_results.append({
            "category": category,
            "name": name,
            "passed": passed,
            "details": details,
        })
        tag = "[PASS]" if passed else "[FAIL]"
        print(f"{tag} [{category}] {name} - {details}")

    # Obtain authentication tokens from isolated server
    tokens = {}
    for role, email, pwd in [
        ("Owner", "owner@karamledger.in", "KaramOwner@123"),
        ("Admin", "admin@karamledger.in", "KaramAdmin@123"),
        ("Production Supervisor", "supervisor@karamledger.in", "KaramProd@123"),
        ("Salesman", "salesman@karamledger.in", "KaramSales@123"),
        ("Accountant/Auditor", "auditor@karamledger.in", "KaramAudit@123"),
    ]:
        status, res = make_req("/api/auth/login", method="POST", data={"email": email, "password": pwd})
        assert status == 200, f"Login failed for {role}"
        tokens[role] = res["access_token"]

    admin_tok = tokens["Admin"]
    sup_tok = tokens["Production Supervisor"]
    sm_tok = tokens["Salesman"]
    aud_tok = tokens["Accountant/Auditor"]
    owner_tok = tokens["Owner"]

    print("\n--- SECTION 1: OFFICIAL NIT BENCHMARK VERIFICATION (PRISTINE DB) ---")
    conn = sqlite3.connect(BENCHMARK_DB)
    cur = conn.cursor()

    # 1. Flour Closing: 120 kg
    cur.execute("SELECT closing_stock, current_rate FROM raw_materials WHERE code = 'RM-FLOUR'")
    flour_stock, flour_rate = cur.fetchone()
    record_test("Benchmark", "Flour Closing = 120 kg", flour_stock == 120.0, f"Stock: {flour_stock} kg (Rate: ₹{flour_rate})")

    # 2. Oil Closing: 19.5 L
    cur.execute("SELECT closing_stock FROM raw_materials WHERE code = 'RM-OIL'")
    oil_stock = cur.fetchone()[0]
    record_test("Benchmark", "Oil Closing = 19.5 L", oil_stock == 19.5, f"Stock: {oil_stock} L")

    # 3. Spice Mix Closing: 3.8 kg
    cur.execute("SELECT closing_stock FROM raw_materials WHERE code = 'RM-SPICE'")
    spice_stock = cur.fetchone()[0]
    record_test("Benchmark", "Spice Mix Closing = 3.8 kg", spice_stock == 3.8, f"Stock: {spice_stock} kg")

    # 4. Pouches Closing: 306
    cur.execute("SELECT closing_stock FROM raw_materials WHERE code = 'PM-POUCH-200G'")
    pouches_stock = cur.fetchone()[0]
    record_test("Benchmark", "Pouches Closing = 306 pcs", pouches_stock == 306.0, f"Stock: {pouches_stock} pcs")

    # 5. Cartons Closing: 21
    cur.execute("SELECT closing_stock FROM raw_materials WHERE code = 'PM-CARTON-20'")
    cartons_stock = cur.fetchone()[0]
    record_test("Benchmark", "Cartons Closing = 21 pcs", cartons_stock == 21.0, f"Stock: {cartons_stock} pcs")

    # 6. Finished Goods Stock before and after dispatch
    # In movements: Opening +50, Batch Output +188 = 238 before dispatch; Dispatch -150 = 88 after dispatch
    cur.execute("SELECT SUM(quantity_change) FROM inventory_movements WHERE item_type = 'Finished Goods'")
    fg_closing = cur.fetchone()[0]
    record_test("Benchmark", "Finished Goods After Dispatch = 88 pkts", fg_closing == 88.0, f"Stock: {fg_closing} pkts")

    # 7. Batch Production KL-2026-B01 metrics
    cur.execute("""
        SELECT planned_output, actual_good_output, yield_variance_percent, oil_variance_percent, total_batch_cost, cost_per_good_packet
        FROM batch_productions WHERE batch_number = 'KL-2026-B01'
    """)
    b_plan, b_act, b_yield_var, b_oil_var, b_cost, b_unit_cost = cur.fetchone()
    record_test("Benchmark", "Batch Planned vs Actual Output", b_plan == 200 and b_act == 188, f"Plan: {b_plan}, Actual: {b_act}")
    record_test("Benchmark", "Yield Variance = -6.0%", b_yield_var == -6.0, f"Variance: {b_yield_var}%")
    record_test("Benchmark", "Oil Usage Variance = +5.0%", b_oil_var == 5.0, f"Variance: {b_oil_var}%")
    record_test("Benchmark", "Batch Total Cost = ₹5,855.00", b_cost == 5855.0, f"Cost: ₹{b_cost}")
    record_test("Benchmark", "Cost per Good Packet ≈ ₹31.14", b_unit_cost == 31.14, f"Unit Cost: ₹{b_unit_cost}")

    # 8. Invoice A (INV-2026-001) metrics
    cur.execute("""
        SELECT taxable_amount, cgst, sgst, total_amount, amount_received, amount_outstanding
        FROM gst_invoices WHERE invoice_number = 'INV-2026-001'
    """)
    inv_taxable, inv_cgst, inv_sgst, inv_total, inv_rcvd, inv_out = cur.fetchone()
    record_test("Benchmark", "Invoice Taxable Value = ₹7,500.00", inv_taxable == 7500.0, f"Taxable: ₹{inv_taxable}")
    record_test("Benchmark", "CGST = ₹187.50 & SGST = ₹187.50", inv_cgst == 187.5 and inv_sgst == 187.5, f"CGST: ₹{inv_cgst}, SGST: ₹{inv_sgst}")
    record_test("Benchmark", "Invoice Total = ₹7,875.00", inv_total == 7875.0, f"Total: ₹{inv_total}")
    record_test("Benchmark", "Payment Received = ₹4,000.00", inv_rcvd == 4000.0, f"Received: ₹{inv_rcvd}")
    record_test("Benchmark", "Outstanding Balance = ₹3,875.00", inv_out == 3875.0, f"Outstanding: ₹{inv_out}")

    # 9. Order B (SO-2026-002) Shortage: 32 pkts
    cur.execute("SELECT shortage_quantity FROM sales_orders WHERE order_number = 'SO-2026-002'")
    order_b_shortage = cur.fetchone()[0]
    record_test("Benchmark", "Distributor B Shortage = 32 pkts", order_b_shortage == 32, f"Shortage: {order_b_shortage} pkts")
    conn.close()

    print("\n--- SECTION 2: COMPLETE 12-STEP WORKFLOW ON ISOLATED TEST SERVER ---")

    # Step 1: Raw Material Purchase (PO-2026-002)
    # Purchase 50 kg of Flour @ ₹46.00/kg
    status, pur_res = make_req(
        "/api/purchases",
        method="POST",
        data={"supplier_id": "SUP-001", "material_id": "RM-001", "quantity": 50.0, "rate": 46.0},
        token=admin_tok,
    )
    record_test("Workflow", "Step 1: Raw Material Purchase Recorded", status == 200, f"PO: {pur_res.get('purchase_number')}, Total: ₹{pur_res.get('total_amount')}")

    # Step 2: Weighted-Average Material Costing Verification
    # Previous: 120 kg @ 43.125 = ₹5,175. New: 50 kg @ 46.0 = ₹2,300. Total: 170 kg, ₹7,475 -> 7475 / 170 = 43.971
    status, rm_data = make_req("/api/raw-materials", token=owner_tok)
    flour_after_pur = next(m for m in rm_data if m["code"] == "RM-FLOUR")
    expected_rate = round(( (120.0 * 43.125) + (50.0 * 46.0) ) / 170.0, 3)
    record_test("Workflow", "Step 2: Weighted-Average Material Costing Recalculated", abs(flour_after_pur["current_rate"] - expected_rate) < 0.01, f"Expected: ₹{expected_rate}, Got: ₹{flour_after_pur['current_rate']}, Closing Qty: {flour_after_pur['closing_stock']} kg")

    # Step 3 & 4: BOM-Based Production & Actual Material Consumption
    # Launch new batch for 100 packets
    status, batch_res = make_req(
        "/api/production/batches",
        method="POST",
        data={
            "product_id": "PRD-001",
            "actual_good_output": 100,
            "flour_used_kg": 20.0,
            "oil_used_litres": 5.0,
            "spice_mix_used_kg": 0.6,
            "damaged_pouches": 3,
            "cartons_used": 5,
            "labour_cost": 600.0,
            "overhead_cost": 300.0,
            "supervisor": "M. Selvam (Production Supervisor)",
        },
        token=sup_tok,
    )
    record_test("Workflow", "Step 3: BOM-Based Production Batch Created", status == 200, f"Batch: {batch_res.get('batch_number')}, Output: {batch_res.get('actual_good_output')} pkts")
    record_test("Workflow", "Step 4: Batch Consumption & Unit Cost Evaluated", batch_res.get("cost_per_good_packet", 0) > 0, f"Cost/pkt: ₹{batch_res.get('cost_per_good_packet')}, Total Batch: ₹{batch_res.get('total_batch_cost')}")

    # Step 5: Finished Goods Stock Update
    # Initial FG was 88. After 100 pkt batch, FG should be 88 + 100 = 188
    status, inv_sum = make_req("/api/inventory/summary", token=owner_tok)
    record_test("Workflow", "Step 5: Finished Goods Inventory Incremented", inv_sum.get("finished_goods_stock") == 188, f"FG Stock: {inv_sum.get('finished_goods_stock')} pkts")

    # Step 6: Salesman Order Creation
    # Salesman books order for 50 pkts for Retailer A (Murugan Stores)
    status, ord_res = make_req(
        "/api/orders",
        method="POST",
        data={
            "customer_id": "CUST-001",
            "salesman_id": "SM-001",
            "product_id": "PRD-001",
            "quantity_packets": 50,
            "notes": "Urgent festive stock order",
        },
        token=sm_tok,
    )
    record_test("Workflow", "Step 6: Salesman Order Creation", status == 200, f"Order: {ord_res.get('order_number')}, Qty: {ord_res.get('quantity_packets')}, Status: {ord_res.get('status')}")
    new_order_id = ord_res.get("id")

    # Step 7: Admin Order Approval
    status, app_res = make_req(f"/api/orders/{new_order_id}/approve", method="POST", token=admin_tok)
    record_test("Workflow", "Step 7: Admin Order Approval", status == 200 and app_res.get("status") == "Approved", f"Order {app_res.get('order_number')} Status: {app_res.get('status')}")

    # Step 8 & 9: GST Invoice Generation & Dispatch with Finished Goods Stock Deduction
    # Dispatching 50 pkts from 188 pkts -> FG should become 138 pkts
    status, disp_res = make_req(f"/api/orders/{new_order_id}/dispatch", method="POST", token=admin_tok)
    record_test("Workflow", "Step 8 & 9: Order Dispatch Executed", status == 200 and disp_res.get("status") == "Dispatched", f"Order {disp_res.get('order_number')} Dispatched")

    status, inv_after_disp = make_req("/api/inventory/summary", token=owner_tok)
    record_test("Workflow", "Step 9b: Finished Goods Stock Deducted (188 - 50 = 138)", inv_after_disp.get("finished_goods_stock") == 138, f"FG Stock: {inv_after_disp.get('finished_goods_stock')} pkts")

    # Verify Invoice was automatically generated
    status, all_invoices = make_req("/api/invoices", token=admin_tok)
    gen_inv = next((i for i in all_invoices if i["order_id"] == new_order_id), None)
    record_test("Workflow", "Step 8b: GST Invoice Generated Automatically", gen_inv is not None, f"Invoice #: {gen_inv.get('invoice_number') if gen_inv else 'None'}, Total: ₹{gen_inv.get('total_amount') if gen_inv else 0}")

    # Step 10 & 11: Customer Payment Recording & Outstanding Balance Update
    # Order for 50 pkts @ ₹50 = ₹2,500 + 5% GST = ₹2,625 total.
    # Record payment of ₹2,000 against this invoice. Outstanding should become ₹625.
    new_inv_id = gen_inv["id"]
    status, pay_res = make_req(
        "/api/payments",
        method="POST",
        data={
            "customer_id": "CUST-001",
            "invoice_id": new_inv_id,
            "amount": 2000.0,
            "payment_mode": "NEFT",
            "reference_no": "TEST/NEFT/778899",
            "notes": "Part payment for urgent order",
        },
        token=admin_tok,
    )
    record_test("Workflow", "Step 10: Customer Payment Recorded", status == 200, f"Receipt: {pay_res.get('payment_number')}, Amount: ₹{pay_res.get('amount')}")

    # Step 11: Outstanding balance update
    status, upd_inv = make_req(f"/api/invoices/{new_inv_id}", token=aud_tok)
    record_test("Workflow", "Step 11: Invoice Outstanding Balance Reconciled", upd_inv.get("amount_outstanding") == 625.0 and upd_inv.get("status") == "Partially Paid", f"Outstanding: ₹{upd_inv.get('amount_outstanding')}, Status: {upd_inv.get('status')}")

    # Step 12: Monthly Audit Reports and CSV Export
    status, audit_rep = make_req("/api/reports/monthly-audit", token=aud_tok)
    record_test("Workflow", "Step 12a: Monthly Audit Report API", status == 200 and audit_rep.get("audit_status") == "Reconciled & Compliant", f"Gross Invoiced: ₹{audit_rep.get('gross_invoiced')}, Collected: ₹{audit_rep.get('total_collected')}")

    status, csv_data = make_req("/api/reports/export/monthly-audit-csv", token=aud_tok)
    record_test("Workflow", "Step 12b: Monthly Audit Report CSV Export", status == 200, "CSV stream generated successfully")

    print("\n--- SECTION 3: ACCOUNTING AND INVENTORY INTEGRITY AUDIT ---")

    # Integrity 1: Every inventory movement references source transaction
    status, all_movements = make_req("/api/inventory/movements", token=aud_tok)
    unreferenced = [m for m in all_movements if not m.get("reference_document")]
    record_test("Integrity", "Every Inventory Movement Has Source Reference", len(unreferenced) == 0, f"Total Movements: {len(all_movements)}, Unreferenced: {len(unreferenced)}")

    # Integrity 2: Stock changes match movement ledger sum
    cur_db = sqlite3.connect(ISOLATED_DB)
    c = cur_db.cursor()
    c.execute("SELECT SUM(quantity_change) FROM inventory_movements WHERE item_type = 'Finished Goods'")
    total_fg_movements = c.fetchone()[0]
    record_test("Integrity", "Finished Goods Stock Matches Perpetual Movement Sum", total_fg_movements == 138.0, f"Movement Sum: {total_fg_movements} pkts, Expected: 138.0 pkts")
    cur_db.close()

    # Integrity 3: Posted invoices are not silently deleted
    status, del_res = make_req(f"/api/invoices/{new_inv_id}", method="DELETE", token=admin_tok)
    record_test("Integrity", "Posted Invoices Cannot Be Deleted (HTTP 403 Forbidden)", status == 403, f"Detail: {del_res.get('detail')}")

    # Integrity 4: Payments cannot exceed permitted outstanding amount
    # Remaining outstanding on new_inv_id is ₹625. Try paying ₹1,000 -> Expect 400
    status, overpay_res = make_req(
        "/api/payments",
        method="POST",
        data={"customer_id": "CUST-001", "invoice_id": new_inv_id, "amount": 1000.0, "reference_no": "TEST/OVERPAY"},
        token=admin_tok,
    )
    record_test("Integrity", "Overpayment Exceeding Outstanding Rejected (HTTP 400)", status == 400, f"Detail: {overpay_res.get('detail')}")

    # Integrity 5: Planned vs Actual production remain distinguishable
    status, all_batches = make_req("/api/production/batches", token=sup_tok)
    batches_distinguishable = all(b["planned_output"] is not None and b["actual_good_output"] is not None for b in all_batches)
    record_test("Integrity", "Planned vs Actual Quantities Preserved Across Batches", batches_distinguishable, f"Total Batches Verified: {len(all_batches)}")

    # Integrity 6: Decimal money calculations precision
    # Retailer A order: 50 * 50 = ₹2500 taxable, 2.5% CGST = ₹62.50, 2.5% SGST = ₹62.50, Total = ₹2625.00
    record_test("Integrity", "Decimal Tax & Money Calculations Exact to Paise", gen_inv["taxable_amount"] == 2500.0 and gen_inv["cgst"] == 62.5 and gen_inv["sgst"] == 62.5 and gen_inv["total_amount"] == 2625.0, f"Taxable: ₹{gen_inv['taxable_amount']}, CGST: ₹{gen_inv['cgst']}, SGST: ₹{gen_inv['sgst']}, Total: ₹{gen_inv['total_amount']}")

    print("\n--- SECTION 4: EDGE CASES AUDIT ---")

    # Edge Case 1: Insufficient Raw Material (request 5,000 kg flour when only 150 kg available)
    status, bad_batch = make_req(
        "/api/production/batches",
        method="POST",
        data={"product_id": "PRD-001", "actual_good_output": 100, "flour_used_kg": 5000.0},
        token=sup_tok,
    )
    record_test("EdgeCase", "Insufficient Raw Material Rejected (HTTP 400)", status == 400, f"Detail: {bad_batch.get('detail')}")

    # Edge Case 2: Insufficient Finished Goods for Dispatch
    # Book an order for 500 packets (only 138 available) and attempt dispatch
    status, huge_order = make_req(
        "/api/orders",
        method="POST",
        data={"customer_id": "CUST-001", "salesman_id": "SM-001", "product_id": "PRD-001", "quantity_packets": 500},
        token=sm_tok,
    )
    status, bad_disp = make_req(f"/api/orders/{huge_order['id']}/dispatch", method="POST", token=admin_tok)
    record_test("EdgeCase", "Insufficient Finished Goods Dispatch Rejected (HTTP 400)", status == 400, f"Detail: {bad_disp.get('detail')}")

    # Edge Case 3: Duplicate Dispatch Prohibition
    # Attempt to dispatch the already dispatched order (new_order_id) again
    status, dup_disp = make_req(f"/api/orders/{new_order_id}/dispatch", method="POST", token=admin_tok)
    record_test("EdgeCase", "Duplicate Dispatch Prohibited (HTTP 400)", status == 400, f"Detail: {dup_disp.get('detail')}")

    # Edge Case 4: Invalid Order Quantity (zero or negative)
    status, zero_order = make_req(
        "/api/orders",
        method="POST",
        data={"customer_id": "CUST-001", "salesman_id": "SM-001", "product_id": "PRD-001", "quantity_packets": 0},
        token=sm_tok,
    )
    record_test("EdgeCase", "Zero Quantity Order Rejected (HTTP 422 Unprocessable)", status == 422, "Pydantic validator gt=0 blocked invalid quantity")

    # Edge Case 5: Cross-State GST Treatment (Karnataka Customer -> IGST 5%, CGST 0, SGST 0)
    status, igst_order = make_req(
        "/api/orders",
        method="POST",
        data={"customer_id": "CUST-002", "salesman_id": "SM-002", "product_id": "PRD-001", "quantity_packets": 40},
        token=sm_tok,
    )
    # 40 * 50 = ₹2000 taxable. 5% IGST = ₹100. CGST = 0, SGST = 0. Total = ₹2100
    is_igst_correct = (
        igst_order.get("taxable_amount") == 2000.0 and
        igst_order.get("igst") == 100.0 and
        igst_order.get("cgst") == 0.0 and
        igst_order.get("sgst") == 0.0 and
        igst_order.get("total_amount") == 2100.0
    )
    record_test("EdgeCase", "Cross-State GST Applied Correctly (IGST 5%, CGST/SGST 0)", is_igst_correct, f"Taxable: ₹{igst_order.get('taxable_amount')}, IGST: ₹{igst_order.get('igst')}, CGST: ₹{igst_order.get('cgst')}, SGST: ₹{igst_order.get('sgst')}")

    # Edge Case 6: Same-State GST Treatment (Tamil Nadu Customer -> CGST 2.5%, SGST 2.5%, IGST 0)
    # Already verified on Retailer A: CGST 2.5%, SGST 2.5%, IGST 0
    is_cgst_sgst_correct = (
        ord_res.get("cgst") == 62.5 and
        ord_res.get("sgst") == 62.5 and
        ord_res.get("igst") == 0.0
    )
    record_test("EdgeCase", "Same-State GST Applied Correctly (CGST 2.5%, SGST 2.5%, IGST 0)", is_cgst_sgst_correct, f"CGST: ₹{ord_res.get('cgst')}, SGST: ₹{ord_res.get('sgst')}, IGST: ₹{ord_res.get('igst')}")

    # Edge Case 7: Partial Payment Settle Balance
    # Pay remaining ₹625 on new_inv_id. Status should become "Paid" and outstanding 0.
    status, full_settle = make_req(
        "/api/payments",
        method="POST",
        data={"customer_id": "CUST-001", "invoice_id": new_inv_id, "amount": 625.0, "reference_no": "TEST/FINAL/SETTLE"},
        token=admin_tok,
    )
    status, final_inv = make_req(f"/api/invoices/{new_inv_id}", token=aud_tok)
    record_test("EdgeCase", "Final Payment Settles Invoice to Fully Paid (Outstanding = 0)", final_inv.get("amount_outstanding") == 0.0 and final_inv.get("status") == "Paid", f"Outstanding: ₹{final_inv.get('amount_outstanding')}, Status: {final_inv.get('status')}")

    # Edge Case 8: Additional Payment on Fully Paid Invoice Rejected
    status, extra_pay = make_req(
        "/api/payments",
        method="POST",
        data={"customer_id": "CUST-001", "invoice_id": new_inv_id, "amount": 50.0, "reference_no": "TEST/EXTRA"},
        token=admin_tok,
    )
    record_test("EdgeCase", "Payment on Fully Settled Invoice Rejected (HTTP 400)", status == 400, f"Detail: {extra_pay.get('detail')}")

    # Edge Case 9: Unauthorized Transaction Attempt (Salesman attempting dispatch -> 403)
    status, unauth_disp = make_req(f"/api/orders/{huge_order['id']}/dispatch", method="POST", token=sm_tok)
    record_test("EdgeCase", "Unauthorized Transaction Blocked with HTTP 403 Forbidden", status == 403, f"Detail: {unauth_disp.get('detail')}")

    print("\n--- SECTION 5: BENCHMARK DATABASE INVIOLABILITY AUDIT ---")
    final_hash = get_file_sha256(BENCHMARK_DB)
    is_pristine = (initial_hash == final_hash)
    record_test("Inviolability", "Official Benchmark Database Remained 100% Unmodified", is_pristine, f"Initial SHA256 == Final SHA256 ({final_hash[:16]}...)")

    # Cleanup isolated test database
    if os.path.exists(ISOLATED_DB):
        try:
            os.remove(ISOLATED_DB)
            print(f"[CLEANUP] Isolated test database {ISOLATED_DB} removed cleanly.")
        except Exception as e:
            print(f"[CLEANUP NOTE] Could not remove isolated DB immediately (file lock): {e}")

    # Summary
    passed_cnt = sum(1 for r in test_results if r["passed"])
    failed_cnt = sum(1 for r in test_results if not r["passed"])
    total_cnt = len(test_results)

    print("\n=====================================================================")
    print(f"PHASE 3 AUDIT TOTAL: {passed_cnt}/{total_cnt} TESTS PASSED ({failed_cnt} FAILED)")
    print("=====================================================================")

    return passed_cnt, failed_cnt

if __name__ == "__main__":
    p, f = run_phase3_audit()
    sys.exit(0 if f == 0 else 1)
