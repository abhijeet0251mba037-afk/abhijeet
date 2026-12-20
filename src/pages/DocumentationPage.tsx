import React, { useState } from 'react';
import {
  Printer,
  CheckCircle2,
  Clock,
  HelpCircle,
  Plus,
  Info,
} from 'lucide-react';
import type {
  ChecklistItemStatus,
  ExportOrder,
  UserProfile,
} from '../types';
import {
  EXPORT_COUNTRIES,
  EXPORT_DOCUMENTS,
  PRODUCT_CATEGORIES,
} from '../data/demoData';
import {
  FIELD_LIMITS,
  formatINR,
  formatShortDate,
  generateNextOrderCode,
} from '../utils/format';
import { DocStatusLabel } from '../components/StatusText';

interface DocumentationPageProps {
  orders: ExportOrder[];
  selectedOrderId: string | null;
  profile: UserProfile;
  onSelectOrder: (orderId: string) => void;
  onCreateOrder: (order: Omit<ExportOrder, 'id' | 'createdAt' | 'updatedAt'>) => Promise<ExportOrder | null>;
  onUpdateChecklist: (
    orderId: string,
    completedDocs: string[],
    notRequiredDocs: string[]
  ) => Promise<void>;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

export const DocumentationPage: React.FC<DocumentationPageProps> = ({
  orders,
  selectedOrderId,
  profile,
  onSelectOrder,
  onCreateOrder,
  onUpdateChecklist,
  onNotify,
}) => {
  const activeOrder =
    orders.find((o) => o.id === selectedOrderId) || orders[0] || null;

  const [showCreateForm, setShowCreateForm] = useState(orders.length === 0);
  const [submitting, setSubmitting] = useState(false);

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
  const [formError, setFormError] = useState('');

  const getItemStatus = (order: ExportOrder, docId: string): ChecklistItemStatus => {
    if (order.completedDocs.includes(docId)) return 'Completed';
    if (order.notRequiredDocs.includes(docId)) return 'Not Required / To Be Verified';
    return 'Pending';
  };

  const handleSetItemStatus = async (docId: string, status: ChecklistItemStatus) => {
    if (!activeOrder) return;
    const completedSet = new Set(activeOrder.completedDocs);
    const notRequiredSet = new Set(activeOrder.notRequiredDocs);

    completedSet.delete(docId);
    notRequiredSet.delete(docId);

    if (status === 'Completed') {
      completedSet.add(docId);
    } else if (status === 'Not Required / To Be Verified') {
      notRequiredSet.add(docId);
    }

    await onUpdateChecklist(
      activeOrder.id,
      Array.from(completedSet),
      Array.from(notRequiredSet)
    );
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const parsedValue = Number(orderValueInr);
    const parsedQty = Number(quantity);

    if (productName.trim().length < 2) {
      setFormError('Please enter a product name (at least 2 characters).');
      return;
    }
    if (!Number.isFinite(parsedValue) || parsedValue <= 0 || parsedValue > FIELD_LIMITS.maxValueInr) {
      setFormError('Please enter a valid positive product value in INR.');
      return;
    }
    if (!Number.isFinite(parsedQty) || parsedQty < 1 || parsedQty > FIELD_LIMITS.maxQuantity) {
      setFormError('Please enter a valid quantity (at least 1).');
      return;
    }
    if (buyerName.trim().length < 2) {
      setFormError('Please enter the buyer / consignee name.');
      return;
    }

    setSubmitting(true);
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
        notes: '',
      });

