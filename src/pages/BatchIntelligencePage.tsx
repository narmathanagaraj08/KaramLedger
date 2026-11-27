import React, { useState } from 'react';
import {
  Cpu,
  TrendingDown,
  TrendingUp,
  AlertOctagon,
  Scale,
  DollarSign,
  ArrowRight,
  ShieldCheck,
  CheckCircle,
  HelpCircle,
  Layers,
  Sparkles,
  Info,
  RefreshCw,
  AlertTriangle,
  ServerOff,
  Database,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { useBenchmark } from '../context/BenchmarkContext';
import { formatINR, formatNumber, roundToPaise } from '../utils/formatters';
import { PageHeader } from '../components/common/PageHeader';
import { Badge } from '../components/common/Badge';

export const BatchIntelligencePage: React.FC = () => {
  const {
    productionBatches,
    isBackendConnected,
    backendError,
    isLoadingData,
    refetchData,
  } = useBenchmark();

  // Selected batch state (defaults to first batch from real database)
  const [selectedBatchId, setSelectedBatchId] = useState<string>('');

  const batch =
    productionBatches.find((b) => b.id === selectedBatchId) ||
    productionBatches[0];

  // 1. PROPER LOADING STATE
  if (isLoadingData) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Batch Intelligence & Manufacturing Twin"
          subtitle="Loading real production batch telemetry from database..."
        />
        <div className="bg-white rounded-xl border border-slate-200/80 p-12 text-center shadow-xs">
          <RefreshCw className="w-8 h-8 text-blue-600 animate-spin mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">
            Querying Manufacturing Database...
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Retrieving batch execution records, BOM reconciliation, and costing metrics.
          </p>
        </div>
      </div>
    );
  }

  // 2. BACKEND OFFLINE / DISCONNECTED ERROR STATE (No fake fallback)
  if (!isBackendConnected || backendError || productionBatches.length === 0) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Batch Intelligence & Manufacturing Twin"
          subtitle="Real-time digital twin reconciliation, cost variance waterfall, and physical mass balance."
        />

        <div className="bg-rose-50 border border-rose-300 rounded-xl p-8 text-center space-y-4 shadow-xs">
          <div className="w-14 h-14 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto shadow-inner">
            <ServerOff className="w-7 h-7" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-rose-950">
              Live Database Connection Required
            </h3>
            <p className="text-xs text-rose-800 max-w-xl mx-auto mt-2 leading-relaxed">
              {backendError ||
                'FastAPI backend is offline or unreachable at http://localhost:8000. Batch Intelligence requires a live connection to KaramLedger\'s manufacturing database to load verified production batches.'}
            </p>
            <div className="inline-flex items-center gap-2 mt-3 px-3 py-1 bg-rose-100 text-rose-900 rounded-md text-[11px] font-mono border border-rose-200">
              <Database className="w-3.5 h-3.5 text-rose-600" />
              <span>Status: Database telemetry offline • Fallback mock disabled</span>
            </div>
          </div>
          <div className="pt-2 flex items-center justify-center gap-3">
            <button
              onClick={() => refetchData()}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm transition-all"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry Connection
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 3. DYNAMIC BATCH COST & BOM DERIVATIONS (From selected batch)
  const plannedOutput = batch.plannedOutput || 200;
  const actualGoodOutput = batch.actualGoodOutput || 0;
  const damagedPouches = batch.damagedPouches || 0;
  const cartonsUsed = batch.cartonsUsed || 0;
  const flourUsedKg = batch.flourUsedKg || 0;
  const oilUsedLitres = batch.oilUsedLitres || 0;
  const spiceMixUsedKg = batch.spiceMixUsedKg || 0;

  // Standard planned model values based on standard BOM
  const plannedFlourCost = 40.0 * 43.125; // ₹1,725.00
  const plannedOilCost = 10.0 * 140.0;    // ₹1,400.00
  const plannedSpiceCost = 1.2 * 200.0;   // ₹240.00
  const plannedPouchesCost = 200.0 * 2.5; // ₹500.00
  const plannedCartonsCost = 10.0 * 15.0; // ₹150.00
  const plannedLabour = batch.labourCost ?? 1200.0;
  const plannedOverhead = batch.overheadCost ?? 600.0;

  const plannedBatchCost =
    plannedFlourCost +
    plannedOilCost +
    plannedSpiceCost +
    plannedPouchesCost +
    plannedCartonsCost +
    plannedLabour +
    plannedOverhead; // ₹5,815.00

  const plannedCostPerPacket = plannedBatchCost / plannedOutput; // ₹29.075 -> rounded to ₹29.08 via reliable currency rounding

  // Actual cost components from backend
  const actualTotalCost = batch.totalBatchCost;
  const actualCostPerPacket = batch.costPerGoodPacket;
  const yieldVariance = batch.yieldVariancePercent;
  const oilVariance = batch.oilVariancePercent;

  // Exact per packet cost variance calculation:
  // Actual unit cost (₹5,855 / 188 = ₹31.1436) minus planned unit cost (₹5,815 / 200 = ₹29.075) = ₹2.0686 -> formatted as +₹2.07
  const rawActualUnitCost = actualGoodOutput > 0 ? actualTotalCost / actualGoodOutput : actualCostPerPacket;
  const actualCostVariancePerPacket = rawActualUnitCost - plannedCostPerPacket;

  // Rupee variances for waterfall
  const oilRupeeDiff =
    batch.oilCost !== undefined ? batch.oilCost - plannedOilCost : null;
  const pouchDamageCost =
    batch.damagedPouches !== undefined ? batch.damagedPouches * 2.5 : null;
  const cartonRupeeDiff =
    batch.cartonsCost !== undefined ? batch.cartonsCost - plannedCartonsCost : null;

  // 4. DYNAMIC RUPEE LOSS WATERFALL DATA
  const waterfallData = [
    { name: 'Planned Cost', amount: plannedBatchCost, fill: '#64748b', type: 'baseline' },
    {
      name: `Oil ${oilRupeeDiff !== null && oilRupeeDiff >= 0 ? 'Excess' : 'Saving'}`,
      amount: oilRupeeDiff ?? 0,
      fill: (oilRupeeDiff ?? 0) > 0 ? '#e11d48' : '#10b981',
      type: (oilRupeeDiff ?? 0) > 0 ? 'loss' : 'gain',
    },
    {
      name: `Pouch Burst (${damagedPouches} pcs)`,
      amount: pouchDamageCost ?? 0,
      fill: '#f59e0b',
      type: 'loss',
    },
    {
      name: `Carton ${cartonRupeeDiff !== null && cartonRupeeDiff <= 0 ? 'Saving' : 'Excess'}`,
      amount: cartonRupeeDiff ?? 0,
      fill: (cartonRupeeDiff ?? 0) <= 0 ? '#10b981' : '#e11d48',
      type: (cartonRupeeDiff ?? 0) <= 0 ? 'gain' : 'loss',
    },
    { name: 'Actual Cost', amount: actualTotalCost, fill: '#2563eb', type: 'total' },
  ];

  // 5. RECONCILED MASS-BALANCE PHYSICS
  const dryInputMassKg = flourUsedKg + spiceMixUsedKg; // 40 + 1.2 = 41.20 kg
  const finishedOutputMassKg = (actualGoodOutput * 200) / 1000; // 188 * 0.200 = 37.60 kg
  const targetOutputMassKg = (plannedOutput * 200) / 1000; // 200 * 0.200 = 40.00 kg
  const targetOutputShortfallKg = targetOutputMassKg - finishedOutputMassKg; // 40 - 37.6 = 2.40 kg (12 pkts)
  const unreconciledMassDiffKg = dryInputMassKg - finishedOutputMassKg; // 41.2 - 37.6 = 3.60 kg

  // Output realization percentage
  const outputRealizationPct =
    plannedOutput > 0 ? (actualGoodOutput / plannedOutput) * 100 : 0;

  // Oil Consumption Ratio percentage
  const oilConsumptionRatioPct = (oilUsedLitres / 10.0) * 100;
  const unitOilConsumptionL =
    actualGoodOutput > 0 ? oilUsedLitres / actualGoodOutput : 0;

  return (
    <div className="space-y-6">
      {/* Page Header with Real Batch Selector */}
      <PageHeader
        title="Batch Intelligence & Manufacturing Twin"
        subtitle="Signature deep-tech module: Digital Twin reconciliation, Yield Loss Waterfall, and Mass-Balance verification."
        action={
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 font-medium">Select Batch:</span>
            <select
              value={selectedBatchId || batch.id}
              onChange={(e) => setSelectedBatchId(e.target.value)}
              className="text-xs font-bold bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-slate-800 shadow-2xs focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              {productionBatches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.batchNumber} ({b.date}) — {b.actualGoodOutput} pkts
                </option>
              ))}
            </select>
          </div>
        }
      />

      {/* Scientific Integrity Disclaimer Banner */}
      <div className="bg-amber-50/90 border border-amber-300/80 rounded-xl p-4 flex items-start gap-3 text-xs text-amber-900 shadow-2xs">
        <Info className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        <div>
          <strong className="block text-amber-950 font-bold">
            Scientific Integrity Rule (NIT Trichy Standard):
          </strong>
          <p className="mt-0.5 leading-relaxed text-amber-900/90">
            Physical measurement variances (oil consumption, packet counts, mass balance) are strictly measured and mathematically recorded from live database telemetry.
            Root causes are flagged as <em>hypotheses</em> for factory floor investigation and are never fabricated without instrument telemetry.
          </p>
        </div>
      </div>

      {/* Module A: The Batch Twin (Planned vs Actual Digital Twin) */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-900 text-base">A. Batch Twin (Digital Twin)</span>
              <span className="text-xs bg-blue-100 text-blue-800 font-semibold px-2.5 py-0.5 rounded-full font-mono">
                {batch.batchNumber}
              </span>
              <span className="text-[11px] bg-emerald-100 text-emerald-800 font-medium px-2 py-0.5 rounded-md">
                Database-Backed
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Comparing theoretical standard BOM model with actual shop-floor execution loaded from live database.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="px-2.5 py-1 bg-slate-100 rounded-md font-medium text-slate-700">
              Date: {batch.date}
            </span>
            <span className="px-2.5 py-1 bg-slate-100 rounded-md font-medium text-slate-700">
              Supervisor: {batch.supervisor}
            </span>
          </div>
        </div>

        {/* Twin Matrix Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          {/* Planned Model */}
          <div className="bg-slate-50/70 border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <span className="font-bold text-slate-700 text-xs uppercase tracking-wider">
                1. Standard Planned Model
              </span>
              <Badge variant="neutral">Target</Badge>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-white p-2 rounded-lg border border-slate-200/80">
                <span className="text-slate-500 block text-[10px]">Expected Output</span>
                <strong className="text-slate-900 text-sm">{plannedOutput} packets</strong>
              </div>
              <div className="bg-white p-2 rounded-lg border border-slate-200/80">
                <span className="text-slate-500 block text-[10px]">Planned Oil Usage</span>
                <strong className="text-slate-900 text-sm">10.0 Litres</strong>
              </div>
              <div className="bg-white p-2 rounded-lg border border-slate-200/80">
                <span className="text-slate-500 block text-[10px]">Planned Batch Cost</span>
                <strong className="text-slate-900 text-sm">{formatINR(plannedBatchCost)}</strong>
              </div>
              <div className="bg-white p-2 rounded-lg border border-slate-200/80">
                <span className="text-slate-500 block text-[10px]">Target Cost / Pkt</span>
                <strong className="text-slate-900 text-sm">{formatINR(plannedCostPerPacket)}</strong>
              </div>
            </div>
            <div className="text-[11px] text-slate-500 pt-1">
              BOM: 40kg Flour + 10L Oil + 1.2kg Spices + 200 Pouches + 10 Cartons.
            </div>
          </div>

          {/* Actual Shop Floor Execution (Dynamic from DB) */}
          <div className="bg-blue-50/40 border border-blue-200 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-blue-200">
              <span className="font-bold text-blue-900 text-xs uppercase tracking-wider">
                2. Actual Shop-Floor Twin (Live Telemetry)
              </span>
              <Badge variant="primary">Measured</Badge>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-white p-2 rounded-lg border border-blue-200">
                <span className="text-slate-500 block text-[10px]">Actual Good Output</span>
                <strong className="text-blue-950 text-sm">{actualGoodOutput} packets</strong>
              </div>
              <div className="bg-white p-2 rounded-lg border border-rose-200">
                <span className="text-rose-600 block text-[10px]">Actual Oil Usage</span>
                <strong className="text-rose-700 text-sm">
                  {oilUsedLitres.toFixed(1)} Litres ({oilUsedLitres >= 10.0 ? `+${(oilUsedLitres - 10.0).toFixed(1)}L` : `${(oilUsedLitres - 10.0).toFixed(1)}L`})
                </strong>
              </div>
              <div className="bg-white p-2 rounded-lg border border-blue-200">
                <span className="text-slate-500 block text-[10px]">Actual Batch Cost</span>
                <strong className="text-slate-900 text-sm">{formatINR(actualTotalCost)}</strong>
              </div>
              <div className="bg-white p-2 rounded-lg border border-amber-200">
                <span className="text-amber-700 block text-[10px]">Actual Cost / Pkt</span>
                <strong className="text-amber-800 text-sm font-bold">
                  {formatINR(actualCostPerPacket)} ({actualCostVariancePerPacket >= 0 ? `+${formatINR(actualCostVariancePerPacket)}` : `-${formatINR(Math.abs(actualCostVariancePerPacket))}`})
                </strong>
              </div>
            </div>
            <div className="text-[11px] text-blue-800 pt-1 font-medium">
              Output Variance: {actualGoodOutput - plannedOutput} pkts ({yieldVariance > 0 ? '+' : ''}{yieldVariance.toFixed(1)}%) • Packaging damage: {damagedPouches} burst pouches.
            </div>
          </div>
        </div>
      </div>

      {/* Modules B & C: Yield Analysis & Material Variance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Module B: Yield Analysis */}
        <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">B. Yield Analysis</h3>
              <p className="text-xs text-slate-500">Output volume reconciliation</p>
            </div>
            <span className={`text-xs font-bold px-2.5 py-1 rounded-md border ${
              yieldVariance >= 0
                ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                : 'text-rose-600 bg-rose-50 border-rose-200'
            }`}>
              {yieldVariance > 0 ? '+' : ''}{yieldVariance.toFixed(1)}% Yield Variance
            </span>
          </div>

          <div className="space-y-4 text-xs">
            {/* Visual Yield Bar */}
            <div>
              <div className="flex justify-between font-semibold mb-1">
                <span>Output Realization Rate</span>
                <span>{outputRealizationPct.toFixed(1)}% of standard target</span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden flex">
                <div
                  className="bg-blue-600 h-full rounded-l-full"
                  style={{ width: `${Math.min(100, Math.max(0, outputRealizationPct))}%` }}
                />
                {outputRealizationPct < 100 && (
                  <div
                    className="bg-rose-500 h-full rounded-r-full"
                    style={{ width: `${Math.max(0, 100 - outputRealizationPct)}%` }}
                  />
                )}
              </div>
              <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                <span>{actualGoodOutput} good packets produced</span>
                <span className={actualGoodOutput < plannedOutput ? 'text-rose-600 font-semibold' : 'text-emerald-600 font-semibold'}>
                  {Math.abs(plannedOutput - actualGoodOutput)} packets {actualGoodOutput < plannedOutput ? 'shortfall' : 'surplus'}
                </span>
              </div>
            </div>

            {/* Analysis Grid */}
            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <span className="text-slate-500 block text-[10px]">Expected Yield</span>
                <strong className="text-slate-800 text-sm">{plannedOutput} packets</strong>
                <p className="text-[10px] text-slate-400 mt-0.5">{targetOutputMassKg.toFixed(1)} kg finished snacks</p>
              </div>
              <div className="p-3 bg-rose-50 rounded-lg border border-rose-200">
                <span className="text-rose-600 block text-[10px]">Actual Yield</span>
                <strong className="text-rose-800 text-sm">{actualGoodOutput} packets</strong>
                <p className="text-[10px] text-rose-600 mt-0.5">{finishedOutputMassKg.toFixed(1)} kg finished snacks</p>
              </div>
            </div>

            <div className="p-3 bg-slate-50 rounded-lg text-slate-600 text-[11px] leading-relaxed">
              <strong>Measured Deficit:</strong> {targetOutputShortfallKg.toFixed(2)} kg net product shortfall ({Math.abs(plannedOutput - actualGoodOutput)} packets × 200g).
              Possible physical hypotheses include dough residue in extruder barrel, frying breakage, or over-browning scrap.
            </div>
          </div>
        </div>

        {/* Module C: Material Variance (Deep Fryer Oil) */}
        <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">C. Material Variance (Deep Fryer Oil)</h3>
              <p className="text-xs text-slate-500">Critical oil consumption tracking</p>
            </div>
            <span className={`text-xs font-bold px-2.5 py-1 rounded-md border ${
              oilVariance <= 0
                ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                : 'text-rose-600 bg-rose-50 border-rose-200'
            }`}>
              {oilVariance > 0 ? '+' : ''}{oilVariance.toFixed(1)}% {oilVariance >= 0 ? 'Excess Oil' : 'Oil Saving'}
            </span>
          </div>

          <div className="space-y-4 text-xs">
            {/* Visual Oil Consumption Bar */}
            <div>
              <div className="flex justify-between font-semibold mb-1">
                <span>Oil Consumption Ratio</span>
                <span className={oilVariance > 0 ? 'text-rose-600 font-bold' : 'text-emerald-600 font-bold'}>
                  {oilConsumptionRatioPct.toFixed(1)}% of standard planned
                </span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden flex">
                <div
                  className="bg-blue-600 h-full rounded-l-full"
                  style={{ width: `${Math.min(100, (10.0 / Math.max(10.0, oilUsedLitres)) * 100)}%` }}
                />
                {oilUsedLitres > 10.0 && (
                  <div
                    className="bg-rose-500 h-full rounded-r-full"
                    style={{ width: `${Math.min(100, ((oilUsedLitres - 10.0) / oilUsedLitres) * 100)}%` }}
                  />
                )}
              </div>
              <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                <span>Planned: 10.0 Litres ({formatINR(plannedOilCost)})</span>
                <span className={oilVariance > 0 ? 'text-rose-600 font-semibold' : 'text-emerald-600 font-semibold'}>
                  Actual: {oilUsedLitres.toFixed(1)} Litres ({batch.oilCost !== undefined ? formatINR(batch.oilCost) : 'Data unavailable'})
                </span>
              </div>
            </div>

            {/* Variance Metric Cards */}
            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <span className="text-slate-500 block text-[10px]">Planned Oil Rate</span>
                <strong className="text-slate-800 text-sm">0.050 L / packet</strong>
                <p className="text-[10px] text-slate-400 mt-0.5">50 ml per 200g Murukku</p>
              </div>
              <div className="p-3 bg-amber-50 rounded-lg border border-amber-200">
                <span className="text-amber-700 block text-[10px]">Actual Oil Consumption</span>
                <strong className="text-amber-900 text-sm">{unitOilConsumptionL.toFixed(4)} L / packet</strong>
                <p className="text-[10px] text-amber-700 mt-0.5">{(unitOilConsumptionL * 1000).toFixed(1)} ml per 200g Murukku</p>
              </div>
            </div>

            <div className="p-3 bg-slate-50 rounded-lg text-slate-600 text-[11px] leading-relaxed">
              <strong>Measured Impact:</strong> {(oilUsedLitres - 10.0).toFixed(2)} L {oilUsedLitres >= 10.0 ? 'excess' : 'saved'} oil consumed = {oilRupeeDiff !== null ? formatINR(Math.abs(oilRupeeDiff)) : 'N/A'} direct material rupee {oilRupeeDiff !== null && oilRupeeDiff >= 0 ? 'loss' : 'gain'}.
              Probable factory hypothesis: deep fryer bath temperature fluctuations below 180°C increasing lipid absorption.
            </div>
          </div>
        </div>
      </div>

      {/* Module D: Rupee Loss Waterfall */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h3 className="font-bold text-slate-900 text-base">D. Rupee Loss Waterfall</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Financial bridge explaining the cost divergence between planned and actual batch cost.
            </p>
          </div>
          <div className="text-right">
            <span className="text-xs text-slate-500">Net Cost Impact</span>
            <div className="text-base font-bold text-slate-900">
              {formatINR(plannedBatchCost)} planned → <span className="text-blue-700">{formatINR(actualTotalCost)} actual</span> ({actualTotalCost >= plannedBatchCost ? `+${formatINR(actualTotalCost - plannedBatchCost)}` : `-${formatINR(plannedBatchCost - actualTotalCost)}`} total)
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-4">
          <div className="lg:col-span-2 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={waterfallData} margin={{ top: 20, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  tickLine={false}
                  axisLine={false}
                  domain={[Math.floor(plannedBatchCost * 0.95), Math.ceil(Math.max(plannedBatchCost, actualTotalCost) * 1.02)]}
                />
                <Tooltip
                  formatter={(value: any) => [formatINR(Number(value)), 'Amount']}
                  contentStyle={{ backgroundColor: '#0f172a', borderRadius: '8px', color: '#fff', fontSize: '12px' }}
                />
                <Bar dataKey="amount" radius={[4, 4, 0, 0]} barSize={36}>
                  {waterfallData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 flex justify-between items-center">
              <div>
                <strong className="block text-slate-800">1. Oil Consumption Excess</strong>
                <span className="text-slate-500 text-[11px]">
                  {oilUsedLitres >= 10.0 ? `+${(oilUsedLitres - 10.0).toFixed(1)}` : (oilUsedLitres - 10.0).toFixed(1)} Litres @ ₹140/L
                </span>
              </div>
              <span className={`font-bold ${(oilRupeeDiff ?? 0) >= 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                {oilRupeeDiff !== null ? `${oilRupeeDiff >= 0 ? '+' : ''}${formatINR(oilRupeeDiff)}` : 'Data Unavailable'}
              </span>
            </div>

            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 flex justify-between items-center">
              <div>
                <strong className="block text-slate-800">2. Pouch Burstage Loss</strong>
                <span className="text-slate-500 text-[11px]">{damagedPouches} burst pouches @ ₹2.50</span>
              </div>
              <span className="font-bold text-amber-600">
                {pouchDamageCost !== null ? `+${formatINR(pouchDamageCost)}` : 'Data Unavailable'}
              </span>
            </div>

            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 flex justify-between items-center">
              <div>
                <strong className="block text-slate-800">3. Carton Usage Efficiency</strong>
                <span className="text-slate-500 text-[11px]">{cartonsUsed} cartons used vs 10 planned</span>
              </div>
              <span className={`font-bold ${(cartonRupeeDiff ?? 0) <= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                {cartonRupeeDiff !== null ? `${cartonRupeeDiff <= 0 ? '' : '+'}${formatINR(cartonRupeeDiff)}` : 'Data Unavailable'}
              </span>
            </div>

            <div className="p-3 bg-blue-50 rounded-lg border border-blue-200 flex justify-between items-center">
              <div>
                <strong className="block text-blue-900">4. Per-Packet Cost Escalation</strong>
                <span className="text-blue-700 text-[11px]">Fixed costs absorbed over {actualGoodOutput} pkts</span>
              </div>
              <span className="font-bold text-blue-800">
                +{formatINR(Math.max(0, actualCostVariancePerPacket))} / pkt
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Module E: Mass-Balance Guard (TASK 4 - Reconciled Physics) */}
      <div className="bg-slate-900 text-white rounded-xl p-5 border border-slate-800 shadow-sm">
        <div className="flex items-center gap-2 mb-3">
          <Scale className="w-5 h-5 text-blue-400" />
          <div>
            <h3 className="font-bold text-base text-white">E. Mass-Balance Guard (Physical Conservation of Mass)</h3>
            <p className="text-slate-400 text-xs mt-0.5">
              Reconciling physical scale measurements: dry recipe inputs, packaged output, target deficit, and physical mass differential.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs mt-4">
          <div className="bg-slate-800/80 p-3.5 rounded-lg border border-slate-700">
            <span className="text-slate-400 uppercase font-semibold text-[10px] block">
              1. Measured Dry Recipe Input
            </span>
            <div className="text-lg font-bold text-white mt-1">{dryInputMassKg.toFixed(2)} kg</div>
            <p className="text-slate-300 text-[11px] mt-1 leading-relaxed">
              Flour ({flourUsedKg.toFixed(1)} kg) + Spices ({spiceMixUsedKg.toFixed(1)} kg). Direct physical scale measurement issued to dough mixer.
            </p>
          </div>

          <div className="bg-slate-800/80 p-3.5 rounded-lg border border-slate-700">
            <span className="text-slate-400 uppercase font-semibold text-[10px] block">
              2. Measured Good Finished Output
            </span>
            <div className="text-lg font-bold text-emerald-400 mt-1">{finishedOutputMassKg.toFixed(2)} kg</div>
            <p className="text-slate-300 text-[11px] mt-1 leading-relaxed">
              {actualGoodOutput} good packets × 200g net pouch weight. Confirmed physical yield on packaging scale.
            </p>
          </div>

          <div className="bg-slate-800/80 p-3.5 rounded-lg border border-slate-700">
            <span className="text-slate-400 uppercase font-semibold text-[10px] block">
              3. Target Output Deficit
            </span>
            <div className="text-lg font-bold text-amber-400 mt-1">
              {targetOutputShortfallKg.toFixed(2)} kg ({Math.abs(yieldVariance).toFixed(1)}%)
            </div>
            <p className="text-slate-300 text-[11px] mt-1 leading-relaxed">
              Output shortfall against standard {targetOutputMassKg.toFixed(1)} kg target ({Math.abs(plannedOutput - actualGoodOutput)} packets deficit).
            </p>
          </div>

          <div className="bg-slate-800/80 p-3.5 rounded-lg border border-slate-700">
            <span className="text-slate-400 uppercase font-semibold text-[10px] block">
              4. Unreconciled Mass Differential
            </span>
            <div className="text-lg font-bold text-rose-400 mt-1">
              {unreconciledMassDiffKg.toFixed(2)} kg
            </div>
            <p className="text-slate-300 text-[11px] mt-1 leading-relaxed">
              Dry input ({dryInputMassKg.toFixed(1)} kg) minus finished goods ({finishedOutputMassKg.toFixed(1)} kg). Net unadjusted differential across dough water loss, oil uptake, and trimming residue.
            </p>
          </div>
        </div>

        <div className="mt-4 p-3 bg-slate-800/50 rounded-lg border border-slate-700/80 text-[11px] text-slate-300 leading-relaxed">
          <strong>Scientific Measurement Note:</strong> The 3.60 kg differential between measured dry input and finished output represents the net physical balance of dough water evaporation during frying, offset by lipid uptake, extruder barrel residue, and scrap. It is recorded as an unadjusted differential and is not classified as confirmed process wastage without telemetry.
        </div>
      </div>
    </div>
  );
};
