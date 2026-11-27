import React from 'react';
import { Truck, MapPin, Phone, Building } from 'lucide-react';
import { useBenchmark } from '../context/BenchmarkContext';
import { PageHeader } from '../components/common/PageHeader';
import { Badge } from '../components/common/Badge';

export const SuppliersPage: React.FC = () => {
  const { suppliers } = useBenchmark();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Supplier & Vendor Directory"
        subtitle="Approved ingredient millers, packaging converters, and oil refiners."
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {suppliers.map((s) => (
          <div key={s.id} className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs space-y-4">
            <div>
              <span className="text-[10px] font-mono font-bold text-slate-400">{s.id}</span>
              <h3 className="font-bold text-slate-900 text-base mt-0.5">{s.name}</h3>
              <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                <MapPin className="w-3.5 h-3.5" /> {s.city}, {s.state}
              </p>
            </div>

            <div className="space-y-2 text-xs bg-slate-50 p-3 rounded-lg border border-slate-200">
              <div>
                <span className="text-slate-400 block text-[10px] uppercase">GSTIN Identification</span>
                <strong className="text-slate-800 font-mono">{s.gstin}</strong>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase">Contact Person</span>
                <strong className="text-slate-800">{s.contactPerson}</strong>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase">Supplies Category</span>
                <div className="flex flex-wrap gap-1 mt-1">
                  {s.materialsSupplied.map((m, idx) => (
                    <span key={idx} className="bg-blue-50 text-blue-700 text-[10px] font-medium px-2 py-0.5 rounded-sm border border-blue-200">
                      {m}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="text-[11px] text-slate-500 font-mono flex items-center gap-1 pt-1 border-t border-slate-100">
              <Phone className="w-3.5 h-3.5 text-slate-400" /> {s.phone}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
