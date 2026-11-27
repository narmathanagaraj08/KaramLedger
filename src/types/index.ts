export type UserRole = 
  | 'Owner'
  | 'Admin'
  | 'Salesman'
  | 'Production Supervisor'
  | 'Accountant/Auditor';

export interface RawMaterial {
  id: string;
  name: string;
  code: string;
  unit: string;
  openingStock: number;
  openingRate: number;
  currentRate: number; // Weighted-average or current
  closingStock: number;
  reorderLevel: number;
  category: 'Ingredient' | 'Packaging';
}

export interface Product {
  id: string;
  name: string;
  sku: string;
  unit: string;
  netWeightGrams: number;
  standardBatchPackets: number;
  sellingPrice: number; // before GST
  gstRate: number; // 5%
  hsnCode: string;
  bom: BOMItem[];
}

export interface BOMItem {
  rawMaterialId: string;
  rawMaterialName: string;
  quantityPerBatch: number;
  unit: string;
  standardRate: number;
}

export interface BatchProduction {
  id: string;
  batchNumber: string;
  productId: string;
  productName: string;
  date: string;
  plannedOutput: number; // 200 pkts
  actualGoodOutput: number; // 188 pkts
  rejectedPackets: number;
  damagedPouches: number; // 6 pcs
  cartonsUsed: number; // 9 pcs
  
  // Material Consumed
  flourUsedKg: number; // 40
  oilUsedLitres: number; // 10.5 (planned: 10)
  spiceMixUsedKg: number; // 1.2
  
  // Costs
  flourCost: number; // 1725
  oilCost: number; // 1470
  spiceMixCost: number; // 240
  pouchesCost: number; // 485 (194 pcs @ 2.50)
  cartonsCost: number; // 135 (9 pcs @ 15)
  labourCost: number; // 1200
  overheadCost: number; // 600 (Gas & power)
  totalBatchCost: number; // 5855
  costPerGoodPacket: number; // 31.14

  // Variances
  yieldVariancePercent: number; // -6.0%
  oilVariancePercent: number; // +5.0%
  status: 'Completed' | 'In Progress' | 'Planned';
  supervisor: string;
}

export interface Customer {
  id: string;
  name: string;
  type: 'Retailer' | 'Distributor';
  city: string;
  state: string; // 'Tamil Nadu' | 'Karnataka'
  gstin: string;
  contactPerson: string;
  phone: string;
  creditLimit: number;
  currentBalance: number;
}

export interface Salesman {
  id: string;
  name: string;
  code: string;
  territory: string;
  phone: string;
  activeOrdersCount: number;
  monthTarget: number;
  achievedSales: number;
}

export type OrderStatus = 'Pending' | 'Approved' | 'Rejected' | 'Invoiced' | 'Dispatched';

export interface SalesOrder {
  id: string;
  orderNumber: string;
  date: string;
  customerId: string;
  customerName: string;
  customerState: string;
  salesmanId: string;
  salesmanName: string;
  productId: string;
  productName: string;
  quantityPackets: number;
  unitPrice: number; // 50
  taxableAmount: number;
  cgst: number;
  sgst: number;
  igst: number;
  totalAmount: number;
  status: OrderStatus;
  stockAvailableBeforeOrder: number;
  shortageQuantity: number;
  notes?: string;
}

export interface GSTInvoice {
  id: string;
  invoiceNumber: string;
  date: string;
  orderId: string;
  customerId: string;
  customerName: string;
  customerState: string;
  customerGstin: string;
  taxableAmount: number;
  cgst: number;
  sgst: number;
  igst: number;
  totalAmount: number;
  status: 'Paid' | 'Partially Paid' | 'Unpaid' | 'Cancelled' | 'Credit Note Issued';
  amountReceived: number;
  amountOutstanding: number;
  credited_amount?: number;
  credit_notes_count?: number;
}

export interface CreditNote {
  id: string;
  credit_note_number: string;
  date: string;
  invoice_id: string;
  invoice_number: string;
  customer_id: string;
  customer_name: string;
  customer_state: string;
  customer_gstin: string;
  taxable_amount: number;
  cgst: number;
  sgst: number;
  igst: number;
  total_amount: number;
  reason: string;
  issued_by: string;
  created_at?: string;
}

export interface CreditNoteCreate {
  invoice_id: string;
  taxable_amount: number;
  reason: string;
  date?: string;
}

export interface PaymentRecord {
  id: string;
  paymentNumber: string;
  date: string;
  customerId: string;
  customerName: string;
  invoiceId: string;
  invoiceNumber: string;
  amount: number;
  paymentMode: 'NEFT/RTGS' | 'UPI' | 'Cheque' | 'Cash';
  referenceNo: string;
  notes: string;
}

