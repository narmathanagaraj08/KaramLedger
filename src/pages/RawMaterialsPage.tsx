import React from 'react';
import { Boxes, Layers, RefreshCw, AlertTriangle, ShieldCheck } from 'lucide-react';
import { useBenchmark } from '../context/BenchmarkContext';
import { formatINR } from '../utils/formatters';
import { PageHeader } from '../components/common/PageHeader';
import { Badge } from '../components/common/Badge';

export const RawMaterialsPage: React.FC = () => {
  const { rawMaterials } = useBenchmark();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Raw Materials & Ingredients Master"
        subtitle="Master items, inventory categories, standard procurement rates, and weighted-average valuations."
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {rawMaterials.map((rm) => {
          const isLow = rm.closingStock <= rm.reorderLevel;
          const totalVal = rm.closingStock * rm.currentRate;

          return (
            <div key={rm.id} className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                    {rm.code}
                  </span>
                  <h3 className="font-bold text-slate-900 text-sm mt-0.5">{rm.name}</h3>
                  <span className="text-[11px] font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md inline-block mt-1">
                    {rm.category}
                  </span>
                </div>
                {isLow ? <Badge variant="warning">Reorder Alert</Badge> : <Badge variant="success">In Stock</Badge>}
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-3 rounded-lg border border-slate-200">
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase">Opening Stock</span>
                  <strong className="text-slate-800">{rm.openingStock} {rm.unit}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase">Current Closing</span>
                  <strong className="text-slate-900 font-bold">{rm.closingStock} {rm.unit}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase">Opening Rate</span>
                  <strong className="text-slate-700 font-mono">₹{rm.openingRate.toFixed(2)}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase">Valuation Rate</span>
                  <strong className="text-blue-900 font-mono font-bold">
                    ₹{rm.currentRate.toFixed(rm.currentRate % 1 === 0 ? 2 : 3)}
                  </strong>
                </div>
              </div>

              <div className="flex justify-between items-center text-xs pt-2 border-t border-slate-100">
                <span className="text-slate-500">Asset Balance Value:</span>
                <span className="font-bold text-slate-900">{formatINR(totalVal)}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
