import React from 'react';
import { UserCheck, Target, TrendingUp, Phone, MapPin, Award } from 'lucide-react';
import { useBenchmark } from '../context/BenchmarkContext';
import { formatINR } from '../utils/formatters';
import { PageHeader } from '../components/common/PageHeader';
import { Badge } from '../components/common/Badge';

export const SalesmenPage: React.FC = () => {
  const { salesmen } = useBenchmark();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sales Representatives & Field Force"
        subtitle="Territory performance, order booking targets, and route coverage."
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {salesmen.map((sm) => {
          const attainment = ((sm.achievedSales / sm.monthTarget) * 100).toFixed(1);

          return (
            <div key={sm.id} className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 font-mono">
                    {sm.code}
                  </span>
                  <h3 className="font-bold text-slate-900 text-base mt-0.5">{sm.name}</h3>
                  <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3.5 h-3.5" /> {sm.territory}
                  </p>
                </div>
                <Badge variant="primary">{attainment}% of Target</Badge>
              </div>

              {/* Target Progress Bar */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs text-slate-600 font-medium">
                  <span>Month Target: {formatINR(sm.monthTarget, 0)}</span>
                  <span className="font-bold text-slate-900">{formatINR(sm.achievedSales)}</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                  <div className="bg-blue-600 h-full rounded-full" style={{ width: `${Math.min(100, Number(attainment))}%` }} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-3 rounded-lg border border-slate-200">
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase">Active Orders Booked</span>
                  <strong className="text-slate-800 text-sm">{sm.activeOrdersCount} Order</strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase">Contact Number</span>
                  <strong className="text-slate-800 font-mono">{sm.phone}</strong>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