export interface InventoryMovement {
  id: string;
  date: string;
  itemType: 'Raw Material' | 'Finished Goods';
  itemId: string;
  itemName: string;
  movementType: 'Opening Stock' | 'Purchase Inward' | 'Production Issue' | 'Production Output' | 'Sales Dispatch' | 'Waste Write-off';
  referenceDocument: string;
  quantityChange: number; // + for inward, - for outward
  balanceAfter: number;
  unit: string;
  costRate: number;
  performedBy: string;
}

export interface PurchaseEntry {
  id: string;
  purchaseNumber: string;
  date: string;
  supplierId: string;
  supplierName: string;
  materialId: string;
  materialName: string;
  quantity: number;
  rate: number;
  totalAmount: number;
  status: 'Received' | 'Ordered';
}

export interface Supplier {
  id: string;
  name: string;
  city: string;
  state: string;
  gstin: string;
  contactPerson: string;
  phone: string;
  materialsSupplied: string[];
}

// Module 16: Smart Production Planner
export interface MaterialRequirement {
  material_id: string;
  material_name: string;
  material_code: string;
  unit: string;
  quantity_per_batch: number;
  required_quantity: number;
  theoretical_quantity?: number;
  available_stock: number;
  shortage_quantity: number;
  is_sufficient: boolean;
  estimated_cost: number;
  is_whole_unit?: boolean;
  pack_capacity?: number;
}

export interface OrderDemandItem {
  order_id: string;
  order_number: string;
  date: string;
  customer_id: string;
  customer_name: string;
  quantity_packets: number;
  status: string;
  notes?: string;
}

export interface ProductionPlan {
  product_id: string;
  product_name: string;
  product_sku: string;
  standard_batch_size: number;
  total_outstanding_demand: number;
  available_finished_goods: number;
  net_production_required: number;
  is_stock_sufficient: boolean;
  feasibility_status: 'Production can proceed' | 'Production can proceed partially' | 'Production blocked due to material shortage' | 'Finished goods already sufficient';
  feasibility_summary: string;
  recommended_quantity: number;
  recommended_full_batches?: number;
  full_batch_output?: number;
  surplus_buffer_packets?: number;
  supports_partial_batch?: boolean;
  batch_explanation: string;
  max_producible_packets: number;
  demanding_orders: OrderDemandItem[];
  material_requirements: MaterialRequirement[];
  total_estimated_material_cost: number;
}

// Module 17: Batch Traceability & Raw Material Genealogy
export interface RawMaterialLot {
  id: string;
  lot_number: string;
  material_id: string;
  material_name: string;
  supplier_id?: string;
  supplier_name?: string;
  purchase_id?: string;
  purchase_number?: string;
  receipt_date: string;
  received_quantity: number;
  available_quantity: number;
  unit: string;
  unit_cost: number;
  mfg_date?: string;
  expiry_date?: string;
  status: string;
  is_legacy: boolean;
}

export interface BatchMaterialConsumption {
  id: string;
  batch_id: string;
  batch_number: string;
  lot_id?: string;
  lot_number: string;
  material_id: string;
  material_name: string;
  quantity_consumed: number;
  unit: string;
  unit_cost: number;
  total_cost: number;
  inventory_movement_id?: string;
  allocation_date: string;
  allocation_method: string;
  override_reason?: string;
  allocated_by: string;
  is_legacy: boolean;
  supplier_name?: string;
}

export interface ProductionBatchOutput {
  id: string;
  batch_id: string;
  batch_number: string;
  product_id: string;
  product_name: string;
  production_date: string;
  good_quantity: number;
  available_quantity: number;
  unit: string;
  cost_per_packet: number;
  inventory_movement_id?: string;
}

export interface DispatchBatchAllocation {
  id: string;
  order_id: string;
  order_number: string;
  invoice_id?: string;
  invoice_number?: string;
  batch_id?: string;
  batch_number: string;
  customer_id: string;
  customer_name: string;
  dispatched_quantity: number;
  dispatch_date: string;
  inventory_movement_id?: string;
  performed_by: string;
  is_legacy: boolean;
}

export interface BatchTraceabilityReport {
  batch_number: string;
  product_id: string;
  product_name: string;
  production_date: string;
  good_quantity: number;
  available_quantity: number;
  cost_per_packet: number;
  total_batch_cost: number;
  supervisor: string;
  status: string;
  material_consumptions: BatchMaterialConsumption[];
  dispatch_allocations: DispatchBatchAllocation[];
  is_legacy: boolean;
  legacy_notice?: string;
  traceability_status: string;
}

