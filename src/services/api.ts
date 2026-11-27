// KaramLedger Reusable Frontend API Service Layer

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';
const TOKEN_KEY = 'karamledger_token';
const USER_KEY = 'karamledger_user';

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  role: 'Owner' | 'Admin' | 'Salesman' | 'Production Supervisor' | 'Accountant/Auditor';
  is_active: boolean;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: UserProfile;
}

// Token & Storage Management
export const authStorage = {
  getToken: (): string | null => localStorage.getItem(TOKEN_KEY),
  setToken: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  removeToken: () => localStorage.removeItem(TOKEN_KEY),
  
  getUser: (): UserProfile | null => {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  },
  setUser: (user: UserProfile) => localStorage.setItem(USER_KEY, JSON.stringify(user)),
  removeUser: () => localStorage.removeItem(USER_KEY),
  
  clear: () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  },
};

// Generic HTTP fetch wrapper with JWT bearer token support
export async function apiFetch<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = authStorage.getToken();
  const headers = new Headers(options.headers || {});

  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let errorMessage = `HTTP Error ${response.status}: ${response.statusText}`;
    try {
      const errorJson = await response.json();
      if (errorJson && errorJson.detail) {
        errorMessage = typeof errorJson.detail === 'string' ? errorJson.detail : JSON.stringify(errorJson.detail);
      }
    } catch {
      // Keep default errorMessage
    }

    if (response.status === 401) {
      // Clear token on 401 unauthorized
      authStorage.clear();
    }

    throw new Error(errorMessage);
  }

  return response.json();
}

// ----------------- MODULE API ENDPOINTS ----------------- //

export const authApi = {
  login: (data: { email: string; password: string }) =>
    apiFetch<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  getMe: () => apiFetch<UserProfile>('/api/auth/me'),
  getUsers: () => apiFetch<UserProfile[]>('/api/auth/users'),
};

export const masterDataApi = {
  getRawMaterials: () => apiFetch<any[]>('/api/raw-materials'),
  getProducts: () => apiFetch<any[]>('/api/products'),
  getCustomers: () => apiFetch<any[]>('/api/customers'),
  getSalesmen: () => apiFetch<any[]>('/api/salesmen'),
  getSuppliers: () => apiFetch<any[]>('/api/suppliers'),
};

