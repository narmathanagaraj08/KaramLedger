import React, { useState } from 'react';
import {
  Factory,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ArrowRight,
  TrendingDown,
  TrendingUp,
  Layers,
  Plus,
  Info,
  Calendar,
  Sparkles,
} from 'lucide-react';
import { useBenchmark } from '../context/BenchmarkContext';
import { formatINR, formatNumber } from '../utils/formatters';
import { PageHeader } from '../components/common/PageHeader';
import { Badge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';

export const ProductionPage: React.FC = () => {
  const { productionBatches, products, rawMaterials, addProductionBatch } = useBenchmark();
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Default Murukku 200g Product
  const product = products[0];

  // Batch Form state (pre-filled with NIT Trichy benchmark values)
  const [batchOutput, setBatchOutput] = useState<number>(188);
  const [flourInput, setFlourInput] = useState<number>(40);
  const [oilInput, setOilInput] = useState<number>(10.5);
  const [spiceInput, setSpiceInput] = useState<number>(1.2);
  const [damagedPouchesInput, setDamagedPouchesInput] = useState<number>(6);
  const [cartonsInput, setCartonsInput] = useState<number>(9);
  const [labourCostInput, setLabourCostInput] = useState<number>(1200);
  const [overheadCostInput, setOverheadCostInput] = useState<number>(600);

  // Dynamic calculations
  const plannedOutput = 200;
  const yieldVariancePct = ((batchOutput - plannedOutput) / plannedOutput) * 100;
  const oilPlanned = 10.0;
  const oilVariancePct = ((oilInput - oilPlanned) / oilPlanned) * 100;

  // Cost calculations with official weighted-average flour rate (43.125)
  const flourCost = flourInput * 43.125;
  const oilCost = oilInput * 140;
  const spiceCost = spiceInput * 200;
  const pouchesCost = (batchOutput + damagedPouchesInput) * 2.5; // 194 * 2.5 = 485
  const cartonsCost = cartonsInput * 15; // 9 * 15 = 135
  const totalCost =
    flourCost +
    oilCost +
    spiceCost +
    pouchesCost +
    cartonsCost +
    labourCostInput +
    overheadCostInput;
  const costPerGoodPacket = batchOutput > 0 ? totalCost / batchOutput : 0;

  const handleSubmitBatch = (e: React.FormEvent) => {
    e.preventDefault();
    addProductionBatch({
      productId: product.id,
      productName: product.name,
      date: new Date().toISOString().split('T')[0],
      plannedOutput,
      actualGoodOutput: batchOutput,
      rejectedPackets: 0,
      damagedPouches: damagedPouchesInput,
      cartonsUsed: cartonsInput,
      flourUsedKg: flourInput,
      oilUsedLitres: oilInput,
      spiceMixUsedKg: spiceInput,
      flourCost,
      oilCost,
      spiceMixCost: spiceCost,
      pouchesCost,
      cartonsCost,
      labourCost: labourCostInput,
      overheadCost: overheadCostInput,
      totalBatchCost: totalCost,
      costPerGoodPacket,
      yieldVariancePercent: parseFloat(yieldVariancePct.toFixed(1)),
      oilVariancePercent: parseFloat(oilVariancePct.toFixed(1)),
      status: 'Completed',
      supervisor: 'M. Selvam (Production Supervisor)',
    });
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title="Production & Batch Manufacturing"
        subtitle="Standard Bill of Materials (BOM), planned vs actual consumption reconciliation, and batch yield logging."
        action={
          <button
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-sm transition-all"
          >
            <Plus className="w-4 h-4" />
            Launch Production Batch
          </button>
        }
      />

      {/* Standard BOM Card for Murukku 200g */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-900 text-base">Standard Bill of Materials (BOM)</span>
              <span className="text-xs bg-blue-50 text-blue-700 font-semibold px-2 py-0.5 rounded-md border border-blue-200">
                Product: Murukku 200g
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Standard batch configuration defined for <strong>200 finished packets</strong>.
            </p>
          </div>
          <div className="text-right">
            <span className="text-xs text-slate-500">Standard Yield Target</span>
            <div className="text-lg font-bold text-slate-900">200 packets (40 kg finished net)</div>
          </div>
        </div>

        {/* BOM Items Table */}
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="bg-slate-50 p-3 rounded-lg border border-slate-200/80">
            <span className="text-[10px] text-slate-500 uppercase font-semibold block">Flour (Rice/Urad)</span>
            <div className="text-base font-bold text-slate-900 mt-0.5">40.0 kg</div>
            <span className="text-[11px] text-slate-500 block mt-1">Rate: ₹43.125 / kg (Wtd Avg)</span>
            <span className="text-[11px] font-semibold text-blue-700 block">Std Cost: ₹1,725.00</span>
          </div>

          <div className="bg-slate-50 p-3 rounded-lg border border-slate-200/80">
            <span className="text-[10px] text-slate-500 uppercase font-semibold block">Refined Oil</span>
            <div className="text-base font-bold text-slate-900 mt-0.5">10.0 Litres</div>
            <span className="text-[11px] text-slate-500 block mt-1">Rate: ₹140.00 / Litre</span>
            <span className="text-[11px] font-semibold text-blue-700 block">Std Cost: ₹1,400.00</span>
          </div>

          <div className="bg-slate-50 p-3 rounded-lg border border-slate-200/80">
            <span className="text-[10px] text-slate-500 uppercase font-semibold block">Salt & Spice Mix</span>
            <div className="text-base font-bold text-slate-900 mt-0.5">1.2 kg</div>
            <span className="text-[11px] text-slate-500 block mt-1">Rate: ₹200.00 / kg</span>
            <span className="text-[11px] font-semibold text-blue-700 block">Std Cost: ₹240.00</span>
          </div>

          <div className="bg-slate-50 p-3 rounded-lg border border-slate-200/80">
            <span className="text-[10px] text-slate-500 uppercase font-semibold block">200g Pouch</span>
            <div className="text-base font-bold text-slate-900 mt-0.5">200 pieces</div>
            <span className="text-[11px] text-slate-500 block mt-1">Rate: ₹2.50 / piece</span>
            <span className="text-[11px] font-semibold text-blue-700 block">Std Cost: ₹500.00</span>
          </div>

          <div className="bg-slate-50 p-3 rounded-lg border border-slate-200/80">
            <span className="text-[10px] text-slate-500 uppercase font-semibold block">Master Carton</span>
            <div className="text-base font-bold text-slate-900 mt-0.5">10 pieces (20 pkts/box)</div>
            <span className="text-[11px] text-slate-500 block mt-1">Rate: ₹15.00 / piece</span>
            <span className="text-[11px] font-semibold text-blue-700 block">Std Cost: ₹150.00</span>
          </div>
        </div>
      </div>

      {/* Production History & Detailed Batch Analysis */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-slate-900 text-sm">Completed Production Batches</h3>
            <p className="text-xs text-slate-500">Official NIT Trichy Transaction 2 Execution</p>
          </div>
          <span className="text-xs text-blue-700 font-medium bg-blue-50 px-2.5 py-1 rounded-md border border-blue-200">
            Supervised by M. Selvam
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 text-slate-500 uppercase font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Batch Number</th>
                <th className="py-3 px-3">Date</th>
                <th className="py-3 px-3">Planned vs Actual Output</th>
                <th className="py-3 px-3">Yield Variance</th>
                <th className="py-3 px-3">Material Issues (Flour / Oil / Spice)</th>
                <th className="py-3 px-3">Packaging Used</th>
                <th className="py-3 px-3 text-right">Batch Total Cost</th>
                <th className="py-3 px-3 text-right">Cost / Good Pkt</th>
                <th className="py-3 px-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {productionBatches.map((batch) => (
                <tr key={batch.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                    {batch.batchNumber}
                  </td>
                  <td className="py-3.5 px-3 text-slate-600 font-medium">
                    {batch.date}
                  </td>
                  <td className="py-3.5 px-3">
                    <span className="font-bold text-slate-900 text-sm">{batch.actualGoodOutput}</span>
                    <span className="text-slate-500"> / {batch.plannedOutput} pkts</span>
                  </td>
                  <td className="py-3.5 px-3">
                    <span className="inline-flex items-center gap-1 font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-md border border-rose-200">
                      <TrendingDown className="w-3.5 h-3.5" />
                      {batch.yieldVariancePercent}% (-12 pkts)
                    </span>
                  </td>
                  <td className="py-3.5 px-3 font-medium text-slate-700">
                    <div>Flour: {batch.flourUsedKg} kg</div>
                    <div className="text-rose-600 font-semibold">
                      Oil: {batch.oilUsedLitres} L ({batch.oilVariancePercent}%)
                    </div>
                    <div>Spice: {batch.spiceMixUsedKg} kg</div>
                  </td>
                  <td className="py-3.5 px-3 text-slate-600">
                    <div>Pouches: {batch.actualGoodOutput + batch.damagedPouches} pcs ({batch.damagedPouches} burst)</div>
                    <div>Cartons: {batch.cartonsUsed} pcs</div>
                  </td>
                  <td className="py-3.5 px-3 text-right font-bold text-slate-900">
                    {formatINR(batch.totalBatchCost)}
                  </td>
                  <td className="py-3.5 px-3 text-right">
                    <span className="font-bold text-blue-700 text-sm">
                      ₹{batch.costPerGoodPacket.toFixed(2)}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <Badge variant="success">Completed</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Batch Cost Ledger Breakdown Card */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 text-xs">
          <div className="font-bold text-slate-800 mb-2 flex items-center justify-between">
            <span>Official Batch #KL-2026-B01 Financial Ledger Breakdown:</span>
            <span className="text-slate-500 font-normal">Sum of All Production Components</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 text-center">
            <div className="bg-white p-2 rounded-lg border border-slate-200">
              <span className="text-[10px] text-slate-500 block">Flour (40kg)</span>
              <strong className="text-slate-900">₹1,725.00</strong>
            </div>
            <div className="bg-white p-2 rounded-lg border border-slate-200">
              <span className="text-[10px] text-slate-500 block">Oil (10.5L)</span>
              <strong className="text-slate-900">₹1,470.00</strong>
            </div>
            <div className="bg-white p-2 rounded-lg border border-slate-200">
              <span className="text-[10px] text-slate-500 block">Spice (1.2kg)</span>
              <strong className="text-slate-900">₹240.00</strong>
            </div>
            <div className="bg-white p-2 rounded-lg border border-slate-200">
              <span className="text-[10px] text-slate-500 block">Pouches (194 pcs)</span>
              <strong className="text-slate-900">₹485.00</strong>
            </div>
            <div className="bg-white p-2 rounded-lg border border-slate-200">
              <span className="text-[10px] text-slate-500 block">Cartons (9 pcs)</span>
              <strong className="text-slate-900">₹135.00</strong>
            </div>
            <div className="bg-white p-2 rounded-lg border border-slate-200">
              <span className="text-[10px] text-slate-500 block">Labour</span>
              <strong className="text-slate-900">₹1,200.00</strong>
            </div>
            <div className="bg-white p-2 rounded-lg border border-slate-200">
              <span className="text-[10px] text-slate-500 block">Gas & Power</span>
              <strong className="text-slate-900">₹600.00</strong>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between text-slate-600 pt-2 border-t border-slate-200">
            <span>
              Total Cost: <strong>₹5,855.00</strong> / 188 Good Packets = <strong>₹31.1436 per packet</strong>
            </span>
            <span className="text-blue-700 font-semibold">
              Gross Margin @ ₹50 Selling Price: ₹18.86 / pkt (37.7%)
            </span>
          </div>
        </div>
      </div>

      {/* Modal: Launch Production Batch */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Execute Production Batch"
        subtitle="Enter actual material issues and finished output to compute yield & packet cost"
        maxWidth="xl"
      >
        <form onSubmit={handleSubmitBatch} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Product</label>
              <input
                type="text"
                disabled
                value="Murukku 200g"
                className="w-full p-2 bg-slate-100 border border-slate-200 rounded-lg text-slate-700 font-semibold cursor-not-allowed"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Standard Target Output</label>
              <input
                type="text"
                disabled
                value="200 Packets"
                className="w-full p-2 bg-slate-100 border border-slate-200 rounded-lg text-slate-700 font-semibold cursor-not-allowed"
              />
            </div>
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
            <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wide">
              Actual Material Issues
            </h4>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-slate-600 mb-1 font-medium">Flour Issued (kg)</label>
                <input
                  type="number"
                  step="0.1"
                  value={flourInput}
                  onChange={(e) => setFlourInput(parseFloat(e.target.value) || 0)}
                  className="w-full p-2 bg-white border border-slate-200 rounded-lg font-bold"
                />
                <span className="text-[10px] text-slate-400">Std: 40 kg</span>
              </div>
              <div>
                <label className="block text-slate-600 mb-1 font-medium">Oil Issued (Litres)</label>
                <input
                  type="number"
                  step="0.1"
                  value={oilInput}
                  onChange={(e) => setOilInput(parseFloat(e.target.value) || 0)}
                  className="w-full p-2 bg-white border border-slate-200 rounded-lg font-bold text-rose-700"
                />
                <span className="text-[10px] text-rose-500">Std: 10 L (+5% variance)</span>
              </div>
              <div>
                <label className="block text-slate-600 mb-1 font-medium">Spice Mix (kg)</label>
                <input
                  type="number"
                  step="0.1"
                  value={spiceInput}
                  onChange={(e) => setSpiceInput(parseFloat(e.target.value) || 0)}
                  className="w-full p-2 bg-white border border-slate-200 rounded-lg font-bold"
                />
                <span className="text-[10px] text-slate-400">Std: 1.2 kg</span>
              </div>
            </div>
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
            <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wide">
              Output & Packaging Reconciliation
            </h4>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-slate-600 mb-1 font-medium">Actual Good Packets</label>
                <input
                  type="number"
                  value={batchOutput}
                  onChange={(e) => setBatchOutput(parseInt(e.target.value) || 0)}
                  className="w-full p-2 bg-white border border-slate-200 rounded-lg font-bold text-blue-700"
                />
                <span className="text-[10px] text-amber-600 font-semibold">
                  Yield: {yieldVariancePct.toFixed(1)}%
                </span>
              </div>
              <div>
                <label className="block text-slate-600 mb-1 font-medium">Damaged Pouches</label>
                <input
                  type="number"
                  value={damagedPouchesInput}
                  onChange={(e) => setDamagedPouchesInput(parseInt(e.target.value) || 0)}
                  className="w-full p-2 bg-white border border-slate-200 rounded-lg font-bold text-slate-800"
                />
                <span className="text-[10px] text-slate-400">Burst during nitrogen seal</span>
              </div>
              <div>
                <label className="block text-slate-600 mb-1 font-medium">Cartons Consumed</label>
                <input
                  type="number"
                  value={cartonsInput}
                  onChange={(e) => setCartonsInput(parseInt(e.target.value) || 0)}
                  className="w-full p-2 bg-white border border-slate-200 rounded-lg font-bold text-slate-800"
                />
                <span className="text-[10px] text-slate-400">Master corrugated boxes</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-600 mb-1 font-medium">Labour Expense (₹)</label>
              <input
                type="number"
                value={labourCostInput}
                onChange={(e) => setLabourCostInput(parseInt(e.target.value) || 0)}
                className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg font-semibold"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1 font-medium">Gas & Power Overhead (₹)</label>
              <input
                type="number"
                value={overheadCostInput}
                onChange={(e) => setOverheadCostInput(parseInt(e.target.value) || 0)}
                className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg font-semibold"
              />
            </div>
          </div>

          {/* Calculated Cost Summary */}
          <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl space-y-1">
            <div className="flex justify-between font-semibold text-blue-900">
              <span>Total Batch Production Cost:</span>
              <span>{formatINR(totalCost)}</span>
            </div>
            <div className="flex justify-between text-xs text-blue-700">
              <span>Computed Cost Per Good Packet:</span>
              <span className="font-bold">₹{costPerGoodPacket.toFixed(2)}</span>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold shadow-xs"
            >
              Post Batch to Inventory
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