export interface TraceabilityTimelineStep {
  step: number;
  stage: string;
  title: string;
  reference: string;
  entity: string;
  date: string;
  badge: string;
}

export interface ForwardTraceability {
  lot: RawMaterialLot;
  consumed_in_batches: BatchMaterialConsumption[];
  downstream_dispatches: DispatchBatchAllocation[];
  total_consumed_quantity: number;
  remaining_lot_stock: number;
  traceability_flow: TraceabilityTimelineStep[];
}

export interface BackwardTraceability {
  order_id: string;
  order_number: string;
  customer_name: string;
  order_date: string;
  quantity_packets: number;
  dispatches: DispatchBatchAllocation[];
  source_batches: ProductionBatchOutput[];
  material_genealogy: BatchMaterialConsumption[];
  traceability_flow: TraceabilityTimelineStep[];
}

// Module 18: Rupee Loss Waterfall & Production Loss Intelligence
export interface MaterialVarianceItem {
  material_name: string;
  material_code: string;
  unit: string;
  planned_quantity: number;
  actual_quantity: number;
  quantity_difference: number;
  planned_rate: number;
  actual_rate: number;
  planned_cost: number;
  actual_cost: number;
  quantity_variance: number;
  rate_variance: number;
  total_variance: number;
  classification: string;
  driver_type: string;
}

export interface WaterfallStep {
  step: number;
  label: string;
  category: string;
  amount: number;
  impact: number;
  cumulative: number;
  bar_type: 'total' | 'positive_cost' | 'negative_cost' | 'neutral';
  description: string;
}

export interface LossClassification {
  category: string;
  metric: string;
  monetary_impact: string;
  source_record: string;
  status: string;
}

export interface LossRecommendation {
  title: string;
  area: string;
  description: string;
  potential_savings: string;
}

export interface BatchLossIntelligence {
  batch_number: string;
  product_name: string;
  product_sku: string;
  date: string;
  supervisor: string;
  planned_batch_cost: number;
  actual_batch_cost: number;
  total_cost_variance: number;
  planned_output_packets: number;
  actual_good_output_packets: number;
  planned_cost_per_packet: number;
  actual_cost_per_packet: number;
  cost_variance_per_packet: number;
  direct_cost_impact_per_packet: number;
  yield_dilution_impact_per_packet: number;
  yield_percentage: number;
  yield_variance_percent: number;
  shortfall_packets: number;
  damaged_pouches: number;
  damaged_pouches_note?: string;
  dry_ingredient_input_kg?: number;
  good_finished_output_kg?: number;
  mass_differential_kg?: number;
  mass_balance_note?: string;
  potential_gross_sales_value?: number;
  gross_opportunity_loss: number;
  illustrative_margin_estimate?: number;
  contribution_margin_loss: number;
  is_waterfall_reconciled: boolean;
  materials_analysis: MaterialVarianceItem[];
  waterfall_steps: WaterfallStep[];
  classifications: LossClassification[];
  management_insights: {
    highest_cost_driver: string;
    highest_rate_driver: string;
    yield_performance: string;
    unit_cost_inflation: string;
    dilution_burden: string;
    recommendations: LossRecommendation[];
  };
}

export interface HistoricalLossTrend {
  batch_number: string;
  product_name: string;
  date: string;
  actual_good_output: number;
  planned_output: number;
  yield_percentage: number;
  yield_variance_percent: number;
  total_batch_cost: number;
  cost_per_good_packet: number;
  cost_variance: number;
  supervisor: string;
}

// ----------------- Module 19: Predictive Inventory & Reorder Intelligence Types ----------------- //

export interface PredictiveInventorySummary {
  total_materials_tracked: number;
  items_below_reorder_point: number;
  critical_stockout_count: number;
  total_inventory_valuation: number;
  total_suggested_reorder_cost: number;
  active_alerts_count: number;
  is_benchmark_limited: boolean;
  data_quality_notice: string;
}

export interface MaterialInventoryIntelligence {
  material_id: string;
  material_name: string;
  material_code: string;
  unit: string;
  category: string;
  current_stock: number;
  unit_rate: number;
  inventory_valuation: number;
  // Consumption Analysis
  total_consumed_qty: number;
  consumption_movement_count: number;
  elapsed_calendar_days: number;
  avg_daily_consumption: number;
  weekly_consumption: number;
  monthly_consumption: number;
  consumption_source: string;
  // Supplier & Lead Time
  supplier_id: string;
  supplier_name: string;
  lead_time_days: number;
  lead_time_source: string;
  // Safety Stock & Reorder Point
  safety_stock: number;
  safety_stock_source: string;
  lead_time_demand: number;
  reorder_point: number;
  reorder_point_formula: string;
  // Stockout Forecast
  days_of_supply: number | null;
  expected_shortage_date: string;
  reorder_due_date: string;
  is_below_reorder_point: boolean;
  is_critical_stockout_risk: boolean;
  // Recommendations
  recommendation_status: 'Reorder Action Required' | 'Monitor Closely' | 'Adequate Stock';
  suggested_order_qty: number;
  estimated_purchase_cost: number;
  standard_pack_size: number;
  // Data Quality
  reliability_status: string;
  reliability_warning: string | null;
}

