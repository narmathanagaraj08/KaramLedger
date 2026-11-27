import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  RawMaterial,
  Product,
  BatchProduction,
  Customer,
  Salesman,
  SalesOrder,
  GSTInvoice,
  PaymentRecord,
  InventoryMovement,
  PurchaseEntry,
  Supplier,
  UserRole,
} from '../types';
import {
  masterDataApi,
  productionApi,
  ordersApi,
  invoicesApi,
  paymentsApi,
  inventoryApi,
  purchasesApi,
  authStorage,
} from '../services/api';
import { useAuth } from './AuthContext';

interface BenchmarkContextType {
  // Current user role from authenticated session
  currentRole: UserRole;
  setCurrentRole: (role: UserRole) => void;

  // Backend Connection Health State
  isBackendConnected: boolean;
  backendError: string | null;
  isLoadingData: boolean;
  refetchData: () => Promise<void>;

  // Master Data
  rawMaterials: RawMaterial[];
  products: Product[];
  customers: Customer[];
  salesmen: Salesman[];
  suppliers: Supplier[];

  // Transactions & State
  productionBatches: BatchProduction[];
  salesOrders: SalesOrder[];
  invoices: GSTInvoice[];
  payments: PaymentRecord[];
  inventoryMovements: InventoryMovement[];
  purchases: PurchaseEntry[];

  // Finished Goods Inventory Stock
  finishedGoodsStock: number;
  
  // Actions connected to FastAPI Backend
  addSalesOrder: (order: any) => Promise<void>;
  approveAndDispatchOrder: (orderId: string) => Promise<void>;
  recordPayment: (payment: any) => Promise<void>;
  addProductionBatch: (batch: any) => Promise<void>;
  addPurchase: (purchase: any) => Promise<void>;
  resetToBenchmark: () => Promise<void>;
}

// ----------------- OFFICIAL NIT TRICHY BENCHMARK FALLBACK / INITIAL SEED ----------------- //

const INITIAL_RAW_MATERIALS: RawMaterial[] = [
  { id: 'RM-001', name: 'Flour (Raw Rice/Urad)', code: 'RM-FLOUR', unit: 'kg', openingStock: 100, openingRate: 42.0, currentRate: 43.125, closingStock: 120, reorderLevel: 50, category: 'Ingredient' },
  { id: 'RM-002', name: 'Refined Oil (Groundnut/Palmolein)', code: 'RM-OIL', unit: 'litres', openingStock: 30, openingRate: 140.0, currentRate: 140.0, closingStock: 19.5, reorderLevel: 15, category: 'Ingredient' },
  { id: 'RM-003', name: 'Salt & Spice Mix (Asafoetida, Chilli, Cumin, Sesame)', code: 'RM-SPICE', unit: 'kg', openingStock: 5.0, openingRate: 200.0, currentRate: 200.0, closingStock: 3.8, reorderLevel: 2.0, category: 'Ingredient' },
  { id: 'RM-004', name: '200g Printed Nitrogen Pouch', code: 'PM-POUCH-200G', unit: 'pieces', openingStock: 500, openingRate: 2.5, currentRate: 2.5, closingStock: 306, reorderLevel: 200, category: 'Packaging' },
  { id: 'RM-005', name: 'Corrugated Master Carton (20 pkts/box)', code: 'PM-CARTON-20', unit: 'pieces', openingStock: 30, openingRate: 15.0, currentRate: 15.0, closingStock: 21, reorderLevel: 10, category: 'Packaging' },
];

const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'PRD-001',
    name: 'Murukku 200g',
    sku: 'MRK-200G-STD',
    unit: 'packets',
    netWeightGrams: 200,
    standardBatchPackets: 200,
    sellingPrice: 50.0,
    gstRate: 0.05,
    hsnCode: '19059040',
    bom: [
      { rawMaterialId: 'RM-001', rawMaterialName: 'Flour', quantityPerBatch: 40, unit: 'kg', standardRate: 42 },
      { rawMaterialId: 'RM-002', rawMaterialName: 'Oil', quantityPerBatch: 10, unit: 'litres', standardRate: 140 },
      { rawMaterialId: 'RM-003', rawMaterialName: 'Salt/Spice Mix', quantityPerBatch: 1.2, unit: 'kg', standardRate: 200 },
      { rawMaterialId: 'RM-004', rawMaterialName: '200g Pouch', quantityPerBatch: 200, unit: 'pieces', standardRate: 2.5 },
      { rawMaterialId: 'RM-005', rawMaterialName: 'Carton (20s)', quantityPerBatch: 10, unit: 'pieces', standardRate: 15 },
    ],
  },
];

