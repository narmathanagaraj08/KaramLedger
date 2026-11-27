import React, { useState } from 'react';
import {
  CreditCard,
  Plus,
  ArrowDownLeft,
  Search,
  CheckCircle,
  Calendar,
  Building,
  User,
  IndianRupee,
  Receipt,
  FileCheck,
} from 'lucide-react';
import { useBenchmark } from '../context/BenchmarkContext';
import { formatINR, formatNumber } from '../utils/formatters';
import { PageHeader } from '../components/common/PageHeader';
import { Badge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';

export const PaymentsPage: React.FC = () => {
  const { payments, customers, invoices, recordPayment } = useBenchmark();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState(customers[0]?.id || '');
  const [selectedInvoiceId, setSelectedInvoiceId] = useState(invoices[0]?.id || '');
  const [paymentAmount, setPaymentAmount] = useState<number>(3875);
  const [paymentMode, setPaymentMode] = useState<'NEFT/RTGS' | 'UPI' | 'Cheque' | 'Cash'>('UPI');
  const [referenceNo, setReferenceNo] = useState('UPI/88992211/Murugan');
  const [notes, setNotes] = useState('Final clearance payment against invoice');

  // Customer outstanding receivables summary
  const totalReceivables = customers.reduce((acc, c) => acc + c.currentBalance, 0);

  const handleRecordPayment = (e: React.FormEvent) => {
    e.preventDefault();
    const cust = customers.find((c) => c.id === selectedCustomerId) || customers[0];
    const inv = invoices.find((i) => i.id === selectedInvoiceId) || invoices[0];

    recordPayment({
      date: new Date().toISOString().split('T')[0],
      customerId: cust.id,
      customerName: cust.name,
      invoiceId: inv.id,
      invoiceNumber: inv.invoiceNumber,
      amount: Number(paymentAmount),
      paymentMode,
      referenceNo,
      notes,
    });

    setIsModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title="Payments & Accounts Receivable"
        subtitle="Customer collection receipts, invoice settlement, and real-time ledger balance reconciliation."
        action={
          <button
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-sm transition-all"
          >
            <Plus className="w-4 h-4" />
            Record Payment Receipt
          </button>
        }
      />

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
          <span className="text-xs text-slate-500 font-semibold uppercase">Total Invoiced</span>
          <div className="text-2xl font-bold text-slate-900 mt-1">₹7,875.00</div>
          <span className="text-[11px] text-slate-400 mt-0.5 block">1 Dispatched Invoice</span>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
          <span className="text-xs text-emerald-600 font-semibold uppercase">Collections Recorded</span>
          <div className="text-2xl font-bold text-emerald-700 mt-1">₹4,000.00</div>
          <span className="text-[11px] text-emerald-600 mt-0.5 block">Official Transaction 5: UPI</span>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
          <span className="text-xs text-rose-600 font-semibold uppercase">Net Receivables Balance</span>
          <div className="text-2xl font-bold text-rose-700 mt-1">{formatINR(totalReceivables)}</div>
          <span className="text-[11px] text-rose-500 mt-0.5 block">Retailer A Outstanding</span>
        </div>
      </div>

      {/* Customer Balances Snapshot */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-slate-900 text-sm">Customer Outstanding Ledger</h3>
            <p className="text-xs text-slate-500">Live outstanding balances against credit limits</p>
          </div>
          <span className="text-xs font-semibold bg-slate-100 text-slate-700 px-2.5 py-1 rounded-md">
            2 Active Accounts
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 text-slate-500 uppercase font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Customer Name</th>
                <th className="py-3 px-3">City & State</th>
                <th className="py-3 px-3">GSTIN</th>
                <th className="py-3 px-3 text-right">Credit Limit</th>
                <th className="py-3 px-3 text-right">Billed Invoices</th>
                <th className="py-3 px-3 text-right">Payments Received</th>
                <th className="py-3 px-3 text-right">Outstanding Balance</th>
                <th className="py-3 px-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {customers.map((cust) => {
                const isRetailerA = cust.id === 'CUST-001';
                const billed = isRetailerA ? 7875 : 0;
                const paid = isRetailerA ? 4000 : 0;

                return (
                  <tr key={cust.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-slate-900">
                      {cust.name}
                    </td>
                    <td className="py-3.5 px-3 text-slate-600">
                      {cust.city}, {cust.state}
                    </td>
                    <td className="py-3.5 px-3 font-mono text-slate-500">
                      {cust.gstin}
                    </td>
                    <td className="py-3.5 px-3 text-right font-medium text-slate-600">
                      {formatINR(cust.creditLimit, 0)}
                    </td>
                    <td className="py-3.5 px-3 text-right font-medium text-slate-800">
                      {formatINR(billed)}
                    </td>
                    <td className="py-3.5 px-3 text-right font-medium text-emerald-700">
                      {formatINR(paid)}
                    </td>
                    <td className="py-3.5 px-3 text-right">
                      <span className={`font-bold ${cust.currentBalance > 0 ? 'text-rose-600' : 'text-slate-600'}`}>
                        {formatINR(cust.currentBalance)}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      {cust.currentBalance > 0 ? (
                        <Badge variant="warning">Partial Balance</Badge>
                      ) : (
                        <Badge variant="success">Clear</Badge>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Payment Receipts Register */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-slate-900 text-sm">Payment Receipts Log</h3>
            <p className="text-xs text-slate-500">All recorded payments with bank/UPI references</p>
          </div>
          <span className="text-xs text-emerald-700 font-semibold bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200">
            Real-Time Bank Reconciliation
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 text-slate-500 uppercase font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Receipt # & Date</th>
                <th className="py-3 px-3">Customer</th>
                <th className="py-3 px-3">Invoice Ref</th>
                <th className="py-3 px-3">Payment Mode</th>
                <th className="py-3 px-3 font-mono">Reference / UTR #</th>
                <th className="py-3 px-3 text-right">Amount Received</th>
                <th className="py-3 px-4 text-center">Reconciliation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payments.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="py-3.5 px-4 font-mono">
                    <span className="font-bold text-slate-900 block">{p.paymentNumber}</span>
                    <span className="text-[11px] text-slate-400 font-sans">{p.date}</span>
                  </td>
                  <td className="py-3.5 px-3 font-semibold text-slate-800">
                    {p.customerName}
                  </td>
                  <td className="py-3.5 px-3 font-mono text-blue-700">
                    {p.invoiceNumber}
                  </td>
                  <td className="py-3.5 px-3">
                    <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-blue-50 text-blue-800 border border-blue-200">
                      {p.paymentMode}
                    </span>
                  </td>
                  <td className="py-3.5 px-3 font-mono text-slate-600">
                    {p.referenceNo}
                  </td>
                  <td className="py-3.5 px-3 text-right font-bold text-emerald-700 text-sm">
                    {formatINR(p.amount)}
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <Badge variant="success">Bank Verified</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Record Payment */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Record Customer Payment Receipt"
        subtitle="Capture incoming funds against outstanding GST invoices"
        maxWidth="lg"
      >
        <form onSubmit={handleRecordPayment} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Customer Account</label>
            <select
              value={selectedCustomerId}
              onChange={(e) => setSelectedCustomerId(e.target.value)}
              className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
            >
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} (Outstanding: {formatINR(c.currentBalance)})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Against Invoice</label>
              <select
                value={selectedInvoiceId}
                onChange={(e) => setSelectedInvoiceId(e.target.value)}
                className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 font-mono"
              >
                {invoices.map((inv) => (
                  <option key={inv.id} value={inv.id}>
                    {inv.invoiceNumber} (Bal: {formatINR(inv.amountOutstanding)})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Payment Mode</label>
              <select
                value={paymentMode}
                onChange={(e: any) => setPaymentMode(e.target.value)}
                className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 font-semibold"
              >
                <option value="UPI">UPI (Instant)</option>
                <option value="NEFT/RTGS">NEFT / RTGS</option>
                <option value="Cheque">Bank Cheque</option>
                <option value="Cash">Cash at Counter</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Amount Received (₹)</label>
            <input
              type="number"
              value={paymentAmount}
              onChange={(e) => setPaymentAmount(parseFloat(e.target.value) || 0)}
              className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 font-bold text-sm"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">UTR / Transaction Reference No.</label>
            <input
              type="text"
              value={referenceNo}
              onChange={(e) => setReferenceNo(e.target.value)}
              className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 font-mono"
              placeholder="e.g. UPI/1234567890/Bank"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Notes / Ledger Remarks</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold shadow-xs"
            >
              Post Payment Receipt
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
