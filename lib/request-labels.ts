import type { OfferStatus, ServiceRequest } from '@/lib/types';

export const REQUEST_STATUS_LABELS: Record<ServiceRequest['status'], string> = {
  open: 'مفتوح لاستقبال العروض',
  accepted: 'تم قبول عرض',
  completed: 'مكتملة',
  cancelled: 'ملغي',
};

export const REQUEST_STATUS_STYLES: Record<ServiceRequest['status'], string> = {
  open: 'bg-blue-50 text-blue-700 ring-blue-200',
  accepted: 'bg-amber-50 text-amber-800 ring-amber-200',
  completed: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  cancelled: 'bg-slate-100 text-slate-600 ring-slate-200',
};

export const OFFER_STATUS_LABELS: Record<OfferStatus, string> = {
  pending: 'بانتظار الرد',
  accepted: 'مقبول',
  rejected: 'غير مقبول',
  withdrawn: 'مسحوب',
};

export const OFFER_STATUS_STYLES: Record<OfferStatus, string> = {
  pending: 'bg-blue-50 text-blue-700 ring-blue-200',
  accepted: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  rejected: 'bg-slate-100 text-slate-600 ring-slate-200',
  withdrawn: 'bg-slate-100 text-slate-600 ring-slate-200',
};

export const URGENCY_LABELS: Record<ServiceRequest['urgency'], string> = {
  normal: 'عادي',
  urgent: 'مستعجل',
};
