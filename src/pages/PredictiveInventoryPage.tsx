import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  AlertOctagon,
  Info,
  Layers,
  Boxes,
  Truck,
  ShieldCheck,
  RefreshCw,
  Sliders,
  Calendar,
  Sparkles,
  Printer,
  ChevronRight,
  Clock,
  DollarSign,
  HelpCircle,
  Package,
} from 'lucide-react';
import { PageHeader } from '../components/common/PageHeader';
import { predictiveInventoryApi } from '../services/api';
import {
  PredictiveInventorySummary,
  MaterialInventoryIntelligence,
  StockAlert,
} from '../types';
import { formatINR, formatNumber } from '../utils/formatters';

export const PredictiveInventoryPage: React.FC = () => {
  const [summary, setSummary] = useState<PredictiveInventorySummary | null>(null);
  const [materials, setMaterials] = useState<MaterialInventoryIntelligence[]>([]);
  const [alerts, setAlerts] = useState<StockAlert[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'matrix' | 'simulator' | 'consumption' | 'alerts' | 'audit'>('matrix');

  // Simulator state
  const [selectedMaterialId, setSelectedMaterialId] = useState<string>('RM-001');
  const [simSafetyStock, setSimSafetyStock] = useState<number>(50);
  const [simLeadTime, setSimLeadTime] = useState<number>(2);
  const [simDailyConsumption, setSimDailyConsumption] = useState<number>(2.0);
  const [simulating, setSimulating] = useState<boolean>(false);
  const [simResult, setSimResult] = useState<MaterialInventoryIntelligence | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [sumData, matsData, alertsData] = await Promise.all([
        predictiveInventoryApi.getSummary(),
        predictiveInventoryApi.getMaterials(),
        predictiveInventoryApi.getAlerts(),
      ]);
      setSummary(sumData);
      setMaterials(matsData);
      setAlerts(alertsData);

      if (matsData.length > 0) {
        const first = matsData[0];
        setSelectedMaterialId(first.material_id);
        setSimSafetyStock(first.safety_stock);
        setSimLeadTime(first.lead_time_days);
        setSimDailyConsumption(first.avg_daily_consumption);
        setSimResult(first);
      }
    } catch (err: any) {
      console.error('Failed to load predictive inventory data', err);
      setError(err.message || 'Unable to connect to inventory intelligence service');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectMaterialForSim = (matId: string) => {
    setSelectedMaterialId(matId);
    const m = materials.find((item) => item.material_id === matId);
    if (m) {
      setSimSafetyStock(m.safety_stock);
      setSimLeadTime(m.lead_time_days);
      setSimDailyConsumption(m.avg_daily_consumption);
      setSimResult(m);
    }
  };

  const handleRunSimulation = async () => {
    if (!selectedMaterialId) return;
    setSimulating(true);
    try {
      const result = await predictiveInventoryApi.simulateReorder({
        material_id: selectedMaterialId,
        custom_safety_stock: simSafetyStock,
        custom_lead_time_days: simLeadTime,
        custom_daily_consumption: simDailyConsumption,
      });
      setSimResult(result);
    } catch (err: any) {
      console.error('Simulation failed', err);
    } finally {
      setSimulating(false);
    }
  };

  return (
    <div className="space-y-6 pb-12 print:p-0 print:space-y-4">
      {/* Header */}
      <div className="print:hidden">
        <PageHeader
          title="Predictive Inventory & Reorder Intelligence"
          subtitle="Explainable consumption forecasting, dynamic reorder point calculations, lead time attribution, and automated stockout risk warnings."
          breadcrumbs={['Inventory & Procurement', 'Reorder Intelligence']}
          action={
            <div className="flex items-center gap-3">
              <button
                onClick={fetchData}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition shadow-sm"
              >
                <RefreshCw className={`w-4 h-4 text-slate-500 ${loading ? 'animate-spin' : ''}`} />
                Refresh Ledger
              </button>
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition shadow-sm"
              >
                <Printer className="w-4 h-4 text-slate-500" />
                Print Inventory Audit
              </button>
            </div>
          }
        />
      </div>

      {/* Benchmark Data Quality Notice Banner */}
      {summary?.is_benchmark_limited && (
        <div className="p-4 bg-amber-50/80 border border-amber-200/90 rounded-xl text-xs text-amber-900 flex items-start gap-3 shadow-sm print:hidden">
          <Info className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-bold flex items-center gap-2 text-sm text-amber-950">
              Data Quality & Audit Notice: Limited Benchmark History
              <span className="px-2 py-0.2 rounded-full text-[10px] font-semibold bg-amber-200/80 text-amber-900">
                Low Statistical Confidence
              </span>
            </div>
            <p className="leading-relaxed text-amber-800">
              {summary.data_quality_notice}
            </p>
          </div>
        </div>
      )}

      {/* Top Enterprise KPIs */}
      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Tracked Inventory Valuation */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 mb-1.5">
              <span className="text-xs font-semibold uppercase tracking-wider">Raw Material Valuation</span>
              <Boxes className="w-4 h-4 text-blue-600" />
            </div>
            <div className="text-2xl font-bold text-slate-900 font-mono">
              {formatINR(summary.total_inventory_valuation)}
            </div>
            <div className="text-xs text-slate-500 mt-2 flex items-center justify-between">
              <span>{summary.total_materials_tracked} Materials Tracked</span>
              <span className="text-emerald-700 font-medium font-mono">100% Perpetual</span>
            </div>
          </div>

          {/* Card 2: Reorder Threshold Status */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 mb-1.5">
              <span className="text-xs font-semibold uppercase tracking-wider">Reorder Action Due</span>
              <span className={`text-xs px-2 py-0.5 rounded font-semibold ${
                summary.items_below_reorder_point > 0
                  ? 'bg-rose-50 text-rose-700 border border-rose-200'
                  : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              }`}>
                {summary.items_below_reorder_point} Items
              </span>
            </div>
            <div className="text-2xl font-bold text-slate-900 font-mono">
              {summary.items_below_reorder_point} / {summary.total_materials_tracked}
            </div>
            <div className="text-xs text-slate-500 mt-2 flex items-center justify-between">
              <span>Current Stock ≤ Reorder Point</span>
              <span className="text-rose-600 font-medium">Action Required</span>
            </div>
          </div>

          {/* Card 3: Critical Stockout Risk */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 mb-1.5">
              <span className="text-xs font-semibold uppercase tracking-wider">Critical Stockout Risk</span>
              <AlertOctagon className={`w-4 h-4 ${summary.critical_stockout_count > 0 ? 'text-rose-600 animate-pulse' : 'text-emerald-600'}`} />
            </div>
            <div className="text-2xl font-bold text-slate-900 font-mono">
              {summary.critical_stockout_count} <span className="text-xs font-normal text-slate-500">materials</span>
            </div>
            <div className="text-xs text-slate-500 mt-2 flex items-center justify-between">
              <span>Runway ≤ Supplier Lead Time</span>
              <span className={summary.critical_stockout_count > 0 ? 'text-rose-600 font-bold' : 'text-emerald-600 font-medium'}>
                {summary.critical_stockout_count > 0 ? 'High Vulnerability' : 'Secure Buffer'}
              </span>
            </div>
          </div>

          {/* Card 4: Replenishment Pipeline Cost */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 mb-1.5">
              <span className="text-xs font-semibold uppercase tracking-wider">Suggested Reorder Value</span>
              <DollarSign className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-bold text-navy-900 font-mono">
              {formatINR(summary.total_suggested_reorder_cost)}
            </div>
            <div className="text-xs text-slate-500 mt-2 flex items-center justify-between">
              <span>Advisory Replenishment Cost</span>
              <span className="text-slate-400 font-mono">No Auto-PO</span>
            </div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-slate-200 flex items-center gap-6 text-sm font-medium print:hidden">
        <button
          onClick={() => setActiveTab('matrix')}
          className={`pb-3 border-b-2 transition ${
            activeTab === 'matrix'
              ? 'border-navy-900 text-navy-900 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Reorder Intelligence Matrix ({materials.length})
        </button>
        <button
          onClick={() => setActiveTab('simulator')}
          className={`pb-3 border-b-2 transition ${
            activeTab === 'simulator'
              ? 'border-navy-900 text-navy-900 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Interactive ROP & Buffer Simulator
        </button>
        <button
          onClick={() => setActiveTab('consumption')}
          className={`pb-3 border-b-2 transition ${
            activeTab === 'consumption'
              ? 'border-navy-900 text-navy-900 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Consumption Velocity & Burn-Rate
        </button>
        <button
          onClick={() => setActiveTab('alerts')}
          className={`pb-3 border-b-2 transition flex items-center gap-1.5 ${
            activeTab === 'alerts'
              ? 'border-navy-900 text-navy-900 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Stock Alerts ({alerts.length})
          {alerts.length > 0 && (
            <span className="w-2 h-2 rounded-full bg-rose-600 animate-ping" />
          )}
        </button>
        <button
          onClick={() => setActiveTab('audit')}
          className={`pb-3 border-b-2 transition ${
            activeTab === 'audit'
              ? 'border-navy-900 text-navy-900 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Formula Evidence & Sourcing Audit
        </button>
      </div>

      {/* Error state */}
      {error && !loading && (
        <div className="p-6 bg-rose-50 border border-rose-200 rounded-xl text-center">
          <AlertTriangle className="w-8 h-8 text-rose-600 mx-auto mb-2" />
          <h3 className="text-base font-semibold text-rose-900">Inventory Intelligence Error</h3>
          <p className="text-xs text-rose-600 mt-1">{error}</p>
        </div>
      )}

      {/* Loading state */}
      {loading && (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-sm">
          <RefreshCw className="w-8 h-8 text-navy-600 animate-spin mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-800">Calculating Reorder Intelligence...</h3>
          <p className="text-xs text-slate-500 mt-1">Reconciling posted inventory movements against supplier lead times.</p>
        </div>
      )}

      {!loading && (
        <>
          {/* TAB 1: REORDER INTELLIGENCE MATRIX */}
          {activeTab === 'matrix' && (
            <div className="space-y-4">
              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
                <div className="px-6 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">
                      Predictive Stock Health & Purchase Reorder Recommendations
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Formula: <code className="bg-slate-100 px-1 py-0.5 rounded text-navy-900 font-mono">Reorder Point = (Avg Daily Consumption × Supplier Lead Time) + Safety Stock</code>
                    </p>
                  </div>
                  <span className="text-xs px-2.5 py-1 rounded bg-slate-100 text-slate-700 font-medium">
                    Ledger Source: Inventory Movements
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 text-xs font-semibold text-slate-600 uppercase border-b border-slate-200">
                      <tr>
                        <th className="px-5 py-3">Material</th>
                        <th className="px-4 py-3 text-right">Current Stock</th>
                        <th className="px-4 py-3 text-right">Daily Burn</th>
                        <th className="px-4 py-3 text-right">Lead Time</th>
                        <th className="px-4 py-3 text-right">Safety Stock</th>
                        <th className="px-4 py-3 text-right font-bold text-slate-900">Reorder Point</th>
                        <th className="px-4 py-3 text-right">Stock Runway</th>
                        <th className="px-5 py-3">Preferred Supplier</th>
                        <th className="px-4 py-3 text-right">Suggested Order</th>
                        <th className="px-4 py-3 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {materials.map((m) => (
                        <tr key={m.material_id} className="hover:bg-slate-50/70 transition">
                          <td className="px-5 py-3.5">
                            <div className="font-semibold text-slate-900">{m.material_name}</div>
                            <div className="text-xs text-slate-400 font-mono">{m.material_code} • {m.category}</div>
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono font-bold text-slate-900 text-sm">
                            {m.current_stock} <span className="text-xs font-normal text-slate-500">{m.unit}</span>
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-600">
                            {m.avg_daily_consumption} <span className="text-[10px] text-slate-400">/day</span>
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-700">
                            {m.lead_time_days} days
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-600">
                            {m.safety_stock} <span className="text-[10px] text-slate-400">{m.unit}</span>
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono font-bold text-navy-900 text-sm">
                            {m.reorder_point} <span className="text-xs font-normal text-slate-500">{m.unit}</span>
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono text-sm">
                            {m.days_of_supply !== null ? (
                              <span className={`font-bold ${
                                m.days_of_supply <= m.lead_time_days
                                  ? 'text-rose-600'
                                  : m.days_of_supply <= 14
                                  ? 'text-amber-600'
                                  : 'text-emerald-700'
                              }`}>
                                {m.days_of_supply} days
                              </span>
                            ) : (
                              <span className="text-slate-400 text-xs">Indefinite</span>
                            )}
                          </td>
                          <td className="px-5 py-3.5 text-xs text-slate-600">
                            <div className="font-medium text-slate-800">{m.supplier_name}</div>
                            <div className="text-[11px] text-slate-400 truncate max-w-[150px]">{m.lead_time_source}</div>
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono text-xs">
                            {m.suggested_order_qty > 0 ? (
                              <div>
                                <span className="font-bold text-navy-900">{m.suggested_order_qty} {m.unit}</span>
                                <div className="text-[11px] text-slate-500">{formatINR(m.estimated_purchase_cost)}</div>
                              </div>
                            ) : (
                              <span className="text-slate-400">0.00</span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-center">
                            <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                              m.recommendation_status === 'Reorder Action Required'
                                ? 'bg-rose-100 text-rose-800 border border-rose-200'
                                : m.recommendation_status === 'Monitor Closely'
                                ? 'bg-amber-100 text-amber-800 border border-amber-200'
                                : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            }`}>
                              {m.recommendation_status === 'Reorder Action Required' && <AlertTriangle className="w-3 h-3 text-rose-600" />}
                              {m.recommendation_status === 'Adequate Stock' && <CheckCircle2 className="w-3 h-3 text-emerald-600" />}
                              {m.recommendation_status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-2">
                  <span>Note: Purchase orders are advisory recommendations and require manual confirmation in the Purchases module.</span>
                  <span className="font-medium text-slate-700">Source: Perpetual Inventory Movement Ledger</span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: INTERACTIVE SIMULATOR */}
          {activeTab === 'simulator' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Controls Column */}
              <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-5">
                <div>
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <Sliders className="w-5 h-5 text-navy-800" />
                    Reorder Point Parameter Controls
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    Adjust simulation parameters in memory to observe real-time impact on reorder thresholds and stockout forecasts without modifying the database.
                  </p>
                </div>

                {/* Material Selector */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Select Target Raw Material
                  </label>
                  <select
                    value={selectedMaterialId}
                    onChange={(e) => handleSelectMaterialForSim(e.target.value)}
                    className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white text-slate-800 font-medium focus:ring-2 focus:ring-navy-600 focus:outline-none"
                  >
                    {materials.map((m) => (
                      <option key={m.material_id} value={m.material_id}>
                        {m.material_name} ({m.material_code})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Slider 1: Safety Stock */}
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                    <span>Configured Safety Stock Buffer</span>
                    <span className="font-mono text-navy-900">{simSafetyStock} {simResult?.unit}</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max={Math.max(100, (simResult?.safety_stock || 50) * 3)}
                    step="0.5"
                    value={simSafetyStock}
                    onChange={(e) => setSimSafetyStock(parseFloat(e.target.value) || 0)}
                    className="w-full accent-navy-800 cursor-pointer"
                  />
                  <div className="flex justify-between text-[11px] text-slate-400 mt-0.5">
                    <span>0 (Zero Buffer)</span>
                    <span>Default: {simResult?.safety_stock} {simResult?.unit}</span>
                  </div>
                </div>

                {/* Slider 2: Supplier Lead Time */}
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                    <span>Supplier Delivery Lead Time</span>
                    <span className="font-mono text-navy-900">{simLeadTime} Days</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="30"
                    step="1"
                    value={simLeadTime}
                    onChange={(e) => setSimLeadTime(parseInt(e.target.value) || 1)}
                    className="w-full accent-navy-800 cursor-pointer"
                  />
                  <div className="flex justify-between text-[11px] text-slate-400 mt-0.5">
                    <span>1 Day (Express Local)</span>
                    <span>30 Days (Import/Custom)</span>
                  </div>
                </div>

                {/* Slider 3: Daily Consumption Burn Rate */}
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                    <span>Average Daily Consumption (ADC)</span>
                    <span className="font-mono text-navy-900">{simDailyConsumption} {simResult?.unit}/day</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max={Math.max(20, (simResult?.avg_daily_consumption || 5) * 4)}
                    step="0.1"
                    value={simDailyConsumption}
                    onChange={(e) => setSimDailyConsumption(parseFloat(e.target.value) || 0)}
                    className="w-full accent-navy-800 cursor-pointer"
                  />
                  <div className="flex justify-between text-[11px] text-slate-400 mt-0.5">
                    <span>0 (Idle Factory)</span>
                    <span>High Burn Rate</span>
                  </div>
                </div>

                <div className="pt-2 flex items-center gap-2">
                  <button
                    onClick={handleRunSimulation}
                    className="flex-1 py-2 px-3 bg-navy-900 hover:bg-navy-800 text-white rounded-lg text-xs font-semibold transition shadow-sm"
                  >
                    Calculate Simulation
                  </button>
                  <button
                    onClick={() => handleSelectMaterialForSim(selectedMaterialId)}
                    className="py-2 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition"
                  >
                    Reset Defaults
                  </button>
                </div>
              </div>

              {/* Simulation Result Column */}
              {simResult && (
                <div className="lg:col-span-2 space-y-4">
                  <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
                    <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                      <div>
                        <span className="text-xs px-2.5 py-0.5 rounded font-mono font-bold bg-navy-50 text-navy-800 border border-navy-200">
                          {simResult.material_code}
                        </span>
                        <h4 className="text-lg font-bold text-slate-900 mt-1">{simResult.material_name}</h4>
                      </div>
                      <div className="text-right">
                        <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold ${
                          simResult.recommendation_status === 'Reorder Action Required'
                            ? 'bg-rose-100 text-rose-800 border border-rose-200'
                            : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                        }`}>
                          {simResult.recommendation_status}
                        </span>
                      </div>
                    </div>

                    {/* Formula Decomposition Callout */}
                    <div className="mt-5 p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                      <div className="text-xs font-semibold text-slate-600 uppercase tracking-wider">
                        Reorder Point (ROP) Mathematical Decomposition:
                      </div>
                      <div className="text-base font-bold text-navy-900 font-mono">
                        {simResult.reorder_point} {simResult.unit}
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed font-mono">
                        = [{simResult.avg_daily_consumption} {simResult.unit}/day × {simResult.lead_time_days} days LT = {simResult.lead_time_demand} {simResult.unit}] + {simResult.safety_stock} {simResult.unit} SS
                      </p>
                    </div>

                    {/* Key Metric Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-5">
                      <div className="p-3.5 bg-slate-50/60 rounded-lg border border-slate-100">
                        <div className="text-xs text-slate-500">Current Stock Balance</div>
                        <div className="text-xl font-bold font-mono text-slate-900 mt-1">
                          {simResult.current_stock} <span className="text-xs font-normal text-slate-500">{simResult.unit}</span>
                        </div>
                      </div>

                      <div className="p-3.5 bg-slate-50/60 rounded-lg border border-slate-100">
                        <div className="text-xs text-slate-500">Stockout Runway</div>
                        <div className="text-xl font-bold font-mono text-slate-900 mt-1">
                          {simResult.days_of_supply !== null ? (
                            <span className={simResult.days_of_supply <= simResult.lead_time_days ? 'text-rose-600' : 'text-emerald-700'}>
                              {simResult.days_of_supply} Days
                            </span>
                          ) : (
                            <span className="text-slate-400 text-sm">Indefinite</span>
                          )}
                        </div>
                      </div>

                      <div className="p-3.5 bg-slate-50/60 rounded-lg border border-slate-100">
                        <div className="text-xs text-slate-500">Projected Shortage Date</div>
                        <div className="text-base font-bold font-mono text-slate-900 mt-1">
                          {simResult.expected_shortage_date}
                        </div>
                      </div>
                    </div>

                    {/* Purchase Recommendation Card */}
                    <div className="mt-5 p-4 rounded-xl border border-blue-100 bg-blue-50/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="text-xs font-semibold text-blue-900 uppercase tracking-wider">Suggested Order Quantity</div>
                        <div className="text-lg font-bold text-navy-900 font-mono mt-0.5">
                          {simResult.suggested_order_qty} {simResult.unit}
                        </div>
                        <div className="text-xs text-slate-600 mt-1">
                          Estimated Cost: <strong className="text-slate-800">{formatINR(simResult.estimated_purchase_cost)}</strong> (@ {formatINR(simResult.unit_rate)}/{simResult.unit})
                        </div>
                      </div>
                      <div className="text-right text-xs text-slate-500">
                        <div>Supplier: <strong className="text-slate-800">{simResult.supplier_name}</strong></div>
                        <div className="text-[11px] text-slate-400 mt-0.5">{simResult.lead_time_source}</div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: CONSUMPTION & BURN-RATE */}
          {activeTab === 'consumption' && (
            <div className="space-y-6">
              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
                <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">
                      Historical Consumption Velocity & Cadence Breakdown
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Derived from actual posted <code className="bg-slate-100 px-1 py-0.5 rounded text-navy-900">Production Issue</code> inventory movements.
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 text-xs font-semibold text-slate-600 uppercase border-b border-slate-200">
                      <tr>
                        <th className="px-6 py-3">Raw Material</th>
                        <th className="px-6 py-3 text-right">Total Recorded Issue</th>
                        <th className="px-6 py-3 text-right">Observation Window</th>
                        <th className="px-6 py-3 text-right">Daily Burn Rate</th>
                        <th className="px-6 py-3 text-right">Weekly Projection</th>
                        <th className="px-6 py-3 text-right">Monthly Projection</th>
                        <th className="px-6 py-3">Confidence & Source Attribution</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {materials.map((m) => (
                        <tr key={m.material_id} className="hover:bg-slate-50/60 transition">
                          <td className="px-6 py-3.5">
                            <div className="font-semibold text-slate-900">{m.material_name}</div>
                            <div className="text-xs text-slate-400 font-mono">{m.material_code}</div>
                          </td>
                          <td className="px-6 py-3.5 text-right font-mono font-bold text-slate-900">
                            {m.total_consumed_qty} {m.unit}
                          </td>
                          <td className="px-6 py-3.5 text-right font-mono text-xs text-slate-600">
                            {m.elapsed_calendar_days} days ({m.consumption_movement_count} batch issue)
                          </td>
                          <td className="px-6 py-3.5 text-right font-mono font-semibold text-blue-700">
                            {m.avg_daily_consumption} {m.unit}
                          </td>
                          <td className="px-6 py-3.5 text-right font-mono text-xs text-slate-700">
                            {m.weekly_consumption} {m.unit}
                          </td>
                          <td className="px-6 py-3.5 text-right font-mono text-xs text-slate-700">
                            {m.monthly_consumption} {m.unit}
                          </td>
                          <td className="px-6 py-3.5 text-xs text-slate-600">
                            <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-100 text-amber-800 border border-amber-200 block w-fit mb-1">
                              {m.reliability_status}
                            </span>
                            <span className="text-[11px] text-slate-500 leading-tight block">{m.consumption_source}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: ACTIVE STOCK ALERTS */}
          {activeTab === 'alerts' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-2">
                <div>
                  <h3 className="text-base font-bold text-slate-900">Deduplicated Active Inventory Alerts</h3>
                  <p className="text-xs text-slate-500">Automated triggers when available stock breaches calculated reorder points or supplier delivery windows.</p>
                </div>
                <span className="text-xs font-semibold px-2.5 py-1 bg-slate-100 rounded text-slate-700">
                  {alerts.length} Active Alert(s)
                </span>
              </div>

              {alerts.length === 0 ? (
                <div className="bg-white rounded-xl border border-slate-200 p-8 text-center">
                  <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto mb-2" />
                  <h4 className="text-base font-bold text-slate-900">All Materials Within Safe Thresholds</h4>
                  <p className="text-xs text-slate-500 mt-1">No low-stock or critical stockout vulnerabilities detected.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {alerts.map((a) => (
                    <div
                      key={a.id}
                      className={`p-5 rounded-xl border bg-white shadow-sm flex flex-col justify-between space-y-3 ${
                        a.severity === 'Critical'
                          ? 'border-rose-200 bg-rose-50/20'
                          : 'border-amber-200 bg-amber-50/20'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                            a.severity === 'Critical'
                              ? 'bg-rose-100 text-rose-800 border border-rose-200'
                              : 'bg-amber-100 text-amber-800 border border-amber-200'
                          }`}>
                            {a.severity} • {a.alert_type}
                          </span>
                          <span className="text-xs text-slate-400 font-mono">{a.id}</span>
                        </div>
                        <h4 className="text-sm font-bold text-slate-900">{a.title}</h4>
                        <p className="text-xs text-slate-600 leading-relaxed">{a.message}</p>
                      </div>

                      <div className="pt-3 border-t border-slate-100 text-xs flex flex-col gap-1.5">
                        <div className="flex justify-between font-mono">
                          <span className="text-slate-500">Current Stock:</span>
                          <strong className="text-slate-900">{a.current_stock} {a.unit}</strong>
                        </div>
                        <div className="flex justify-between font-mono">
                          <span className="text-slate-500">Reorder Threshold:</span>
                          <strong className="text-navy-900">{a.reorder_point} {a.unit}</strong>
                        </div>
                        <div className="mt-1 p-2 bg-slate-50 rounded text-[11px] text-slate-700 border border-slate-200">
                          <span className="font-semibold text-slate-900">Recommended Action:</span> {a.action_required}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 5: METHODOLOGY & SOURCING AUDIT */}
          {activeTab === 'audit' && (
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-6">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-600" />
                  Predictive Inventory Methodology & Audit Sourcing Disclosure
                </h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  Every metric, threshold, and recommendation is mathematically derived and clearly attributed to either historical posted movements or explicitly disclosed operational configurations.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <h4 className="text-xs font-bold text-navy-900 uppercase tracking-wider">1. Historical Consumption Attribution</h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Consumption rates are extracted directly from <code className="bg-white px-1 py-0.5 rounded border border-slate-200">inventory_movements</code> where <code className="bg-white px-1 py-0.5 rounded border border-slate-200">movement_type = 'Production Issue'</code>. 
                    Opening balances and non-production movements are excluded from burn-rate formulas to prevent rate distortion.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <h4 className="text-xs font-bold text-navy-900 uppercase tracking-wider">2. Supplier Lead Time Sourcing</h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Where actual purchase delivery dates exist (e.g. PO-2026-001 for Flour from Sri Lakshmi Agro Mills), measured historical transit days are utilized. 
                    For materials lacking historical purchase orders, explicitly disclosed standard estimates are applied (2–7 days) and prominently labeled.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <h4 className="text-xs font-bold text-navy-900 uppercase tracking-wider">3. Reorder Point Formula</h4>
                  <p className="text-xs text-slate-600 leading-relaxed font-mono">
                    Reorder Point = (Average Daily Consumption × Supplier Lead Time) + Safety Stock
                  </p>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    Safety stock preserves an operational buffer against supplier delays or sudden production volume spikes.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <h4 className="text-xs font-bold text-navy-900 uppercase tracking-wider">4. Zero-Purchase Automation Safeguard</h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    KaramLedger enforces an advisory boundary. The predictive engine suggests order quantities and estimated costs, but never automatically writes, signs, or dispatches purchase orders to suppliers.
                  </p>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
