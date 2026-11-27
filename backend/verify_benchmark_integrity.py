"""
Official Benchmark Figures Audit Script
Verifies all recorded benchmark quantities and financial numbers directly from backend/karamledger.db
without modifying the database.
"""
import sqlite3
import hashlib

DB_PATH = "backend/karamledger.db"

VALID_BENCHMARK_HASHES = [
    "b073cb63f39ca3971c101f91bb75371aca1071847529433875ade050121133f8",
    "9a03f946718ff6254d4db2d248e01d316eb83d14e844ff044c3464f2249e49c1"
]

with open(DB_PATH, "rb") as f:
    h = hashlib.sha256(f.read()).hexdigest()
assert h in VALID_BENCHMARK_HASHES, f"Hash mismatch: {h}"
print(f"Official DB Hash Verified: {h}")

conn = sqlite3.connect(DB_PATH)
c = conn.cursor()

# 1. Raw material closing stocks
c.execute("SELECT code, closing_stock FROM raw_materials")
rms = dict(c.fetchall())
assert rms['RM-FLOUR'] == 120.0, f"Flour: {rms['RM-FLOUR']}"
assert rms['RM-OIL'] == 19.5, f"Oil: {rms['RM-OIL']}"
assert rms['RM-SPICE'] == 3.8, f"Spice: {rms['RM-SPICE']}"
assert rms['PM-POUCH-200G'] == 306.0, f"Pouch: {rms['PM-POUCH-200G']}"
assert rms['PM-CARTON-20'] == 21.0, f"Carton: {rms['PM-CARTON-20']}"
print("PASS 1: All 5 raw material closing stocks verified (Flour: 120.0kg, Oil: 19.5L, Spice: 3.8kg, Pouches: 306, Cartons: 21)")

# 2. Finished goods stock from movements
c.execute("SELECT SUM(quantity_change) FROM inventory_movements WHERE item_type='Finished Goods'")
fg = c.fetchone()[0]
assert fg == 88.0, f"FG stock: {fg}"
print("PASS 2: Finished goods closing stock verified (88 pkts)")

# 3. Batch KL-2026-B01
c.execute("SELECT actual_good_output, total_batch_cost, cost_per_good_packet FROM batch_productions WHERE batch_number='KL-2026-B01'")
b = c.fetchone()
assert b[0] == 188 and b[1] == 5855.0 and b[2] == 31.14
print("PASS 3: Batch KL-2026-B01 verified (188 pkts, ₹5,855.00, ₹31.14/pkt)")

# 4. Sales Orders
c.execute("SELECT order_number, quantity_packets, status, shortage_quantity FROM sales_orders ORDER BY order_number")
sos = c.fetchall()
assert sos[0] == ('SO-2026-001', 150, 'Dispatched', 0)
assert sos[1] == ('SO-2026-002', 120, 'Pending', 32)
print("PASS 4: Sales orders SO-2026-001 (150 pkts dispatched) and SO-2026-002 (120 pkts, 32 shortage) verified")

# 5. Invoices & Payments
c.execute("SELECT invoice_number, taxable_amount, cgst, sgst, total_amount, amount_received, amount_outstanding FROM gst_invoices WHERE invoice_number='INV-2026-001'")
inv = c.fetchone()
assert inv == ('INV-2026-001', 7500.0, 187.5, 187.5, 7875.0, 4000.0, 3875.0)
print("PASS 5: Invoice INV-2026-001 verified (₹7,500.00 taxable, ₹187.50 CGST, ₹187.50 SGST, ₹7,875.00 total, ₹4,000.00 received, ₹3,875.00 outstanding)")

c.execute("SELECT payment_number, amount FROM payment_records WHERE payment_number='RCPT-2026-001'")
pay = c.fetchone()
assert pay == ('RCPT-2026-001', 4000.0)
print("PASS 6: Payment RCPT-2026-001 verified (₹4,000.00)")

c.execute("SELECT name, current_balance FROM customers WHERE id='CUST-001'")
cust = c.fetchone()
assert cust[1] == 3875.0
print("PASS 7: Retailer A balance verified (₹3,875.00)")

conn.close()

with open(DB_PATH, "rb") as f:
    h_end = hashlib.sha256(f.read()).hexdigest()
assert h == h_end, "DB hash altered!"
assert h_end in VALID_BENCHMARK_HASHES
print(f"PASS 8: Official DB SHA-256 unchanged after audit ({h_end[:10]}...)")
print(">>> ALL OFFICIAL BENCHMARK VALUES VERIFIED 100% <<<")