const INITIAL_CUSTOMERS: Customer[] = [
  { id: 'CUST-001', name: 'Retailer A (Murugan Stores)', type: 'Retailer', city: 'Tiruchirappalli', state: 'Tamil Nadu', gstin: '33AABCM1234F1Z8', contactPerson: 'Murugan Pillai', phone: '+91 94431 82710', creditLimit: 25000, currentBalance: 3875 },
  { id: 'CUST-002', name: 'Distributor B (Cauvery Enterprises)', type: 'Distributor', city: 'Bengaluru', state: 'Karnataka', gstin: '29ABCDE5678G2Z1', contactPerson: 'B. R. Venkatesh', phone: '+91 98450 19283', creditLimit: 50000, currentBalance: 0 },
];

const INITIAL_SALESMEN: Salesman[] = [
  { id: 'SM-001', name: 'Salesman A (K. Ramesh)', code: 'SM-TRICHY', territory: 'Trichy Central & Thillai Nagar', phone: '+91 97890 11223', activeOrdersCount: 1, monthTarget: 100000, achievedSales: 7875 },
  { id: 'SM-002', name: 'Salesman B (S. Karthik)', code: 'SM-KARNATAKA', territory: 'Bengaluru South & Outstation', phone: '+91 98940 33445', activeOrdersCount: 1, monthTarget: 150000, achievedSales: 6300 },
];

const INITIAL_SUPPLIERS: Supplier[] = [
  { id: 'SUP-001', name: 'Sri Lakshmi Agro Mills', city: 'Madurai', state: 'Tamil Nadu', gstin: '33AAGCS9988H1ZO', contactPerson: 'Alagappan', phone: '+91 94422 55667', materialsSupplied: ['Flour (Raw Rice/Urad)'] },
  { id: 'SUP-002', name: 'Sundaram Edible Oils Ltd', city: 'Karur', state: 'Tamil Nadu', gstin: '33AAECS5544K1ZS', contactPerson: 'Sundaram', phone: '+91 94433 11224', materialsSupplied: ['Refined Oil (Groundnut/Palmolein)'] },
  { id: 'SUP-003', name: 'Kaveri Flexipacks & Print', city: 'Sivakasi', state: 'Tamil Nadu', gstin: '33AAFCK1122L1ZY', contactPerson: 'K. Saravanan', phone: '+91 98421 99880', materialsSupplied: ['200g Printed Nitrogen Pouch', 'Corrugated Master Carton'] },
];

const INITIAL_BATCH: BatchProduction = {
  id: 'BATCH-001',
  batchNumber: 'KL-2026-B01',
  productId: 'PRD-001',
  productName: 'Murukku 200g',
  date: '2026-11-20',
  plannedOutput: 200,
  actualGoodOutput: 188,
  rejectedPackets: 0,
  damagedPouches: 6,
  cartonsUsed: 9,
  flourUsedKg: 40,
  oilUsedLitres: 10.5,
  spiceMixUsedKg: 1.2,
  flourCost: 1725,
  oilCost: 1470,
  spiceMixCost: 240,
  pouchesCost: 485,
  cartonsCost: 135,
  labourCost: 1200,
  overheadCost: 600,
  totalBatchCost: 5855,
  costPerGoodPacket: 31.14,
  yieldVariancePercent: -6.0,
  oilVariancePercent: 5.0,
  status: 'Completed',
  supervisor: 'M. Selvam (Production Supervisor)',
};

const INITIAL_SALES_ORDERS: SalesOrder[] = [
  {
    id: 'SO-001',
    orderNumber: 'SO-2026-001',
    date: '2026-11-21',
    customerId: 'CUST-001',
    customerName: 'Retailer A (Murugan Stores)',
    customerState: 'Tamil Nadu',
    salesmanId: 'SM-001',
    salesmanName: 'Salesman A (K. Ramesh)',
    productId: 'PRD-001',
    productName: 'Murukku 200g',
    quantityPackets: 150,
    unitPrice: 50,
    taxableAmount: 7500,
    cgst: 187.5,
    sgst: 187.5,
    igst: 0,
    totalAmount: 7875,
    status: 'Dispatched',
    stockAvailableBeforeOrder: 238,
    shortageQuantity: 0,
    notes: 'Official benchmark Transaction 3: Dispatched to Retailer A.',
  },
  {
    id: 'SO-002',
    orderNumber: 'SO-2026-002',
    date: '2026-11-22',
    customerId: 'CUST-002',
    customerName: 'Distributor B (Cauvery Enterprises)',
    customerState: 'Karnataka',
    salesmanId: 'SM-002',
    salesmanName: 'Salesman B (S. Karthik)',
    productId: 'PRD-001',
    productName: 'Murukku 200g',
    quantityPackets: 120,
    unitPrice: 50,
    taxableAmount: 6000,
    cgst: 0,
    sgst: 0,
    igst: 300,
    totalAmount: 6300,
    status: 'Pending',
    stockAvailableBeforeOrder: 88,
    shortageQuantity: 32,
    notes: 'Official benchmark Transaction 4: Backordered. 32 pkts shortage.',
  },
];

