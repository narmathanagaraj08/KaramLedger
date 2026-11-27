import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { BenchmarkProvider } from './context/BenchmarkContext';
import { AppLayout } from './components/layout/AppLayout';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { SalesOrdersPage } from './pages/SalesOrdersPage';
import { CustomersPage } from './pages/CustomersPage';
import { SalesmenPage } from './pages/SalesmenPage';
import { ProductsPage } from './pages/ProductsPage';
import { ProductionPage } from './pages/ProductionPage';
import { BatchIntelligencePage } from './pages/BatchIntelligencePage';
import { ProductionPlannerPage } from './pages/ProductionPlannerPage';
import { BatchTraceabilityPage } from './pages/BatchTraceabilityPage';
import { ProductionLossPage } from './pages/ProductionLossPage';
import { RawMaterialsPage } from './pages/RawMaterialsPage';
import { InventoryPage } from './pages/InventoryPage';
import { PurchasesPage } from './pages/PurchasesPage';
import { SuppliersPage } from './pages/SuppliersPage';
import { PredictiveInventoryPage } from './pages/PredictiveInventoryPage';
import { FinancialIntelligencePage } from './pages/FinancialIntelligencePage';
import { GSTInvoicesPage } from './pages/GSTInvoicesPage';
import { PaymentsPage } from './pages/PaymentsPage';
import { ReportsAuditPage } from './pages/ReportsAuditPage';
import { SettingsPage } from './pages/SettingsPage';
import { UserRole } from './types';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-slate-300 text-xs gap-3">
        <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
        <span>Verifying KaramLedger Enterprise Authentication...</span>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
};

const RoleGuard: React.FC<{
  allowedRoles: UserRole[];
  children: React.ReactNode;
}> = ({ allowedRoles, children }) => {
  const { user } = useAuth();
  const currentRole = (user?.role as UserRole) || 'Owner';

  if (currentRole === 'Owner' || allowedRoles.includes(currentRole)) {
    return <>{children}</>;
  }

  return (
    <div className="bg-white rounded-2xl border border-rose-200 p-8 text-center max-w-lg mx-auto my-12 shadow-sm space-y-4">
      <div className="w-12 h-12 bg-rose-50 text-rose-600 rounded-full flex items-center justify-center mx-auto">
        <ShieldAlert className="w-6 h-6" />
      </div>
      <div>
        <h3 className="text-lg font-bold text-slate-900">Access Denied (Permission Guard)</h3>
        <p className="text-xs text-slate-500 mt-1">
          Your current authenticated role (<strong className="text-rose-600">{currentRole}</strong>) lacks permission to access this module.
        </p>
      </div>
      <div className="p-3 bg-slate-50 rounded-lg text-[11px] text-slate-600 border border-slate-200">
        Required Permission Roles: <strong className="text-slate-800">{allowedRoles.join(', ')}</strong> or <strong className="text-blue-700">Owner</strong>.
      </div>
    </div>
  );
};