export interface StockAlert {
  id: string;
  alert_type: 'stockout-risk' | 'reorder-due' | 'low-stock';
  severity: 'Critical' | 'Warning' | 'Notice';
  material_id: string;
  material_name: string;
  material_code: string;
  current_stock: number;
  unit: string;
  days_of_supply: number | null;
  lead_time_days: number;
  reorder_point: number;
  title: string;
  message: string;
  action_required: string;
  created_at: string;
}

export interface ReorderSimulationRequest {
  material_id: string;
  custom_safety_stock?: number;
  custom_lead_time_days?: number;
  custom_daily_consumption?: number;
}

// ----------------- Module 20: Financial Intelligence & Profitability Types ----------------- //

export interface FinancialDashboardSummary {
  gross_taxable_sales: number;
  total_invoiced_amount: number;
  total_credit_notes_taxable?: number;
  total_credit_notes_amount?: number;
  credit_notes_cgst?: number;
  credit_notes_sgst?: number;
  credit_notes_igst?: number;
  net_taxable_sales?: number;
  net_invoiced_amount?: number;
  net_gst_liability?: number;
  credit_notes_count?: number;
  cgst_collected: number;
  sgst_collected: number;
  igst_collected: number;
  total_gst_liability: number;
  cash_collected: number;
  outstanding_receivables: number;
  collection_rate_pct: number;
  total_production_cost: number;
  total_good_packets_produced: number;
  cost_per_good_packet: number;
  dispatched_packets_count: number;
  cost_of_goods_dispatched: number;
  gross_contribution: number;
  contribution_margin_pct: number;
  costing_method: string;
  operating_expense_notice: string;
  credit_note_demonstrator_notice?: string;
  refund_limitation_notice?: string;
  gst_exclusion_verified: boolean;
  no_duplicate_counting: boolean;
}

export interface ProductProfitability {
  product_id: string;
  product_name: string;
  sku: string;
  hsn_code: string;
  gst_rate_pct: number;
  selling_price_per_packet: number;
  good_quantity_produced: number;
  quantity_dispatched: number;
  quantity_in_stock: number;
  actual_production_cost: number;
  cost_per_good_packet: number;
  unit_gross_contribution: number;
  net_taxable_sales_value: number;
  cost_of_dispatched_units: number;
  gross_contribution: number;
  contribution_percentage: number;
  profitability_status: string;
}

export interface BatchProfitability {
  batch_number: string;
  product_name: string;
  production_date: string;
  supervisor: string;
  planned_output: number;
  good_quantity_produced: number;
  quantity_dispatched: number;
  undispatched_quantity: number;
  inventory_valuation: number;
  actual_production_cost: number;
  cost_per_good_packet: number;
  selling_price_per_packet: number;
  net_taxable_sales_value: number;
  cost_of_dispatched_units: number;
  gross_contribution: number;
  contribution_percentage: number;
  realized_status: string;
  status_note: string;
}

export interface CustomerProfitability {
  customer_id: string;
  customer_name: string;
  customer_type: string;
  city: string;
  state: string;
  gstin: string;
  credit_limit: number;
  invoices_count: number;
  taxable_sales: number;
  cgst_amount: number;
  sgst_amount: number;
  igst_amount: number;
  total_gst_amount: number;
  total_invoiced_amount: number;
  payments_received: number;
  outstanding_balance: number;
  payment_status: string;
  dispatched_units: number;
  traceable_production_cost: number;
  gross_contribution: number;
  contribution_percentage: number;
  cost_allocation_status: string;
}

export interface MonthlyFinancialTrend {
  month: string;
  invoices_count: number;
  taxable_sales: number;
  cgst: number;
  sgst: number;
  igst: number;
  total_gst: number;
  total_invoiced: number;
  cash_collected: number;
  outstanding_balance: number;
  cost_of_goods_sold: number;
  gross_contribution: number;
}

export interface GSTComplianceSummary {
  total_taxable_turnover: number;
  intra_state_turnover: number;
  inter_state_turnover: number;
  cgst_liability: number;
  sgst_liability: number;
  igst_liability: number;
  total_gst_liability: number;
  applicable_rate_schedule: string;
}





