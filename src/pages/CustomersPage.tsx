import React, { useState } from 'react';
import { Users, Plus, Phone, MapPin, Building, CreditCard, ShieldCheck } from 'lucide-react';
import { useBenchmark } from '../context/BenchmarkContext';
import { formatINR } from '../utils/formatters';
import { PageHeader } from '../components/common/PageHeader';
import { Badge } from '../components/common/Badge';

export const CustomersPage: React.FC = () => {
  const { customers } = useBenchmark();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Customer Accounts Directory"
        subtitle="Manage B2B wholesale buyers, state GST classifications, credit limits, and ledger balances."
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {customers.map((c) => (
          <div key={c.id} className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-2 py-0.5 rounded-sm">
                  {c.type}
                </span>
                <h3 className="font-bold text-slate-900 text-base mt-1">{c.name}</h3>
                <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                  <MapPin className="w-3.5 h-3.5" /> {c.city}, {c.state}
                </p>
              </div>
              <Badge variant={c.currentBalance > 0 ? 'warning' : 'success'}>
                {c.currentBalance > 0 ? 'Outstanding Due' : 'Zero Balance'}
              </Badge>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-3 rounded-lg border border-slate-200">
              <div>
                <span className="text-slate-400 block text-[10px] uppercase">GSTIN Identification</span>
                <strong className="text-slate-800 font-mono">{c.gstin}</strong>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase">Contact Person</span>
                <strong className="text-slate-800">{c.contactPerson}</strong>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase">Sanctioned Credit Limit</span>
                <strong className="text-slate-800">{formatINR(c.creditLimit, 0)}</strong>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase">Current Receivables</span>
                <strong className={c.currentBalance > 0 ? 'text-rose-600 font-bold' : 'text-slate-800'}>
                  {formatINR(c.currentBalance)}
                </strong>
              </div>
            </div>

            <div className="text-[11px] text-slate-500 flex items-center justify-between pt-2 border-t border-slate-100">
              <span className="flex items-center gap-1 font-mono">
                <Phone className="w-3.5 h-3.5 text-slate-400" /> {c.phone}
              </span>
              <span className="text-blue-600 font-medium">
                Tax Type: {c.state === 'Tamil Nadu' ? 'Intra-State (CGST+SGST)' : 'Inter-State (IGST)'}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
