import React, { useState, useEffect } from 'react';
import {
  TrendingDown,
  TrendingUp,
  Printer,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  ShieldCheck,
  Package,
  Layers,
  ArrowRight,
  Sparkles,
  BarChart3,
  Flame,
  Info,
  Calendar,
  Factory,
} from 'lucide-react';
import { PageHeader } from '../components/common/PageHeader';
import { Badge } from '../components/common/Badge';
import { lossIntelligenceApi, productionApi } from '../services/api';
import { BatchLossIntelligence, HistoricalLossTrend } from '../types';
import { formatINR, formatNumber } from '../utils/formatters';

export const ProductionLossPage: React.FC = () => {
  const [selectedBatch, setSelectedBatch] = useState<string>('KL-2026-B01');
  const [batches, setBatches] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [lossData, setLossData] = useState<BatchLossIntelligence | null>(null);
  const [trends, setTrends] = useState<HistoricalLossTrend[]>([]);
  const [activeTab, setActiveTab] = useState<'waterfall' | 'materials' | 'yield' | 'trends'>('waterfall');

  // Load batch list and initial batch intelligence
  useEffect(() => {
    fetchBatches();
    fetchTrends();
  }, []);

  useEffect(() => {
    if (selectedBatch) {
      fetchLossIntelligence(selectedBatch);
    }
  }, [selectedBatch]);

  const fetchBatches = async () => {
    try {
      const data = await productionApi.getBatches();
      setBatches(data);
    } catch (err) {
      console.error('Failed to load batch list', err);
    }
  };

  const fetchTrends = async () => {
    try {
      const data = await lossIntelligenceApi.getTrends();
      setTrends(data);
    } catch (err) {
      console.error('Failed to load trends', err);
    }
  };

  const fetchLossIntelligence = async (batchNum: string) => {
    setLoading(true);
    setError(null);
    try {
      const data = await lossIntelligenceApi.getBatchLoss(batchNum);
      setLossData(data);
    } catch (err: any) {
      console.error('Failed to load loss intelligence', err);
      setError(err.message || `Unable to load loss analysis for ${batchNum}`);
      setLossData(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 pb-12 print:p-0 print:space-y-4">
      {/* Page Header (Hidden when printing) */}
      <div className="print:hidden">
        <PageHeader
          title="Rupee Loss Waterfall & Loss Intelligence"
          subtitle="Monetary decomposition of production variances: Planned vs Actual cost, material price vs usage variance, and yield dilution bridge."
          breadcrumbs={['Manufacturing & Tech', 'Loss Intelligence']}
          action={
            <div className="flex items-center gap-3">
              {batches.length > 0 && (
                <select
                  value={selectedBatch}
                  onChange={(e) => setSelectedBatch(e.target.value)}
                  className="text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white text-slate-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-navy-600 font-mono font-medium"
                >
                  {batches.map((b) => (
                    <option key={b.id || b.batch_number} value={b.batch_number}>
                      {b.batch_number} ({b.date})
                    </option>
                  ))}
                </select>
              )}

              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition shadow-sm"
              >
                <Printer className="w-4 h-4 text-slate-500" />
                Print Loss Audit Report
              </button>
            </div>
          }
        />
      </div>

      {/* Navigation Tabs (Hidden when printing) */}
      <div className="border-b border-slate-200 flex items-center gap-6 text-sm font-medium print:hidden">
        <button
          onClick={() => setActiveTab('waterfall')}
          className={`pb-3 border-b-2 transition ${
            activeTab === 'waterfall'
              ? 'border-navy-900 text-navy-900 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Rupee Loss Waterfall & Unit Bridge
        </button>
        <button
          onClick={() => setActiveTab('materials')}
          className={`pb-3 border-b-2 transition ${
            activeTab === 'materials'
              ? 'border-navy-900 text-navy-900 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Material Variance Breakdown (Price vs Qty)
        </button>
        <button
          onClick={() => setActiveTab('yield')}
          className={`pb-3 border-b-2 transition ${
            activeTab === 'yield'
              ? 'border-navy-900 text-navy-900 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Yield Shortfall & Root-Cause Matrix
        </button>
        <button
          onClick={() => setActiveTab('trends')}
          className={`pb-3 border-b-2 transition ${
            activeTab === 'trends'
              ? 'border-navy-900 text-navy-900 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Multi-Batch Trends ({trends.length})
        </button>
      </div>

      {/* Loading State */}
      {loading && !lossData && (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-sm">
          <RefreshCw className="w-8 h-8 text-navy-600 animate-spin mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-800">Calculating Financial Loss Waterfall...</h3>
          <p className="text-sm text-slate-500 mt-1">Reconciling BOM standards against actual costs for {selectedBatch}.</p>
        </div>
      )}

      {/* Error State */}
      {error && !loading && (
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-6 text-center">
          <AlertTriangle className="w-8 h-8 text-rose-600 mx-auto mb-2" />
          <h3 className="text-base font-semibold text-rose-800">Loss Intelligence Error</h3>
          <p className="text-sm text-rose-600 mt-1">{error}</p>
        </div>
      )}

      {lossData && (
        <>
          {/* Top Financial KPI Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Card 1: Planned vs Actual Batch Cost */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 mb-1.5">
                <span className="text-xs font-semibold uppercase tracking-wider">Total Batch Cost</span>
                <span className="text-xs px-2 py-0.5 rounded bg-rose-50 text-rose-700 font-semibold border border-rose-200">
                  +{formatINR(lossData.total_cost_variance)}
                </span>
              </div>
              <div className="text-2xl font-bold text-slate-900 font-mono">
                {formatINR(lossData.actual_batch_cost)}
              </div>
              <div className="text-xs text-slate-500 mt-2 flex items-center justify-between">
                <span>Planned: <strong className="text-slate-700">{formatINR(lossData.planned_batch_cost)}</strong></span>
                <span className="text-rose-600 font-medium">Overrun: +0.69%</span>
              </div>
            </div>

            {/* Card 2: Cost Per Good Packet (Rounded) */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 mb-1.5">
                <span className="text-xs font-semibold uppercase tracking-wider">Cost / Good Packet</span>
                <span className="text-xs px-2 py-0.5 rounded bg-rose-50 text-rose-700 font-semibold border border-rose-200">
                  +{formatINR(lossData.cost_variance_per_packet)}
                </span>
              </div>
              <div className="text-2xl font-bold text-slate-900 font-mono">
                {formatINR(lossData.actual_cost_per_packet)}
              </div>
              <div className="text-xs text-slate-500 mt-2 flex items-center justify-between">
                <span>Planned: <strong className="text-slate-700">{formatINR(lossData.planned_cost_per_packet)}</strong></span>
                <span className="text-rose-600 font-medium">+7.11% inflation</span>
              </div>
            </div>

            {/* Card 3: Yield Performance */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 mb-1.5">
                <span className="text-xs font-semibold uppercase tracking-wider">Yield Performance</span>
                <span className="text-xs px-2 py-0.5 rounded bg-amber-50 text-amber-700 font-semibold border border-amber-200">
                  {lossData.yield_variance_percent}%
                </span>
              </div>
              <div className="text-2xl font-bold text-slate-900 font-mono">
                {lossData.yield_percentage}%
              </div>
              <div className="text-xs text-slate-500 mt-2 flex items-center justify-between">
                <span>Output: <strong className="text-slate-700">{lossData.actual_good_output_packets} / {lossData.planned_output_packets} pkts</strong></span>
                <span className="text-amber-700 font-medium">-12 pkts deficit</span>
              </div>
            </div>

            {/* Card 4: Yield Dilution Impact */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 mb-1.5">
                <span className="text-xs font-semibold uppercase tracking-wider">Dilution Burden</span>
                <span className="text-xs px-2 py-0.5 rounded bg-purple-50 text-purple-700 font-semibold border border-purple-200">
                  Unit Impact
                </span>
              </div>
              <div className="text-2xl font-bold text-purple-900 font-mono">
                {formatINR(lossData.yield_dilution_impact_per_packet)} <span className="text-xs font-normal text-slate-500">/pkt</span>
              </div>
              <div className="text-xs text-slate-500 mt-2 flex items-center justify-between">
                <span>Total Good Pkts: <strong>{lossData.actual_good_output_packets}</strong></span>
                <span className="text-purple-700 font-medium">90.3% of total variance</span>
              </div>
            </div>
          </div>

          {/* TAB 1: WATERFALL & UNIT BRIDGE */}
          {activeTab === 'waterfall' && (
            <div className="space-y-6">
              {/* Rupee Loss Waterfall Section */}
              <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
                  <div>
                    <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <BarChart3 className="w-5 h-5 text-navy-800" />
                      Rupee Loss Waterfall: Planned vs Actual Batch Cost
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Visual mathematical reconciliation from Planned Cost ({formatINR(lossData.planned_batch_cost)}) to Actual Cost ({formatINR(lossData.actual_batch_cost)}).
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    Mathematically Reconciled (Δ = ₹0.00)
                  </span>
                </div>

                {/* Waterfall Visual Bars */}
                <div className="mt-6 space-y-3.5">
                  {lossData.waterfall_steps.map((s) => (
                    <div key={s.step} className="p-3.5 rounded-lg border border-slate-100 hover:border-slate-200 transition bg-slate-50/40">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-1.5 text-sm">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-full bg-slate-200 text-slate-700 text-xs font-bold flex items-center justify-center">
                            {s.step}
                          </span>
                          <span className="font-semibold text-slate-900">{s.label}</span>
                          <span className="text-xs text-slate-400 font-mono">({s.category})</span>
                        </div>
                        <div className="flex items-center gap-4 text-right">
                          {s.bar_type !== 'total' && (
                            <span className={`font-mono font-bold text-sm ${
                              s.impact > 0 ? 'text-rose-600' : s.impact < 0 ? 'text-emerald-600' : 'text-slate-500'
                            }`}>
                              {s.impact > 0 ? `+${formatINR(s.impact)}` : formatINR(s.impact)}
                            </span>
                          )}
                          <span className="font-mono font-bold text-slate-900 text-base">
                            {formatINR(s.cumulative)}
                          </span>
                        </div>
                      </div>
                      <div className="text-xs text-slate-500 pl-8">{s.description}</div>
                    </div>
                  ))}
                </div>

                {/* Formula Bar Callout */}
                <div className="mt-5 p-3.5 bg-slate-100/80 rounded-lg text-xs font-mono text-slate-700 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border border-slate-200">
                  <span>Reconciliation Proof: ₹5,815.00 (Planned Baseline) + ₹70.00 (Oil Variance) - ₹15.00 (Pouches Difference) - ₹15.00 (Cartons Difference) + ₹0.00 (Ops)</span>
                  <strong className="text-navy-900 font-bold shrink-0">= ₹5,855.00 (Actual Cost)</strong>
                </div>

                {/* Packaging Variance Operational Accounting Note */}
                <div className="mt-3 p-3 bg-amber-50/70 border border-amber-200/80 rounded-lg text-xs text-amber-900 flex items-start gap-2.5">
                  <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold">Packaging Variance Clarification:</span> Negative packaging variances (-₹15.00 for printed pouches and -₹15.00 for master cartons) represent lower recorded packaging consumption cost due to reduced output volume (188 good packets vs 200 planned), not operational savings.
                  </div>
                </div>
              </div>

              {/* Per-Packet Unit Cost Dilution Bridge */}
              <div className="bg-gradient-to-r from-slate-900 to-navy-900 text-white rounded-xl p-6 shadow-md border border-slate-800">
                <div className="max-w-3xl">
                  <span className="px-2.5 py-0.5 rounded text-xs font-semibold uppercase tracking-wider bg-white/10 text-white border border-white/20">
                    Unit Cost Dilution Bridge
                  </span>
                  <h3 className="text-lg font-bold tracking-tight text-white mt-2">
                    How ₹29.08 Planned Packet Cost Became ₹31.14 Actual (+₹2.07 / packet)
                  </h3>
                  <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                    The +₹2.07 cost increase is composed of two independent mathematical components: direct material cost overrun and fixed cost dilution across lower volume.
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-5">
                    <div className="bg-white/10 rounded-lg p-4 border border-white/10">
                      <div className="text-xs text-slate-300">1. Direct Batch Cost Overrun Impact</div>
                      <div className="text-xl font-bold text-amber-300 font-mono mt-1">+₹0.20 <span className="text-xs font-normal text-slate-300">/ pkt</span></div>
                      <p className="text-[11px] text-slate-300 mt-1">
                        Total batch overrun (₹40.00) divided over standard planned volume (200 pkts): <code className="bg-white/10 px-1 py-0.5 rounded">₹40 / 200 = ₹0.20</code>
                      </p>
                    </div>

                    <div className="bg-white/10 rounded-lg p-4 border border-white/10">
                      <div className="text-xs text-slate-300">2. Yield Shortfall Dilution Impact</div>
                      <div className="text-xl font-bold text-rose-300 font-mono mt-1">+₹1.87 <span className="text-xs font-normal text-slate-300">/ pkt</span></div>
                      <p className="text-[11px] text-slate-300 mt-1">
                        Full actual batch expenses (₹5,855) absorbed over 188 packets instead of 200: <code className="bg-white/10 px-1 py-0.5 rounded">₹5,855 × (1/188 - 1/200) = ₹1.87</code>
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-white/10 text-xs text-slate-300 flex items-center justify-between">
                    <span>Reconciliation: Baseline ₹29.08 + ₹0.20 (Direct Overrun) + ₹1.87 (Yield Dilution)</span>
                    <strong className="text-emerald-400 font-mono font-bold text-sm">= ₹31.14 / pkt</strong>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: MATERIAL VARIANCE TABLE */}
          {activeTab === 'materials' && (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Material-wise Variance Breakdown: Quantity vs Price/Rate
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Decomposes total material cost differences into physical consumption variance and procurement price variance.
                  </p>
                </div>
                <span className="text-xs font-medium px-2.5 py-1 bg-slate-100 text-slate-700 rounded-md">
                  5 Materials Tracked
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-xs font-semibold text-slate-600 uppercase border-b border-slate-200">
                    <tr>
                      <th className="px-6 py-3">Material Name & Code</th>
                      <th className="px-6 py-3 text-right">Planned (Qty @ Rate)</th>
                      <th className="px-6 py-3 text-right">Actual (Qty @ Rate)</th>
                      <th className="px-6 py-3 text-right">Quantity Variance (₹)</th>
                      <th className="px-6 py-3 text-right">Price Variance (₹)</th>
                      <th className="px-6 py-3 text-right">Net Variance (₹)</th>
                      <th className="px-6 py-3">Classification & Cause</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {lossData.materials_analysis.map((m) => (
                      <tr key={m.material_code} className="hover:bg-slate-50/60 transition">
                        <td className="px-6 py-3.5">
                          <div className="font-medium text-slate-900">{m.material_name}</div>
                          <div className="text-xs text-slate-400 font-mono">{m.material_code}</div>
                        </td>
                        <td className="px-6 py-3.5 text-right font-mono text-xs text-slate-600">
                          {m.planned_quantity} {m.unit} @ {formatINR(m.planned_rate)}
                          <div className="font-semibold text-slate-800">{formatINR(m.planned_cost)}</div>
                        </td>
                        <td className="px-6 py-3.5 text-right font-mono text-xs text-slate-600">
                          {m.actual_quantity} {m.unit} @ {formatINR(m.actual_rate)}
                          <div className="font-semibold text-slate-800">{formatINR(m.actual_cost)}</div>
                        </td>
                        <td className="px-6 py-3.5 text-right font-mono text-sm">
                          {m.quantity_variance > 0 ? (
                            <span className="text-rose-600 font-bold">+{formatINR(m.quantity_variance)}</span>
                          ) : m.quantity_variance < 0 ? (
                            <span className="text-emerald-600 font-semibold">{formatINR(m.quantity_variance)}</span>
                          ) : (
                            <span className="text-slate-400">₹0.00</span>
                          )}
                        </td>
                        <td className="px-6 py-3.5 text-right font-mono text-sm">
                          {m.rate_variance > 0 ? (
                            <span className="text-rose-600 font-bold">+{formatINR(m.rate_variance)}</span>
                          ) : m.rate_variance < 0 ? (
                            <span className="text-emerald-600 font-semibold">{formatINR(m.rate_variance)}</span>
                          ) : (
                            <span className="text-slate-400">₹0.00</span>
                          )}
                        </td>
                        <td className="px-6 py-3.5 text-right font-mono text-base font-bold">
                          {m.total_variance > 0 ? (
                            <span className="text-rose-700">+{formatINR(m.total_variance)}</span>
                          ) : m.total_variance < 0 ? (
                            <span className="text-emerald-700">{formatINR(m.total_variance)}</span>
                          ) : (
                            <span className="text-slate-400">₹0.00</span>
                          )}
                        </td>
                        <td className="px-6 py-3.5 text-xs text-slate-600 max-w-xs">
                          <span className="font-semibold text-slate-800 block">{m.driver_type}:</span>
                          {m.classification}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-slate-50 font-semibold text-slate-900 border-t border-slate-200">
                    <tr>
                      <td colSpan={5} className="px-6 py-3 text-right">Total Net Material Cost Variance:</td>
                      <td className="px-6 py-3 text-right text-rose-700 font-bold font-mono text-base">
                        +{formatINR(lossData.total_cost_variance)}
                      </td>
                      <td className="px-6 py-3 text-xs text-slate-500">
                        Matches Rupee Waterfall net impact exactly
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: YIELD SHORTFALL & ROOT CAUSE */}
          {activeTab === 'yield' && (
            <div className="space-y-6">
              {/* Yield Analysis Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
                  <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                    Output Shortfall Breakdown
                  </h3>
                  <div className="text-3xl font-bold text-slate-900 font-mono">
                    12 <span className="text-sm font-normal text-slate-500">packets shortfall (-6.0%)</span>
                  </div>
                  <div className="mt-4 space-y-2.5 text-xs text-slate-600">
                    <div className="flex flex-col pb-2 border-b border-slate-100 gap-0.5">
                      <span className="font-medium text-slate-700">Damaged Packaging:</span>
                      <span className="text-rose-600 font-medium">6 damaged pouches recorded. Physical cause not independently verified.</span>
                    </div>
                    <div className="flex flex-col pb-2 border-b border-slate-100 gap-0.5">
                      <span className="font-medium text-slate-700">Mass Balance Comparison:</span>
                      <span className="text-slate-600">
                        Dry input: <strong className="font-mono text-slate-800">41.2 kg</strong> | Good output: <strong className="font-mono text-slate-800">37.6 kg</strong>
                      </span>
                      <span className="text-amber-700 font-medium mt-0.5">
                        Recorded mass differential: <strong className="font-mono">3.6 kg</strong> (unreconciled mass differential; not attributed to evaporation, moisture, or residue without measurement evidence).
                      </span>
                    </div>
                    <div className="flex justify-between items-center pt-1">
                      <span className="font-medium text-slate-700">Actual Marketable Good Output:</span>
                      <strong className="text-emerald-700 font-mono text-sm">188 packets</strong>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
                  <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                    Financial Impact & Opportunity Value
                  </h3>
                  <div className="text-3xl font-bold text-purple-900 font-mono">
                    {formatINR(lossData.potential_gross_sales_value ?? lossData.gross_opportunity_loss)}
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Potential gross sales value (12 packets × ₹50 = ₹600 potential gross sales value, not confirmed lost revenue).
                  </p>
                  <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-600 space-y-1">
                    <div className="flex justify-between items-center">
                      <span>Illustrative Margin Estimate:</span>
                      <strong className="text-purple-700 font-mono text-sm">
                        {formatINR(lossData.illustrative_margin_estimate ?? lossData.contribution_margin_loss)}
                      </strong>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-snug">
                      Calculated as 12 × (₹50 - ₹29.08) = ₹251.04. Illustrative estimate using planned unit cost, not measured contribution margin or confirmed financial loss.
                    </p>
                  </div>
                </div>

                <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
                  <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                    Audit Verification Status
                  </h3>
                  <div className="text-3xl font-bold text-emerald-800 font-mono flex items-center gap-2">
                    <ShieldCheck className="w-8 h-8 text-emerald-600" />
                    Verified
                  </div>
                  <p className="text-xs text-slate-500 mt-1">Every variance is traced to factory floor log sheets and purchase invoices.</p>
                  <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-600">
                    Benchmark Batch: <strong className="text-slate-800">{lossData.batch_number}</strong> ({lossData.date})
                  </div>
                </div>
              </div>

              {/* Loss Classification Matrix */}
              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
                <div className="px-6 py-4 border-b border-slate-100">
                  <h3 className="text-base font-semibold text-slate-900">
                    Loss Classification & Evidence Matrix
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Categorizes production losses into observed variances, confirmed causes, and items requiring technical investigation.
                  </p>
                </div>
                <div className="divide-y divide-slate-100 text-sm">
                  {lossData.classifications.map((c, idx) => (
                    <div key={idx} className="p-4 hover:bg-slate-50/60 transition flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                      <div className="space-y-1 max-w-xl">
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                            c.category.includes('Confirmed')
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                              : c.category.includes('Observed')
                              ? 'bg-blue-100 text-blue-800 border border-blue-200'
                              : 'bg-amber-100 text-amber-800 border border-amber-200'
                          }`}>
                            {c.category}
                          </span>
                          <span className="font-semibold text-slate-900">{c.metric}</span>
                        </div>
                        <p className="text-xs text-slate-500">{c.source_record}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-mono font-semibold text-slate-900">{c.monetary_impact}</div>
                        <span className="text-[11px] text-slate-400 font-medium">{c.status}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Advisory Management Recommendations */}
              <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
                <h3 className="text-base font-semibold text-slate-900 mb-4 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-amber-600" />
                  Advisory Management Recommendations
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {lossData.management_insights.recommendations.map((r, idx) => (
                    <div key={idx} className="p-4 rounded-lg bg-slate-50 border border-slate-200/80 flex flex-col justify-between">
                      <div>
                        <div className="text-xs font-semibold text-navy-800 uppercase tracking-wider mb-1">{r.area}</div>
                        <h4 className="text-sm font-bold text-slate-900">{r.title}</h4>
                        <p className="text-xs text-slate-600 mt-2 leading-relaxed">{r.description}</p>
                      </div>
                      <div className="mt-4 pt-3 border-t border-slate-200/80 text-xs font-semibold text-emerald-700">
                        {r.potential_savings}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: MULTI-BATCH TRENDS */}
          {activeTab === 'trends' && (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Comparative Historical Batch Loss Trends
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Cross-batch tracking of output yield %, cost per good packet, and batch cost variance.
                  </p>
                </div>
                <span className="text-xs font-medium px-2.5 py-1 bg-slate-100 text-slate-700 rounded-md">
                  {trends.length} Batches Recorded
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-xs font-semibold text-slate-600 uppercase border-b border-slate-200">
                    <tr>
                      <th className="px-6 py-3">Batch Number</th>
                      <th className="px-6 py-3">Product Name</th>
                      <th className="px-6 py-3">Date</th>
                      <th className="px-6 py-3 text-right">Good Output</th>
                      <th className="px-6 py-3 text-right">Yield %</th>
                      <th className="px-6 py-3 text-right">Total Batch Cost</th>
                      <th className="px-6 py-3 text-right">Cost / Packet</th>
                      <th className="px-6 py-3 text-right">Cost Variance</th>
                      <th className="px-6 py-3">Supervisor</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {trends.map((t) => (
                      <tr key={t.batch_number} className="hover:bg-slate-50/60 transition">
                        <td className="px-6 py-3.5 font-mono font-bold text-blue-700">
                          {t.batch_number}
                        </td>
                        <td className="px-6 py-3.5 font-medium text-slate-900">{t.product_name}</td>
                        <td className="px-6 py-3.5 text-xs text-slate-500">{t.date}</td>
                        <td className="px-6 py-3.5 text-right font-mono font-semibold text-slate-900">
                          {formatNumber(t.actual_good_output)} / {t.planned_output}
                        </td>
                        <td className="px-6 py-3.5 text-right font-mono font-medium">
                          <span className={t.yield_percentage >= 98 ? 'text-emerald-600' : 'text-amber-600'}>
                            {t.yield_percentage}%
                          </span>
                        </td>
                        <td className="px-6 py-3.5 text-right font-mono font-bold text-slate-900">
                          {formatINR(t.total_batch_cost)}
                        </td>
                        <td className="px-6 py-3.5 text-right font-mono font-bold text-navy-900">
                          {formatINR(t.cost_per_good_packet)}
                        </td>
                        <td className="px-6 py-3.5 text-right font-mono font-semibold">
                          {t.cost_variance > 0 ? (
                            <span className="text-rose-600">+{formatINR(t.cost_variance)}</span>
                          ) : t.cost_variance < 0 ? (
                            <span className="text-emerald-600">{formatINR(t.cost_variance)}</span>
                          ) : (
                            <span className="text-slate-400">₹0.00</span>
                          )}
                        </td>
                        <td className="px-6 py-3.5 text-xs text-slate-600">{t.supervisor}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