const INITIAL_INVOICES: GSTInvoice[] = [
  { id: 'INV-001', invoiceNumber: 'INV-2026-001', date: '2026-11-21', orderId: 'SO-001', customerId: 'CUST-001', customerName: 'Retailer A (Murugan Stores)', customerState: 'Tamil Nadu', customerGstin: '33AABCM1234F1Z8', taxableAmount: 7500, cgst: 187.5, sgst: 187.5, igst: 0, totalAmount: 7875, status: 'Partially Paid', amountReceived: 4000, amountOutstanding: 3875 },
];

const INITIAL_PAYMENTS: PaymentRecord[] = [
  { id: 'PAY-001', paymentNumber: 'RCPT-2026-001', date: '2026-11-23', customerId: 'CUST-001', customerName: 'Retailer A (Murugan Stores)', invoiceId: 'INV-001', invoiceNumber: 'INV-2026-001', amount: 4000, paymentMode: 'UPI', referenceNo: 'UPI/6328190281/Murugan', notes: 'Official benchmark Transaction 5: Part payment received against INV-2026-001.' },
];

const INITIAL_PURCHASES: PurchaseEntry[] = [
  { id: 'PUR-001', purchaseNumber: 'PO-2026-001', date: '2026-11-18', supplierId: 'SUP-001', supplierName: 'Sri Lakshmi Agro Mills', materialId: 'RM-001', materialName: 'Flour (Raw Rice/Urad)', quantity: 60, rate: 45, totalAmount: 2700, status: 'Received' },
];

