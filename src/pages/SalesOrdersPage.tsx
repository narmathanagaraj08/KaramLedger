import React, { useState } from 'react';
import {
  Search,
  Filter,
  Plus,
  Eye,
  CheckCircle,
  Truck,
  AlertTriangle,
  FileText,
  User,
  ShoppingBag,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react';
import { useBenchmark } from '../context/BenchmarkContext';
import { SalesOrder, OrderStatus } from '../types';
import { formatINR, formatNumber } from '../utils/formatters';
import { PageHeader } from '../components/common/PageHeader';
import { Badge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';

export const SalesOrdersPage: React.FC = () => {
  const {
    salesOrders,
    customers,
    salesmen,
    products,
    finishedGoodsStock,
    addSalesOrder,
    approveAndDispatchOrder,
    currentRole,
  } = useBenchmark();

  // Search and filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [salesmanFilter, setSalesmanFilter] = useState<string>('All');

  // Selected Order for Detail Modal
  const [selectedOrder, setSelectedOrder] = useState<SalesOrder | null>(null);

  // New Order Modal State
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newCustomerId, setNewCustomerId] = useState(customers[0]?.id || '');
  const [newSalesmanId, setNewSalesmanId] = useState(salesmen[0]?.id || '');
  const [newQuantity, setNewQuantity] = useState<number>(50);

  // Filtered orders
  const filteredOrders = salesOrders.filter((order) => {
    const matchesSearch =
      order.orderNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.salesmanName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'All' || order.status === statusFilter;
    const matchesSalesman = salesmanFilter === 'All' || order.salesmanId === salesmanFilter;
    return matchesSearch && matchesStatus && matchesSalesman;
  });

  // Calculate new order pricing preview
  const selectedCustomer = customers.find((c) => c.id === newCustomerId) || customers[0];
  const selectedProduct = products[0]; // Murukku 200g
  const unitPrice = selectedProduct?.sellingPrice || 50;
  const taxableSubtotal = newQuantity * unitPrice;
  const isInterState = selectedCustomer?.state !== 'Tamil Nadu';
  const cgst = isInterState ? 0 : taxableSubtotal * 0.025;
  const sgst = isInterState ? 0 : taxableSubtotal * 0.025;
  const igst = isInterState ? taxableSubtotal * 0.05 : 0;
  const totalAmount = taxableSubtotal + cgst + sgst + igst;
  const willHaveShortage = newQuantity > finishedGoodsStock;
  const shortagePkts = willHaveShortage ? newQuantity - finishedGoodsStock : 0;

  const handleCreateOrder = (e: React.FormEvent) => {
    e.preventDefault();
    const salesman = salesmen.find((s) => s.id === newSalesmanId) || salesmen[0];

    addSalesOrder({
      date: new Date().toISOString().split('T')[0],
      customerId: selectedCustomer.id,
      customerName: selectedCustomer.name,
      customerState: selectedCustomer.state,
      salesmanId: salesman.id,
      salesmanName: salesman.name,
      productId: selectedProduct.id,
      productName: selectedProduct.name,
      quantityPackets: Number(newQuantity),
      unitPrice,
      taxableAmount: taxableSubtotal,
      cgst,
      sgst,
      igst,
      totalAmount,
      status: willHaveShortage ? 'Pending' : 'Approved',
      notes: willHaveShortage
        ? `Insufficient stock (${finishedGoodsStock} available). Shortage of ${shortagePkts} pkts.`
        : 'Stock reserved. Ready for invoicing.',
    });

    setIsCreateOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title="Sales Order Management"
        subtitle="Manage customer orders from salesmen, verify finished stock availability, and trigger GST dispatches."
        action={
          <button
            onClick={() => setIsCreateOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-sm transition-all"
          >
            <Plus className="w-4 h-4" />
            Book Sales Order
          </button>
        }
      />

      {/* Finished Goods Stock Notice */}
      <div className="bg-slate-900 text-white rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs border border-slate-800 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-500/20 text-blue-400 rounded-lg">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <div>
            <span className="text-slate-400 block text-[11px] uppercase tracking-wider font-semibold">
              Live Finished Goods Warehouse Inventory
            </span>
            <div className="flex items-center gap-2 mt-0.5">
              <strong className="text-white text-base font-bold">
                {finishedGoodsStock} packets
              </strong>
              <span className="text-slate-300">
                (Murukku 200g @ ₹50/pkt before 5% GST)
              </span>
            </div>
          </div>
        </div>

        <div className="text-slate-300 bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-700 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>Post Retailer A Dispatch (150 pkts) Balance</span>
        </div>
      </div>

      {/* Filters & Search Toolbar */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by Order #, Customer, or Salesman..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
          />
        </div>

        {/* Filter Dropdowns */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <Filter className="w-3.5 h-3.5" />
            <span>Filters:</span>
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          >
            <option value="All">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Approved">Approved</option>
            <option value="Invoiced">Invoiced</option>
            <option value="Dispatched">Dispatched</option>
          </select>

          <select
            value={salesmanFilter}
            onChange={(e) => setSalesmanFilter(e.target.value)}
            className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          >
            <option value="All">All Salesmen</option>
            {salesmen.map((sm) => (
              <option key={sm.id} value={sm.id}>
                {sm.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 text-slate-500 uppercase font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Order ID & Date</th>
                <th className="py-3 px-3">Salesman</th>
                <th className="py-3 px-3">Customer & State</th>
                <th className="py-3 px-3">Product</th>
                <th className="py-3 px-3 text-right">Quantity</th>
                <th className="py-3 px-3 text-right">Taxable</th>
                <th className="py-3 px-3 text-right">GST (5%)</th>
                <th className="py-3 px-3 text-right">Total Amount</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-8 text-center text-slate-400">
                    No orders match your filter criteria.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => {
                  const hasShortage = order.shortageQuantity > 0;
                  return (
                    <tr
                      key={order.id}
                      className="hover:bg-slate-50/60 transition-colors cursor-pointer"
                      onClick={() => setSelectedOrder(order)}
                    >
                      <td className="py-3.5 px-4">
                        <span className="font-mono font-bold text-slate-900 block">
                          {order.orderNumber}
                        </span>
                        <span className="text-[11px] text-slate-400">{order.date}</span>
                      </td>

                      <td className="py-3.5 px-3">
                        <span className="font-medium text-slate-800 block">
                          {order.salesmanName}
                        </span>
                      </td>

                      <td className="py-3.5 px-3">
                        <span className="font-semibold text-slate-900 block">
                          {order.customerName}
                        </span>
                        <span className="text-[11px] text-slate-500 font-medium">
                          {order.customerState} ({order.customerState === 'Tamil Nadu' ? 'Intra-State: CGST+SGST' : 'Inter-State: IGST'})
                        </span>
                      </td>

                      <td className="py-3.5 px-3 font-medium text-slate-700">
                        {order.productName}
                      </td>

                      <td className="py-3.5 px-3 text-right">
                        <span className="font-bold text-slate-900 block">
                          {order.quantityPackets} pkts
                        </span>
                        {hasShortage && (
                          <span className="text-[10px] text-rose-600 font-bold bg-rose-50 px-1.5 py-0.2 rounded-sm inline-block">
                            -{order.shortageQuantity} Short
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-3 text-right text-slate-700">
                        {formatINR(order.taxableAmount)}
                      </td>

                      <td className="py-3.5 px-3 text-right text-slate-600 font-mono">
                        {order.igst > 0 ? (
                          <span>IGST: {formatINR(order.igst)}</span>
                        ) : (
                          <span>C+S: {formatINR(order.cgst + order.sgst)}</span>
                        )}
                      </td>

                      <td className="py-3.5 px-3 text-right font-bold text-slate-900">
                        {formatINR(order.totalAmount)}
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        {order.status === 'Dispatched' ? (
                          <Badge variant="success">Dispatched</Badge>
                        ) : order.status === 'Invoiced' ? (
                          <Badge variant="primary">Invoiced</Badge>
                        ) : order.status === 'Approved' ? (
                          <Badge variant="info">Approved</Badge>
                        ) : hasShortage ? (
                          <Badge variant="warning">Shortage ({order.shortageQuantity})</Badge>
                        ) : (
                          <Badge variant="neutral">Pending</Badge>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-center" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => setSelectedOrder(order)}
                            className="p-1.5 rounded-md hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition-colors"
                            title="View Order Details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {order.status === 'Pending' && !hasShortage && (
                            <button
                              onClick={() => approveAndDispatchOrder(order.id)}
                              className="p-1.5 rounded-md hover:bg-emerald-50 text-emerald-600 hover:text-emerald-700 transition-colors"
                              title="Approve & Dispatch"
                            >
                              <Truck className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: View Order Details */}
      {selectedOrder && (
        <Modal
          isOpen={!!selectedOrder}
          onClose={() => setSelectedOrder(null)}
          title={`Order Details: ${selectedOrder.orderNumber}`}
          subtitle={`Booked on ${selectedOrder.date} by ${selectedOrder.salesmanName}`}
          maxWidth="lg"
        >
          <div className="space-y-5 text-xs">
            {/* Status and Shortage Banner */}
            {selectedOrder.shortageQuantity > 0 ? (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-amber-900 text-sm">
                    Production Shortage Flagged (Transaction 4 Benchmark)
                  </h4>
                  <p className="text-amber-800 mt-1">
                    Order requires <strong>{selectedOrder.quantityPackets} packets</strong>, but available stock after Retailer A dispatch is only <strong>{finishedGoodsStock} packets</strong>.
                  </p>
                  <p className="font-bold text-amber-900 mt-1">
                    Net Shortage to Manufacture: {selectedOrder.shortageQuantity} packets.
                  </p>
                </div>
              </div>
            ) : (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between">
                <div className="flex items-center gap-2 text-emerald-800">
                  <CheckCircle className="w-4 h-4 text-emerald-600" />
                  <span className="font-semibold">Fulfilled from Batch #KL-2026-B01 Inventory</span>
                </div>
                <Badge variant="success">{selectedOrder.status}</Badge>
              </div>
            )}

            {/* Customer & Product Grid */}
            <div className="grid grid-cols-2 gap-4 p-3.5 bg-slate-50 rounded-xl border border-slate-200/80">
              <div>
                <span className="text-[10px] text-slate-500 uppercase font-semibold block">Customer Details</span>
                <strong className="text-slate-900 text-sm block mt-0.5">{selectedOrder.customerName}</strong>
                <span className="text-slate-600 block">{selectedOrder.customerState}</span>
                <span className="text-slate-500 text-[11px] block mt-1">
                  Tax Classification: {selectedOrder.customerState === 'Tamil Nadu' ? 'Intra-State (CGST + SGST)' : 'Inter-State (IGST)'}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 uppercase font-semibold block">Sales Representative</span>
                <strong className="text-slate-900 text-sm block mt-0.5">{selectedOrder.salesmanName}</strong>
                <span className="text-slate-600 block">Territory Representative</span>
              </div>
            </div>

            {/* Price Breakdown */}
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="bg-slate-100/70 p-2.5 font-semibold text-slate-700 flex justify-between">
                <span>Item & Tax Breakdown</span>
                <span>GST Rate: 5%</span>
              </div>
              <div className="p-3.5 space-y-2">
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span>Product: {selectedOrder.productName} ({selectedOrder.quantityPackets} pkts @ ₹{selectedOrder.unitPrice})</span>
                  <span className="font-semibold">{formatINR(selectedOrder.taxableAmount)}</span>
                </div>
                {selectedOrder.customerState === 'Tamil Nadu' ? (
                  <>
                    <div className="flex justify-between py-0.5 text-slate-600">
                      <span>CGST (2.5%)</span>
                      <span className="font-mono">{formatINR(selectedOrder.cgst)}</span>
                    </div>
                    <div className="flex justify-between py-0.5 text-slate-600">
                      <span>SGST (2.5%)</span>
                      <span className="font-mono">{formatINR(selectedOrder.sgst)}</span>
                    </div>
                  </>
                ) : (
                  <div className="flex justify-between py-0.5 text-slate-600">
                    <span>IGST (5.0%)</span>
                    <span className="font-mono">{formatINR(selectedOrder.igst)}</span>
                  </div>
                )}
                <div className="flex justify-between pt-2 border-t border-slate-200 font-bold text-slate-900 text-sm">
                  <span>Invoice Total</span>
                  <span className="text-blue-700">{formatINR(selectedOrder.totalAmount)}</span>
                </div>
              </div>
            </div>

            {selectedOrder.notes && (
              <p className="text-slate-500 italic bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                Note: {selectedOrder.notes}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setSelectedOrder(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-medium"
              >
                Close
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal: Book New Sales Order */}
      <Modal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Book New Sales Order"
        subtitle="Simulate salesman booking with live stock validation & GST calculation"
        maxWidth="lg"
      >
        <form onSubmit={handleCreateOrder} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Customer</label>
            <select
              value={newCustomerId}
              onChange={(e) => setNewCustomerId(e.target.value)}
              className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.city}, {c.state})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Salesman</label>
              <select
                value={newSalesmanId}
                onChange={(e) => setNewSalesmanId(e.target.value)}
                className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
              >
                {salesmen.map((sm) => (
                  <option key={sm.id} value={sm.id}>
                    {sm.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Product</label>
              <input
                type="text"
                disabled
                value="Murukku 200g (₹50/pkt)"
                className="w-full p-2 bg-slate-100 border border-slate-200 rounded-lg text-slate-600 font-medium cursor-not-allowed"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Quantity (Packets)
            </label>
            <input
              type="number"
              min={1}
              value={newQuantity}
              onChange={(e) => setNewQuantity(Math.max(1, parseInt(e.target.value) || 1))}
              className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 text-sm font-bold"
            />
          </div>

          {/* Real-time GST & Stock Validation Preview */}
          <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-xl space-y-2">
            <div className="flex justify-between text-slate-600">
              <span>Taxable Value:</span>
              <span className="font-semibold">{formatINR(taxableSubtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>
                GST Rate (5% - {isInterState ? 'IGST for Out-of-State' : 'CGST 2.5% + SGST 2.5% for TN'}):
              </span>
              <span className="font-semibold font-mono">
                {isInterState ? formatINR(igst) : formatINR(cgst + sgst)}
              </span>
            </div>
            <div className="flex justify-between pt-1 border-t border-blue-200 font-bold text-blue-900 text-sm">
              <span>Grand Total:</span>
              <span>{formatINR(totalAmount)}</span>
            </div>
          </div>

          {willHaveShortage && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-[11px] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                Available finished stock is {finishedGoodsStock} pkts. An order of {newQuantity} pkts will incur a {shortagePkts} packet production shortage.
              </span>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsCreateOpen(false)}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold shadow-xs"
            >
              Book Order
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
