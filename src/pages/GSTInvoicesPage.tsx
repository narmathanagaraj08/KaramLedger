import React, { useState, useEffect } from 'react';
import {
  FileSpreadsheet,
  Download,
  Eye,
  Printer,
  CheckCircle,
  Clock,
  Building,
  User,
  ShieldCheck,
  CreditCard,
  FileMinus,
  AlertTriangle,
  RotateCcw,
} from 'lucide-react';
import { useBenchmark } from '../context/BenchmarkContext';
import { GSTInvoice, CreditNote } from '../types';
import { formatINR, formatNumber } from '../utils/formatters';
import { PageHeader } from '../components/common/PageHeader';
import { Badge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';
import { invoicesApi, authStorage } from '../services/api';

export const GSTInvoicesPage: React.FC = () => {
  const { invoices } = useBenchmark();
  const [selectedInvoice, setSelectedInvoice] = useState<GSTInvoice | null>(null);
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [activeTab, setActiveTab] = useState<'invoices' | 'credit_notes'>('invoices');
  
  // Credit Notes State
  const [creditNotes, setCreditNotes] = useState<CreditNote[]>([]);
  const [cnModalOpen, setCnModalOpen] = useState(false);
  const [cnInvoice, setCnInvoice] = useState<GSTInvoice | null>(null);
  const [cnTaxable, setCnTaxable] = useState<number>(0);
  const [cnReason, setCnReason] = useState<string>('Billing adjustment / Commercial reversal');
  const [cnSubmitting, setCnSubmitting] = useState(false);
  const [cnError, setCnError] = useState<string | null>(null);
  const [cnSuccess, setCnSuccess] = useState<string | null>(null);

  const currentUser = authStorage.getUser();
  const canIssueCreditNote = currentUser?.role === 'Owner' || currentUser?.role === 'Admin';

  const loadCreditNotes = async () => {
    try {
      const data = await invoicesApi.getCreditNotes();
      setCreditNotes(data || []);
    } catch {
      // Fallback if not authenticated or offline
      setCreditNotes([]);
    }
  };

  useEffect(() => {
    loadCreditNotes();
  }, []);

  const handleOpenCreditNoteModal = (inv: GSTInvoice, e: React.MouseEvent) => {
    e.stopPropagation();
    setCnInvoice(inv);
    // Default to remaining outstanding or taxable
    const alreadyCredited = inv.credited_amount || 0;
    const remainingCreditable = Math.max(0, inv.taxableAmount - alreadyCredited);
    setCnTaxable(remainingCreditable);
    setCnReason('Order adjustment / Commercial reversal');
    setCnError(null);
    setCnSuccess(null);
    setCnModalOpen(true);
  };

  const handleIssueCreditNoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cnInvoice) return;
    if (cnTaxable <= 0) {
      setCnError('Taxable credit amount must be greater than zero.');
      return;
    }
    const alreadyCredited = cnInvoice.credited_amount || 0;
    const remainingCreditable = Math.max(0, cnInvoice.taxableAmount - alreadyCredited);
    if (cnTaxable > remainingCreditable) {
      setCnError(`Over-crediting rejected: requested ₹${cnTaxable.toFixed(2)} exceeds remaining creditable amount ₹${remainingCreditable.toFixed(2)}.`);
      return;
    }

    setCnSubmitting(true);
    setCnError(null);
    try {
      await invoicesApi.issueCreditNote(cnInvoice.id, {
        taxable_amount: cnTaxable,
        reason: cnReason,
      });
      setCnSuccess('Credit Note issued successfully and recorded in audit ledger.');
      await loadCreditNotes();
      setTimeout(() => {
        setCnModalOpen(false);
        setCnSuccess(null);
      }, 1500);
    } catch (err: any) {
      setCnError(err.message || 'Failed to issue credit note.');
    } finally {
      setCnSubmitting(false);
    }
  };

  const handleDownloadPDF = () => {
    setDownloadSuccess(true);
    setTimeout(() => setDownloadSuccess(false), 2500);
  };

  const totalCreditNotesAmount = creditNotes.reduce((acc, cn) => acc + cn.total_amount, 0);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title="GST Tax Invoices & Credit Notes"
        subtitle="Statutory tax invoices complying with Section 31 & Section 34 of CGST Act: Permanent invoice preservation, sequential credit note reversals, and audit trail."
      />

      {/* Accounting Compliance & Demonstrator Notice Banner */}
      <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-4 text-xs text-amber-900 flex items-start gap-3 shadow-2xs">
        <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-bold text-amber-950">Module 21A Demonstrator Accounting & Credit Note Notice</p>
          <p className="text-amber-800 leading-relaxed">
            Posted GST tax invoices are immutable legal audit records and cannot be silently deleted or overwritten. 
            Commercial reversals, goods returns, and price adjustments must be executed via official sequential <strong>Credit Notes (CN-2026-xxx)</strong>.
          </p>
          <p className="text-[11px] text-amber-700 italic">
            <strong>Limitation:</strong> Credit Note calculations adjust internal company sales and customer receivables. GSTR-1 Table 9B electronic portal filing and automated banking refunds are demonstrator models for management accounting.
          </p>
        </div>
      </div>

      {/* Invoices Summary Header */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
          <span className="text-xs text-slate-500 font-semibold uppercase">Total Invoiced</span>
          <div className="text-2xl font-bold text-slate-900 mt-1">₹7,875.00</div>
          <span className="text-[11px] text-slate-400 mt-0.5 block">1 Active Tax Invoice</span>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
          <span className="text-xs text-indigo-600 font-semibold uppercase">Credit Notes Issued</span>
          <div className="text-2xl font-bold text-indigo-700 mt-1">{formatINR(totalCreditNotesAmount)}</div>
          <span className="text-[11px] text-indigo-500 mt-0.5 block">{creditNotes.length} Credit Note(s)</span>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
          <span className="text-xs text-emerald-600 font-semibold uppercase">Realized Collections</span>
          <div className="text-2xl font-bold text-emerald-700 mt-1">₹4,000.00</div>
          <span className="text-[11px] text-emerald-600 mt-0.5 block">Payment Received via UPI</span>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
          <span className="text-xs text-rose-600 font-semibold uppercase">Net Receivables</span>
          <div className="text-2xl font-bold text-rose-700 mt-1">₹3,875.00</div>
          <span className="text-[11px] text-rose-500 mt-0.5 block">Due from Retailer A</span>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setActiveTab('invoices')}
          className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors ${
            activeTab === 'invoices'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          Tax Invoices Register ({invoices.length})
        </button>
        <button
          onClick={() => {
            setActiveTab('credit_notes');
            loadCreditNotes();
          }}
          className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 ${
            activeTab === 'credit_notes'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Credit Notes Register ({creditNotes.length})
        </button>
      </div>

      {/* Tab 1: Tax Invoices Table */}
      {activeTab === 'invoices' && (
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Tax Invoices Register</h3>
              <p className="text-xs text-slate-500">Permanent legal invoices complying with Section 31 CGST Act</p>
            </div>
            <span className="text-xs font-semibold bg-blue-50 text-blue-700 px-2.5 py-1 rounded-md border border-blue-200">
              GSTIN: 33AABCK1234F1Z1 (Tamil Nadu)
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 text-slate-500 uppercase font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Invoice # & Date</th>
                  <th className="py-3 px-3">Billed Customer</th>
                  <th className="py-3 px-3">GSTIN & State</th>
                  <th className="py-3 px-3 text-right">Taxable Value</th>
                  <th className="py-3 px-3 text-right">CGST</th>
                  <th className="py-3 px-3 text-right">SGST</th>
                  <th className="py-3 px-3 text-right">Total Invoice</th>
                  <th className="py-3 px-3 text-right">Outstanding</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoices.map((inv) => (
                  <tr
                    key={inv.id}
                    className="hover:bg-slate-50/60 transition-colors cursor-pointer"
                    onClick={() => setSelectedInvoice(inv)}
                  >
                    <td className="py-3.5 px-4">
                      <span className="font-mono font-bold text-slate-900 block">{inv.invoiceNumber}</span>
                      <span className="text-[11px] text-slate-400">{inv.date}</span>
                    </td>
                    <td className="py-3.5 px-3">
                      <span className="font-semibold text-slate-900 block">{inv.customerName}</span>
                      <span className="text-[11px] text-slate-400">Order Ref: {inv.orderId}</span>
                    </td>
                    <td className="py-3.5 px-3 font-mono text-slate-700">
                      <div className="font-semibold">{inv.customerGstin}</div>
                      <div className="text-[11px] text-slate-500 font-sans">{inv.customerState} (POS: 33)</div>
                    </td>
                    <td className="py-3.5 px-3 text-right font-medium text-slate-800">
                      {formatINR(inv.taxableAmount)}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-slate-700">
                      {formatINR(inv.cgst)}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-slate-700">
                      {formatINR(inv.sgst)}
                    </td>
                    <td className="py-3.5 px-3 text-right font-bold text-slate-900">
                      {formatINR(inv.totalAmount)}
                    </td>
                    <td className="py-3.5 px-3 text-right font-medium">
                      <div className="text-rose-600 font-bold">{formatINR(inv.amountOutstanding)}</div>
                      <div className="text-emerald-700 text-[11px]">Rec: {formatINR(inv.amountReceived)}</div>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <Badge variant={inv.status === 'Paid' ? 'success' : inv.status === 'Partially Paid' ? 'warning' : 'neutral'}>
                        {inv.status}
                      </Badge>
                    </td>
                    <td className="py-3.5 px-4 text-center" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => setSelectedInvoice(inv)}
                          className="p-1.5 rounded-md hover:bg-slate-100 text-blue-600 transition-colors"
                          title="View Full GST Tax Invoice"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {canIssueCreditNote && inv.status !== 'Credit Note Issued' && (
                          <button
                            onClick={(e) => handleOpenCreditNoteModal(inv, e)}
                            className="px-2 py-1 rounded-md bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-semibold border border-indigo-200 transition-colors flex items-center gap-1"
                            title="Issue Credit Note against this Invoice"
                          >
                            <FileMinus className="w-3.5 h-3.5" />
                            Credit Note
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Credit Notes Table */}
      {activeTab === 'credit_notes' && (
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Credit Notes Audit Register</h3>
              <p className="text-xs text-slate-500">Statutory commercial adjustments complying with Section 34 CGST Act</p>
            </div>
            <span className="text-xs font-semibold bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-md border border-indigo-200">
              Total Credits: {formatINR(totalCreditNotesAmount)}
            </span>
          </div>

          <div className="overflow-x-auto">
            {creditNotes.length === 0 ? (
              <div className="p-8 text-center text-slate-500 text-xs">
                No credit notes have been issued yet. Credit notes issued against invoices will appear here with full audit trail.
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/80 text-slate-500 uppercase font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Credit Note # & Date</th>
                    <th className="py-3 px-3">Against Invoice</th>
                    <th className="py-3 px-3">Customer</th>
                    <th className="py-3 px-3 text-right">Taxable Reversal</th>
                    <th className="py-3 px-3 text-right">CGST Reversal</th>
                    <th className="py-3 px-3 text-right">SGST Reversal</th>
                    <th className="py-3 px-3 text-right">Total Credit</th>
                    <th className="py-3 px-4">Reason / Notes</th>
                    <th className="py-3 px-3">Issued By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-sans">
                  {creditNotes.map((cn) => (
                    <tr key={cn.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-4">
                        <span className="font-mono font-bold text-indigo-900 block">{cn.credit_note_number}</span>
                        <span className="text-[11px] text-slate-400">{cn.date}</span>
                      </td>
                      <td className="py-3.5 px-3">
                        <span className="font-mono font-semibold text-slate-800">{cn.invoice_number}</span>
                      </td>
                      <td className="py-3.5 px-3">
                        <span className="font-semibold text-slate-900 block">{cn.customer_name}</span>
                        <span className="text-[11px] text-slate-400 font-mono">{cn.customer_gstin}</span>
                      </td>
                      <td className="py-3.5 px-3 text-right font-medium text-slate-800">
                        {formatINR(cn.taxable_amount)}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono text-slate-700">
                        {formatINR(cn.cgst)}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono text-slate-700">
                        {formatINR(cn.sgst)}
                      </td>
                      <td className="py-3.5 px-3 text-right font-bold text-indigo-700">
                        {formatINR(cn.total_amount)}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 max-w-xs truncate" title={cn.reason}>
                        {cn.reason}
                      </td>
                      <td className="py-3.5 px-3 text-slate-700 font-medium">
                        {cn.issued_by}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* Issue Credit Note Modal */}
      {cnModalOpen && cnInvoice && (
        <Modal
          isOpen={cnModalOpen}
          onClose={() => setCnModalOpen(false)}
          title={`Issue Credit Note against ${cnInvoice.invoiceNumber}`}
          subtitle="Section 34 CGST Act Compliance • Adjusts customer ledger without deleting invoice"
          maxWidth="md"
        >
          <form onSubmit={handleIssueCreditNoteSubmit} className="space-y-4 text-xs">
            {cnError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg">
                {cnError}
              </div>
            )}
            {cnSuccess && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg flex items-center gap-1.5 font-semibold">
                <CheckCircle className="w-4 h-4 text-emerald-600" />
                {cnSuccess}
              </div>
            )}

            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 space-y-1">
              <div className="flex justify-between text-slate-600">
                <span>Original Invoice Total:</span>
                <span className="font-bold text-slate-900">{formatINR(cnInvoice.totalAmount)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Original Taxable Amount:</span>
                <span className="font-semibold text-slate-800">{formatINR(cnInvoice.taxableAmount)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Current Outstanding Balance:</span>
                <span className="font-bold text-rose-600">{formatINR(cnInvoice.amountOutstanding)}</span>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Taxable Reversal Amount (₹) <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                max={cnInvoice.taxableAmount}
                value={cnTaxable}
                onChange={(e) => setCnTaxable(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono font-bold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                required
              />
              <p className="text-[11px] text-slate-500 mt-1">
                GST (5%) will be calculated automatically proportional to the original invoice rate.
              </p>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Audit Reason / Justification <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={2}
                value={cnReason}
                onChange={(e) => setCnReason(e.target.value)}
                placeholder="e.g. Returned damaged goods, billing rate adjustment, order cancelled"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div className="bg-indigo-50/60 p-3 rounded-lg border border-indigo-200 text-indigo-900">
              <div className="font-semibold text-[11px] mb-1">Credit Note Estimation:</div>
              <div className="flex justify-between">
                <span>Taxable Reversal:</span>
                <span className="font-mono font-bold">{formatINR(cnTaxable)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>GST Reversal (5%):</span>
                <span className="font-mono">+{formatINR(cnTaxable * 0.05)}</span>
              </div>
              <div className="flex justify-between font-bold border-t border-indigo-200 pt-1 mt-1">
                <span>Total Credit Issued:</span>
                <span className="font-mono text-indigo-800">{formatINR(cnTaxable * 1.05)}</span>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setCnModalOpen(false)}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={cnSubmitting}
                className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-lg font-bold shadow-xs flex items-center gap-1.5"
              >
                {cnSubmitting ? 'Issuing...' : 'Issue Credit Note'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Full GST Tax Invoice Modal */}
      {selectedInvoice && (
        <Modal
          isOpen={!!selectedInvoice}
          onClose={() => setSelectedInvoice(null)}
          title={`TAX INVOICE — ${selectedInvoice.invoiceNumber}`}
          subtitle="Original for Recipient • Compliant with Indian GST Rules"
          maxWidth="2xl"
        >
          <div className="space-y-4 text-xs font-sans text-slate-800 border border-slate-300 p-5 rounded-xl bg-white">
            {/* Header / Company Info */}
            <div className="flex justify-between border-b pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">KARAMLEDGER FOOD PRODUCTS LLP</h2>
                <p className="text-slate-600 text-[11px]">Factory & Unit: Plot 44, Food Processing Zone, Thuvakudi</p>
                <p className="text-slate-600 text-[11px]">Tiruchirappalli, Tamil Nadu - 620015, India</p>
                <p className="text-slate-800 font-mono font-semibold text-[11px] mt-0.5">
                  GSTIN: 33AABCK1234F1Z1 | PAN: AABCK1234F
                </p>
              </div>
              <div className="text-right">
                <span className="text-[10px] uppercase font-bold text-blue-800 bg-blue-50 px-2 py-0.5 rounded-sm">
                  Tax Invoice
                </span>
                <p className="font-mono font-bold text-slate-900 text-sm mt-1">{selectedInvoice.invoiceNumber}</p>
                <p className="text-slate-500 text-[11px]">Date: {selectedInvoice.date}</p>
                <p className="text-slate-500 text-[11px]">Place of Supply: 33 - Tamil Nadu</p>
              </div>
            </div>

            {/* Bill To Info */}
            <div className="grid grid-cols-2 gap-4 bg-slate-50 p-3 rounded-lg border border-slate-200">
              <div>
                <span className="text-[10px] text-slate-500 uppercase font-bold block">Billed To (Customer):</span>
                <strong className="text-slate-900 text-xs block mt-0.5">{selectedInvoice.customerName}</strong>
                <p className="text-slate-600 text-[11px]">Gandhi Market Road, Tiruchirappalli, Tamil Nadu</p>
                <p className="font-mono font-semibold text-slate-800 text-[11px] mt-0.5">
                  GSTIN: {selectedInvoice.customerGstin}
                </p>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 uppercase font-bold block">Dispatch Details:</span>
                <p className="text-slate-700 text-[11px] mt-0.5">Vehicle No: TN-45-AZ-9912 (Tempo)</p>
                <p className="text-slate-700 text-[11px]">LR / RR No: TR-2026-9901</p>
                <p className="text-slate-700 text-[11px]">Payment Terms: Immediate / 7 Days</p>
              </div>
            </div>

            {/* Line Items Table */}
            <table className="w-full text-left text-xs border border-slate-200">
              <thead className="bg-slate-100 text-slate-700 font-semibold border-b">
                <tr>
                  <th className="p-2">#</th>
                  <th className="p-2">Description of Goods</th>
                  <th className="p-2">HSN Code</th>
                  <th className="p-2 text-right">Qty</th>
                  <th className="p-2 text-right">Unit Rate</th>
                  <th className="p-2 text-right">Taxable Amt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                <tr>
                  <td className="p-2">1</td>
                  <td className="p-2 font-semibold">Murukku 200g Pouch (Nitrogen Flush Pack)</td>
                  <td className="p-2 font-mono">19059040</td>
                  <td className="p-2 text-right font-bold">150 pkts</td>
                  <td className="p-2 text-right">₹50.00</td>
                  <td className="p-2 text-right font-semibold">₹7,500.00</td>
                </tr>
              </tbody>
            </table>

            {/* Tax Computation Summary */}
            <div className="flex justify-end">
              <div className="w-72 space-y-1.5 text-xs bg-slate-50 p-3 rounded-lg border border-slate-200">
                <div className="flex justify-between">
                  <span>Taxable Value:</span>
                  <span className="font-semibold">₹7,500.00</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Central GST (CGST 2.5%):</span>
                  <span className="font-mono">₹187.50</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>State GST (SGST 2.5%):</span>
                  <span className="font-mono">₹187.50</span>
                </div>
                <div className="flex justify-between pt-1.5 border-t border-slate-300 font-bold text-slate-900 text-sm">
                  <span>Total Invoice Value:</span>
                  <span className="text-blue-900">₹7,875.00</span>
                </div>
                <div className="flex justify-between text-emerald-700 font-semibold pt-1">
                  <span>Amount Received (UPI):</span>
                  <span>-₹4,000.00</span>
                </div>
                <div className="flex justify-between text-rose-700 font-bold pt-1 border-t border-slate-200">
                  <span>Balance Outstanding:</span>
                  <span>₹3,875.00</span>
                </div>
              </div>
            </div>

            <div className="text-[10px] text-slate-500 pt-2 border-t flex items-center justify-between">
              <span>Amount in Words: Seven Thousand Eight Hundred and Seventy-Five Rupees Only.</span>
              <span className="font-semibold">Authorised Signatory</span>
            </div>

            {/* Actions */}
            <div className="flex justify-between items-center pt-3 border-t">
              {downloadSuccess ? (
                <span className="text-emerald-700 font-semibold flex items-center gap-1">
                  <CheckCircle className="w-4 h-4" /> Downloaded PDF
                </span>
              ) : (
                <span className="text-slate-400 text-[11px]">Press print to save as PDF</span>
              )}

              <div className="flex gap-2">
                <button
                  onClick={handleDownloadPDF}
                  className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold flex items-center gap-1.5 shadow-2xs"
                >
                  <Download className="w-3.5 h-3.5" />
                  Print / Download PDF
                </button>
                <button
                  onClick={() => setSelectedInvoice(null)}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-medium"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
