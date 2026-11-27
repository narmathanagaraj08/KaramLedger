import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  ShoppingCart,
  Users,
  UserCheck,
  Package,
  Factory,
  Cpu,
  Boxes,
  Layers,
  ShoppingBag,
  Truck,
  FileSpreadsheet,
  CreditCard,
  FileBarChart,
  Settings,
  ChevronLeft,
  ChevronRight,
  Flame,
  Award,
  Shield,
  ClipboardList,
  GitBranch,
  TrendingDown,
  TrendingUp,
  PieChart,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useBenchmark } from '../../context/BenchmarkContext';
import { useAuth } from '../../context/AuthContext';
import { UserRole } from '../../types';

interface SidebarProps {
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
}

interface NavItem {
  name: string;
  path: string;
  icon: LucideIcon;
  badge?: string;
  badgeColor?: string;
  isSignature?: boolean;
  allowedRoles?: UserRole[];
}

interface NavGroup {
  group: string;
  items: NavItem[];
}

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  setCollapsed,
  mobileOpen,
  setMobileOpen,
}) => {
  const { salesOrders, rawMaterials } = useBenchmark();
  const { user } = useAuth();
  const currentRole = (user?.role as UserRole) || 'Owner';

  // Pending orders badge count
  const pendingOrdersCount = salesOrders.filter((o) => o.status === 'Pending').length;
  // Low stock badge count (items below reorder level)
  const lowStockCount = rawMaterials.filter((rm) => rm.closingStock <= rm.reorderLevel).length;

  const rawNavigationGroups: NavGroup[] = [
    {
      group: 'Core Operations',
      items: [
        { name: 'Dashboard', path: '/', icon: LayoutDashboard },
        { name: 'Sales Orders', path: '/sales-orders', icon: ShoppingCart, badge: pendingOrdersCount > 0 ? `${pendingOrdersCount}` : undefined, badgeColor: 'bg-amber-500', allowedRoles: ['Owner', 'Admin', 'Salesman'] },
        { name: 'Customers', path: '/customers', icon: Users, allowedRoles: ['Owner', 'Admin', 'Salesman'] },
        { name: 'Salesmen', path: '/salesmen', icon: UserCheck, allowedRoles: ['Owner', 'Admin', 'Salesman'] },
        { name: 'Products', path: '/products', icon: Package, allowedRoles: ['Owner', 'Admin', 'Salesman', 'Production Supervisor'] },
      ],
    },
    {
      group: 'Manufacturing & Tech',
      items: [
        { name: 'Production', path: '/production', icon: Factory, allowedRoles: ['Owner', 'Admin', 'Production Supervisor'] },
        { name: 'Batch Intelligence', path: '/batch-intelligence', icon: Cpu, isSignature: true, allowedRoles: ['Owner', 'Admin', 'Production Supervisor'] },
        { name: 'Smart Planner', path: '/production-planner', icon: ClipboardList, allowedRoles: ['Owner', 'Admin', 'Production Supervisor', 'Accountant/Auditor'] },
        { name: 'Batch Traceability', path: '/batch-traceability', icon: GitBranch, allowedRoles: ['Owner', 'Admin', 'Production Supervisor', 'Accountant/Auditor'] },
        { name: 'Loss Intelligence', path: '/loss-intelligence', icon: TrendingDown, allowedRoles: ['Owner', 'Admin', 'Production Supervisor', 'Accountant/Auditor'] },
      ],
    },
    {
      group: 'Inventory & Procurement',
      items: [
        { name: 'Raw Materials', path: '/raw-materials', icon: Boxes, allowedRoles: ['Owner', 'Admin', 'Production Supervisor'] },
        { name: 'Inventory Ledger', path: '/inventory', icon: Layers, badge: lowStockCount > 0 ? `${lowStockCount} alert` : undefined, badgeColor: 'bg-rose-500', allowedRoles: ['Owner', 'Admin', 'Production Supervisor', 'Accountant/Auditor'] },
        { name: 'Reorder Intelligence', path: '/predictive-inventory', icon: TrendingUp, isSignature: true, allowedRoles: ['Owner', 'Admin', 'Production Supervisor', 'Accountant/Auditor'] },
        { name: 'Purchases', path: '/purchases', icon: ShoppingBag, allowedRoles: ['Owner', 'Admin', 'Accountant/Auditor'] },
        { name: 'Suppliers', path: '/suppliers', icon: Truck, allowedRoles: ['Owner', 'Admin'] },
      ],
    },
    {
      group: 'Finance & Compliance',
      items: [
        { name: 'Financial Intelligence', path: '/financial-intelligence', icon: PieChart, isSignature: true, allowedRoles: ['Owner', 'Admin', 'Accountant/Auditor'] },
        { name: 'GST Invoices', path: '/invoices', icon: FileSpreadsheet, allowedRoles: ['Owner', 'Admin', 'Accountant/Auditor'] },
        { name: 'Payments', path: '/payments', icon: CreditCard, allowedRoles: ['Owner', 'Admin', 'Accountant/Auditor'] },
        { name: 'Reports & Audit', path: '/reports', icon: FileBarChart, allowedRoles: ['Owner', 'Admin', 'Accountant/Auditor'] },
        { name: 'Settings', path: '/settings', icon: Settings, allowedRoles: ['Owner', 'Admin'] },
      ],
    },
  ];

  // Filter navigation items by role
  const navigationGroups = rawNavigationGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => {
        if (!item.allowedRoles) return true;
        if (currentRole === 'Owner') return true;
        return item.allowedRoles.includes(currentRole);
      }),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/60 lg:hidden backdrop-blur-xs"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 flex flex-col bg-slate-900 text-slate-200 border-r border-slate-800 transition-all duration-300 ease-in-out ${
          collapsed ? 'w-20' : 'w-64'
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Brand Header */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-slate-800 bg-slate-950/40">
          {!collapsed ? (
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-md shadow-blue-500/20 text-white font-bold text-lg tracking-wider">
                KL
              </div>
              <div className="truncate">
                <span className="font-bold text-base tracking-tight text-white block">KaramLedger</span>
                <span className="text-[10px] text-blue-400 font-medium tracking-wide uppercase block -mt-1">
                  NIT-T CDI Food ERP
                </span>
              </div>
            </div>
          ) : (
            <div className="w-10 h-10 mx-auto rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-sm shadow-md">
              KL
            </div>
          )}

          {/* Collapse Button (Desktop only) */}
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="hidden lg:flex items-center justify-center w-7 h-7 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            title={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Role Badge Indicator */}
        {!collapsed && (
          <div className="px-4 py-2 border-b border-slate-800/80 bg-slate-950/20 flex items-center justify-between text-xs">
            <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Active Workspace</span>
            <span className="text-[11px] font-bold text-blue-400 bg-blue-950/80 border border-blue-800/80 px-2 py-0.5 rounded">
              {currentRole}
            </span>
          </div>
        )}

        {/* Navigation Items */}
        <div className="flex-1 overflow-y-auto py-3 px-3 space-y-5 scrollbar-thin scrollbar-thumb-slate-700">
          {navigationGroups.map((group, gIdx) => (
            <div key={gIdx} className="space-y-1">
              {!collapsed && (
                <div className="px-3 pb-1 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                  {group.group}
                </div>
              )}
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all group relative ${
                        isActive
                          ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/30'
                          : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
                      } ${item.isSignature && !collapsed ? 'ring-1 ring-blue-500/40 bg-blue-950/20' : ''}`
                    }
                    title={collapsed ? item.name : undefined}
                  >
                    <Icon className="w-5 h-5 shrink-0" />
                    {!collapsed && (
                      <div className="flex-1 flex items-center justify-between">
                        <span className="truncate">{item.name}</span>
                        <div className="flex items-center gap-1.5">
                          {item.isSignature && (
                            <span className="text-[10px] bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 font-bold px-1.5 py-0.2 rounded-sm shadow-xs flex items-center gap-0.5">
                              <Flame className="w-2.5 h-2.5" /> AI
                            </span>
                          )}
                          {item.badge && (
                            <span className={`text-[10px] text-white font-semibold px-1.5 py-0.2 rounded-full ${item.badgeColor || 'bg-blue-500'}`}>
                              {item.badge}
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </div>

        {/* Footer info */}
        {!collapsed ? (
          <div className="p-3 mx-3 my-2 rounded-xl bg-slate-800/60 border border-slate-700/60 text-xs">
            <div className="flex items-center gap-2 text-blue-400 font-semibold mb-1">
              <Award className="w-3.5 h-3.5" />
              <span>NIT Trichy Project</span>
            </div>
            <p className="text-[11px] text-slate-400 leading-tight">
              Every Gram Accounted. Every Batch Explained.
            </p>
          </div>
        ) : (
          <div className="p-2 text-center text-[10px] text-slate-400 font-mono">v1.0</div>
        )}
      </aside>
    </>
  );
};
