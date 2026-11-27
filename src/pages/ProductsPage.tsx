import React from 'react';
import { Package, Layers, Tag, Percent, ArrowRight } from 'lucide-react';
import { useBenchmark } from '../context/BenchmarkContext';
import { formatINR } from '../utils/formatters';
import { PageHeader } from '../components/common/PageHeader';
import { Badge } from '../components/common/Badge';

export const ProductsPage: React.FC = () => {
  const { products, productionBatches } = useBenchmark();
  const product = products[0]; // Murukku 200g
  const latestBatch = productionBatches[0];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Products & Master BOM Catalog"
        subtitle="Finished goods catalog, standard pack specifications, HSN tax classifications, and unit margins."
      />

      <div className="bg-white rounded-xl border border-slate-200/80 p-6 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-900 text-lg">{product.name}</span>
              <span className="text-xs bg-slate-100 text-slate-700 font-mono px-2 py-0.5 rounded-md">
                {product.sku}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              South Indian Traditional Crispy Rice & Urad Snack • Nitrogen Flushed Packaging
            </p>
          </div>
          <div className="text-right">
            <span className="text-xs text-slate-500">Wholesale Price (Ex-GST)</span>
            <div className="text-2xl font-bold text-blue-900">₹{product.sellingPrice.toFixed(2)}</div>
            <span className="text-[11px] text-emerald-600 font-semibold">+ 5% GST (HSN: {product.hsnCode})</span>
          </div>
        </div>

        {/* Product Attributes Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200">
            <span className="text-slate-400 block text-[10px] uppercase font-semibold">Net Pouch Weight</span>
            <strong className="text-slate-900 text-base">{product.netWeightGrams} grams</strong>
          </div>
          <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200">
            <span className="text-slate-400 block text-[10px] uppercase font-semibold">Standard Batch Size</span>
            <strong className="text-slate-900 text-base">{product.standardBatchPackets} pkts (40 kg)</strong>
          </div>
          <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200">
            <span className="text-slate-400 block text-[10px] uppercase font-semibold">Production Unit Cost</span>
            <strong className="text-slate-900 text-base">{latestBatch ? `₹${latestBatch.costPerGoodPacket.toFixed(2)}` : '—'}</strong>
          </div>
          <div className="bg-emerald-50 p-3.5 rounded-lg border border-emerald-200">
            <span className="text-emerald-700 block text-[10px] uppercase font-semibold">Gross Profit Margin</span>
            <strong className="text-emerald-950 text-base">
              {latestBatch ? `₹${(product.sellingPrice - latestBatch.costPerGoodPacket).toFixed(2)} / pkt (${(((product.sellingPrice - latestBatch.costPerGoodPacket) / product.sellingPrice) * 100).toFixed(1)}%)` : '—'}
            </strong>
          </div>
        </div>

        {/* Master BOM Specification */}
        <div className="border border-slate-200 rounded-xl overflow-hidden">
          <div className="bg-slate-100/70 p-3 font-bold text-slate-800 text-xs flex items-center justify-between">
            <span>Bill of Materials (BOM) Requirements per Standard 200 Packet Batch</span>
            <span className="text-slate-500 font-normal">Factory Engineering Standard</span>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b">
              <tr>
                <th className="p-2.5">Raw Material Component</th>
                <th className="p-2.5 text-right">Standard Quantity</th>
                <th className="p-2.5 text-right">Standard Rate</th>
                <th className="p-2.5 text-right">Standard BOM Cost</th>
                <th className="p-2.5 text-center">Cost Share (%)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {product.bom.map((item, idx) => {
                const itemCost = item.quantityPerBatch * item.standardRate;
                const totalStdCost = 4015; // Flour 1680 + Oil 1400 + Spice 240 + Pouches 500 + Cartons 150 (materials only)
                const share = ((itemCost / 4015) * 100).toFixed(1);

                return (
                  <tr key={idx} className="hover:bg-slate-50/50">
                    <td className="p-2.5 font-semibold text-slate-900">{item.rawMaterialName}</td>
                    <td className="p-2.5 text-right font-medium text-slate-800">
                      {item.quantityPerBatch} {item.unit}
                    </td>
                    <td className="p-2.5 text-right font-mono text-slate-600">
                      ₹{item.standardRate.toFixed(2)} / {item.unit}
                    </td>
                    <td className="p-2.5 text-right font-bold text-slate-900">{formatINR(itemCost)}</td>
                    <td className="p-2.5 text-center text-slate-500 font-medium">{share}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