export function App() {
  return (
    <AuthProvider>
      <BenchmarkProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />

            {/* Protected Enterprise Routes */}
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              {/* Dashboard accessible by all 5 roles */}
              <Route index element={<DashboardPage />} />

              {/* Sales Orders, Customers, Salesmen */}
              <Route
                path="sales-orders"
                element={
                  <RoleGuard allowedRoles={['Owner', 'Admin', 'Salesman']}>
                    <SalesOrdersPage />
                  </RoleGuard>
                }
              />
              <Route
                path="customers"
                element={
                  <RoleGuard allowedRoles={['Owner', 'Admin', 'Salesman']}>
                    <CustomersPage />
                  </RoleGuard>
                }
              />
              <Route
                path="salesmen"
                element={
                  <RoleGuard allowedRoles={['Owner', 'Admin', 'Salesman']}>
                    <SalesmenPage />
                  </RoleGuard>
                }
              />

              {/* Products */}
              <Route
                path="products"
                element={
                  <RoleGuard allowedRoles={['Owner', 'Admin', 'Salesman', 'Production Supervisor']}>
                    <ProductsPage />
                  </RoleGuard>
                }
              />

              {/* Production & Manufacturing */}
              <Route
                path="production"
                element={
                  <RoleGuard allowedRoles={['Owner', 'Admin', 'Production Supervisor']}>
                    <ProductionPage />
                  </RoleGuard>
                }
              />
              <Route
                path="batch-intelligence"
                element={
                  <RoleGuard allowedRoles={['Owner', 'Admin', 'Production Supervisor']}>
                    <BatchIntelligencePage />
                  </RoleGuard>
                }
              />
              <Route
                path="production-planner"
                element={
                  <RoleGuard allowedRoles={['Owner', 'Admin', 'Production Supervisor', 'Accountant/Auditor']}>
                    <ProductionPlannerPage />
                  </RoleGuard>
                }
              />
              <Route
                path="batch-traceability"
                element={
                  <RoleGuard allowedRoles={['Owner', 'Admin', 'Production Supervisor', 'Accountant/Auditor']}>
                    <BatchTraceabilityPage />
                  </RoleGuard>
                }
              />
              <Route
                path="loss-intelligence"
                element={
                  <RoleGuard allowedRoles={['Owner', 'Admin', 'Production Supervisor', 'Accountant/Auditor']}>
                    <ProductionLossPage />
                  </RoleGuard>
                }
              />
              <Route
                path="raw-materials"
                element={
                  <RoleGuard allowedRoles={['Owner', 'Admin', 'Production Supervisor']}>
                    <RawMaterialsPage />
                  </RoleGuard>
                }
              />

              {/* Inventory Ledger & Reorder Intelligence */}
              <Route
                path="inventory"
                element={
                  <RoleGuard allowedRoles={['Owner', 'Admin', 'Production Supervisor', 'Accountant/Auditor']}>
                    <InventoryPage />
                  </RoleGuard>
                }
              />
              <Route
                path="predictive-inventory"
                element={
                  <RoleGuard allowedRoles={['Owner', 'Admin', 'Production Supervisor', 'Accountant/Auditor']}>
                    <PredictiveInventoryPage />
                  </RoleGuard>
                }
              />

              {/* Purchases & Suppliers */}
              <Route
                path="purchases"
                element={
                  <RoleGuard allowedRoles={['Owner', 'Admin', 'Accountant/Auditor']}>
                    <PurchasesPage />
                  </RoleGuard>
                }
              />
              <Route
                path="suppliers"
                element={
                  <RoleGuard allowedRoles={['Owner', 'Admin']}>
                    <SuppliersPage />
                  </RoleGuard>
                }
              />

              {/* Finance & Compliance */}
              <Route
                path="financial-intelligence"
                element={
                  <RoleGuard allowedRoles={['Owner', 'Admin', 'Accountant/Auditor']}>
                    <FinancialIntelligencePage />
                  </RoleGuard>
                }
              />
              <Route
                path="invoices"
                element={
                  <RoleGuard allowedRoles={['Owner', 'Admin', 'Accountant/Auditor']}>
                    <GSTInvoicesPage />
                  </RoleGuard>
                }
              />
              <Route
                path="payments"
                element={
                  <RoleGuard allowedRoles={['Owner', 'Admin', 'Accountant/Auditor']}>
                    <PaymentsPage />
                  </RoleGuard>
                }
              />
              <Route
                path="reports"
                element={
                  <RoleGuard allowedRoles={['Owner', 'Admin', 'Accountant/Auditor']}>
                    <ReportsAuditPage />
                  </RoleGuard>
                }
              />
              <Route
                path="settings"
                element={
                  <RoleGuard allowedRoles={['Owner', 'Admin']}>
                    <SettingsPage />
                  </RoleGuard>
                }
              />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </BenchmarkProvider>
    </AuthProvider>
  );
}

export default App;
