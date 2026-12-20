import type { DocStatus, ExportOrder, ShippingOption } from '../types';
import { EXPORT_DOCUMENTS } from '../data/demoData';

// Validation constants mirrored verbatim from firebase-blueprint.json
export const FIELD_LIMITS = {
  businessName: 120,
  ownerName: 100,
  email: 160,
  phone: 30,
  city: 80,
  gstNumber: 20,
  iecNumber: 20,
  orderCode: 32,
  productName: 120,
  category: 60,
  destinationCountry: 60,
  buyerName: 120,
  hsCode: 20,
  shipmentDate: 20,
  notes: 500,
  rodtepNote: 200,
  maxValueInr: 1000000000,
  maxQuantity: 1000000,
} as const;

export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: safe % 1 === 0 ? 0 : 2,
  }).format(safe);
}

export function formatShortDate(isoOrDate?: string): string {
  if (!isoOrDate) return '—';
  const parsed = new Date(isoOrDate);
  if (Number.isNaN(parsed.getTime())) return isoOrDate;
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function computeDocStatus(
  completedDocs: string[],
  notRequiredDocs: string[]
): DocStatus {
  const resolvedCount = new Set([...completedDocs, ...notRequiredDocs]).size;
  if (resolvedCount >= EXPORT_DOCUMENTS.length) {
    return 'Completed';
  }
  return 'Pending';
}

export function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
}

export function computeIllustrativeShippingQuotes(
  originCity: string,
  destinationCountry: string,
  weightKg: number
): Array<ShippingOption & { estimatedCostInr: number }> {
  const safeWeight = Math.max(0.5, Math.min(weightKg || 1, 5000));
  const zoneMultiplier: Record<string, number> = {
    'United States': 1.25,
    'United Kingdom': 1.15,
    Germany: 1.18,
    France: 1.18,
    Canada: 1.28,
    Australia: 1.22,
    Singapore: 0.9,
    'United Arab Emirates': 0.82,
  };
  const multiplier = zoneMultiplier[destinationCountry] ?? 1.15;
  const hubAdjustment = ['Mumbai', 'New Delhi', 'Bengaluru'].includes(originCity) ? 0 : 250;

  const baseProviders: ShippingOption[] = [
    {
      id: 'dhl-express',
      provider: 'DHL Express',
      serviceName: 'Express Worldwide (Sample)',
      deliveryDays: destinationCountry === 'United Arab Emirates' ? '3–5 business days' : '4–7 business days',
      baseCostPerKgInr: 1120,
      baseHandlingInr: 1400,
      trackingStatus: 'Milestone Tracking (Sample)',
      bestFor: 'Urgent high-value samples & boutiques',
    },
    {
      id: 'fedex-intl',
      provider: 'FedEx',
      serviceName: 'International Priority / Connect (Sample)',
      deliveryDays: destinationCountry === 'United Arab Emirates' ? '4–6 business days' : '5–8 business days',
      baseCostPerKgInr: 980,
      baseHandlingInr: 1200,
      trackingStatus: 'Door-to-Door Tracking (Sample)',
      bestFor: 'Balanced speed for carton shipments',
    },
    {
      id: 'india-post',
      provider: 'India Post International',
      serviceName: 'EMS / Air Parcel (Sample)',
      deliveryDays: destinationCountry === 'United Arab Emirates' ? '7–12 business days' : '12–21 business days',
      baseCostPerKgInr: 460,
      baseHandlingInr: 450,
      trackingStatus: 'Basic Dispatch Tracking (Sample)',
      bestFor: 'Economy MSME parcels & small orders',
    },
  ];

  // Weight slab discount factor for illustrative estimates
  const slabFactor = safeWeight >= 50 ? 0.78 : safeWeight >= 20 ? 0.86 : safeWeight >= 10 ? 0.93 : 1;

  return baseProviders.map((option) => ({
    ...option,
    estimatedCostInr: Math.round(
      (option.baseHandlingInr + hubAdjustment + option.baseCostPerKgInr * safeWeight * slabFactor) *
        multiplier
    ),
  }));
}

export function generateNextOrderCode(existingOrders: ExportOrder[]): string {
  const year = new Date().getFullYear();
  const maxSeq = existingOrders.reduce((max, order) => {
    const match = order.orderCode.match(/(\d+)$/);
    const num = match ? parseInt(match[1], 10) : 0;
    return num > max ? num : max;
  }, 100);
  return `EXP-${year}-${maxSeq + 1}`;
}
