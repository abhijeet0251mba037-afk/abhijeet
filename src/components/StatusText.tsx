import React from 'react';
import { CheckCircle2, Clock, Truck, Package, ShieldCheck, AlertCircle } from 'lucide-react';
import type { DocStatus, ShipmentStatus } from '../types';

export const DocStatusLabel: React.FC<{ status: DocStatus }> = ({ status }) => {
  if (status === 'Completed') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        Completed
      </span>
    );
  }
  if (status === 'In Review') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F766E] whitespace-nowrap">
        <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
        In Review
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap">
      <Clock className="w-3.5 h-3.5 shrink-0" />
      Pending
    </span>
  );
};

export const ShipmentStatusLabel: React.FC<{ status: ShipmentStatus }> = ({ status }) => {
  if (status === 'Delivered') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        Delivered
      </span>
    );
  }
  if (status === 'In Transit') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0B2545] whitespace-nowrap">
        <Truck className="w-3.5 h-3.5 shrink-0" />
        In Transit
      </span>
    );
  }
  if (status === 'Customs Clearance') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap">
        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
        Customs Clearance
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 whitespace-nowrap">
      <Package className="w-3.5 h-3.5 shrink-0" />
      Preparing
    </span>
  );
};
