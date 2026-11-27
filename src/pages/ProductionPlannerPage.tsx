import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ClipboardList,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Package,
  Layers,
  ArrowRight,
  RefreshCw,
  ShoppingBag,
  Factory,
  Boxes,
  Info,
  Calendar,
  Sparkles,
} from 'lucide-react';
import { productionApi, masterDataApi } from '../services/api';
import { ProductionPlan } from '../types';
import { formatINR, formatNumber } from '../utils/formatters';
import { PageHeader } from '../components/common/PageHeader';
import { Badge } from '../components/common/Badge';

export const ProductionPlannerPage: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [plan, setPlan] = useState<ProductionPlan | null>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [selectedProductId, setSelectedProductId] = useState<string>('');

  // Fetch product list for the dropdown selector
  const fetchProducts = async () => {
    try {
      const data = await masterDataApi.getProducts();
      setProducts(data);
      if (data.length > 0 && !selectedProductId) {
        setSelectedProductId(data[0].id);
      }
    } catch (err: any) {
      console.error('Failed to load products:', err);
    }
  };

  // Fetch production plan dynamically from backend
  const fetchPlan = async (productId?: string) => {
    setLoading(true);
    setError(null);
    try {
      const data = await productionApi.getProductionPlan(productId || selectedProductId || undefined);
      setPlan(data);
      if (data.product_id && !selectedProductId) {
        setSelectedProductId(data.product_id);
      }
    } catch (err: any) {
      console.error('Failed to load production plan:', err);
      setError(err.message || 'Unable to load production plan from backend.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  useEffect(() => {
    fetchPlan(selectedProductId || undefined);
  }, [selectedProductId]);

  const getFeasibilityBadge = (status: string) => {
    switch (status) {
      case 'Production can proceed':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            Production Can Proceed
          </span>
        );
      case 'Production can proceed partially':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-200">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
            Can Proceed Partially
          </span>
        );
      case 'Production blocked due to material shortage':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-100 text-rose-800 border border-rose-200">
            <XCircle className="w-3.5 h-3.5 text-rose-600" />
            Blocked: Material Shortage
          </span>
        );
      case 'Finished goods already sufficient':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 border border-blue-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />
            FG Stock Sufficient
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-800">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <PageHeader
        title="Smart Production Planner"
        subtitle="Dynamic order demand aggregation, finished goods ledger offset, and BOM material shortage intelligence."
        breadcrumbs={['Manufacturing & Tech', 'Smart Production Planner']}
        action={
          <div className="flex items-center gap-3">
            {products.length > 0 && (
              <select
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
                className="text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white text-slate-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-navy-600"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.sku})
                  </option>
                ))}
              </select>
            )}

            <button
              onClick={() => fetchPlan(selectedProductId)}
              disabled={loading}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition shadow-sm disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Recalculate Plan
            </button>
          </div>
        }
      />

      {/* Loading State */}
      {loading && !plan && (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-sm">
          <RefreshCw className="w-8 h-8 text-navy-600 animate-spin mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-800">Calculating Production Requirements...</h3>
          <p className="text-sm text-slate-500 mt-1">Aggregating unfulfilled sales orders and live perpetual inventory balances.</p>
        </div>
      )}

      {/* Error State */}
      {error && !loading && (
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-6 text-center">
          <AlertTriangle className="w-8 h-8 text-rose-600 mx-auto mb-2" />
          <h3 className="text-base font-semibold text-rose-800">Failed to Load Production Plan</h3>
          <p className="text-sm text-rose-600 mt-1">{error}</p>
          <button
            onClick={() => fetchPlan(selectedProductId)}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-rose-600 text-white rounded-lg text-sm font-medium hover:bg-rose-700 transition"
          >
            Retry Calculation
          </button>
        </div>
      )}

      {/* Main Content */}
      {plan && (
        <>
          {/* Top 4 KPI Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Card 1: Outstanding Demand */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider">Outstanding Demand</span>
                <Package className="w-5 h-5 text-blue-600" />
              </div>
              <div className="text-2xl font-bold text-slate-900">
                {formatNumber(plan.total_outstanding_demand)} <span className="text-sm font-normal text-slate-500">pkts</span>
              </div>
              <div className="text-xs text-slate-500 mt-2 flex items-center gap-1.5">
                <span className="inline-block w-2 h-2 rounded-full bg-blue-500"></span>
                From {plan.demanding_orders.length} active sales order{plan.demanding_orders.length !== 1 ? 's' : ''}
              </div>
            </div>

            {/* Card 2: Live FG Stock */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider">Available FG Stock</span>
                <Layers className="w-5 h-5 text-indigo-600" />
              </div>
              <div className="text-2xl font-bold text-slate-900">
                {formatNumber(plan.available_finished_goods)} <span className="text-sm font-normal text-slate-500">pkts</span>
              </div>
              <div className="text-xs text-slate-500 mt-2 flex items-center gap-1.5">
                <span className="inline-block w-2 h-2 rounded-full bg-indigo-500"></span>
                Perpetual warehouse ledger
              </div>
            </div>

            {/* Card 3: Net Production Required */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider">Net Production Required</span>
                <Factory className="w-5 h-5 text-amber-600" />
              </div>
              <div className="text-2xl font-bold text-slate-900">
                {formatNumber(plan.net_production_required)} <span className="text-sm font-normal text-slate-500">pkts</span>
              </div>
              <div className="text-xs text-slate-500 mt-2">
                {plan.is_stock_sufficient ? (
                  <span className="text-emerald-600 font-medium">Stock covers demand</span>
                ) : (
                  <span className="text-amber-700 font-medium">Deficit: {plan.net_production_required} pkts</span>
                )}
              </div>
            </div>

            {/* Card 4: Feasibility Status */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider">Feasibility Status</span>
                <Sparkles className="w-5 h-5 text-emerald-600" />
              </div>
              <div className="pt-1">{getFeasibilityBadge(plan.feasibility_status)}</div>
              <div className="text-xs text-slate-500 mt-3 truncate" title={plan.feasibility_summary}>
                {plan.feasibility_summary}
              </div>
            </div>
          </div>

          {/* Feasibility & Recommendation Banner */}
          <div className="bg-gradient-to-r from-slate-900 to-navy-900 text-white rounded-xl p-6 shadow-md border border-slate-800">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="space-y-1.5 max-w-2xl">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded text-xs font-semibold uppercase tracking-wider bg-white/10 text-white border border-white/20">
                    Production Recommendation & Machine Constraints
                  </span>
                  <span className="text-xs text-slate-300">
                    Product: <strong className="text-white">{plan.product_name}</strong> ({plan.product_sku})
                  </span>
                </div>
                <h3 className="text-lg font-semibold tracking-tight text-white">
                  Full Standard Batch: {plan.standard_batch_size} pkts (1 Run) — Demand Deficit: {formatNumber(plan.net_production_required)} pkts
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {plan.batch_explanation}
                </p>
                <div className="text-xs text-slate-400 pt-1 flex flex-wrap items-center gap-4">
                  <span>Surplus Warehouse Buffer: <strong className="text-indigo-300">+{plan.surplus_buffer_packets ?? (plan.standard_batch_size - plan.net_production_required)} pkts</strong></span>
                  <span>Max Producible: <strong className="text-white">{formatNumber(plan.max_producible_packets)} pkts</strong></span>
                  <span>Estimated Material Cost ({plan.net_production_required} pkts): <strong className="text-emerald-400">{formatINR(plan.total_estimated_material_cost)}</strong></span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5 shrink-0">
                <button
                  onClick={() => navigate('/production')}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg text-sm font-semibold transition shadow-sm"
                >
                  <Factory className="w-4 h-4" />
                  Launch Standard Batch (200 pkts)
                </button>
                {plan.feasibility_status === 'Production blocked due to material shortage' && (
                  <button
                    onClick={() => navigate('/purchases')}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-sm font-semibold transition shadow-sm"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    Order Materials
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Section 1: Demand Source Orders */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900">1. Unfulfilled Sales Orders (Active Demand)</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Only orders in <code className="text-xs font-mono bg-slate-100 px-1 py-0.5 rounded">Pending</code> or <code className="text-xs font-mono bg-slate-100 px-1 py-0.5 rounded">Approved</code> status are included. Dispatched and cancelled orders are excluded.
                </p>
              </div>
              <span className="text-xs font-medium px-2.5 py-1 bg-slate-100 text-slate-700 rounded-md">
                {plan.demanding_orders.length} Order{plan.demanding_orders.length !== 1 ? 's' : ''}
              </span>
            </div>

            {plan.demanding_orders.length === 0 ? (
              <div className="p-8 text-center text-slate-500 text-sm">
                No active sales orders found for this product.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-xs font-semibold text-slate-600 uppercase border-b border-slate-200">
                    <tr>
                      <th className="px-6 py-3">Order Number</th>
                      <th className="px-6 py-3">Customer</th>
                      <th className="px-6 py-3">Order Date</th>
                      <th className="px-6 py-3 text-right">Order Quantity</th>
                      <th className="px-6 py-3">Order Status</th>
                      <th className="px-6 py-3">Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {plan.demanding_orders.map((ord) => (
                      <tr key={ord.order_id} className="hover:bg-slate-50/60 transition">
                        <td className="px-6 py-3.5 font-medium text-slate-900">
                          {ord.order_number}
                        </td>
                        <td className="px-6 py-3.5">{ord.customer_name}</td>
                        <td className="px-6 py-3.5 text-slate-500">{ord.date}</td>
                        <td className="px-6 py-3.5 text-right font-semibold text-slate-900">
                          {formatNumber(ord.quantity_packets)} pkts
                        </td>
                        <td className="px-6 py-3.5">
                          <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${
                            ord.status === 'Approved' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                          }`}>
                            {ord.status}
                          </span>
                        </td>
                        <td className="px-6 py-3.5 text-xs text-slate-500 max-w-xs truncate">
                          {ord.notes || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-slate-50 font-semibold text-slate-900 border-t border-slate-200">
                    <tr>
                      <td colSpan={3} className="px-6 py-3 text-right">Total Outstanding Demand:</td>
                      <td className="px-6 py-3 text-right text-blue-700 font-bold">
                        {formatNumber(plan.total_outstanding_demand)} pkts
                      </td>
                      <td colSpan={2} className="px-6 py-3 text-xs text-slate-500">
                        Less FG Stock ({plan.available_finished_goods} pkts) = Net Required: <strong>{plan.net_production_required} pkts</strong>
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </div>

          {/* Section 2: BOM-Based Material Requirements Table */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900">2. Bill of Materials (BOM) Requirements & Availability</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Ingredients and packaging scaled to satisfy the net production requirement of <strong>{plan.net_production_required} packets</strong>.
                </p>
              </div>
              <span className="text-xs font-medium px-2.5 py-1 bg-slate-100 text-slate-700 rounded-md">
                {plan.material_requirements.length} Components
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs font-semibold text-slate-600 uppercase border-b border-slate-200">
                  <tr>
                    <th className="px-6 py-3">Material Name & Code</th>
                    <th className="px-6 py-3 text-right">Unit BOM (per 200 pkts)</th>
                    <th className="px-6 py-3 text-right">Required for {plan.net_production_required} pkts</th>
                    <th className="px-6 py-3 text-right">Closing Store Stock</th>
                    <th className="px-6 py-3 text-right">Shortage</th>
                    <th className="px-6 py-3 text-center">Status</th>
                    <th className="px-6 py-3 text-right">Estimated Cost</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {plan.material_requirements.map((mat) => (
                    <tr key={mat.material_id} className={`hover:bg-slate-50/60 transition ${!mat.is_sufficient ? 'bg-rose-50/40' : ''}`}>
                      <td className="px-6 py-3.5">
                        <div className="font-medium text-slate-900">{mat.material_name}</div>
                        <div className="text-xs text-slate-400 font-mono">{mat.material_code}</div>
                      </td>
                      <td className="px-6 py-3.5 text-right font-mono text-slate-600">
                        {mat.quantity_per_batch} {mat.unit}
                      </td>
                      <td className="px-6 py-3.5 text-right font-mono font-semibold text-slate-900">
                        <div>{mat.required_quantity} {mat.unit}</div>
                        {mat.theoretical_quantity !== undefined && mat.theoretical_quantity !== mat.required_quantity && (
                          <div className="text-[11px] text-indigo-600 font-normal">
                            BOM: {mat.theoretical_quantity} (Whole-Unit: ⌈{plan.net_production_required}/20⌉ = {mat.required_quantity})
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-3.5 text-right font-mono text-slate-800">
                        {mat.available_stock} {mat.unit}
                      </td>
                      <td className="px-6 py-3.5 text-right font-mono">
                        {mat.shortage_quantity > 0 ? (
                          <span className="text-rose-600 font-bold">-{mat.shortage_quantity} {mat.unit}</span>
                        ) : (
                          <span className="text-emerald-600 font-medium">0.0 {mat.unit}</span>
                        )}
                      </td>
                      <td className="px-6 py-3.5 text-center">
                        {mat.is_sufficient ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            Sufficient
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-800">
                            <AlertTriangle className="w-3 h-3 text-rose-600" />
                            Shortage
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-3.5 text-right font-mono font-medium text-slate-900">
                        {formatINR(mat.estimated_cost)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-slate-50 font-semibold text-slate-900 border-t border-slate-200">
                  <tr>
                    <td colSpan={6} className="px-6 py-3 text-right">
                      Total Estimated Material Requirement Cost:
                    </td>
                    <td className="px-6 py-3 text-right text-emerald-700 font-bold font-mono">
                      {formatINR(plan.total_estimated_material_cost)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* Section 3: Batch Run Analysis & Planning Advice */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
              <h3 className="text-sm font-semibold text-slate-900 uppercase tracking-wider mb-4 flex items-center gap-2">
                <Boxes className="w-4 h-4 text-navy-600" />
                Net Order Run vs Standard Batch Comparison
              </h3>
              <div className="space-y-4 text-sm text-slate-600">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <span>Demand-Based Requirement (Deficit):</span>
                  <span className="font-semibold text-slate-900 font-mono">{plan.net_production_required} packets</span>
                </div>
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <span>Standard Machine Batch Size:</span>
                  <span className="font-semibold text-slate-900 font-mono">{plan.standard_batch_size} packets</span>
                </div>
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <span>Factory Machinery Constraint:</span>
                  <span className="font-medium text-amber-700 text-xs bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                    Full Standard Batches Only (200 pkts)
                  </span>
                </div>
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <span>Recommended Factory Run:</span>
                  <span className="font-semibold text-emerald-700 font-mono">
                    {plan.recommended_full_batches ?? (plan.net_production_required > 0 ? Math.ceil(plan.net_production_required / plan.standard_batch_size) : 0)} batch ({plan.full_batch_output ?? 200} pkts)
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Resulting Finished Goods Buffer:</span>
                  <span className="font-semibold text-indigo-600 font-mono">
                    +{plan.surplus_buffer_packets ?? (plan.standard_batch_size - plan.net_production_required)} packets (Warehouse Stock)
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <Info className="w-4 h-4 text-blue-600" />
                  Operational Protocol & Audit Trail
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  In compliance with Centre for Digital Infrastructure (NIT Tiruchirappalli) governance protocols:
                </p>
                <ul className="mt-3 space-y-2 text-xs text-slate-600 list-disc list-inside">
                  <li>The Smart Planner simulates material requirements without automatically issuing store inventory or mutating ledger movements.</li>
                  <li>Batch creation and material deductions must be explicitly initiated and confirmed by the authenticated Production Supervisor.</li>
                  <li>Material costs reflect weighted-average procurement rates locked in the raw materials ledger.</li>
                </ul>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-400">Status: Read-only simulation</span>
                <button
                  onClick={() => navigate('/production')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy-600 hover:text-navy-700"
                >
                  Go to Batch Execution <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
