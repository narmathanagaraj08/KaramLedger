import React, { useState } from 'react';
import {
  Settings as SettingsIcon,
  RotateCcw,
  ShieldCheck,
  Building,
  CheckCircle,
  Database,
  Key,
  Server,
  Layers,
} from 'lucide-react';
import { useBenchmark } from '../context/BenchmarkContext';
import { PageHeader } from '../components/common/PageHeader';

export const SettingsPage: React.FC = () => {
  const { resetToBenchmark, currentRole, setCurrentRole } = useBenchmark();
  const [resetDone, setResetDone] = useState(false);

  const handleReset = () => {
    resetToBenchmark();
    setResetDone(true);
    setTimeout(() => setResetDone(false), 3000);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings & System Architecture"
        subtitle="Business master parameters, factory profile, tax setup, and Phase 2 backend architecture specifications."
      />

      {resetDone && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-emerald-600" />
          <span>All data restored to exact official NIT Trichy benchmark values!</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Factory & Enterprise Profile */}
        <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Building className="w-5 h-5 text-blue-600" />
            <h3 className="font-bold text-slate-900 text-sm">Factory & Legal Entity Profile</h3>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className="text-slate-400 block text-[10px] uppercase font-semibold">Application Name</label>
              <div className="font-bold text-slate-900 mt-0.5">KaramLedger</div>
              <span className="text-[11px] text-slate-500 italic">Every Gram Accounted. Every Batch Explained.</span>
            </div>

            <div>
              <label className="text-slate-400 block text-[10px] uppercase font-semibold">Project Affiliation</label>
              <div className="font-semibold text-slate-900 mt-0.5">
                Centre for Digital Infrastructure, NIT Tiruchirappalli
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label className="text-slate-400 block text-[10px] uppercase font-semibold">Factory Location</label>
                <div className="font-semibold text-slate-800">Tamil Nadu, India</div>
              </div>
              <div>
                <label className="text-slate-400 block text-[10px] uppercase font-semibold">State GST Code</label>
                <div className="font-mono font-semibold text-slate-800">33 (Tamil Nadu)</div>
              </div>
            </div>

            <div>
              <label className="text-slate-400 block text-[10px] uppercase font-semibold">Factory GSTIN</label>
              <div className="font-mono font-bold text-blue-900">33AABCK1234F1Z1</div>
            </div>

            <div>
              <label className="text-slate-400 block text-[10px] uppercase font-semibold">Default Snack GST Rate</label>
              <div className="font-bold text-slate-900">5% (CGST 2.5% + SGST 2.5% or IGST 5%)</div>
            </div>
          </div>
        </div>

        {/* Phase 2 Backend Roadmap & Architecture */}
        <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Server className="w-5 h-5 text-indigo-600" />
            <h3 className="font-bold text-slate-900 text-sm">Phase 2 Backend Architecture Roadmap</h3>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            The frontend has been strictly designed with modular REST/GraphQL contracts to seamlessly plug into the future backend:
          </p>

          <div className="space-y-2 text-xs">
            <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200 flex items-start gap-2.5">
              <Database className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <div>
                <strong className="text-slate-900">FastAPI + PostgreSQL + SQLAlchemy</strong>
                <p className="text-slate-500 text-[11px]">Async Python REST APIs with transactional double-entry inventory triggers.</p>
              </div>
            </div>

            <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200 flex items-start gap-2.5">
              <Key className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <strong className="text-slate-900">JWT Token Auth & RBAC</strong>
                <p className="text-slate-500 text-[11px]">Granular roles: Owner, Admin, Salesman, Supervisor, Auditor.</p>
              </div>
            </div>

            <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200 flex items-start gap-2.5">
              <Layers className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <strong className="text-slate-900">Zero Local Bloat</strong>
                <p className="text-slate-500 text-[11px]">No heavy containers or Docker during initial phase development.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Benchmark Reset Action Card */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h4 className="font-bold text-slate-900 text-sm">Reset Official NIT Trichy Benchmark Scenario</h4>
          <p className="text-xs text-slate-500 mt-0.5">
            Restores all 6 transactions, closing stocks (120kg flour, 19.5L oil, 88 pkts FG), and ₹3,875 balance.
          </p>
        </div>
        <button
          onClick={handleReset}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold transition-all shadow-xs shrink-0"
        >
          <RotateCcw className="w-4 h-4" />
          Reset Benchmark Data
        </button>
      </div>
    </div>
  );
};
