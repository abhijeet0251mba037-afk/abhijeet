import React, { useMemo, useState } from 'react';
import { Search, Plus, Eye, Trash2, X, FileCheck2 } from 'lucide-react';
import type { DocStatus, ExportOrder, ShipmentStatus } from '../types';
import { EXPORT_COUNTRIES, PRODUCT_CATEGORIES } from '../data/demoData';
import {
  FIELD_LIMITS,
  formatINR,
  formatShortDate,
  generateNextOrderCode,
} from '../utils/format';
import { DocStatusLabel, ShipmentStatusLabel } from '../components/StatusText';
import { ConfirmDialog } from '../components/ConfirmDialog';

interface OrdersPageProps {
  orders: ExportOrder[];
  isDemoMode: boolean;
  openAddModalSignal: number;
  onCreateOrder: (order: Omit<ExportOrder, 'id' | 'createdAt' | 'updatedAt'>) => Promise<ExportOrder | null>;
  onUpdateOrderStatus: (
    orderId: string,
    shipmentStatus: ShipmentStatus,
    docStatus: DocStatus,
    notes: string
  ) => Promise<void>;
  onDeleteOrder: (orderId: string) => Promise<void>;
  onOpenChecklist: (orderId: string) => void;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

const SHIPMENT_STATUSES: ShipmentStatus[] = [
  'Preparing',
  'Customs Clearance',
  'In Transit',
  'Delivered',
];

const DOC_STATUSES: DocStatus[] = ['Pending', 'In Review', 'Completed'];

export const OrdersPage: React.FC<OrdersPageProps> = ({
  orders,
  isDemoMode,
  openAddModalSignal,
  onCreateOrder,
  onUpdateOrderStatus,
  onDeleteOrder,
  onOpenChecklist,
  onNotify,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | ShipmentStatus>('All');
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [lastSignal, setLastSignal] = useState(openAddModalSignal);
  const [viewingOrder, setViewingOrder] = useState<ExportOrder | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ExportOrder | null>(null);

  // Sync top-bar "New Export Order" button trigger cleanly
  if (openAddModalSignal !== lastSignal) {
    setLastSignal(openAddModalSignal);
    setAddModalOpen(true);
  }

  // Add order form state
  const [productName, setProductName] = useState('');
  const [category, setCategory] = useState<string>(PRODUCT_CATEGORIES[0]);
  const [destinationCountry, setDestinationCountry] = useState<string>(EXPORT_COUNTRIES[0]);
  const [orderValueInr, setOrderValueInr] = useState('');
  const [quantity, setQuantity] = useState('');
  const [buyerName, setBuyerName] = useState('');
  const [hsCode, setHsCode] = useState('');
  const [shipmentDate, setShipmentDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d.toISOString().slice(0, 10);
  });
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // View/edit modal local status state
  const [editShipmentStatus, setEditShipmentStatus] = useState<ShipmentStatus>('Preparing');
  const [editDocStatus, setEditDocStatus] = useState<DocStatus>('Pending');
  const [editNotes, setEditNotes] = useState('');

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== 'All' && order.shipmentStatus !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        order.orderCode.toLowerCase().includes(q) ||
        order.productName.toLowerCase().includes(q) ||
        order.destinationCountry.toLowerCase().includes(q) ||
        order.buyerName.toLowerCase().includes(q) ||
        order.category.toLowerCase().includes(q)
      );
    });
  }, [orders, searchQuery, statusFilter]);

  const handleOpenView = (order: ExportOrder) => {
    setViewingOrder(order);
    setEditShipmentStatus(order.shipmentStatus);
    setEditDocStatus(order.docStatus);
    setEditNotes(order.notes);
  };

  const handleAddOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const parsedValue = Number(orderValueInr);
    const parsedQty = Number(quantity);

    if (productName.trim().length < 2) {
      setFormError('Product name must be at least 2 characters.');
      return;
    }
    if (!Number.isFinite(parsedValue) || parsedValue <= 0 || parsedValue > FIELD_LIMITS.maxValueInr) {
      setFormError('Enter a valid positive order value in INR.');
      return;
    }
    if (!Number.isFinite(parsedQty) || parsedQty < 1 || parsedQty > FIELD_LIMITS.maxQuantity) {
      setFormError('Enter a valid quantity (1 or higher).');
      return;
    }
    if (buyerName.trim().length < 2) {
      setFormError('Buyer name must be at least 2 characters.');
      return;
    }

    setSaving(true);
    try {
      const created = await onCreateOrder({
        orderCode: generateNextOrderCode(orders),
        productName: productName.trim().slice(0, FIELD_LIMITS.productName),
        category,
        destinationCountry,
        orderValueInr: Math.round(parsedValue),
        quantity: Math.round(parsedQty),
        buyerName: buyerName.trim().slice(0, FIELD_LIMITS.buyerName),
        hsCode: hsCode.trim().slice(0, FIELD_LIMITS.hsCode),
        shipmentDate,
        docStatus: 'Pending',
        shipmentStatus: 'Preparing',
        completedDocs: [],
        notRequiredDocs: [],
        notes: notes.trim().slice(0, FIELD_LIMITS.notes),
      });

      if (created) {
        setAddModalOpen(false);
        setProductName('');
        setOrderValueInr('');
        setQuantity('');
        setBuyerName('');
        setHsCode('');
        setNotes('');
        onNotify('success', `Order ${created.orderCode} added.`);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSaveStatusUpdate = async () => {
    if (!viewingOrder) return;
    setSaving(true);
    try {
      await onUpdateOrderStatus(
        viewingOrder.id,
        editShipmentStatus,
        editDocStatus,
        editNotes.trim().slice(0, FIELD_LIMITS.notes)
      );
      setViewingOrder(null);
      onNotify('success', `Updated ${viewingOrder.orderCode}.`);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    await onDeleteOrder(deleteTarget.id);
    if (viewingOrder?.id === deleteTarget.id) {
      setViewingOrder(null);
    }
    onNotify('info', `Removed order ${deleteTarget.orderCode}.`);
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Order ID, product, destination, or buyer..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm placeholder:text-slate-400"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
            {(['All', ...SHIPMENT_STATUSES] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  statusFilter === status
                    ? 'bg-white text-[#0B2545] shadow-sm'
                    : 'text-slate-600 hover:text-[#0B2545]'
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setAddModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0B2545] text-white text-xs sm:text-sm font-medium hover:bg-[#133660] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Add Order
          </button>
        </div>
      </div>

      {/* Orders Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <span>
            Showing <span className="font-mono font-medium text-[#0B2545] tabular-nums">{filteredOrders.length}</span> of{' '}
            <span className="font-mono font-medium text-[#0B2545] tabular-nums">{orders.length}</span>{' '}
            {isDemoMode ? 'demo export orders' : 'export orders'}
          </span>
        </div>

        {filteredOrders.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <p className="text-sm font-medium text-slate-700">
              {orders.length === 0
                ? 'No export orders yet'
                : 'No orders match your current search or filter'}
            </p>
            <p className="text-xs text-slate-500">
              {orders.length === 0
                ? 'Create your first export order to start tracking shipments and documentation.'
                : 'Try clearing your search term or selecting "All" statuses.'}
            </p>
            {orders.length === 0 && (
              <button
                type="button"
                onClick={() => setAddModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0B2545] text-white text-xs font-medium cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add First Order
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-5">Order ID</th>
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">Destination</th>
                  <th className="py-3 px-4 text-right">Order Value</th>
                  <th className="py-3 px-4">Documentation Status</th>
                  <th className="py-3 px-4">Shipment Status</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-5 font-mono text-xs font-medium text-[#0B2545] whitespace-nowrap">
                      {order.orderCode}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-slate-900 truncate max-w-[240px]">
                        {order.productName}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5 truncate max-w-[240px]">
                        {order.buyerName} · {formatShortDate(order.shipmentDate)}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 whitespace-nowrap">
                      {order.destinationCountry}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs font-medium text-slate-900 tabular-nums whitespace-nowrap">
                      {formatINR(order.orderValueInr)}
                    </td>
                    <td className="py-3.5 px-4">
                      <DocStatusLabel status={order.docStatus} />
                    </td>
                    <td className="py-3.5 px-4">
                      <ShipmentStatusLabel status={order.shipmentStatus} />
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenView(order)}
                          className="p-1.5 text-slate-500 hover:text-[#0B2545] hover:bg-slate-100 rounded-md cursor-pointer"
                          title="View & update order"
                          aria-label={`View ${order.orderCode}`}
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenChecklist(order.id)}
                          className="p-1.5 text-slate-500 hover:text-[#0F766E] hover:bg-teal-50 rounded-md cursor-pointer"
                          title="Open documentation checklist"
                          aria-label={`Checklist for ${order.orderCode}`}
                        >
                          <FileCheck2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(order)}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md cursor-pointer"
                          title="Delete order"
                          aria-label={`Delete ${order.orderCode}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Add New Order Modal */}
      {addModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-xl">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200 mb-5">
              <div>
                <h2 className="text-lg font-semibold text-[#0B2545]">Add New Export Order</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  A guided document checklist will be generated automatically.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                {formError}
              </div>
            )}

            <form onSubmit={handleAddOrder} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label htmlFor="ord-product" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Product Name *
                </label>
                <input
                  id="ord-product"
                  type="text"
                  required
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  placeholder="e.g. Block-Printed Indigo Bedspreads"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label htmlFor="ord-category" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Category *
                </label>
                <select
                  id="ord-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                >
                  {PRODUCT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="ord-dest" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Destination Country *
                </label>
                <select
                  id="ord-dest"
                  value={destinationCountry}
                  onChange={(e) => setDestinationCountry(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                >
                  {EXPORT_COUNTRIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="ord-value" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Order Value (INR) *
                </label>
                <input
                  id="ord-value"
                  type="number"
                  required
                  min="1"
                  value={orderValueInr}
                  onChange={(e) => setOrderValueInr(e.target.value)}
                  placeholder="e.g. 95000"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="ord-qty" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Quantity *
                </label>
                <input
                  id="ord-qty"
                  type="number"
                  required
                  min="1"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  placeholder="e.g. 100"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="ord-buyer" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Buyer Name *
                </label>
                <input
                  id="ord-buyer"
                  type="text"
                  required
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  placeholder="e.g. Thames Decor Ltd"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label htmlFor="ord-hs" className="block text-xs font-medium text-slate-700 mb-1.5">
                  HS Code (Optional)
                </label>
                <input
                  id="ord-hs"
                  type="text"
                  value={hsCode}
                  onChange={(e) => setHsCode(e.target.value)}
                  placeholder="e.g. 63041910"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="ord-date" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Shipment Date *
                </label>
                <input
                  id="ord-date"
                  type="date"
                  required
                  value={shipmentDate}
                  onChange={(e) => setShipmentDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="ord-notes" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Notes (Optional)
                </label>
                <textarea
                  id="ord-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Packaging instructions, Incoterms, or buyer remarks"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <div className="sm:col-span-2 flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-lg bg-[#0B2545] text-white text-sm font-medium hover:bg-[#133660] disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Create Order'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View & Update Order Modal */}
      {viewingOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 shadow-xl space-y-5">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <p className="text-xs font-mono text-slate-500">{viewingOrder.orderCode}</p>
                <h2 className="text-lg font-semibold text-[#0B2545] mt-0.5">
                  {viewingOrder.productName}
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  {viewingOrder.category} · {viewingOrder.destinationCountry}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingOrder(null)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
                aria-label="Close order details"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm pb-4 border-b border-slate-100">
              <div>
                <p className="text-xs text-slate-500">Order Value</p>
                <p className="font-mono font-semibold text-[#0B2545] tabular-nums mt-0.5">
                  {formatINR(viewingOrder.orderValueInr)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Quantity</p>
                <p className="font-mono text-slate-900 tabular-nums mt-0.5">
                  {viewingOrder.quantity} units
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Buyer</p>
                <p className="text-slate-900 mt-0.5">{viewingOrder.buyerName}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">HS Code</p>
                <p className="font-mono text-slate-900 mt-0.5">
                  {viewingOrder.hsCode || 'Not specified'}
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="edit-doc-status" className="block text-xs font-medium text-slate-700 mb-1.5">
                    Documentation Status
                  </label>
                  <select
                    id="edit-doc-status"
                    value={editDocStatus}
                    onChange={(e) => setEditDocStatus(e.target.value as DocStatus)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                  >
                    {DOC_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="edit-ship-status" className="block text-xs font-medium text-slate-700 mb-1.5">
                    Shipment Status
                  </label>
                  <select
                    id="edit-ship-status"
                    value={editShipmentStatus}
                    onChange={(e) => setEditShipmentStatus(e.target.value as ShipmentStatus)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                  >
                    {SHIPMENT_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="edit-notes" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Order Notes
                </label>
                <textarea
                  id="edit-notes"
                  rows={2}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  const id = viewingOrder.id;
                  setViewingOrder(null);
                  onOpenChecklist(id);
                }}
                className="text-xs font-semibold text-[#0F766E] hover:underline cursor-pointer"
              >
                Open Document Checklist
              </button>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setViewingOrder(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSaveStatusUpdate}
                  className="px-4 py-2 rounded-lg bg-[#0B2545] text-white text-xs sm:text-sm font-medium hover:bg-[#133660] disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Updating...' : 'Save Status'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Dialog for Deleting Orders */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Export Order?"
        description={
          deleteTarget
            ? `Are you sure you want to delete ${deleteTarget.orderCode} (${deleteTarget.productName})? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete Order"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