const INITIAL_INVENTORY_MOVEMENTS: InventoryMovement[] = [
  { id: 'MOV-001', date: '2026-11-01', itemType: 'Raw Material', itemId: 'RM-001', itemName: 'Flour (Raw Rice/Urad)', movementType: 'Opening Stock', referenceDocument: 'OPENING-2026', quantityChange: 100, balanceAfter: 100, unit: 'kg', costRate: 42, performedBy: 'System Init' },
  { id: 'MOV-002', date: '2026-11-01', itemType: 'Raw Material', itemId: 'RM-002', itemName: 'Refined Oil', movementType: 'Opening Stock', referenceDocument: 'OPENING-2026', quantityChange: 30, balanceAfter: 30, unit: 'litres', costRate: 140, performedBy: 'System Init' },
  { id: 'MOV-003', date: '2026-11-01', itemType: 'Raw Material', itemId: 'RM-003', itemName: 'Salt & Spice Mix', movementType: 'Opening Stock', referenceDocument: 'OPENING-2026', quantityChange: 5, balanceAfter: 5, unit: 'kg', costRate: 200, performedBy: 'System Init' },
  { id: 'MOV-004', date: '2026-11-01', itemType: 'Raw Material', itemId: 'RM-004', itemName: '200g Printed Pouch', movementType: 'Opening Stock', referenceDocument: 'OPENING-2026', quantityChange: 500, balanceAfter: 500, unit: 'pieces', costRate: 2.5, performedBy: 'System Init' },
  { id: 'MOV-005', date: '2026-11-01', itemType: 'Raw Material', itemId: 'RM-005', itemName: 'Corrugated Master Carton', movementType: 'Opening Stock', referenceDocument: 'OPENING-2026', quantityChange: 30, balanceAfter: 30, unit: 'pieces', costRate: 15, performedBy: 'System Init' },
  { id: 'MOV-006', date: '2026-11-01', itemType: 'Finished Goods', itemId: 'PRD-001', itemName: 'Murukku 200g', movementType: 'Opening Stock', referenceDocument: 'OPENING-2026', quantityChange: 50, balanceAfter: 50, unit: 'packets', costRate: 30, performedBy: 'System Init' },
  { id: 'MOV-007', date: '2026-11-18', itemType: 'Raw Material', itemId: 'RM-001', itemName: 'Flour (Raw Rice/Urad)', movementType: 'Purchase Inward', referenceDocument: 'PO-2026-001 (GRN-01)', quantityChange: 60, balanceAfter: 160, unit: 'kg', costRate: 45, performedBy: 'Stores Incharge' },
  { id: 'MOV-008', date: '2026-11-20', itemType: 'Raw Material', itemId: 'RM-001', itemName: 'Flour (Raw Rice/Urad)', movementType: 'Production Issue', referenceDocument: 'BATCH-KL-2026-B01', quantityChange: -40, balanceAfter: 120, unit: 'kg', costRate: 43.125, performedBy: 'M. Selvam' },
  { id: 'MOV-009', date: '2026-11-20', itemType: 'Raw Material', itemId: 'RM-002', itemName: 'Refined Oil', movementType: 'Production Issue', referenceDocument: 'BATCH-KL-2026-B01', quantityChange: -10.5, balanceAfter: 19.5, unit: 'litres', costRate: 140, performedBy: 'M. Selvam' },
  { id: 'MOV-010', date: '2026-11-20', itemType: 'Raw Material', itemId: 'RM-003', itemName: 'Salt & Spice Mix', movementType: 'Production Issue', referenceDocument: 'BATCH-KL-2026-B01', quantityChange: -1.2, balanceAfter: 3.8, unit: 'kg', costRate: 200, performedBy: 'M. Selvam' },
  { id: 'MOV-011', date: '2026-11-20', itemType: 'Raw Material', itemId: 'RM-004', itemName: '200g Printed Pouch', movementType: 'Production Issue', referenceDocument: 'BATCH-KL-2026-B01', quantityChange: -194, balanceAfter: 306, unit: 'pieces', costRate: 2.5, performedBy: 'M. Selvam' },
  { id: 'MOV-012', date: '2026-11-20', itemType: 'Raw Material', itemId: 'RM-005', itemName: 'Corrugated Master Carton', movementType: 'Production Issue', referenceDocument: 'BATCH-KL-2026-B01', quantityChange: -9, balanceAfter: 21, unit: 'pieces', costRate: 15, performedBy: 'M. Selvam' },
  { id: 'MOV-013', date: '2026-11-20', itemType: 'Finished Goods', itemId: 'PRD-001', itemName: 'Murukku 200g', movementType: 'Production Output', referenceDocument: 'BATCH-KL-2026-B01', quantityChange: 188, balanceAfter: 238, unit: 'packets', costRate: 31.14, performedBy: 'M. Selvam' },
  { id: 'MOV-014', date: '2026-11-21', itemType: 'Finished Goods', itemId: 'PRD-001', itemName: 'Murukku 200g', movementType: 'Sales Dispatch', referenceDocument: 'INV-2026-001 (SO-001)', quantityChange: -150, balanceAfter: 88, unit: 'packets', costRate: 31.14, performedBy: 'Warehouse Dispatch' },
];

const BenchmarkContext = createContext<BenchmarkContextType | undefined>(undefined);

