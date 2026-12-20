import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import { db, handleFirestoreError } from '../firebase';
import {
  DEMO_ORDERS,
  DEMO_PROFILE,
  DEMO_RODTEP_CALCULATIONS,
} from '../data/demoData';
import {
  OperationType,
  type ExportOrder,
  type RodtepCalculation,
  type UserProfile,
} from '../types';
import { FIELD_LIMITS, sanitizeId } from '../utils/format';

const LOCAL_KEYS = {
  orders: 'exportmitra_demo_orders_v1',
  profile: 'exportmitra_demo_profile_v1',
  rodtep: 'exportmitra_demo_rodtep_v1',
} as const;

function timestampToIso(value: unknown): string {
  if (value && typeof value === 'object' && 'toDate' in value) {
    return (value as Timestamp).toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

function clampString(val: string, maxLen: number): string {
  return (val || '').trim().slice(0, maxLen);
}

function clampNumber(val: number, min: number, max: number): number {
  const num = Number.isFinite(val) ? val : min;
  return Math.max(min, Math.min(max, num));
}

// ---------- LocalStorage Demo Mode Helpers ----------

export function loadLocalProfile(): UserProfile {
  try {
    const raw = localStorage.getItem(LOCAL_KEYS.profile);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<UserProfile>;
      return {
        ...DEMO_PROFILE,
        ...parsed,
        selectedMarketplaces: Array.isArray(parsed.selectedMarketplaces)
          ? parsed.selectedMarketplaces
          : DEMO_PROFILE.selectedMarketplaces,
        completedOnboardingSteps: Array.isArray(parsed.completedOnboardingSteps)
          ? parsed.completedOnboardingSteps
          : DEMO_PROFILE.completedOnboardingSteps,
      };
    }
  } catch {
    // Fall back to default demo profile
  }
  return { ...DEMO_PROFILE };
}

export function saveLocalProfile(profile: UserProfile): void {
  localStorage.setItem(LOCAL_KEYS.profile, JSON.stringify(profile));
}

export function loadLocalOrders(): ExportOrder[] {
  try {
    const raw = localStorage.getItem(LOCAL_KEYS.orders);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed as ExportOrder[];
    }
  } catch {
    // Fall back to seeded demo orders
  }
  return DEMO_ORDERS.map((order) => ({ ...order }));
}

export function saveLocalOrders(orders: ExportOrder[]): void {
  localStorage.setItem(LOCAL_KEYS.orders, JSON.stringify(orders));
}

export function loadLocalRodtep(): RodtepCalculation[] {
  try {
    const raw = localStorage.getItem(LOCAL_KEYS.rodtep);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed as RodtepCalculation[];
    }
  } catch {
    // Fall back to seeded demo calculations
  }
  return DEMO_RODTEP_CALCULATIONS.map((calc) => ({ ...calc }));
}

export function saveLocalRodtep(calcs: RodtepCalculation[]): void {
  localStorage.setItem(LOCAL_KEYS.rodtep, JSON.stringify(calcs));
}

export function resetLocalDemoData(): {
  profile: UserProfile;
  orders: ExportOrder[];
  rodtep: RodtepCalculation[];
} {
  const profile = { ...DEMO_PROFILE };
  const orders = DEMO_ORDERS.map((o) => ({ ...o }));
  const rodtep = DEMO_RODTEP_CALCULATIONS.map((c) => ({ ...c }));
  saveLocalProfile(profile);
  saveLocalOrders(orders);
  saveLocalRodtep(rodtep);
  return { profile, orders, rodtep };
}

