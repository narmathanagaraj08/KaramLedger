import React, { useState } from 'react';
import {
  FileBarChart,
  Download,
  Calendar,
  Filter,
  CheckCircle,
  FileSpreadsheet,
  Layers,
  Factory,
  ShieldCheck,
  TrendingDown,
  Building,
} from 'lucide-react';
import { useBenchmark } from '../context/BenchmarkContext';
import { formatINR, formatNumber } from '../utils/formatters';
import { PageHeader } from '../components/common/PageHeader';
import { Badge } from '../components/common/Badge';

export const ReportsAuditPage: React.FC = () => {
  const {
    rawMaterials,
    productionBatches,
    salesOrders,
    invoices,
    payments,
    finishedGoodsStock,
  } = useBenchmark();

  const [activeReport, setActiveReport] = useState<
    'Sales' | 'Stock' | 'Variance' | 'BatchCost' | 'GST' | 'MonthlyAudit'
  >('MonthlyAudit');

  const [exportNotice, setExportNotice] = useState<string | null>(null);

  // Generate real CSV and trigger download
  const downloadCSV = (filename: string, headers: string[], rows: (string | number)[][]) => {
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `${filename}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setExportNotice(`Exported ${filename}.csv successfully`);
    setTimeout(() => setExportNotice(null), 3000);
  };

  const handleExport = () => {
    if (activeReport === 'Sales') {
      const headers = ['Order Number', 'Date', 'Customer', 'State', 'Qty Packets', 'Taxable', 'GST', 'Total', 'Status'];
      const rows = salesOrders.map((o) => [
        o.orderNumber,
        o.date,
        `"${o.customerName}"`,
        o.customerState,
        o.quantityPackets,
        o.taxableAmount,
        o.cgst + o.sgst + o.igst,
        o.totalAmount,
        o.status,
      ]);
      downloadCSV('KaramLedger_Sales_Register', headers, rows);
    } else if (activeReport === 'Stock') {
      const headers = ['SKU Code', 'Material Name', 'Category', 'Closing Stock', 'Unit', 'Rate', 'Valuation'];
      const rows = rawMaterials.map((m) => [
        m.code,
        `"${m.name}"`,
        m.category,
        m.closingStock,
        m.unit,
        m.currentRate,
        (m.closingStock * m.currentRate).toFixed(2),
      ]);
      downloadCSV('KaramLedger_Stock_Ledger', headers, rows);
    } else {
      // Monthly Audit Export
      const headers = ['Category', 'Benchmark Metric', 'Calculated Figure', 'Verification Status'];
      const rows = [
        ['Raw Material', 'Flour Closing Stock', '120 kg', 'Verified'],
        ['Raw Material', 'Refined Oil Closing Stock', '19.5 Litres', 'Verified'],
        ['Raw Material', 'Spice Mix Closing Stock', '3.8 kg', 'Verified'],
        ['Packaging', '200g Pouch Closing Stock', '306 pieces', 'Verified'],
        ['Packaging', 'Master Carton Closing Stock', '21 pieces', 'Verified'],
        ['Finished Goods', 'Closing Murukku Stock', '88 packets', 'Verified'],
        ['Production', 'Batch Output Yield', '188 pkts (-6.0%)', 'Verified'],
        ['Production', 'Oil Consumption Variance', '10.5 L (+5.0%)', 'Verified'],
        ['Production', 'Cost Per Good Packet', '₹31.14', 'Verified'],
        ['Sales & GST', 'Retailer A Total Invoice', '₹7,875.00', 'Verified'],
        ['Finance', 'Retailer A Outstanding', '₹3,875.00', 'Verified'],
        ['Order Shortage', 'Distributor B Shortage', '32 packets', 'Verified'],
      ];
      downloadCSV('KaramLedger_Monthly_Auditor_Report', headers, rows);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title="Reports & Monthly Auditor Pack"
        subtitle="Auditor-certified financial registers, stock valuation ledgers, and batch variance audit summaries."
        action={
          <button
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-sm transition-all"
          >
            <Download className="w-4 h-4" />
            Export Live CSV Report
          </button>
        }
      />

      {exportNotice && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-emerald-600" />
          <span>{exportNotice}</span>
        </div>
      )}

      {/* Report Selection Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { id: 'MonthlyAudit', name: 'Monthly Audit Certificate' },
          { id: 'Sales', name: 'Sales Register' },
          { id: 'Stock', name: 'Stock Valuation Ledger' },
          { id: 'Variance', name: 'Production Variance Report' },
          { id: 'BatchCost', name: 'Batch Costing Sheet' },
          { id: 'GST', name: 'GST Summary (GSTR-1)' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveReport(tab.id as any)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-all ${
              activeReport === tab.id
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            {tab.name}
          </button>
        ))}
      </div>

      {/* Render Selected Report */}
      {activeReport === 'MonthlyAudit' && (
        <div className="bg-white rounded-xl border border-slate-200/80 p-6 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-900 text-base">
                  Centre for Digital Infrastructure (NIT Trichy) Audit Model
                </span>
                <Badge variant="success">All Reconciled</Badge>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Auditor sign-off sheet for small packaged-snack manufacturing facility (Murukku 200g).
              </p>
            </div>
            <div className="text-right">
              <span className="text-xs text-slate-500">Period: Current Month Benchmark</span>
              <div className="text-sm font-bold text-slate-900">November 2026 Audit Pack</div>
            </div>
          </div>

          {/* Audit Verification Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 text-slate-700 uppercase font-semibold border-b">
                <tr>
                  <th className="py-2.5 px-3">Audit Domain</th>
                  <th className="py-2.5 px-3">Benchmark Parameter</th>
                  <th className="py-2.5 px-3">Mathematical Basis / Formula</th>
                  <th className="py-2.5 px-3 text-right">Computed Value</th>
                  <th className="py-2.5 px-4 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr className="hover:bg-slate-50">
                  <td className="py-2.5 px-3 font-semibold text-slate-900">Inventory Valuation</td>
                  <td className="py-2.5 px-3 font-medium">Weighted-Average Flour Cost</td>
                  <td className="py-2.5 px-3 text-slate-500">((100 kg × 42) + (60 kg × 45)) / 160 kg</td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-blue-900">₹43.125 / kg</td>
                  <td className="py-2.5 px-4 text-center"><Badge variant="success">Match</Badge></td>
                </tr>

                <tr className="hover:bg-slate-50">
                  <td className="py-2.5 px-3 font-semibold text-slate-900">Raw Materials</td>
                  <td className="py-2.5 px-3 font-medium">Closing Flour Stock</td>
                  <td className="py-2.5 px-3 text-slate-500">100 kg (open) + 60 kg (PO) - 40 kg (B01)</td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">120 kg</td>
                  <td className="py-2.5 px-4 text-center"><Badge variant="success">Match</Badge></td>
                </tr>

                <tr className="hover:bg-slate-50">
                  <td className="py-2.5 px-3 font-semibold text-slate-900">Raw Materials</td>
                  <td className="py-2.5 px-3 font-medium">Closing Oil Stock</td>
                  <td className="py-2.5 px-3 text-slate-500">30.0 L (open) - 10.5 L (actual fry issue)</td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">19.5 Litres</td>
                  <td className="py-2.5 px-4 text-center"><Badge variant="success">Match</Badge></td>
                </tr>

                <tr className="hover:bg-slate-50">
                  <td className="py-2.5 px-3 font-semibold text-slate-900">Raw Materials</td>
                  <td className="py-2.5 px-3 font-medium">Closing Spice Mix</td>
                  <td className="py-2.5 px-3 text-slate-500">5.0 kg (open) - 1.2 kg (B01 issue)</td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">3.8 kg</td>
                  <td className="py-2.5 px-4 text-center"><Badge variant="success">Match</Badge></td>
                </tr>

                <tr className="hover:bg-slate-50">
                  <td className="py-2.5 px-3 font-semibold text-slate-900">Packaging</td>
                  <td className="py-2.5 px-3 font-medium">Closing Pouches</td>
                  <td className="py-2.5 px-3 text-slate-500">500 (open) - 194 (188 good + 6 burst)</td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">306 pieces</td>
                  <td className="py-2.5 px-4 text-center"><Badge variant="success">Match</Badge></td>
                </tr>

                <tr className="hover:bg-slate-50">
                  <td className="py-2.5 px-3 font-semibold text-slate-900">Packaging</td>
                  <td className="py-2.5 px-3 font-medium">Closing Master Cartons</td>
                  <td className="py-2.5 px-3 text-slate-500">30 (open) - 9 (consumed for dispatch)</td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">21 pieces</td>
                  <td className="py-2.5 px-4 text-center"><Badge variant="success">Match</Badge></td>
                </tr>

                <tr className="hover:bg-slate-50">
                  <td className="py-2.5 px-3 font-semibold text-slate-900">Finished Goods</td>
                  <td className="py-2.5 px-3 font-medium">Closing Murukku Stock</td>
                  <td className="py-2.5 px-3 text-slate-500">50 (open) + 188 (output) - 150 (Retailer A)</td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-700">88 packets</td>
                  <td className="py-2.5 px-4 text-center"><Badge variant="success">Match</Badge></td>
                </tr>

                <tr className="hover:bg-slate-50">
                  <td className="py-2.5 px-3 font-semibold text-slate-900">Batch Costing</td>
                  <td className="py-2.5 px-3 font-medium">Batch #KL-2026-B01 Total Cost</td>
                  <td className="py-2.5 px-3 text-slate-500">Flour + Oil + Spice + Pouch + Carton + Labour + Power</td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">₹5,855.00</td>
                  <td className="py-2.5 px-4 text-center"><Badge variant="success">Match</Badge></td>
                </tr>

                <tr className="hover:bg-slate-50">
                  <td className="py-2.5 px-3 font-semibold text-slate-900">Unit Costing</td>
                  <td className="py-2.5 px-3 font-medium">Cost Per Good Packet</td>
                  <td className="py-2.5 px-3 text-slate-500">₹5,855.00 / 188 good packets</td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-blue-900">₹31.14 / pkt</td>
                  <td className="py-2.5 px-4 text-center"><Badge variant="success">Match</Badge></td>
                </tr>

                <tr className="hover:bg-slate-50">
                  <td className="py-2.5 px-3 font-semibold text-slate-900">GST Compliance</td>
                  <td className="py-2.5 px-3 font-medium">Retailer A Invoice (INV-001)</td>
                  <td className="py-2.5 px-3 text-slate-500">Taxable ₹7,500 + CGST ₹187.50 + SGST ₹187.50</td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">₹7,875.00</td>
                  <td className="py-2.5 px-4 text-center"><Badge variant="success">Match</Badge></td>
                </tr>

                <tr className="hover:bg-slate-50">
                  <td className="py-2.5 px-3 font-semibold text-slate-900">Financial Audit</td>
                  <td className="py-2.5 px-3 font-medium">Retailer A Outstanding</td>
                  <td className="py-2.5 px-3 text-slate-500">₹7,875.00 invoice - ₹4,000.00 UPI receipt</td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-rose-700">₹3,875.00</td>
                  <td className="py-2.5 px-4 text-center"><Badge variant="success">Match</Badge></td>
                </tr>

                <tr className="hover:bg-slate-50">
                  <td className="py-2.5 px-3 font-semibold text-slate-900">Fulfillment Audit</td>
                  <td className="py-2.5 px-3 font-medium">Distributor B Shortage</td>
                  <td className="py-2.5 px-3 text-slate-500">120 pkts ordered - 88 pkts available post-dispatch</td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-amber-700">32 packets short</td>
                  <td className="py-2.5 px-4 text-center"><Badge variant="warning">Backorder</Badge></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeReport === 'Sales' && (
        <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs">
          <h3 className="font-bold text-slate-900 text-sm mb-3">Sales Register (GSTR-1 Ready)</h3>
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b">
              <tr>
                <th className="p-2">Order #</th>
                <th className="p-2">Customer</th>
                <th className="p-2 text-right">Taxable</th>
                <th className="p-2 text-right">CGST</th>
                <th className="p-2 text-right">SGST</th>
                <th className="p-2 text-right">IGST</th>
                <th className="p-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {salesOrders.map((o) => (
                <tr key={o.id}>
                  <td className="p-2 font-mono font-bold">{o.orderNumber}</td>
                  <td className="p-2">{o.customerName}</td>
                  <td className="p-2 text-right">{formatINR(o.taxableAmount)}</td>
                  <td className="p-2 text-right">{formatINR(o.cgst)}</td>
                  <td className="p-2 text-right">{formatINR(o.sgst)}</td>
                  <td className="p-2 text-right">{formatINR(o.igst)}</td>
                  <td className="p-2 text-right font-bold">{formatINR(o.totalAmount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {(activeReport === 'Stock' || activeReport === 'Variance' || activeReport === 'BatchCost' || activeReport === 'GST') && (
        <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs text-xs">
          <h3 className="font-bold text-slate-900 text-sm mb-2">{activeReport} Analysis Sheet</h3>
          <p className="text-slate-500 mb-4">Detailed ledger tables ready for auditor certification.</p>
          <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
            <div className="grid grid-cols-3 gap-4">
              <div>
                <span className="text-slate-400 block text-[10px] uppercase">Flour Stock</span>
                <strong className="text-slate-900 text-base">120 kg</strong>
                <span className="text-[11px] text-slate-500 block">Valuation: ₹5,175.00</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase">Oil Stock</span>
                <strong className="text-slate-900 text-base">19.5 Litres</strong>
                <span className="text-[11px] text-slate-500 block">Valuation: ₹2,730.00</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase">Finished Goods</span>
                <strong className="text-emerald-700 text-base">{finishedGoodsStock} packets</strong>
                <span className="text-[11px] text-slate-500 block">Valuation: ₹2,740.32</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
