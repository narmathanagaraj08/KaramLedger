import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { AlertCircle, RefreshCw, Server, X } from 'lucide-react';
import { Sidebar } from './Sidebar';
import { Navbar } from './Navbar';
import { useBenchmark } from '../../context/BenchmarkContext';

export const AppLayout: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dismissBanner, setDismissBanner] = useState(false);

  const { isBackendConnected, backendError, refetchData, isLoadingData } = useBenchmark();

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-900">
      {/* Sidebar Navigation */}
      <Sidebar
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />

      {/* Top Navbar */}
      <Navbar
        onMenuToggle={() => setMobileOpen(!mobileOpen)}
        collapsed={collapsed}
      />

      {/* Backend Status Notice Banner */}
      {!isBackendConnected && !dismissBanner && (
        <div
          className={`bg-amber-500 text-slate-950 px-4 py-2 text-xs font-medium flex items-center justify-between border-b border-amber-600 shadow-2xs transition-all duration-300 ${
            collapsed ? 'lg:ml-20' : 'lg:ml-64'
          }`}
        >
          <div className="flex items-center gap-2 max-w-4xl truncate">
            <Server className="w-4 h-4 shrink-0 text-slate-950" />
            <span>
              <strong>FastAPI Backend Offline:</strong> To connect live SQLite DB & JWT auth, run{' '}
              <code className="bg-amber-600/30 text-slate-950 px-1.5 py-0.5 rounded font-mono font-bold">
                cd backend && venv\Scripts\uvicorn app.main:app --reload
              </code>{' '}
              in a terminal. (Baseline benchmark mode active).
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => refetchData()}
              disabled={isLoadingData}
              className="px-2 py-0.5 rounded bg-amber-600/40 hover:bg-amber-600/60 font-bold flex items-center gap-1 transition-colors"
            >
              <RefreshCw className={`w-3 h-3 ${isLoadingData ? 'animate-spin' : ''}`} />
              Retry
            </button>
            <button
              onClick={() => setDismissBanner(true)}
              className="p-1 hover:bg-amber-600/30 rounded transition-colors"
              title="Dismiss banner"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main
        className={`flex-1 transition-all duration-300 p-4 sm:p-6 lg:p-8 ${
          collapsed ? 'lg:ml-20' : 'lg:ml-64'
        }`}
      >
        <div className="max-w-7xl mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
};
