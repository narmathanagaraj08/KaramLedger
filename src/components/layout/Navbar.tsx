import React, { useState } from 'react';
import {
  Menu,
  Search,
  Bell,
  User,
  Shield,
  RotateCcw,
  AlertCircle,
  PackageCheck,
  CheckCircle2,
  LogOut,
  Radio,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useBenchmark } from '../../context/BenchmarkContext';
import { useAuth } from '../../context/AuthContext';

interface NavbarProps {
  onMenuToggle: () => void;
  collapsed: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({ onMenuToggle, collapsed }) => {
  const navigate = useNavigate();
  const { user, logout, isAuthenticated } = useAuth();
  const {
    currentRole,
    resetToBenchmark,
    salesOrders,
    isBackendConnected,
    backendError,
    refetchData,
    isLoadingData,
  } = useBenchmark();

  const [showNotifications, setShowNotifications] = useState(false);
  const [resetFeedback, setResetFeedback] = useState(false);

  const handleReset = async () => {
    await resetToBenchmark();
    setResetFeedback(true);
    setTimeout(() => setResetFeedback(false), 2500);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const pendingShortage = salesOrders.find((o) => o.shortageQuantity > 0);

  return (
    <header
      className={`h-16 sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 lg:px-6 flex items-center justify-between transition-all duration-300 ${
        collapsed ? 'lg:ml-20' : 'lg:ml-64'
      }`}
    >
      {/* Left: Mobile Toggle & Quick Search */}
      <div className="flex items-center gap-3 flex-1 max-w-lg">
        <button
          onClick={onMenuToggle}
          className="lg:hidden p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          aria-label="Toggle Navigation"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Global Search */}
        <div className="relative w-full max-w-sm hidden sm:block">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search orders, batches, inventory, HSN..."
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all placeholder:text-slate-400"
          />
        </div>
      </div>

      {/* Right: Actions, Role Display, Live Backend Health & User Profile */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Backend Connection Health Pill */}
        <button
          onClick={() => refetchData()}
          disabled={isLoadingData}
          className={`hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border transition-all ${
            isBackendConnected
              ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
              : 'bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100'
          }`}
          title={
            isBackendConnected
              ? 'FastAPI + SQLite Live Backend Synchronized (Click to refresh)'
              : backendError || 'Backend offline. Click to retry connection.'
          }
        >
          <span
            className={`w-2 h-2 rounded-full ${
              isBackendConnected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
            }`}
          />
          <span>{isBackendConnected ? 'FastAPI Connected' : 'FastAPI Offline'}</span>
        </button>

        {/* Reset to Official Benchmark Button */}
        <button
          onClick={handleReset}
          className="hidden md:inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200/80 px-2.5 py-1.5 rounded-lg border border-slate-200 transition-all"
          title="Reset state to exact NIT Trichy benchmark values"
        >
          {resetFeedback ? (
            <>
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span className="text-emerald-700 font-semibold">Benchmark Loaded</span>
            </>
          ) : (
            <>
              <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
              <span>Reset Benchmark Data</span>
            </>
          )}
        </button>

        {/* Notification Bell */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors relative"
            title="Notifications"
          >
            <Bell className="w-5 h-5" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white" />
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-slate-200 p-4 text-xs z-50 animate-in fade-in slide-in-from-top-2">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 font-semibold text-slate-800">
                <span>System Notifications</span>
                <span className="text-[10px] text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">Active</span>
              </div>
              <div className="py-2 space-y-2.5">
                {pendingShortage && (
                  <div className="p-2.5 bg-amber-50/70 border border-amber-200 rounded-lg flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-amber-900">Finished Goods Shortage Alert</p>
                      <p className="text-amber-700 text-[11px] mt-0.5">
                        Order #{pendingShortage.orderNumber} ({pendingShortage.customerName}) has a shortage of{' '}
                        <span className="font-bold">{pendingShortage.shortageQuantity} pkts</span>.
                      </p>
                    </div>
                  </div>
                )}
                <div className="p-2.5 bg-blue-50/70 border border-blue-200 rounded-lg flex items-start gap-2">
                  <PackageCheck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-blue-900">Batch #KL-2026-B01 Completed</p>
                    <p className="text-blue-700 text-[11px] mt-0.5">
                      Yield: 188 pkts (-6.0%). Unit cost: ₹31.14/pkt.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Authenticated Role Badge */}
        <div className="flex items-center gap-1.5 pl-2.5 pr-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50/80 text-blue-900 text-xs font-semibold shadow-2xs">
          <Shield className="w-3.5 h-3.5 text-blue-700" />
          <span className="hidden sm:inline">Role:</span>
          <span className="text-blue-800">{user?.role || currentRole}</span>
        </div>

        {/* User Profile & Logout */}
        <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
          <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-xs ring-2 ring-slate-100">
            <User className="w-4 h-4" />
          </div>
          <div className="hidden xl:block text-left">
            <span className="block text-xs font-bold text-slate-800 leading-tight">
              {user?.full_name || 'NIT-T CDI User'}
            </span>
            <span className="block text-[10px] text-slate-500 font-medium leading-tight">
              {user?.email || 'Logged In'}
            </span>
          </div>

          <button
            onClick={handleLogout}
            className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors ml-1"
            title="Sign out of KaramLedger"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
