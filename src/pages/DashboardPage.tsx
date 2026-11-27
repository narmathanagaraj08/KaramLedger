import React, { useState } from 'react';
import {
  TrendingUp,
  Package,
  Layers,
  Factory,
  AlertTriangle,
  ArrowUpRight,
  PlusCircle,
  Eye,
  CheckCircle,
  Clock,
  Sparkles,
  Percent,
  Banknote,
  IndianRupee,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { useNavigate } from 'react-router-dom';
import { useBenchmark } from '../context/BenchmarkContext';
import { formatINR, formatNumber } from '../utils/formatters';
import { StatCard } from '../components/common/StatCard';
import { Badge } from '../components/common/Badge';
import { PageHeader } from '../components/common/PageHeader';

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    salesOrders,
    productionBatches,
    rawMaterials,
    finishedGoodsStock,
    invoices,
    currentRole,
  } = useBenchmark();

  // Benchmark calculations
  const totalInvoicedSales = invoices.reduce((acc, inv) => acc + inv.totalAmount, 0);
  const totalOutstanding = invoices.reduce((acc, inv) => acc + inv.amountOutstanding, 0);
  const latestBatch = productionBatches[0];
  const totalRMValue = rawMaterials.reduce((acc, rm) => acc + rm.closingStock * rm.currentRate, 0);

  // Sales Trend Data (Murukku 200g Seasonal & Daily)
  const salesMonthlyData = [
    { month: 'Jun', sales: 42000, target: 40000 },
    { month: 'Jul', sales: 48000, target: 45000 },
    { month: 'Aug', sales: 61000, target: 55000 },
    { month: 'Sep', sales: 74000, target: 70000 },
    { month: 'Oct (Diwali)', sales: 112000, target: 95000 },
    { month: 'Nov (Current)', sales: 7875, target: 60000 },
  ];

  // Production vs Target Data
  const productionComparisonData = [
    { name: 'Flour (kg)', Planned: 40, Actual: 40 },
    { name: 'Oil (L)', Planned: 10, Actual: 10.5 },
    { name: 'Spice Mix (kg)', Planned: 1.2, Actual: 1.2 },
    { name: 'Packets Produced', Planned: 200, Actual: 188 },
  ];

  // Order status distribution
  const orderStatusData = [
    { name: 'Dispatched', value: 1, color: '#10b981' },
    { name: 'Pending Shortage', value: 1, color: '#f59e0b' },
  ];

  // Raw material breakdown for pie
  const rawMaterialValueData = rawMaterials.map((rm) => ({
    name: rm.name.split(' ')[0],
    value: Math.round(rm.closingStock * rm.currentRate),
  }));
  const PIE_COLORS = ['#2563eb', '#0284c7', '#3b82f6', '#6366f1', '#8b5cf6'];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title={`${currentRole} Executive Dashboard`}
        subtitle="Operational view of packaged-snack manufacturing, standard batch reconciliation, and dispatch status."
        action={
          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate('/sales-orders')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 shadow-2xs transition-colors"
            >
              <PlusCircle className="w-3.5 h-3.5 text-blue-600" />
              New Order
            </button>
            <button
              onClick={() => navigate('/production')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-sm shadow-blue-500/20 transition-colors"
            >
              <Factory className="w-3.5 h-3.5" />
              Launch Batch
            </button>
          </div>
        }
      />

      {/* Benchmark Banner Alert */}
      <div className="bg-gradient-to-r from-blue-900 to-indigo-900 text-white rounded-2xl p-4 sm:p-5 shadow-sm border border-blue-800">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 bg-blue-800/80 rounded-xl text-blue-200 shrink-0">
              <Sparkles className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-blue-300">
                  Live NIT-Trichy Manufacturing Model
                </span>
                <span className="bg-emerald-500/20 text-emerald-300 text-[10px] px-2 py-0.5 rounded-full font-medium border border-emerald-500/30">
                  Balanced
                </span>
              </div>
              <h2 className="text-lg font-bold mt-0.5">Product: Murukku 200g (Batch #KL-2026-B01)</h2>
              <p className="text-xs text-blue-200/90 mt-1 max-w-2xl leading-relaxed">
                Finished Goods: <strong className="text-white">88 packets</strong> available after 150 pkts dispatched to Retailer A.
                Distributor B’s 120 pkt order flagged with a <strong className="text-amber-300">32-packet production shortage</strong>.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => navigate('/batch-intelligence')}
              className="w-full md:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold bg-white text-blue-950 rounded-xl hover:bg-blue-50 transition-all shadow-md"
            >
              Explore Batch Twin
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Summary KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard
          title="Billed Sales"
          value={formatINR(totalInvoicedSales)}
          subtitle="INV-2026-001 (150 pkts)"
          icon={IndianRupee}
          highlightColor="blue"
          trend={{ value: '100% Tax Compliant', isPositive: true }}
        />
        <StatCard
          title="Total Orders"
          value={salesOrders.length}
          subtitle="1 Dispatched • 1 Pending"
          icon={TrendingUp}
          highlightColor="indigo"
          trend={{ value: '270 pkts booked', isNeutral: true }}
        />
        <StatCard
          title="Finished Stock"
          value={`${finishedGoodsStock} pkts`}
          subtitle="Murukku 200g available"
          icon={Package}
          highlightColor="emerald"
          trend={{ value: '32 pkts short for B', isPositive: false }}
        />
        <StatCard
          title="RM Stock Value"
          value={formatINR(totalRMValue, 0)}
          subtitle="Flour: 120kg, Oil: 19.5L"
          icon={Layers}
          highlightColor="blue"
          trend={{ value: 'Wtd Avg Costing', isPositive: true }}
        />
        <StatCard
          title="Cost / Good Pkt"
          value={latestBatch ? `₹${latestBatch.costPerGoodPacket.toFixed(2)}` : '—'}
          subtitle={latestBatch ? `Yield: ${latestBatch.actualGoodOutput} / ${latestBatch.plannedOutput} pkts` : 'No batches loaded'}
          icon={Percent}
          highlightColor="amber"
          trend={{ value: latestBatch ? `${latestBatch.yieldVariancePercent > 0 ? '+' : ''}${latestBatch.yieldVariancePercent}% Yield Variance` : 'Pending', isPositive: false }}
        />
        <StatCard
          title="Receivables"
          value={formatINR(totalOutstanding)}
          subtitle="Retailer A outstanding"
          icon={Banknote}
          highlightColor="rose"
          trend={{ value: '₹4,000 paid via UPI', isPositive: true }}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Production vs Target Bar Chart */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Batch Planned vs Actual Reconciliation</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Murukku 200g standard batch (200 packets benchmark)
              </p>
            </div>
            <span className="text-xs font-semibold bg-slate-100 text-slate-700 px-2.5 py-1 rounded-md">
              Batch #KL-2026-B01
            </span>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={productionComparisonData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} />
                <Tooltip
                  formatter={(value, name) => [`${value}`, `${name}`]}
                  contentStyle={{ backgroundColor: '#0f172a', borderRadius: '8px', color: '#fff', fontSize: '12px' }}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                <Bar dataKey="Planned" fill="#94a3b8" radius={[4, 4, 0, 0]} barSize={24} />
                <Bar dataKey="Actual" fill="#2563eb" radius={[4, 4, 0, 0]} barSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs">
            <div className="bg-slate-50 p-2 rounded-lg">
              <span className="text-slate-500 block text-[10px]">Flour Used</span>
              <strong className="text-slate-800">40.0 kg (100%)</strong>
            </div>
            <div className="bg-rose-50 p-2 rounded-lg">
              <span className="text-rose-600 block text-[10px]">Oil Variance</span>
              <strong className="text-rose-700">+0.5 L (+5.0%)</strong>
            </div>
            <div className="bg-amber-50 p-2 rounded-lg">
              <span className="text-amber-600 block text-[10px]">Yield Output</span>
              <strong className="text-amber-700">188 pkts (-6.0%)</strong>
            </div>
            <div className="bg-slate-50 p-2 rounded-lg">
              <span className="text-slate-500 block text-[10px]">Pouch Burst</span>
              <strong className="text-slate-800">6 damaged</strong>
            </div>
          </div>
        </div>

        {/* Order Status & Stock Valuation */}
        <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-bold text-slate-900">Inventory Value Split</h3>
              <span className="text-xs font-bold text-blue-700">{formatINR(totalRMValue, 0)}</span>
            </div>
            <p className="text-xs text-slate-500 mb-3">Current raw material capital allocation</p>
            <div className="h-44">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={rawMaterialValueData}
                    innerRadius={45}
                    outerRadius={65}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {rawMaterialValueData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val) => [formatINR(Number(val)), 'Value']}
                    contentStyle={{ backgroundColor: '#0f172a', borderRadius: '8px', color: '#fff', fontSize: '11px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-slate-100 text-xs">
            {rawMaterials.map((rm, idx) => (
              <div key={rm.id} className="flex items-center justify-between py-0.5">
                <span className="flex items-center gap-1.5 text-slate-600 truncate max-w-[140px]">
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }} />
                  {rm.name.split(' ')[0]}
                </span>
                <span className="font-semibold text-slate-800">
                  {rm.closingStock} {rm.unit} ({formatINR(rm.closingStock * rm.currentRate, 0)})
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Orders & Production Batches Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sales Orders Snapshot */}
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Recent Benchmark Sales Orders</h3>
              <p className="text-xs text-slate-500">Retailer A dispatched, Distributor B shortage flagged</p>
            </div>
            <button
              onClick={() => navigate('/sales-orders')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-800 inline-flex items-center gap-1"
            >
              View All <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 text-slate-500 uppercase font-semibold border-b border-slate-100">
                <tr>
                  <th className="py-2.5 px-4">Order #</th>
                  <th className="py-2.5 px-3">Customer</th>
                  <th className="py-2.5 px-3">Qty</th>
                  <th className="py-2.5 px-3">Total (GST)</th>
                  <th className="py-2.5 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {salesOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-4 font-mono font-medium text-slate-900">
                      {order.orderNumber}
                    </td>
                    <td className="py-3 px-3">
                      <span className="font-semibold text-slate-800 block truncate max-w-[150px]">
                        {order.customerName}
                      </span>
                      <span className="text-[11px] text-slate-400">{order.customerState}</span>
                    </td>
                    <td className="py-3 px-3 font-medium">
                      {order.quantityPackets} pkts
                    </td>
                    <td className="py-3 px-3 font-semibold text-slate-900">
                      {formatINR(order.totalAmount)}
                    </td>
                    <td className="py-3 px-4">
                      {order.status === 'Dispatched' ? (
                        <Badge variant="success" size="sm">Dispatched</Badge>
                      ) : (
                        <Badge variant="warning" size="sm">Shortage ({order.shortageQuantity} pkts)</Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Production Batches Snapshot */}
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Batch Cost & Yield Tracker</h3>
              <p className="text-xs text-slate-500">Live production batch performance</p>
            </div>
            <button
              onClick={() => navigate('/batch-intelligence')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-800 inline-flex items-center gap-1"
            >
              Intelligence View <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 text-slate-500 uppercase font-semibold border-b border-slate-100">
                <tr>
                  <th className="py-2.5 px-4">Batch ID</th>
                  <th className="py-2.5 px-3">Yield</th>
                  <th className="py-2.5 px-3">Batch Cost</th>
                  <th className="py-2.5 px-3">Cost/Pkt</th>
                  <th className="py-2.5 px-4">Variance Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {productionBatches.map((batch) => (
                  <tr key={batch.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-4 font-mono font-medium text-slate-900">
                      {batch.batchNumber}
                    </td>
                    <td className="py-3 px-3">
                      <span className="font-bold text-slate-800">{batch.actualGoodOutput}</span>
                      <span className="text-slate-400"> / {batch.plannedOutput} pkts</span>
                    </td>
                    <td className="py-3 px-3 font-semibold text-slate-900">
                      {formatINR(batch.totalBatchCost)}
                    </td>
                    <td className="py-3 px-3 font-bold text-blue-700">
                      ₹{batch.costPerGoodPacket.toFixed(2)}
                    </td>
                    <td className="py-3 px-4">
                      <Badge variant="danger" size="sm">
                        {batch.yieldVariancePercent}% Yield
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="p-3 bg-slate-50/80 border-t border-slate-100 text-xs flex items-center justify-between text-slate-600">
            <span>BOM: 40kg Flour, 10L Oil, 1.2kg Spices</span>
            <span className="font-medium text-blue-600">Weighted-avg flour: ₹43.125/kg</span>
          </div>
        </div>
      </div>
    </div>
  );
};