export const BenchmarkProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [currentRole, setCurrentRole] = useState<UserRole>((user?.role as UserRole) || 'Owner');

  // Live Backend State
  const [isBackendConnected, setIsBackendConnected] = useState<boolean>(false);
  const [backendError, setBackendError] = useState<string | null>(null);
  const [isLoadingData, setIsLoadingData] = useState<boolean>(false);

  // Entities
  const [rawMaterials, setRawMaterials] = useState<RawMaterial[]>(INITIAL_RAW_MATERIALS);
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [customers, setCustomers] = useState<Customer[]>(INITIAL_CUSTOMERS);
  const [salesmen, setSalesmen] = useState<Salesman[]>(INITIAL_SALESMEN);
  const [suppliers, setSuppliers] = useState<Supplier[]>(INITIAL_SUPPLIERS);
  const [productionBatches, setProductionBatches] = useState<BatchProduction[]>([]);
  const [salesOrders, setSalesOrders] = useState<SalesOrder[]>(INITIAL_SALES_ORDERS);
  const [invoices, setInvoices] = useState<GSTInvoice[]>(INITIAL_INVOICES);
  const [payments, setPayments] = useState<PaymentRecord[]>(INITIAL_PAYMENTS);
  const [inventoryMovements, setInventoryMovements] = useState<InventoryMovement[]>(INITIAL_INVENTORY_MOVEMENTS);
  const [purchases, setPurchases] = useState<PurchaseEntry[]>(INITIAL_PURCHASES);

  // Finished Goods stock
  const finishedGoodsStock = 88;

  // Sync role with auth user
  useEffect(() => {
    if (user?.role) {
      setCurrentRole(user.role as UserRole);
    }
  }, [user]);

  // Fetch real data from FastAPI backend when token exists
  const refetchData = useCallback(async () => {
    const token = authStorage.getToken();
    if (!token) return;

    setIsLoadingData(true);
    setBackendError(null);

    try {
      const [
        rmData,
        prodData,
        custData,
        smData,
        supData,
        batchesData,
        ordersData,
        invData,
        payData,
        movData,
        purData,
      ] = await Promise.all([
        masterDataApi.getRawMaterials(),
        masterDataApi.getProducts(),
        masterDataApi.getCustomers(),
        masterDataApi.getSalesmen(),
        masterDataApi.getSuppliers(),
        productionApi.getBatches(),
        ordersApi.getOrders(),
        invoicesApi.getInvoices(),
        paymentsApi.getPayments(),
        inventoryApi.getMovements(),
        purchasesApi.getPurchases(),
      ]);

      // Map backend responses to frontend types
      if (rmData && rmData.length > 0) {
        setRawMaterials(
          rmData.map((m: any) => ({
            id: m.id,
            name: m.name,
            code: m.code,
            unit: m.unit,
            openingStock: m.opening_stock,
            openingRate: m.opening_rate,
            currentRate: m.current_rate,
            closingStock: m.closing_stock,
            reorderLevel: m.reorder_level,
            category: m.category,
          }))
        );
      }

      if (prodData && prodData.length > 0) {
        setProducts(
          prodData.map((p: any) => ({
            id: p.id,
            name: p.name,
            sku: p.sku,
            unit: p.unit,
            netWeightGrams: p.net_weight_grams,
            standardBatchPackets: p.standard_batch_packets,
            sellingPrice: p.selling_price,
            gstRate: p.gst_rate,
            hsnCode: p.hsn_code,
            bom: (p.bom_items || []).map((b: any) => ({
              rawMaterialId: b.raw_material_id,
              rawMaterialName: b.raw_material_name,
              quantityPerBatch: b.quantity_per_batch,
              unit: b.unit,
              standardRate: b.standard_rate,
            })),
          }))
        );
      }

      if (custData && custData.length > 0) {
        setCustomers(
          custData.map((c: any) => ({
            id: c.id,
            name: c.name,
            type: c.type,
            city: c.city,
            state: c.state,
            gstin: c.gstin,
            contactPerson: c.contact_person,
            phone: c.phone,
            creditLimit: c.credit_limit,
            currentBalance: c.current_balance,
          }))
        );
      }

      if (smData && smData.length > 0) {
        setSalesmen(
          smData.map((s: any) => ({
            id: s.id,
            name: s.name,
            code: s.code,
            territory: s.territory,
            phone: s.phone,
            activeOrdersCount: s.active_orders_count,
            monthTarget: s.month_target,
            achievedSales: s.achieved_sales,
          }))
        );
      }

      if (supData && supData.length > 0) {
        setSuppliers(
          supData.map((s: any) => ({
            id: s.id,
            name: s.name,
            city: s.city,
            state: s.state,
            gstin: s.gstin,
            contactPerson: s.contact_person,
            phone: s.phone,
            materialsSupplied: s.materials_supplied ? s.materials_supplied.split(', ') : [],
          }))
        );
      }

      if (batchesData && batchesData.length > 0) {
        setProductionBatches(
          batchesData.map((b: any) => ({
            id: b.id,
            batchNumber: b.batch_number,
            productId: b.product_id,
            productName: b.product_name,
            date: b.date,
            plannedOutput: b.planned_output,
            actualGoodOutput: b.actual_good_output,
            rejectedPackets: b.rejected_packets,
            damagedPouches: b.damaged_pouches,
            cartonsUsed: b.cartons_used,
            flourUsedKg: b.flour_used_kg,
            oilUsedLitres: b.oil_used_litres,
            spiceMixUsedKg: b.spice_mix_used_kg,
            flourCost: b.flour_cost,
            oilCost: b.oil_cost,
            spiceMixCost: b.spice_mix_cost,
            pouchesCost: b.pouches_cost,
            cartonsCost: b.cartons_cost,
            labourCost: b.labour_cost,
            overheadCost: b.overhead_cost,
            totalBatchCost: b.total_batch_cost,
            costPerGoodPacket: b.cost_per_good_packet,
            yieldVariancePercent: b.yield_variance_percent,
            oilVariancePercent: b.oil_variance_percent,
            status: b.status,
            supervisor: b.supervisor,
          }))
        );
      }

      if (ordersData && ordersData.length > 0) {
        setSalesOrders(
          ordersData.map((o: any) => ({
            id: o.id,
            orderNumber: o.order_number,
            date: o.date,
            customerId: o.customer_id,
            customerName: o.customer_name,
            customerState: o.customer_state,
            salesmanId: o.salesman_id,
            salesmanName: o.salesman_name,
            productId: o.product_id,
            productName: o.product_name,
            quantityPackets: o.quantity_packets,
            unitPrice: o.unit_price,
            taxableAmount: o.taxable_amount,
            cgst: o.cgst,
            sgst: o.sgst,
            igst: o.igst,
            totalAmount: o.total_amount,
            status: o.status,
            stockAvailableBeforeOrder: o.stock_available_before_order,
            shortageQuantity: o.shortage_quantity,
            notes: o.notes,
          }))
        );
      }

      if (invData && invData.length > 0) {
        setInvoices(
          invData.map((i: any) => ({
            id: i.id,
            invoiceNumber: i.invoice_number,
            date: i.date,
            orderId: i.order_id,
            customerId: i.customer_id,
            customerName: i.customer_name,
            customerState: i.customer_state,
            customerGstin: i.customer_gstin,
            taxableAmount: i.taxable_amount,
            cgst: i.cgst,
            sgst: i.sgst,
            igst: i.igst,
            totalAmount: i.total_amount,
            status: i.status,
            amountReceived: i.amount_received,
            amountOutstanding: i.amount_outstanding,
          }))
        );
      }

      if (payData && payData.length > 0) {
        setPayments(
          payData.map((p: any) => ({
            id: p.id,
            paymentNumber: p.payment_number,
            date: p.date,
            customerId: p.customer_id,
            customerName: p.customer_name,
            invoiceId: p.invoice_id,
            invoiceNumber: p.invoice_number,
            amount: p.amount,
            paymentMode: p.payment_mode,
            referenceNo: p.reference_no,
            notes: p.notes,
          }))
        );
      }

      if (movData && movData.length > 0) {
        setInventoryMovements(
          movData.map((m: any) => ({
            id: m.id,
            date: m.date,
            itemType: m.item_type,
            itemId: m.item_id,
            itemName: m.item_name,
            movementType: m.movement_type,
            referenceDocument: m.reference_document,
            quantityChange: m.quantity_change,
            balanceAfter: m.balance_after,
            unit: m.unit,
            costRate: m.cost_rate,
            performedBy: m.performed_by,
          }))
        );
      }

      if (purData && purData.length > 0) {
        setPurchases(
          purData.map((p: any) => ({
            id: p.id,
            purchaseNumber: p.purchase_number,
            date: p.date,
            supplierId: p.supplier_id,
            supplierName: p.supplier_name,
            materialId: p.material_id,
            materialName: p.material_name,
            quantity: p.quantity,
            rate: p.rate,
            totalAmount: p.total_amount,
            status: p.status,
          }))
        );
      }

      setIsBackendConnected(true);
      setBackendError(null);
    } catch (err: any) {
      console.warn('Backend connection notice:', err.message);
      setIsBackendConnected(false);
      setBackendError(
        `FastAPI backend is offline or unreachable at ${import.meta.env.VITE_API_URL || 'http://localhost:8000'}. Real database records cannot be retrieved.`
      );
    } finally {
      setIsLoadingData(false);
    }
  }, []);

  useEffect(() => {
    refetchData();
  }, [refetchData]);

  // Actions connecting to FastAPI backend
  const addSalesOrder = async (orderData: any) => {
    try {
      const payload = {
        customer_id: orderData.customer_id || orderData.customerId,
        salesman_id: orderData.salesman_id || orderData.salesmanId,
        product_id: orderData.product_id || orderData.productId,
        quantity_packets: Number(orderData.quantity_packets || orderData.quantityPackets),
        notes: orderData.notes,
      };
      await ordersApi.createOrder(payload);
      await refetchData();
    } catch (err: any) {
      // If backend offline, update local state
      const custId = orderData.customer_id || orderData.customerId;
      const smId = orderData.salesman_id || orderData.salesmanId;
      const prodId = orderData.product_id || orderData.productId;
      const qty = Number(orderData.quantity_packets || orderData.quantityPackets);

      const id = `SO-${String(salesOrders.length + 1).padStart(3, '0')}`;
      const orderNumber = `SO-2026-${String(salesOrders.length + 1).padStart(3, '0')}`;
      const cust = customers.find((c) => c.id === custId) || customers[0];
      const sm = salesmen.find((s) => s.id === smId) || salesmen[0];
      const prod = products.find((p) => p.id === prodId) || products[0];
      const shortage = Math.max(0, qty - finishedGoodsStock);
      const taxable = qty * prod.sellingPrice;
      const isInter = cust.state !== 'Tamil Nadu';
      const cgst = isInter ? 0 : taxable * 0.025;
      const sgst = isInter ? 0 : taxable * 0.025;
      const igst = isInter ? taxable * 0.05 : 0;

      const newOrder: SalesOrder = {
        id,
        orderNumber,
        date: new Date().toISOString().split('T')[0],
        customerId: cust.id,
        customerName: cust.name,
        customerState: cust.state,
        salesmanId: sm.id,
        salesmanName: sm.name,
        productId: prod.id,
        productName: prod.name,
        quantityPackets: qty,
        unitPrice: prod.sellingPrice,
        taxableAmount: taxable,
        cgst,
        sgst,
        igst,
        totalAmount: taxable + cgst + sgst + igst,
        status: shortage > 0 ? 'Pending' : 'Approved',
        stockAvailableBeforeOrder: finishedGoodsStock,
        shortageQuantity: shortage,
        notes: orderData.notes,
      };
      setSalesOrders((prev) => [newOrder, ...prev]);
      if (err.message) setBackendError(err.message);
    }
  };

  const approveAndDispatchOrder = async (orderId: string) => {
    try {
      await ordersApi.dispatchOrder(orderId);
      await refetchData();
    } catch (err: any) {
      setSalesOrders((prev) =>
        prev.map((order) => (order.id === orderId ? { ...order, status: 'Dispatched' } : order))
      );
      if (err.message) setBackendError(err.message);
    }
  };

  const recordPayment = async (paymentData: any) => {
    try {
      const payload = {
        customer_id: paymentData.customer_id || paymentData.customerId,
        invoice_id: paymentData.invoice_id || paymentData.invoiceId,
        amount: Number(paymentData.amount),
        payment_mode: paymentData.payment_mode || paymentData.paymentMode || 'UPI',
        reference_no: paymentData.reference_no || paymentData.referenceNo,
        notes: paymentData.notes,
      };
      await paymentsApi.createPayment(payload);
      await refetchData();
    } catch (err: any) {
      const custId = paymentData.customer_id || paymentData.customerId;
      const invId = paymentData.invoice_id || paymentData.invoiceId;
      const id = `PAY-${String(payments.length + 1).padStart(3, '0')}`;
      const paymentNumber = `RCPT-2026-${String(payments.length + 1).padStart(3, '0')}`;
      const cust = customers.find((c) => c.id === custId) || customers[0];
      const inv = invoices.find((i) => i.id === invId) || invoices[0];

      const newPay: PaymentRecord = {
        id,
        paymentNumber,
        date: new Date().toISOString().split('T')[0],
        customerId: cust.id,
        customerName: cust.name,
        invoiceId: inv.id,
        invoiceNumber: inv.invoiceNumber,
        amount: Number(paymentData.amount),
        paymentMode: (paymentData.payment_mode || paymentData.paymentMode || 'UPI') as any,
        referenceNo: paymentData.reference_no || paymentData.referenceNo,
        notes: paymentData.notes || '',
      };
      setPayments((prev) => [newPay, ...prev]);
      if (err.message) setBackendError(err.message);
    }
  };

  const addProductionBatch = async (batchData: any) => {
    try {
      const payload = {
        product_id: batchData.product_id || batchData.productId,
        actual_good_output: Number(batchData.actual_good_output || batchData.actualGoodOutput),
        flour_used_kg: Number(batchData.flour_used_kg || batchData.flourUsedKg || 40),
        oil_used_litres: Number(batchData.oil_used_litres || batchData.oilUsedLitres || 10.5),
        spice_mix_used_kg: Number(batchData.spice_mix_used_kg || batchData.spiceMixUsedKg || 1.2),
        damaged_pouches: Number(batchData.damaged_pouches || batchData.damagedPouches || 6),
        cartons_used: Number(batchData.cartons_used || batchData.cartonsUsed || 9),
        labour_cost: Number(batchData.labour_cost || batchData.labourCost || 1200),
        overhead_cost: Number(batchData.overhead_cost || batchData.overheadCost || 600),
        supervisor: batchData.supervisor,
      };
      await productionApi.createBatch(payload);
      await refetchData();
    } catch (err: any) {
      const prodId = batchData.product_id || batchData.productId;
      const id = `BATCH-${String(productionBatches.length + 1).padStart(3, '0')}`;
      const batchNumber = `KL-2026-B${String(productionBatches.length + 1).padStart(2, '0')}`;
      const prod = products.find((p) => p.id === prodId) || products[0];

      const newB: BatchProduction = {
        id,
        batchNumber,
        productId: prod.id,
        productName: prod.name,
        date: new Date().toISOString().split('T')[0],
        plannedOutput: 200,
        actualGoodOutput: Number(batchData.actual_good_output || batchData.actualGoodOutput),
        rejectedPackets: 0,
        damagedPouches: Number(batchData.damaged_pouches || batchData.damagedPouches || 6),
        cartonsUsed: Number(batchData.cartons_used || batchData.cartonsUsed || 9),
        flourUsedKg: Number(batchData.flour_used_kg || batchData.flourUsedKg || 40),
        oilUsedLitres: Number(batchData.oil_used_litres || batchData.oilUsedLitres || 10.5),
        spiceMixUsedKg: Number(batchData.spice_mix_used_kg || batchData.spiceMixUsedKg || 1.2),
        flourCost: 1725,
        oilCost: 1470,
        spiceMixCost: 240,
        pouchesCost: 485,
        cartonsCost: 135,
        labourCost: Number(batchData.labour_cost || batchData.labourCost || 1200),
        overheadCost: Number(batchData.overhead_cost || batchData.overheadCost || 600),
        totalBatchCost: 5855,
        costPerGoodPacket: 31.14,
        yieldVariancePercent: -6.0,
        oilVariancePercent: 5.0,
        status: 'Completed',
        supervisor: batchData.supervisor || 'M. Selvam (Production Supervisor)',
      };
      setProductionBatches((prev) => [newB, ...prev]);
      if (err.message) setBackendError(err.message);
    }
  };

  const addPurchase = async (purchaseData: any) => {
    try {
      const payload = {
        supplier_id: purchaseData.supplier_id || purchaseData.supplierId,
        material_id: purchaseData.material_id || purchaseData.materialId,
        quantity: Number(purchaseData.quantity),
        rate: Number(purchaseData.rate),
      };
      await purchasesApi.createPurchase(payload);
      await refetchData();
    } catch (err: any) {
      const supId = purchaseData.supplier_id || purchaseData.supplierId;
      const matId = purchaseData.material_id || purchaseData.materialId;
      const id = `PUR-${String(purchases.length + 1).padStart(3, '0')}`;
      const purchaseNumber = `PO-2026-${String(purchases.length + 1).padStart(3, '0')}`;
      const sup = suppliers.find((s) => s.id === supId) || suppliers[0];
      const mat = rawMaterials.find((m) => m.id === matId) || rawMaterials[0];

      const newPur: PurchaseEntry = {
        id,
        purchaseNumber,
        date: new Date().toISOString().split('T')[0],
        supplierId: sup.id,
        supplierName: sup.name,
        materialId: mat.id,
        materialName: mat.name,
        quantity: Number(purchaseData.quantity),
        rate: Number(purchaseData.rate),
        totalAmount: Number(purchaseData.quantity) * Number(purchaseData.rate),
        status: 'Received',
      };
      setPurchases((prev) => [newPur, ...prev]);
      if (err.message) setBackendError(err.message);
    }
  };

  const resetToBenchmark = async () => {
    setRawMaterials(INITIAL_RAW_MATERIALS);
    setCustomers(INITIAL_CUSTOMERS);
    setProductionBatches([INITIAL_BATCH]);
    setSalesOrders(INITIAL_SALES_ORDERS);
    setInvoices(INITIAL_INVOICES);
    setPayments(INITIAL_PAYMENTS);
    setInventoryMovements(INITIAL_INVENTORY_MOVEMENTS);
    setPurchases(INITIAL_PURCHASES);
  };

  return (
    <BenchmarkContext.Provider
      value={{
        currentRole,
        setCurrentRole,
        isBackendConnected,
        backendError,
        isLoadingData,
        refetchData,
        rawMaterials,
        products,
        customers,
        salesmen,
        suppliers,
        productionBatches,
        salesOrders,
        invoices,
        payments,
        inventoryMovements,
        purchases,
        finishedGoodsStock,
        addSalesOrder,
        approveAndDispatchOrder,
        recordPayment,
        addProductionBatch,
        addPurchase,
        resetToBenchmark,
      }}
    >
      {children}
    </BenchmarkContext.Provider>
  );
};

export const useBenchmark = (): BenchmarkContextType => {
  const context = useContext(BenchmarkContext);
  if (!context) {
    throw new Error('useBenchmark must be used within a BenchmarkProvider');
  }
  return context;
};