      if (created) {
        onSelectOrder(created.id);
        setProductName('');
        setOrderValueInr('');
        setQuantity('');
        setBuyerName('');
        setHsCode('');
        setShowCreateForm(false);
        onNotify('success', `Checklist created for ${created.orderCode}.`);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const resolvedCount = activeOrder
    ? new Set([...activeOrder.completedDocs, ...activeOrder.notRequiredDocs]).size
    : 0;
  const progressPct = Math.round((resolvedCount / EXPORT_DOCUMENTS.length) * 100);

  return (
    <div className="space-y-6">
      {/* Guidance Banner */}
      <div className="bg-[#F0FDFA] border border-teal-200 rounded-xl p-4 flex items-start gap-3 no-print">
        <Info className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" />
        <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
          <span className="font-semibold text-[#0B2545]">Guided Preparation Tool: </span>
          ExportMitra helps you organize commonly required export documents before dispatch.
          It does not automatically file documents with DGFT, ICEGATE, or Indian Customs.
          Confirm country-specific rules with your Customs House Agent (CHA).
        </p>
      </div>

      {/* Header Action Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
        <div className="flex items-center gap-3 flex-wrap">
          <label htmlFor="doc-order-select" className="text-xs font-medium text-slate-600">
            Active Export Order:
          </label>
          <select
            id="doc-order-select"
            value={activeOrder?.id || ''}
            onChange={(e) => onSelectOrder(e.target.value)}
            disabled={orders.length === 0}
            className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 min-w-[240px]"
          >
            {orders.length === 0 ? (
              <option value="">No orders yet</option>
            ) : (
              orders.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.orderCode} — {o.productName} ({o.destinationCountry})
                </option>
              ))
            )}
          </select>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowCreateForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0B2545] text-white text-xs sm:text-sm font-medium hover:bg-[#133660] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            {showCreateForm ? 'Hide Form' : 'New Order Checklist'}
          </button>
          {activeOrder && (
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              Print Checklist
            </button>
          )}
        </div>
      </div>

      {/* Create Export Order Form */}
      {showCreateForm && (
        <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 no-print">
          <h2 className="text-base font-semibold text-[#0B2545] mb-1">
            Create Export Order &amp; Generate Checklist
          </h2>
          <p className="text-xs text-slate-500 mb-5">
            Enter shipment details below to add an order and prepare its document checklist.
          </p>

          {formError && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              {formError}
            </div>
          )}

          <form onSubmit={handleCreateSubmit} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="lg:col-span-2">
              <label htmlFor="doc-product" className="block text-xs font-medium text-slate-700 mb-1.5">
                Product Name *
              </label>
              <input
                id="doc-product"
                type="text"
                required
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                placeholder="e.g. Handwoven Cotton Table Linen"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label htmlFor="doc-category" className="block text-xs font-medium text-slate-700 mb-1.5">
                Product Category *
              </label>
              <select
                id="doc-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
              >
                {PRODUCT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="doc-country" className="block text-xs font-medium text-slate-700 mb-1.5">
                Export Country *
              </label>
              <select
                id="doc-country"
                value={destinationCountry}
                onChange={(e) => setDestinationCountry(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
              >
                {EXPORT_COUNTRIES.map((country) => (
                  <option key={country} value={country}>
                    {country}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="doc-value" className="block text-xs font-medium text-slate-700 mb-1.5">
                Product Value (INR) *
              </label>
              <input
                id="doc-value"
                type="number"
                required
                min="1"
                step="1"
                value={orderValueInr}
                onChange={(e) => setOrderValueInr(e.target.value)}
                placeholder="e.g. 125000"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="doc-qty" className="block text-xs font-medium text-slate-700 mb-1.5">
                Quantity *
              </label>
              <input
                id="doc-qty"
                type="number"
                required
                min="1"
                step="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="e.g. 150"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="doc-buyer" className="block text-xs font-medium text-slate-700 mb-1.5">
                Buyer Name *
              </label>
              <input
                id="doc-buyer"
                type="text"
                required
                value={buyerName}
                onChange={(e) => setBuyerName(e.target.value)}
                placeholder="e.g. Mercer Home Imports"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label htmlFor="doc-hs" className="block text-xs font-medium text-slate-700 mb-1.5">
                HS Code (Optional)
              </label>
              <input
                id="doc-hs"
                type="text"
                value={hsCode}
                onChange={(e) => setHsCode(e.target.value)}
                placeholder="e.g. 63025910"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
              />
            </div>

            <div>
              <label htmlFor="doc-date" className="block text-xs font-medium text-slate-700 mb-1.5">
                Shipment Date *
              </label>
              <input
                id="doc-date"
                type="date"
                required
                value={shipmentDate}
                onChange={(e) => setShipmentDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
              />
            </div>

            <div className="lg:col-span-3 flex items-end justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 rounded-lg bg-[#0D9488] text-white text-sm font-medium hover:bg-[#0F766E] disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Creating...' : 'Save Order & Build Checklist'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Printable Export Document Checklist */}
      {!activeOrder ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <h3 className="text-base font-semibold text-[#0B2545]">
            No Export Order Selected
          </h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Create your first export order above to generate a tailored, printable export
            documentation checklist.
          </p>
        </div>
      ) : (
        <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-8 print-card space-y-6">
          {/* Dossier Header */}
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 pb-6 border-b border-slate-200">
            <div className="space-y-1.5">
              <p className="text-xs font-mono text-slate-500">
                ExportMitra Document Preparation Checklist · {activeOrder.orderCode}
              </p>
              <h2 className="text-xl font-semibold text-[#0B2545]">
                {activeOrder.productName}
              </h2>
              <p className="text-sm text-slate-600">
                {activeOrder.category} · Destination: {activeOrder.destinationCountry} · Buyer:{' '}
                {activeOrder.buyerName}
              </p>
            </div>

            <div className="flex flex-col items-start md:items-end gap-1.5 shrink-0">
              <DocStatusLabel status={activeOrder.docStatus} />
              <p className="text-xs text-slate-500 font-mono tabular-nums">
                {resolvedCount} of {EXPORT_DOCUMENTS.length} reviewed ({progressPct}%)
              </p>
            </div>
          </div>

          {/* Order Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-6 border-b border-slate-200 text-sm">
            <div>
              <p className="text-xs text-slate-500">Order Value</p>
              <p className="font-mono font-semibold text-[#0B2545] tabular-nums mt-0.5">
                {formatINR(activeOrder.orderValueInr)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Quantity</p>
              <p className="font-mono font-medium text-slate-900 tabular-nums mt-0.5">
                {activeOrder.quantity} units
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">HS Code</p>
              <p className="font-mono font-medium text-slate-900 mt-0.5">
                {activeOrder.hsCode || 'To be confirmed'}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Target Shipment Date</p>
              <p className="font-mono font-medium text-slate-900 tabular-nums mt-0.5">
                {formatShortDate(activeOrder.shipmentDate)}
              </p>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="space-y-1.5 no-print">
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>Checklist Readiness</span>
              <span className="font-mono tabular-nums font-medium">{progressPct}%</span>
            </div>
            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#0D9488] rounded-full transition-all duration-200"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* Document Checklist Rows */}
          <div className="divide-y divide-slate-200">
            {EXPORT_DOCUMENTS.map((docDef, index) => {
              const status = getItemStatus(activeOrder, docDef.id);
              const isCompleted = status === 'Completed';
              const isNotReq = status === 'Not Required / To Be Verified';

              // Helpful contextual profile hint for IEC & GST rows
              let extraHint = '';
              if (docDef.id === 'iec_details' && profile.iecNumber) {
                extraHint = `Profile IEC: ${profile.iecNumber}`;
              } else if (docDef.id === 'gst_details' && profile.gstNumber) {
                extraHint = `Profile GSTIN: ${profile.gstNumber}`;
              } else if (docDef.id === 'certificate_of_origin') {
                extraHint = `Verify requirement for ${activeOrder.destinationCountry} imports.`;
              }

              return (
                <div
                  key={docDef.id}
                  className="py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <span className="w-6 h-6 rounded-full border border-slate-300 text-xs font-mono font-medium text-slate-600 flex items-center justify-center shrink-0 mt-0.5">
                      {index + 1}
                    </span>
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-semibold text-[#0B2545]">
                          {docDef.title}
                        </h3>
                        <span className="text-xs text-slate-400">·</span>
                        <span className="text-xs text-slate-500">
                          {docDef.authorityHint}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed max-w-2xl">
                        {docDef.shortDesc}
                      </p>
                      {extraHint && (
                        <p className="text-xs font-mono text-[#0F766E]">{extraHint}</p>
                      )}
                    </div>
                  </div>

                  {/* Interactive Status Controls */}
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0 pl-9 lg:pl-0 no-print">
                    <button
                      type="button"
                      onClick={() => handleSetItemStatus(docDef.id, 'Completed')}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                        isCompleted
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Completed
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSetItemStatus(docDef.id, 'Pending')}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                        status === 'Pending'
                          ? 'bg-amber-50 border-amber-300 text-amber-800'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5" />
                      Pending
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleSetItemStatus(docDef.id, 'Not Required / To Be Verified')
                      }
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                        isNotReq
                          ? 'bg-slate-100 border-slate-400 text-slate-800'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <HelpCircle className="w-3.5 h-3.5" />
                      Verify / N/A
                    </button>
                  </div>

                  {/* Print-only Status Label */}
                  <div className="hidden print:block text-xs font-semibold text-slate-800 whitespace-nowrap">
                    [ {status} ]
                  </div>
                </div>
              );
            })}
          </div>

          {/* Print-only Footer */}
          <div className="hidden print:block pt-6 border-t border-slate-300 text-[11px] text-slate-600 space-y-1">
            <p>
              Exporter: {profile.businessName} | IEC: {profile.iecNumber || '—'} | GSTIN:{' '}
              {profile.gstNumber || '—'}
            </p>
            <p>
              Note: Prepared with ExportMitra as a guided checklist only. Verify final documents
              with your CHA, DGFT, and Indian Customs before shipment.
            </p>
          </div>
        </section>
      )}
    </div>
  );
};