export const productionApi = {
  getBatches: () => apiFetch<any[]>('/api/production/batches'),
  getProductionPlan: (productId?: string, simulatedNetPackets?: number) => {
    const params = new URLSearchParams();
    if (productId) params.append('product_id', productId);
    if (simulatedNetPackets !== undefined) params.append('simulated_net_packets', simulatedNetPackets.toString());
    const qs = params.toString();
    return apiFetch<any>(`/api/production/plan${qs ? `?${qs}` : ''}`);
  },
  createBatch: (data: {
    product_id: string;
    actual_good_output: number;
    flour_used_kg?: number;
    oil_used_litres?: number;
    spice_mix_used_kg?: number;
    damaged_pouches?: number;
    cartons_used?: number;
    labour_cost?: number;
    overhead_cost?: number;
    supervisor?: string;
  }) =>
    apiFetch<any>('/api/production/batches', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};

export const ordersApi = {
  getOrders: () => apiFetch<any[]>('/api/orders'),
  createOrder: (data: {
    customer_id: string;
    salesman_id: string;
    product_id: string;
    quantity_packets: number;
    notes?: string;
  }) =>
    apiFetch<any>('/api/orders', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  dispatchOrder: (orderId: string) =>
    apiFetch<any>(`/api/orders/${orderId}/dispatch`, {
      method: 'POST',
    }),
};

export const invoicesApi = {
  getInvoices: () => apiFetch<any[]>('/api/invoices'),
  getInvoice: (id: string) => apiFetch<any>(`/api/invoices/${id}`),
  getCreditNotes: () => apiFetch<any[]>('/api/invoices/credit-notes'),
  getInvoiceCreditNotes: (id: string) => apiFetch<any[]>(`/api/invoices/${id}/credit-notes`),
  issueCreditNote: (id: string, data: { taxable_amount: number; reason: string; date?: string }) =>
    apiFetch<any>(`/api/invoices/${id}/credit-note`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  cancelInvoice: (id: string) =>
    apiFetch<any>(`/api/invoices/${id}/cancel`, {
      method: 'POST',
    }),
};

export const paymentsApi = {
  getPayments: () => apiFetch<any[]>('/api/payments'),
  createPayment: (data: {
    customer_id: string;
    invoice_id: string;
    amount: number;
    payment_mode?: string;
    reference_no: string;
    notes?: string;
  }) =>
    apiFetch<any>('/api/payments', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};

export const inventoryApi = {
  getMovements: () => apiFetch<any[]>('/api/inventory/movements'),
  getSummary: () => apiFetch<any>('/api/inventory/summary'),
};

export const purchasesApi = {
  getPurchases: () => apiFetch<any[]>('/api/purchases'),
  createPurchase: (data: {
    supplier_id: string;
    material_id: string;
    quantity: number;
    rate: number;
  }) =>
    apiFetch<any>('/api/purchases', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};

export const reportsApi = {
  getDashboardSummary: () => apiFetch<any>('/api/reports/dashboard-summary'),
  getAuditCertificate: () => apiFetch<any>('/api/reports/audit-certificate'),
};

export const traceabilityApi = {
  getLots: (params?: { material_id?: string; status?: string }) => {
    const qs = new URLSearchParams();
    if (params?.material_id) qs.append('material_id', params.material_id);
    if (params?.status) qs.append('status', params.status);
    const qStr = qs.toString();
    return apiFetch<any[]>(`/api/traceability/lots${qStr ? `?${qStr}` : ''}`);
  },
  getBatchReport: (batchNumber: string) =>
    apiFetch<any>(`/api/traceability/batch/${encodeURIComponent(batchNumber)}`),
  getForwardTraceability: (lotNumber: string) =>
    apiFetch<any>(`/api/traceability/forward/${encodeURIComponent(lotNumber)}`),
  getBackwardTraceability: (orderNumber: string) =>
    apiFetch<any>(`/api/traceability/backward/${encodeURIComponent(orderNumber)}`),
  search: (query: string, searchType?: string) => {
    const qs = new URLSearchParams({ q: query });
    if (searchType) qs.append('search_type', searchType);
    return apiFetch<any>(`/api/traceability/search?${qs.toString()}`);
  },
};

export const lossIntelligenceApi = {
  getBatchLoss: (batchNumber: string) =>
    apiFetch<any>(`/api/loss-intelligence/batch/${encodeURIComponent(batchNumber)}`),
  getTrends: () =>
    apiFetch<any[]>('/api/loss-intelligence/trends'),
};

export const predictiveInventoryApi = {
  getSummary: () =>
    apiFetch<any>('/api/predictive-inventory/summary'),
  getMaterials: () =>
    apiFetch<any[]>('/api/predictive-inventory/materials'),
  getMaterialIntelligence: (materialId: string) =>
    apiFetch<any>(`/api/predictive-inventory/material/${encodeURIComponent(materialId)}`),
  getAlerts: () =>
    apiFetch<any[]>('/api/predictive-inventory/alerts'),
  simulateReorder: (data: {
    material_id: string;
    custom_safety_stock?: number;
    custom_lead_time_days?: number;
    custom_daily_consumption?: number;
  }) =>
    apiFetch<any>('/api/predictive-inventory/simulate', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};

export const financialIntelligenceApi = {
  getDashboard: () =>
    apiFetch<any>('/api/financial-intelligence/dashboard'),
  getProductProfitability: () =>
    apiFetch<any[]>('/api/financial-intelligence/product-profitability'),
  getBatchProfitability: () =>
    apiFetch<any[]>('/api/financial-intelligence/batch-profitability'),
  getCustomerProfitability: () =>
    apiFetch<any[]>('/api/financial-intelligence/customer-profitability'),
  getMonthlyTrends: () =>
    apiFetch<any[]>('/api/financial-intelligence/monthly-trends'),
  getGstSummary: () =>
    apiFetch<any>('/api/financial-intelligence/gst-summary'),
  getExportUrl: (reportType: string) =>
    `${API_BASE}/api/financial-intelligence/export?report_type=${encodeURIComponent(reportType)}`,
  downloadExport: async (reportType: string) => {
    const token = authStorage.getToken();
    const res = await fetch(`${API_BASE}/api/financial-intelligence/export?report_type=${encodeURIComponent(reportType)}`, {
      headers: {
        Authorization: token ? `Bearer ${token}` : '',
      },
    });
    if (!res.ok) throw new Error('Failed to download CSV export');
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `karamledger_financial_${reportType}_report.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  },
};


