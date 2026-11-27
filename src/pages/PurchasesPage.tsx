import React, { useState } from 'react';
import { ShoppingBag, Plus, Truck, Building, FileText, CheckCircle, Calculator } from 'lucide-react';
import { useBenchmark } from '../context/BenchmarkContext';
import { formatINR } from '../utils/formatters';
import { PageHeader } from '../components/common/PageHeader';
import { Badge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';

export const PurchasesPage: React.FC = () => {
  const { purchases, suppliers, rawMaterials, addPurchase } = useBenchmark();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [supplierId, setSupplierId] = useState(suppliers[0]?.id || '');
  const [materialId, setMaterialId] = useState(rawMaterials[0]?.id || '');
  const [quantity, setQuantity] = useState<number>(60);
  const [rate, setRate] = useState<number>(45);

  const handleAddPurchase = (e: React.FormEvent) => {
    e.preventDefault();
    const sup = suppliers.find((s) => s.id === supplierId) || suppliers[0];
    const mat = rawMaterials.find((m) => m.id === materialId) || rawMaterials[0];

    addPurchase({
      date: new Date().toISOString().split('T')[0],
      supplierId: sup.id,
      supplierName: sup.name,
      materialId: mat.id,
      materialName: mat.name,
      quantity: Number(quantity),
      rate: Number(rate),
      totalAmount: Number(quantity) * Number(rate),
      status: 'Received',
    });

    setIsModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Raw Material Purchases & Inward GRN"
        subtitle="Purchase orders, goods receipt notes (GRN), and perpetual weighted-average costing updates."
        action={
          <button
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-sm transition-all"
          >
            <Plus className="w-4 h-4" />
            Record Material Purchase
          </button>
        }
      />

      {/* Weighted-Average Calculation Banner (Transaction 1 Benchmark) */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs">
        <div className="flex items-center gap-2 mb-2">
          <Calculator className="w-5 h-5 text-blue-600" />
          <h3 className="font-bold text-slate-900 text-sm">
            Official Benchmark Costing: Weighted-Average Valuation Rule
          </h3>
        </div>
        <p className="text-xs text-slate-600 leading-relaxed max-w-3xl">
          When Transaction 1 purchased <strong>60 kg of flour @ ₹45/kg</strong> into an opening balance of <strong>100 kg @ ₹42/kg</strong>,
          the system automatically adjusted the valuation rate without manual overwrite:
        </p>
        <div className="mt-3 p-3 bg-blue-50/70 border border-blue-200 rounded-lg text-xs font-mono text-blue-950 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span>New Rate = ((100 kg × ₹42) + (60 kg × ₹45)) / (100 + 60) kg</span>
          <span className="font-bold text-sm bg-white px-3 py-1 rounded-md border border-blue-300">
            = ₹43.125 / kg
          </span>
        </div>
      </div>

      {/* Purchases Register */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-slate-900 text-sm">Inward Purchase Entries</h3>
          <span className="text-xs text-slate-500 font-medium">All Goods Received & Inspected</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 text-slate-500 uppercase font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">PO / GRN # & Date</th>
                <th className="py-3 px-3">Supplier Name</th>
                <th className="py-3 px-3">Material Inwarded</th>
                <th className="py-3 px-3 text-right">Quantity</th>
                <th className="py-3 px-3 text-right">Unit Rate</th>
                <th className="py-3 px-3 text-right">Total Invoice</th>
                <th className="py-3 px-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {purchases.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/60">
                  <td className="py-3 px-4">
                    <span className="font-mono font-bold text-slate-900 block">{p.purchaseNumber}</span>
                    <span className="text-[11px] text-slate-400 font-sans">{p.date}</span>
                  </td>
                  <td className="py-3 px-3 font-semibold text-slate-800">{p.supplierName}</td>
                  <td className="py-3 px-3 text-slate-700">{p.materialName}</td>
                  <td className="py-3 px-3 text-right font-bold text-slate-900">{p.quantity} kg</td>
                  <td className="py-3 px-3 text-right font-mono text-slate-700">₹{p.rate.toFixed(2)}</td>
                  <td className="py-3 px-3 text-right font-bold text-blue-900">{formatINR(p.totalAmount)}</td>
                  <td className="py-3 px-4 text-center"><Badge variant="success">Received</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Add Purchase */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Record Material Inward (GRN)"
        subtitle="Receives material into store and updates perpetual weighted-average rate"
        maxWidth="md"
      >
        <form onSubmit={handleAddPurchase} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Supplier</label>
            <select
              value={supplierId}
              onChange={(e) => setSupplierId(e.target.value)}
              className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg"
            >
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>{s.name} ({s.city})</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Raw Material</label>
            <select
              value={materialId}
              onChange={(e) => setMaterialId(e.target.value)}
              className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg"
            >
              {rawMaterials.map((m) => (
                <option key={m.id} value={m.id}>{m.name} ({m.unit})</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Quantity</label>
              <input
                type="number"
                value={quantity}
                onChange={(e) => setQuantity(parseFloat(e.target.value) || 0)}
                className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg font-bold"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Rate per Unit (₹)</label>
              <input
                type="number"
                value={rate}
                onChange={(e) => setRate(parseFloat(e.target.value) || 0)}
                className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg font-bold"
              />
            </div>
          </div>

          <div className="p-3 bg-blue-50 rounded-lg flex justify-between font-bold text-blue-900">
            <span>Total Purchase Amount:</span>
            <span>{formatINR(quantity * rate)}</span>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 bg-slate-100 text-slate-700 rounded-lg font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 text-white rounded-lg font-bold"
            >
              Save GRN
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
