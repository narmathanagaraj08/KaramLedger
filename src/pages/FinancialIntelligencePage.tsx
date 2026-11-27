import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  DollarSign,
  Download,
  Printer,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  PieChart,
  Layers,
  FileSpreadsheet,
  Building2,
  Package,
  Calendar,
  Info,
  ShieldCheck,
  CreditCard,
  Receipt,
  Scale,
} from 'lucide-react';
import { PageHeader } from '../components/common/PageHeader';
import { financialIntelligenceApi } from '../services/api';
import {
  FinancialDashboardSummary,
  ProductProfitability,
  BatchProfitability,
  CustomerProfitability,
  MonthlyFinancialTrend,
  GSTComplianceSummary,
} from '../types';
import { formatINR, formatNumber } from '../utils/formatters';

export const FinancialIntelligencePage: React.FC = () => {
  const [summary, setSummary] = useState<FinancialDashboardSummary | null>(null);
  const [products, setProducts] = useState<ProductProfitability[]>([]);
  const [batches, setBatches] = useState<BatchProfitability[]>([]);
  const [customers, setCustomers] = useState<CustomerProfitability[]>([]);
  const [monthlyTrends, setMonthlyTrends] = useState<MonthlyFinancialTrend[]>([]);
  const [gstSummary, setGstSummary] = useState<GSTComplianceSummary | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'products' | 'batches' | 'customers' | 'gst'>('overview');
  const [exporting, setExporting] = useState<string | null>(null);

  useEffect(() => {
    fetchFinancialData();
  }, []);

  const fetchFinancialData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [sumData, prodData, batchData, custData, trendData, gstData] = await Promise.all([
        financialIntelligenceApi.getDashboard(),
        financialIntelligenceApi.getProductProfitability(),
        financialIntelligenceApi.getBatchProfitability(),
        financialIntelligenceApi.getCustomerProfitability(),
        financialIntelligenceApi.getMonthlyTrends(),
        financialIntelligenceApi.getGstSummary(),
      ]);
      setSummary(sumData);
      setProducts(prodData);
      setBatches(batchData);
      setCustomers(custData);
      setMonthlyTrends(trendData);
      setGstSummary(gstData);
    } catch (err: any) {
      console.error('Failed to load financial intelligence', err);
      setError(err.message || 'Unable to connect to financial intelligence service');
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async (reportType: string) => {
    setExporting(reportType);
    try {
      await financialIntelligenceApi.downloadExport(reportType);
    } catch (err: any) {
      console.error('Export failed', err);
      alert('Failed to download CSV report: ' + err.message);
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="space-y-6 pb-12 print:p-0 print:space-y-4">
      {/* Header */}
      <div className="print:hidden">
        <PageHeader
          title="Financial Intelligence & Profitability"
          subtitle="Enterprise commercial performance: Gross revenue, statutory GST liability, cash collections, accounts receivable, and batch-level gross contribution."
          breadcrumbs={['Finance & Compliance', 'Financial Intelligence']}
          action={
            <div className="flex items-center gap-2.5">
              <button
                onClick={fetchFinancialData}
                className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition shadow-sm"
              >
                <RefreshCw className={`w-4 h-4 text-slate-500 ${loading ? 'animate-spin' : ''}`} />
                Refresh Ledger
              </button>
              <button
                onClick={() => handleExport(activeTab === 'overview' ? 'monthly' : activeTab === 'products' ? 'product' : activeTab === 'batches' ? 'batch' : activeTab === 'customers' ? 'customer' : 'gst')}
                disabled={exporting !== null}
                className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-navy-900 bg-navy-50 border border-navy-200 rounded-lg hover:bg-navy-100 transition shadow-sm"
              >
                <Download className="w-4 h-4 text-navy-800" />
                {exporting ? 'Exporting...' : 'Export CSV'}
              </button>
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition shadow-sm"
              >
                <Printer className="w-4 h-4 text-slate-500" />
                Print Statement
              </button>
            </div>
          }
        />
      </div>

      {/* Operating Expense & Costing Methodology Notice */}
      {summary && (
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 flex items-start gap-3 shadow-sm print:hidden">
          <Info className="w-5 h-5 text-navy-700 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-bold text-slate-900 flex items-center gap-2">
              Costing Methodology & Disclosure:
              <span className="font-mono text-[11px] font-normal text-slate-600 bg-white px-2 py-0.5 rounded border border-slate-200">
                {summary.costing_method}
              </span>
            </div>
            <p className="leading-relaxed text-slate-600">
              {summary.operating_expense_notice}
            </p>
          </div>
        </div>
      )}

      {/* Top Financial KPI Metric Cards */}
      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Gross Sales (Ex-GST) */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 mb-1.5">
              <span className="text-xs font-semibold uppercase tracking-wider">Gross Sales (Ex-GST)</span>
              <Receipt className="w-4 h-4 text-blue-600" />
            </div>
            <div className="text-2xl font-bold text-slate-900 font-mono">
              {formatINR(summary.gross_taxable_sales)}
            </div>
            <div className="text-xs text-slate-500 mt-2 flex items-center justify-between">
              <span>Total Invoiced: <strong className="text-slate-800">{formatINR(summary.total_invoiced_amount)}</strong></span>
              <span className="text-blue-600 font-medium">Ex-GST Base</span>
            </div>
          </div>

          {/* Card 2: Statutory GST Collected */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 mb-1.5">
              <span className="text-xs font-semibold uppercase tracking-wider">GST Collected</span>
              <Scale className="w-4 h-4 text-purple-600" />
            </div>
            <div className="text-2xl font-bold text-purple-900 font-mono">
              {formatINR(summary.total_gst_liability)}
            </div>
            <div className="text-xs text-slate-500 mt-2 flex items-center justify-between font-mono">
              <span>CGST: {formatINR(summary.cgst_collected)}</span>
              <span>SGST: {formatINR(summary.sgst_collected)}</span>
            </div>
          </div>

          {/* Card 3: Cash Collections & Receivables */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 mb-1.5">
              <span className="text-xs font-semibold uppercase tracking-wider">Cash Collected</span>
              <CreditCard className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-bold text-emerald-800 font-mono">
              {formatINR(summary.cash_collected)}
            </div>
            <div className="text-xs text-slate-500 mt-2 flex items-center justify-between">
              <span>Outstanding: <strong className="text-amber-700 font-mono">{formatINR(summary.outstanding_receivables)}</strong></span>
              <span className="text-emerald-700 font-medium">{summary.collection_rate_pct}% Paid</span>
            </div>
          </div>

          {/* Card 4: Gross Contribution */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 mb-1.5">
              <span className="text-xs font-semibold uppercase tracking-wider">Gross Contribution</span>
              <TrendingUp className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-bold text-navy-900 font-mono">
              {formatINR(summary.gross_contribution)}
            </div>
            <div className="text-xs text-slate-500 mt-2 flex items-center justify-between">
              <span>Dispatched COGS: <strong className="text-slate-800 font-mono">{formatINR(summary.cost_of_goods_dispatched)}</strong></span>
              <span className="text-emerald-700 font-bold">{summary.contribution_margin_pct}% Margin</span>
            </div>
          </div>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="border-b border-slate-200 flex items-center gap-6 text-sm font-medium print:hidden">
        <button
          onClick={() => setActiveTab('overview')}
          className={`pb-3 border-b-2 transition ${
            activeTab === 'overview'
              ? 'border-navy-900 text-navy-900 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Monthly Sales & Cash Collections
        </button>
        <button
          onClick={() => setActiveTab('products')}
          className={`pb-3 border-b-2 transition ${
            activeTab === 'products'
              ? 'border-navy-900 text-navy-900 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Product Profitability ({products.length})
        </button>
        <button
          onClick={() => setActiveTab('batches')}
          className={`pb-3 border-b-2 transition ${
            activeTab === 'batches'
              ? 'border-navy-900 text-navy-900 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Batch Production Profitability ({batches.length})
        </button>
        <button
          onClick={() => setActiveTab('customers')}
          className={`pb-3 border-b-2 transition ${
            activeTab === 'customers'
              ? 'border-navy-900 text-navy-900 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Customer Receivables & Contribution ({customers.length})
        </button>
        <button
          onClick={() => setActiveTab('gst')}
          className={`pb-3 border-b-2 transition ${
            activeTab === 'gst'
              ? 'border-navy-900 text-navy-900 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Statutory GST Summary
        </button>
      </div>

      {/* Error state */}
      {error && !loading && (
        <div className="p-6 bg-rose-50 border border-rose-200 rounded-xl text-center">
          <AlertTriangle className="w-8 h-8 text-rose-600 mx-auto mb-2" />
          <h3 className="text-base font-semibold text-rose-900">Financial Intelligence Error</h3>
          <p className="text-xs text-rose-600 mt-1">{error}</p>
        </div>
      )}

      {/* Loading state */}
      {loading && (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-sm">
          <RefreshCw className="w-8 h-8 text-navy-600 animate-spin mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-800">Calculating Commercial Intelligence...</h3>
          <p className="text-xs text-slate-500 mt-1">Reconciling invoices, payments, and batch absorption costs with Decimal precision.</p>
        </div>
      )}

      {!loading && (
        <>
          {/* TAB 1: MONTHLY SALES & CASH COLLECTIONS */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
                <div className="px-6 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">
                      Monthly Commercial Invoicing & Cash Collections Performance
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Distinguishes invoiced billing, government tax obligations, cash collections, and outstanding receivables.
                    </p>
                  </div>
                  <button
                    onClick={() => handleExport('monthly')}
                    className="text-xs font-semibold text-navy-800 hover:text-navy-950 flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download Monthly CSV
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 text-xs font-semibold text-slate-600 uppercase border-b border-slate-200">
                      <tr>
                        <th className="px-6 py-3">Month</th>
                        <th className="px-4 py-3 text-right">Invoices</th>
                        <th className="px-5 py-3 text-right">Taxable Sales (Ex-GST)</th>
                        <th className="px-4 py-3 text-right">Total GST</th>
                        <th className="px-5 py-3 text-right font-bold text-slate-900">Total Invoiced</th>
                        <th className="px-5 py-3 text-right text-emerald-800 font-bold">Cash Collected</th>
                        <th className="px-5 py-3 text-right text-amber-700 font-bold">Outstanding</th>
                        <th className="px-5 py-3 text-right">Cost of Goods</th>
                        <th className="px-5 py-3 text-right font-bold text-navy-900">Gross Contribution</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {monthlyTrends.map((t) => (
                        <tr key={t.month} className="hover:bg-slate-50/70 transition">
                          <td className="px-6 py-4 font-semibold text-slate-900 flex items-center gap-2">
                            <Calendar className="w-4 h-4 text-slate-400" />
                            {t.month}
                          </td>
                          <td className="px-4 py-4 text-right font-mono text-xs">{t.invoices_count}</td>
                          <td className="px-5 py-4 text-right font-mono font-semibold text-slate-900">
                            {formatINR(t.taxable_sales)}
                          </td>
                          <td className="px-4 py-4 text-right font-mono text-xs text-slate-600">
                            {formatINR(t.total_gst)}
                          </td>
                          <td className="px-5 py-4 text-right font-mono font-bold text-slate-900">
                            {formatINR(t.total_invoiced)}
                          </td>
                          <td className="px-5 py-4 text-right font-mono font-bold text-emerald-700">
                            {formatINR(t.cash_collected)}
                          </td>
                          <td className="px-5 py-4 text-right font-mono font-bold text-amber-700">
                            {formatINR(t.outstanding_balance)}
                          </td>
                          <td className="px-5 py-4 text-right font-mono text-xs text-slate-600">
                            {formatINR(t.cost_of_goods_sold)}
                          </td>
                          <td className="px-5 py-4 text-right font-mono font-bold text-navy-900 text-base">
                            {formatINR(t.gross_contribution)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    {summary && (
                      <tfoot className="bg-slate-50 font-semibold text-slate-900 border-t border-slate-200">
                        <tr>
                          <td className="px-6 py-3.5">Total Benchmark Performance</td>
                          <td className="px-4 py-3.5 text-right font-mono text-xs">1</td>
                          <td className="px-5 py-3.5 text-right font-mono font-bold text-slate-900">
                            {formatINR(summary.gross_taxable_sales)}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-600">
                            {formatINR(summary.total_gst_liability)}
                          </td>
                          <td className="px-5 py-3.5 text-right font-mono font-bold text-slate-900">
                            {formatINR(summary.total_invoiced_amount)}
                          </td>
                          <td className="px-5 py-3.5 text-right font-mono font-bold text-emerald-700">
                            {formatINR(summary.cash_collected)}
                          </td>
                          <td className="px-5 py-3.5 text-right font-mono font-bold text-amber-700">
                            {formatINR(summary.outstanding_receivables)}
                          </td>
                          <td className="px-5 py-3.5 text-right font-mono text-xs text-slate-600">
                            {formatINR(summary.cost_of_goods_dispatched)}
                          </td>
                          <td className="px-5 py-3.5 text-right font-mono font-bold text-navy-900 text-base">
                            {formatINR(summary.gross_contribution)}
                          </td>
                        </tr>
                      </tfoot>
                    )}
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: PRODUCT PROFITABILITY */}
          {activeTab === 'products' && (
            <div className="space-y-4">
              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
                <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">
                      Product-level Contribution & Profitability Analysis
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Evaluates actual production cost of dispatched goods against net taxable selling price.
                    </p>
                  </div>
                  <button
                    onClick={() => handleExport('product')}
                    className="text-xs font-semibold text-navy-800 hover:text-navy-950 flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export Product CSV
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 text-xs font-semibold text-slate-600 uppercase border-b border-slate-200">
                      <tr>
                        <th className="px-6 py-3">Product Name & SKU</th>
                        <th className="px-4 py-3 text-right">Produced</th>
                        <th className="px-4 py-3 text-right">Dispatched</th>
                        <th className="px-4 py-3 text-right">Warehouse Stock</th>
                        <th className="px-4 py-3 text-right">Selling Price</th>
                        <th className="px-4 py-3 text-right">Unit Batch Cost</th>
                        <th className="px-4 py-3 text-right">Unit Contribution</th>
                        <th className="px-5 py-3 text-right font-bold text-slate-900">Taxable Sales</th>
                        <th className="px-5 py-3 text-right font-bold text-navy-900">Gross Contribution</th>
                        <th className="px-4 py-3 text-center">Margin %</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {products.map((p) => (
                        <tr key={p.product_id} className="hover:bg-slate-50/70 transition">
                          <td className="px-6 py-3.5">
                            <div className="font-semibold text-slate-900">{p.product_name}</div>
                            <div className="text-xs text-slate-400 font-mono">{p.sku} • HSN {p.hsn_code}</div>
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono text-xs">{p.good_quantity_produced} pkts</td>
                          <td className="px-4 py-3.5 text-right font-mono font-semibold text-slate-900">{p.quantity_dispatched} pkts</td>
                          <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-600">{p.quantity_in_stock} pkts</td>
                          <td className="px-4 py-3.5 text-right font-mono text-xs font-semibold text-slate-800">
                            {formatINR(p.selling_price_per_packet)}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-600">
                            {formatINR(p.cost_per_good_packet)}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono text-xs font-bold text-emerald-700">
                            +{formatINR(p.unit_gross_contribution)}
                          </td>
                          <td className="px-5 py-3.5 text-right font-mono font-bold text-slate-900">
                            {formatINR(p.net_taxable_sales_value)}
                          </td>
                          <td className="px-5 py-3.5 text-right font-mono font-bold text-navy-900 text-base">
                            {formatINR(p.gross_contribution)}
                          </td>
                          <td className="px-4 py-3.5 text-center font-mono font-bold text-emerald-700">
                            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs">
                              {p.contribution_percentage}%
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: BATCH PROFITABILITY */}
          {activeTab === 'batches' && (
            <div className="space-y-4">
              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
                <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">
                      Batch Production Profitability & Realization Audit
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Grounded in actual batch manufacturing costs. Undispatched batches report unrealized inventory valuation without fabricating sales.
                    </p>
                  </div>
                  <button
                    onClick={() => handleExport('batch')}
                    className="text-xs font-semibold text-navy-800 hover:text-navy-950 flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export Batch CSV
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 text-xs font-semibold text-slate-600 uppercase border-b border-slate-200">
                      <tr>
                        <th className="px-6 py-3">Batch Number</th>
                        <th className="px-4 py-3">Date</th>
                        <th className="px-4 py-3 text-right">Good Output</th>
                        <th className="px-4 py-3 text-right">Dispatched</th>
                        <th className="px-4 py-3 text-right">In Stock (Valuation)</th>
                        <th className="px-4 py-3 text-right">Total Batch Cost</th>
                        <th className="px-4 py-3 text-right">Cost / Packet</th>
                        <th className="px-4 py-3 text-right font-bold text-slate-900">Taxable Sales</th>
                        <th className="px-4 py-3 text-right font-bold text-navy-900">Gross Contribution</th>
                        <th className="px-4 py-3 text-center">Realization Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {batches.map((b) => (
                        <tr key={b.batch_number} className="hover:bg-slate-50/70 transition">
                          <td className="px-6 py-3.5">
                            <div className="font-mono font-bold text-blue-700">{b.batch_number}</div>
                            <div className="text-xs text-slate-400">{b.product_name}</div>
                          </td>
                          <td className="px-4 py-3.5 text-xs text-slate-500">{b.production_date}</td>
                          <td className="px-4 py-3.5 text-right font-mono text-xs">{b.good_quantity_produced} pkts</td>
                          <td className="px-4 py-3.5 text-right font-mono font-semibold text-slate-900">{b.quantity_dispatched} pkts</td>
                          <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-600">
                            {b.undispatched_quantity} pkts ({formatINR(b.inventory_valuation)})
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-800">
                            {formatINR(b.actual_production_cost)}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono text-xs font-semibold">
                            {formatINR(b.cost_per_good_packet)}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono font-bold text-slate-900">
                            {formatINR(b.net_taxable_sales_value)}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono font-bold text-navy-900 text-base">
                            {formatINR(b.gross_contribution)}
                          </td>
                          <td className="px-4 py-3.5 text-center">
                            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              b.realized_status.includes('Partially')
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                : 'bg-slate-100 text-slate-700 border border-slate-200'
                            }`}>
                              {b.realized_status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: CUSTOMER RECEIVABLES & CONTRIBUTION */}
          {activeTab === 'customers' && (
            <div className="space-y-4">
              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
                <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">
                      Customer Commercial Performance & Outstanding Receivables
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Tracks taxable sales turnover, cash collections, and outstanding dues. Revenue is strictly separated from gross contribution.
                    </p>
                  </div>
                  <button
                    onClick={() => handleExport('customer')}
                    className="text-xs font-semibold text-navy-800 hover:text-navy-950 flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export Customer CSV
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 text-xs font-semibold text-slate-600 uppercase border-b border-slate-200">
                      <tr>
                        <th className="px-6 py-3">Customer</th>
                        <th className="px-4 py-3 text-right">Invoices</th>
                        <th className="px-4 py-3 text-right">Taxable Turnover</th>
                        <th className="px-4 py-3 text-right">GST Total</th>
                        <th className="px-4 py-3 text-right font-bold text-slate-900">Invoiced Amount</th>
                        <th className="px-4 py-3 text-right text-emerald-700 font-bold">Collected</th>
                        <th className="px-4 py-3 text-right text-amber-700 font-bold">Outstanding</th>
                        <th className="px-4 py-3 text-right">Traceable COGS</th>
                        <th className="px-4 py-3 text-right font-bold text-navy-900">Contribution</th>
                        <th className="px-4 py-3 text-center">Payment Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {customers.map((c) => (
                        <tr key={c.customer_id} className="hover:bg-slate-50/70 transition">
                          <td className="px-6 py-3.5">
                            <div className="font-semibold text-slate-900">{c.customer_name}</div>
                            <div className="text-xs text-slate-400 font-mono">{c.city}, {c.state} • {c.customer_type}</div>
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono text-xs">{c.invoices_count}</td>
                          <td className="px-4 py-3.5 text-right font-mono font-semibold text-slate-900">
                            {formatINR(c.taxable_sales)}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-600">
                            {formatINR(c.total_gst_amount)}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono font-bold text-slate-900">
                            {formatINR(c.total_invoiced_amount)}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono font-bold text-emerald-700">
                            {formatINR(c.payments_received)}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono font-bold text-amber-700">
                            {formatINR(c.outstanding_balance)}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-600">
                            {formatINR(c.traceable_production_cost)}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono font-bold text-navy-900">
                            {formatINR(c.gross_contribution)}
                          </td>
                          <td className="px-4 py-3.5 text-center">
                            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              c.payment_status === 'Fully Paid'
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                : c.payment_status === 'Partially Paid'
                                ? 'bg-amber-100 text-amber-800 border border-amber-200'
                                : 'bg-slate-100 text-slate-700 border border-slate-200'
                            }`}>
                              {c.payment_status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: STATUTORY GST SUMMARY */}
          {activeTab === 'gst' && gstSummary && (
            <div className="space-y-6">
              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
                <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">
                      Statutory GST Liability & Tax Breakdown (GSTR-1 Reconciled)
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Segregates intra-state taxable turnover (Tamil Nadu) from inter-state turnover (Karnataka).
                    </p>
                  </div>
                  <button
                    onClick={() => handleExport('gst')}
                    className="text-xs font-semibold text-navy-800 hover:text-navy-950 flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export GST CSV
                  </button>
                </div>

                <div className="p-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                      <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Intra-State Turnover (Tamil Nadu)</div>
                      <div className="text-2xl font-bold font-mono text-slate-900">
                        {formatINR(gstSummary.intra_state_turnover)}
                      </div>
                      <div className="text-xs text-slate-500 font-mono">
                        CGST (2.5%): {formatINR(gstSummary.cgst_liability)} | SGST (2.5%): {formatINR(gstSummary.sgst_liability)}
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                      <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Inter-State Turnover (Outstation)</div>
                      <div className="text-2xl font-bold font-mono text-slate-900">
                        {formatINR(gstSummary.inter_state_turnover)}
                      </div>
                      <div className="text-xs text-slate-500 font-mono">
                        IGST (5.0%): {formatINR(gstSummary.igst_liability)}
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-purple-50 border border-purple-200 space-y-2">
                      <div className="text-xs font-semibold text-purple-900 uppercase tracking-wider">Total Statutory GST Liability</div>
                      <div className="text-2xl font-bold font-mono text-purple-900">
                        {formatINR(gstSummary.total_gst_liability)}
                      </div>
                      <div className="text-xs text-purple-700">
                        Excluded from company revenue; payable to Government Treasury.
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 p-4 rounded-lg bg-slate-100/70 border border-slate-200 text-xs text-slate-600">
                    <strong className="text-slate-800">Tax Schedule:</strong> {gstSummary.applicable_rate_schedule}
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
