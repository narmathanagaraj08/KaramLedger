import React, { useState, useEffect } from 'react';
import {
  GitBranch,
  Search,
  Printer,
  Package,
  Factory,
  Truck,
  Building2,
  Calendar,
  AlertCircle,
  CheckCircle2,
  Clock,
  ArrowRight,
  ShieldCheck,
  RefreshCw,
  Boxes,
  FileText,
  Layers,
  ArrowDownRight,
  ExternalLink,
} from 'lucide-react';
import { PageHeader } from '../components/common/PageHeader';
import { Badge } from '../components/common/Badge';
import { traceabilityApi, masterDataApi } from '../services/api';
import {
  BatchTraceabilityReport,
  ForwardTraceability,
  BackwardTraceability,
  RawMaterialLot,
} from '../types';
import { formatINR, formatNumber } from '../utils/formatters';

export const BatchTraceabilityPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'batch' | 'forward' | 'backward' | 'lots'>('batch');
  const [searchQuery, setSearchQuery] = useState<string>('KL-2026-B01');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Data states
  const [batchReport, setBatchReport] = useState<BatchTraceabilityReport | null>(null);
  const [forwardData, setForwardData] = useState<ForwardTraceability | null>(null);
  const [backwardData, setBackwardData] = useState<BackwardTraceability | null>(null);
  const [lots, setLots] = useState<RawMaterialLot[]>([]);

  // Initial load
  useEffect(() => {
    loadBatchReport('KL-2026-B01');
    loadLots();
  }, []);

  const loadLots = async () => {
    try {
      const data = await traceabilityApi.getLots();
      setLots(data);
    } catch (err) {
      console.error('Failed to load lots', err);
    }
  };

  const loadBatchReport = async (batchNum: string) => {
    setLoading(true);
    setError(null);
    try {
      const data = await traceabilityApi.getBatchReport(batchNum);
      setBatchReport(data);
      setActiveTab('batch');
    } catch (err: any) {
      setError(err.message || `Batch ${batchNum} not found.`);
      setBatchReport(null);
    } finally {
      setLoading(false);
    }
  };

  const loadForward = async (lotNum: string) => {
    setLoading(true);
    setError(null);
    try {
      const data = await traceabilityApi.getForwardTraceability(lotNum);
      setForwardData(data);
      setActiveTab('forward');
    } catch (err: any) {
      setError(err.message || `Lot ${lotNum} not found.`);
      setForwardData(null);
    } finally {
      setLoading(false);
    }
  };

  const loadBackward = async (orderNum: string) => {
    setLoading(true);
    setError(null);
    try {
      const data = await traceabilityApi.getBackwardTraceability(orderNum);
      setBackwardData(data);
      setActiveTab('backward');
    } catch (err: any) {
      setError(err.message || `Order ${orderNum} not found.`);
      setBackwardData(null);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;

    if (q.startsWith('KL-') || q.startsWith('BATCH-')) {
      loadBatchReport(q);
    } else if (q.startsWith('LOT-')) {
      loadForward(q);
    } else if (q.startsWith('SO-') || q.startsWith('INV-')) {
      loadBackward(q);
    } else {
      // Default try batch, then lot
      loadBatchReport(q);
    }
  };

  return (
    <div className="space-y-6 pb-12 print:p-0 print:space-y-4">
      {/* Page Header (Hidden when printing) */}
      <div className="print:hidden">
        <PageHeader
          title="Batch Traceability & Genealogy"
          subtitle="Full bidirectional genealogy: Supplier Lot → Production Batch → Finished Goods → Customer Dispatch."
          breadcrumbs={['Manufacturing & Tech', 'Batch Traceability']}
          action={
            <div className="flex items-center gap-3">
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition shadow-sm"
              >
                <Printer className="w-4 h-4 text-slate-500" />
                Print / Export Audit Sheet
              </button>
            </div>
          }
        />
      </div>

      {/* Search Bar & Quick Chips (Hidden when printing) */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm print:hidden">
        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder="Search by Batch # (e.g. KL-2026-B01), Lot # (LOT-...), or Order # (SO-2026-001)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-navy-600 bg-slate-50/50"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2 bg-navy-900 text-white rounded-lg text-sm font-semibold hover:bg-navy-800 transition flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
          >
            {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            Trace Genealogy
          </button>
        </form>

        {/* Quick Search Chips */}
        <div className="mt-3.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span className="font-semibold text-slate-700">Quick Audit Checks:</span>
          <button
            onClick={() => { setSearchQuery('KL-2026-B01'); loadBatchReport('KL-2026-B01'); }}
            className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md font-mono transition"
          >
            KL-2026-B01 (Benchmark Batch)
          </button>
          <button
            onClick={() => { setSearchQuery('SO-2026-001'); loadBackward('SO-2026-001'); }}
            className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-md font-mono transition"
          >
            SO-2026-001 (Retailer A)
          </button>
          <button
            onClick={() => { setSearchQuery('SO-2026-002'); loadBackward('SO-2026-002'); }}
            className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-md font-mono transition"
          >
            SO-2026-002 (Distributor B)
          </button>
          <button
            onClick={() => { setActiveTab('lots'); loadLots(); }}
            className="px-2.5 py-1 bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-md transition font-medium"
          >
            View All Raw Material Lots ({lots.length})
          </button>
        </div>
      </div>

      {/* Navigation Tabs (Hidden when printing) */}
      <div className="border-b border-slate-200 flex items-center gap-6 text-sm font-medium print:hidden">
        <button
          onClick={() => setActiveTab('batch')}
          className={`pb-3 border-b-2 transition ${
            activeTab === 'batch'
              ? 'border-navy-900 text-navy-900 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Batch Traceability Report
        </button>
        <button
          onClick={() => setActiveTab('forward')}
          className={`pb-3 border-b-2 transition ${
            activeTab === 'forward'
              ? 'border-navy-900 text-navy-900 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Forward Traceability (Lot → Dispatches)
        </button>
        <button
          onClick={() => setActiveTab('backward')}
          className={`pb-3 border-b-2 transition ${
            activeTab === 'backward'
              ? 'border-navy-900 text-navy-900 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Backward Traceability (Order → Lots)
        </button>
        <button
          onClick={() => setActiveTab('lots')}
          className={`pb-3 border-b-2 transition ${
            activeTab === 'lots'
              ? 'border-navy-900 text-navy-900 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Raw Material Lots Ledger
        </button>
      </div>

      {/* Error Notice */}
      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-sm flex items-center gap-2">
          <AlertCircle className="w-5 h-5 text-rose-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* TAB 1: BATCH TRACEABILITY REPORT */}
      {activeTab === 'batch' && batchReport && (
        <div className="space-y-6">
          {/* Printable Report Header */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2.5">
                  <h2 className="text-xl font-bold text-slate-900">
                    Production Batch: {batchReport.batch_number}
                  </h2>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                    batchReport.traceability_status === 'Complete'
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                      : batchReport.traceability_status === 'Partial'
                      ? 'bg-amber-100 text-amber-800 border border-amber-200'
                      : 'bg-slate-100 text-slate-800 border border-slate-300'
                  }`}>
                    {batchReport.traceability_status}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Product: <strong className="text-slate-800">{batchReport.product_name}</strong> | Production Date: {batchReport.production_date} | Supervisor: {batchReport.supervisor}
                </p>
              </div>

              <div className="text-right">
                <div className="text-xs text-slate-500">Good Packaged Output</div>
                <div className="text-2xl font-bold text-slate-900 font-mono">
                  {formatNumber(batchReport.good_quantity)} <span className="text-sm font-normal text-slate-500">pkts</span>
                </div>
                <div className="text-xs text-emerald-700 font-medium">
                  Cost: {formatINR(batchReport.cost_per_packet)}/pkt (Total: {formatINR(batchReport.total_batch_cost)})
                </div>
              </div>
            </div>

            {/* Legacy Stock Alert Notice */}
            {batchReport.legacy_notice && (
              <div className="mt-4 p-3.5 bg-amber-50/80 border border-amber-200 rounded-lg flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-800 leading-relaxed">
                  <strong className="font-semibold">Historical Benchmark Stock Protocol:</strong> {batchReport.legacy_notice}
                </div>
              </div>
            )}
          </div>

          {/* Section 1: Raw Material Lot Consumptions */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  1. Raw Material Inputs & Lot Genealogy
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Ingredients and packaging materials issued into Batch {batchReport.batch_number}.
                </p>
              </div>
              <span className="text-xs font-medium px-2.5 py-1 bg-slate-100 text-slate-700 rounded-md">
                {batchReport.material_consumptions.length} Materials Allocated
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs font-semibold text-slate-600 uppercase border-b border-slate-200">
                  <tr>
                    <th className="px-6 py-3">Material Name</th>
                    <th className="px-6 py-3">Lot Number</th>
                    <th className="px-6 py-3">Supplier Origin</th>
                    <th className="px-6 py-3 text-right">Quantity Consumed</th>
                    <th className="px-6 py-3 text-right">Rate</th>
                    <th className="px-6 py-3 text-right">Total Cost</th>
                    <th className="px-6 py-3">Allocation Method</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {batchReport.material_consumptions.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50/60 transition">
                      <td className="px-6 py-3.5 font-medium text-slate-900">
                        {c.material_name}
                      </td>
                      <td className="px-6 py-3.5 font-mono text-xs">
                        {c.is_legacy ? (
                          <span className="text-amber-700 font-semibold bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                            {c.lot_number}
                          </span>
                        ) : (
                          <span className="text-blue-700 font-semibold">{c.lot_number}</span>
                        )}
                      </td>
                      <td className="px-6 py-3.5 text-xs text-slate-600">
                        {c.supplier_name || '—'}
                      </td>
                      <td className="px-6 py-3.5 text-right font-mono font-semibold text-slate-900">
                        {c.quantity_consumed} {c.unit}
                      </td>
                      <td className="px-6 py-3.5 text-right font-mono text-slate-600">
                        {formatINR(c.unit_cost)}
                      </td>
                      <td className="px-6 py-3.5 text-right font-mono font-medium text-slate-900">
                        {formatINR(c.total_cost)}
                      </td>
                      <td className="px-6 py-3.5">
                        <span className="inline-flex px-2 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-700">
                          {c.allocation_method}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Section 2: Downstream Customer Dispatches */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  2. Downstream Customer Fulfillment & Dispatches
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Finished goods from Batch {batchReport.batch_number} dispatched to customers.
                </p>
              </div>
              <span className="text-xs font-medium px-2.5 py-1 bg-slate-100 text-slate-700 rounded-md">
                {batchReport.dispatch_allocations.length} Dispatch Allocation{batchReport.dispatch_allocations.length !== 1 ? 's' : ''}
              </span>
            </div>

            {batchReport.dispatch_allocations.length === 0 ? (
              <div className="p-8 text-center text-slate-500 text-sm">
                No customer dispatches recorded yet from this batch.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-xs font-semibold text-slate-600 uppercase border-b border-slate-200">
                    <tr>
                      <th className="px-6 py-3">Order Number</th>
                      <th className="px-6 py-3">Invoice Number</th>
                      <th className="px-6 py-3">Customer</th>
                      <th className="px-6 py-3">Dispatch Date</th>
                      <th className="px-6 py-3 text-right">Dispatched Quantity</th>
                      <th className="px-6 py-3">Trace Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {batchReport.dispatch_allocations.map((d) => (
                      <tr key={d.id} className="hover:bg-slate-50/60 transition">
                        <td className="px-6 py-3.5 font-medium text-slate-900">
                          {d.order_number}
                        </td>
                        <td className="px-6 py-3.5 font-mono text-xs text-slate-600">
                          {d.invoice_number || 'Pending'}
                        </td>
                        <td className="px-6 py-3.5 font-medium text-slate-800">
                          {d.customer_name}
                        </td>
                        <td className="px-6 py-3.5 text-slate-500 text-xs">{d.dispatch_date}</td>
                        <td className="px-6 py-3.5 text-right font-mono font-bold text-slate-900">
                          {formatNumber(d.dispatched_quantity)} pkts
                        </td>
                        <td className="px-6 py-3.5">
                          {d.is_legacy ? (
                            <span className="inline-flex px-2 py-0.5 rounded text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">
                              Legacy Benchmark Dispatch
                            </span>
                          ) : (
                            <span className="inline-flex px-2 py-0.5 rounded text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                              Verified Traceable
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: FORWARD TRACEABILITY */}
      {activeTab === 'forward' && forwardData && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900">
              Forward Traceability: Lot {forwardData.lot.lot_number}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Material: <strong className="text-slate-800">{forwardData.lot.material_name}</strong> | Supplier: {forwardData.lot.supplier_name || 'N/A'} | Received: {forwardData.lot.received_quantity} {forwardData.lot.unit} on {forwardData.lot.receipt_date}
            </p>

            {/* Visual Timeline Stepper */}
            <div className="mt-6 pt-6 border-t border-slate-100">
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4">
                Genealogy Progression Timeline
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {forwardData.traceability_flow.map((step, idx) => (
                  <div key={idx} className="bg-slate-50 rounded-lg p-4 border border-slate-200/80">
                    <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
                      <span className="font-semibold text-navy-800">Step {step.step}: {step.stage}</span>
                      <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-white border border-slate-200">
                        {step.badge}
                      </span>
                    </div>
                    <div className="text-sm font-semibold text-slate-900">{step.title}</div>
                    <div className="text-xs text-slate-600 mt-1">{step.entity} ({step.date})</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: BACKWARD TRACEABILITY */}
      {activeTab === 'backward' && backwardData && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900">
              Backward Genealogy: Order {backwardData.order_number}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Customer: <strong className="text-slate-800">{backwardData.customer_name}</strong> | Quantity: {backwardData.quantity_packets} pkts | Order Date: {backwardData.order_date}
            </p>

            {/* Visual Timeline Stepper */}
            <div className="mt-6 pt-6 border-t border-slate-100">
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4">
                Backward Provenance Chain (Customer → Batch → Raw Material Lots)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                {backwardData.traceability_flow.map((step, idx) => (
                  <div key={idx} className="bg-slate-50 rounded-lg p-4 border border-slate-200/80">
                    <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
                      <span className="font-semibold text-navy-800">Step {step.step}: {step.stage}</span>
                      <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-white border border-slate-200">
                        {step.badge}
                      </span>
                    </div>
                    <div className="text-sm font-semibold text-slate-900 truncate" title={step.title}>
                      {step.title}
                    </div>
                    <div className="text-xs text-slate-600 mt-1 truncate">{step.entity}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: RAW MATERIAL LOTS LEDGER */}
      {activeTab === 'lots' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Raw Material Lots Ledger
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Traceable material lots created from purchase inward goods receipt notes (GRN).
              </p>
            </div>
            <span className="text-xs font-medium px-2.5 py-1 bg-slate-100 text-slate-700 rounded-md">
              {lots.length} Lot{lots.length !== 1 ? 's' : ''}
            </span>
          </div>

          {lots.length === 0 ? (
            <div className="p-12 text-center text-slate-500 text-sm">
              <Boxes className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <p className="font-medium">No tracked purchase lots recorded yet.</p>
              <p className="text-xs text-slate-400 mt-1">
                New purchases entered via the Purchases module will automatically generate traceable lots.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs font-semibold text-slate-600 uppercase border-b border-slate-200">
                  <tr>
                    <th className="px-6 py-3">Lot Number</th>
                    <th className="px-6 py-3">Raw Material</th>
                    <th className="px-6 py-3">Supplier</th>
                    <th className="px-6 py-3">PO Number</th>
                    <th className="px-6 py-3">Receipt Date</th>
                    <th className="px-6 py-3 text-right">Received Qty</th>
                    <th className="px-6 py-3 text-right">Available Qty</th>
                    <th className="px-6 py-3 text-right">Unit Rate</th>
                    <th className="px-6 py-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {lots.map((lot) => (
                    <tr key={lot.id} className="hover:bg-slate-50/60 transition">
                      <td className="px-6 py-3.5 font-mono text-xs font-semibold text-blue-700">
                        {lot.lot_number}
                      </td>
                      <td className="px-6 py-3.5 font-medium text-slate-900">{lot.material_name}</td>
                      <td className="px-6 py-3.5 text-xs text-slate-600">{lot.supplier_name || '—'}</td>
                      <td className="px-6 py-3.5 font-mono text-xs">{lot.purchase_number || '—'}</td>
                      <td className="px-6 py-3.5 text-xs text-slate-500">{lot.receipt_date}</td>
                      <td className="px-6 py-3.5 text-right font-mono font-medium text-slate-900">
                        {lot.received_quantity} {lot.unit}
                      </td>
                      <td className="px-6 py-3.5 text-right font-mono font-bold text-slate-900">
                        {lot.available_quantity} {lot.unit}
                      </td>
                      <td className="px-6 py-3.5 text-right font-mono text-slate-700">
                        {formatINR(lot.unit_cost)}
                      </td>
                      <td className="px-6 py-3.5 text-center">
                        <span className={`inline-flex px-2 py-0.5 rounded text-xs font-semibold ${
                          lot.status === 'Active' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'
                        }`}>
                          {lot.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