// ---------- Firestore Cloud Helpers (Owner-Scoped & Validated) ----------

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  if (!db) return null;
  const safeUid = sanitizeId(uid);
  const path = `users/${safeUid}`;
  try {
    const snap = await getDoc(doc(db, 'users', safeUid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      ownerId: safeUid,
      businessName: String(data.businessName ?? ''),
      ownerName: String(data.ownerName ?? ''),
      email: String(data.email ?? ''),
      phone: String(data.phone ?? ''),
      city: String(data.city ?? ''),
      gstNumber: String(data.gstNumber ?? ''),
      iecNumber: String(data.iecNumber ?? ''),
      selectedMarketplaces: Array.isArray(data.selectedMarketplaces)
        ? data.selectedMarketplaces.slice(0, 10)
        : [],
      completedOnboardingSteps: Array.isArray(data.completedOnboardingSteps)
        ? data.completedOnboardingSteps.slice(0, 10)
        : [],
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createInitialUserProfile(
  uid: string,
  profile: UserProfile
): Promise<void> {
  if (!db) return;
  const safeUid = sanitizeId(uid);
  const path = `users/${safeUid}`;
  try {
    await setDoc(doc(db, 'users', safeUid), {
      ownerId: safeUid,
      businessName: clampString(profile.businessName, FIELD_LIMITS.businessName),
      ownerName: clampString(profile.ownerName, FIELD_LIMITS.ownerName),
      email: clampString(profile.email, FIELD_LIMITS.email),
      phone: clampString(profile.phone, FIELD_LIMITS.phone),
      city: clampString(profile.city, FIELD_LIMITS.city),
      gstNumber: clampString(profile.gstNumber, FIELD_LIMITS.gstNumber),
      iecNumber: clampString(profile.iecNumber, FIELD_LIMITS.iecNumber),
      selectedMarketplaces: profile.selectedMarketplaces.slice(0, 10),
      completedOnboardingSteps: profile.completedOnboardingSteps.slice(0, 10),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateUserProfileFields(
  uid: string,
  fields: Pick<
    UserProfile,
    'businessName' | 'ownerName' | 'email' | 'phone' | 'city' | 'gstNumber' | 'iecNumber'
  >,
  fallbackProfile: UserProfile
): Promise<void> {
  if (!db) return;
  const safeUid = sanitizeId(uid);
  const path = `users/${safeUid}`;
  try {
    const ref = doc(db, 'users', safeUid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await createInitialUserProfile(safeUid, { ...fallbackProfile, ...fields });
      return;
    }
    await updateDoc(ref, {
      businessName: clampString(fields.businessName, FIELD_LIMITS.businessName),
      ownerName: clampString(fields.ownerName, FIELD_LIMITS.ownerName),
      email: clampString(fields.email, FIELD_LIMITS.email),
      phone: clampString(fields.phone, FIELD_LIMITS.phone),
      city: clampString(fields.city, FIELD_LIMITS.city),
      gstNumber: clampString(fields.gstNumber, FIELD_LIMITS.gstNumber),
      iecNumber: clampString(fields.iecNumber, FIELD_LIMITS.iecNumber),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateUserOnboarding(
  uid: string,
  selectedMarketplaces: string[],
  completedOnboardingSteps: string[],
  fallbackProfile: UserProfile
): Promise<void> {
  if (!db) return;
  const safeUid = sanitizeId(uid);
  const path = `users/${safeUid}`;
  try {
    const ref = doc(db, 'users', safeUid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await createInitialUserProfile(safeUid, {
        ...fallbackProfile,
        selectedMarketplaces,
        completedOnboardingSteps,
      });
      return;
    }
    await updateDoc(ref, {
      selectedMarketplaces: selectedMarketplaces.slice(0, 10),
      completedOnboardingSteps: completedOnboardingSteps.slice(0, 10),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchUserOrders(uid: string): Promise<ExportOrder[]> {
  if (!db) return [];
  const safeUid = sanitizeId(uid);
  const path = `users/${safeUid}/orders`;
  try {
    const q = query(
      collection(db, 'users', safeUid, 'orders'),
      where('ownerId', '==', safeUid),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: safeUid,
          orderCode: String(data.orderCode ?? ''),
          productName: String(data.productName ?? ''),
          category: String(data.category ?? ''),
          destinationCountry: String(data.destinationCountry ?? ''),
          orderValueInr: Number(data.orderValueInr ?? 0),
          quantity: Number(data.quantity ?? 1),
          buyerName: String(data.buyerName ?? ''),
          hsCode: String(data.hsCode ?? ''),
          shipmentDate: String(data.shipmentDate ?? ''),
          docStatus: data.docStatus as ExportOrder['docStatus'],
          shipmentStatus: data.shipmentStatus as ExportOrder['shipmentStatus'],
          completedDocs: Array.isArray(data.completedDocs) ? data.completedDocs.slice(0, 10) : [],
          notRequiredDocs: Array.isArray(data.notRequiredDocs) ? data.notRequiredDocs.slice(0, 10) : [],
          notes: String(data.notes ?? ''),
          createdAt: timestampToIso(data.createdAt),
          updatedAt: timestampToIso(data.updatedAt),
        };
      })
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createCloudOrder(uid: string, order: ExportOrder): Promise<void> {
  if (!db) return;
  const safeUid = sanitizeId(uid);
  const safeOrderId = sanitizeId(order.id);
  const path = `users/${safeUid}/orders/${safeOrderId}`;
  try {
    await setDoc(doc(db, 'users', safeUid, 'orders', safeOrderId), {
      ownerId: safeUid,
      orderCode: clampString(order.orderCode, FIELD_LIMITS.orderCode),
      productName: clampString(order.productName, FIELD_LIMITS.productName),
      category: clampString(order.category, FIELD_LIMITS.category),
      destinationCountry: clampString(order.destinationCountry, FIELD_LIMITS.destinationCountry),
      orderValueInr: clampNumber(order.orderValueInr, 0, FIELD_LIMITS.maxValueInr),
      quantity: clampNumber(order.quantity, 1, FIELD_LIMITS.maxQuantity),
      buyerName: clampString(order.buyerName, FIELD_LIMITS.buyerName),
      hsCode: clampString(order.hsCode, FIELD_LIMITS.hsCode),
      shipmentDate: clampString(order.shipmentDate, FIELD_LIMITS.shipmentDate),
      docStatus: order.docStatus,
      shipmentStatus: order.shipmentStatus,
      completedDocs: order.completedDocs.slice(0, 10),
      notRequiredDocs: order.notRequiredDocs.slice(0, 10),
      notes: clampString(order.notes, FIELD_LIMITS.notes),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCloudOrderChecklist(
  uid: string,
  orderId: string,
  completedDocs: string[],
  notRequiredDocs: string[],
  docStatus: ExportOrder['docStatus']
): Promise<void> {
  if (!db) return;
  const safeUid = sanitizeId(uid);
  const safeOrderId = sanitizeId(orderId);
  const path = `users/${safeUid}/orders/${safeOrderId}`;
  try {
    await updateDoc(doc(db, 'users', safeUid, 'orders', safeOrderId), {
      completedDocs: completedDocs.slice(0, 10),
      notRequiredDocs: notRequiredDocs.slice(0, 10),
      docStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateCloudOrderStatus(
  uid: string,
  orderId: string,
  shipmentStatus: ExportOrder['shipmentStatus'],
  docStatus: ExportOrder['docStatus'],
  notes: string
): Promise<void> {
  if (!db) return;
  const safeUid = sanitizeId(uid);
  const safeOrderId = sanitizeId(orderId);
  const path = `users/${safeUid}/orders/${safeOrderId}`;
  try {
    await updateDoc(doc(db, 'users', safeUid, 'orders', safeOrderId), {
      shipmentStatus,
      docStatus,
      notes: clampString(notes, FIELD_LIMITS.notes),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCloudOrder(uid: string, orderId: string): Promise<void> {
  if (!db) return;
  const safeUid = sanitizeId(uid);
  const safeOrderId = sanitizeId(orderId);
  const path = `users/${safeUid}/orders/${safeOrderId}`;
  try {
    await deleteDoc(doc(db, 'users', safeUid, 'orders', safeOrderId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchUserRodtep(uid: string): Promise<RodtepCalculation[]> {
  if (!db) return [];
  const safeUid = sanitizeId(uid);
  const path = `users/${safeUid}/rodtepCalculations`;
  try {
    const q = query(
      collection(db, 'users', safeUid, 'rodtepCalculations'),
      where('ownerId', '==', safeUid),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: safeUid,
          category: String(data.category ?? ''),
          exportValueInr: Number(data.exportValueInr ?? 0),
          ratePercent: Number(data.ratePercent ?? 0),
          estimatedBenefitInr: Number(data.estimatedBenefitInr ?? 0),
          note: String(data.note ?? ''),
          createdAt: timestampToIso(data.createdAt),
        };
      })
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createCloudRodtep(
  uid: string,
  calc: RodtepCalculation
): Promise<void> {
  if (!db) return;
  const safeUid = sanitizeId(uid);
  const safeCalcId = sanitizeId(calc.id);
  const path = `users/${safeUid}/rodtepCalculations/${safeCalcId}`;
  try {
    await setDoc(doc(db, 'users', safeUid, 'rodtepCalculations', safeCalcId), {
      ownerId: safeUid,
      category: clampString(calc.category, FIELD_LIMITS.category),
      exportValueInr: clampNumber(calc.exportValueInr, 0, FIELD_LIMITS.maxValueInr),
      ratePercent: clampNumber(calc.ratePercent, 0, 100),
      estimatedBenefitInr: clampNumber(calc.estimatedBenefitInr, 0, FIELD_LIMITS.maxValueInr),
      note: clampString(calc.note, FIELD_LIMITS.rodtepNote),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteCloudRodtep(uid: string, calcId: string): Promise<void> {
  if (!db) return;
  const safeUid = sanitizeId(uid);
  const safeCalcId = sanitizeId(calcId);
  const path = `users/${safeUid}/rodtepCalculations/${safeCalcId}`;
  try {
    await deleteDoc(doc(db, 'users', safeUid, 'rodtepCalculations', safeCalcId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
