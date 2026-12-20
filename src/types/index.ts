export type PageRoute =
  | 'dashboard'
  | 'documentation'
  | 'orders'
  | 'rodtep'
  | 'amazon'
  | 'shipping'
  | 'profile';

export type DocStatus = 'Completed' | 'Pending' | 'In Review';

export type ShipmentStatus =
  | 'Preparing'
  | 'Customs Clearance'
  | 'In Transit'
  | 'Delivered';

export type ChecklistItemStatus = 'Completed' | 'Pending' | 'Not Required / To Be Verified';

export interface RequiredDocumentDef {
  id: string;
  title: string;
  shortDesc: string;
  authorityHint: string;
  conditional?: boolean;
}

export interface ExportOrder {
  id: string;
  ownerId?: string;
  orderCode: string;
  productName: string;
  category: string;
  destinationCountry: string;
  orderValueInr: number;
  quantity: number;
  buyerName: string;
  hsCode: string;
  shipmentDate: string;
  docStatus: DocStatus;
  shipmentStatus: ShipmentStatus;
  completedDocs: string[];
  notRequiredDocs: string[];
  notes: string;
  isDemo?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface RodtepCalculation {
  id: string;
  ownerId?: string;
  category: string;
  exportValueInr: number;
  ratePercent: number;
  estimatedBenefitInr: number;
  note: string;
  createdAt: string;
}

export interface UserProfile {
  ownerId?: string;
  businessName: string;
  ownerName: string;
  email: string;
  phone: string;
  city: string;
  gstNumber: string;
  iecNumber: string;
  selectedMarketplaces: string[];
  completedOnboardingSteps: string[];
}

export interface ShippingOption {
  id: string;
  provider: string;
  serviceName: string;
  deliveryDays: string;
  baseCostPerKgInr: number;
  baseHandlingInr: number;
  trackingStatus: string;
  bestFor: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}
