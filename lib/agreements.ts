import { supabase } from '@/lib/supabase/client';
import type { AgreementEvent, AgreementStage, ServiceAgreement } from '@/lib/types';

export const AGREEMENT_STAGE_LABELS: Record<AgreementStage, string> = {
  awaiting_agreement: 'بانتظار الاتفاق',
  agreement_confirmed: 'تم تأكيد الاتفاق',
  in_progress: 'الشغلة قيد التنفيذ',
  completed_awaiting_confirmation: 'بانتظار تأكيد الإتمام',
  completed_confirmed: 'مكتملة ومؤكدة',
  cancelled: 'ملغاة',
  agreement_not_reached: 'لم يتم الاتفاق',
};

export const AGREEMENT_STAGE_STYLES: Record<AgreementStage, string> = {
  awaiting_agreement: 'bg-amber-50 text-amber-800 ring-amber-200',
  agreement_confirmed: 'bg-sky-50 text-sky-800 ring-sky-200',
  in_progress: 'bg-blue-50 text-blue-800 ring-blue-200',
  completed_awaiting_confirmation: 'bg-teal-50 text-teal-800 ring-teal-200',
  completed_confirmed: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  cancelled: 'bg-slate-100 text-slate-600 ring-slate-200',
  agreement_not_reached: 'bg-rose-50 text-rose-700 ring-rose-200',
};

export const AGREEMENT_EVENT_LABELS: Record<AgreementEvent['event_type'], string> = {
  agreement_recorded: 'سجّل المعلم الاتفاق',
  agreement_confirmed: 'أكد الزبون الاتفاق',
  agreement_disputed: 'أبلغ الزبون عن تفاصيل غير صحيحة',
  agreement_not_reached: 'لم يتم الاتفاق',
  service_started: 'بدأت الشغلة',
  service_completed: 'أعلن المعلم إتمام الشغلة',
  service_completion_confirmed: 'أكد الزبون إتمام الشغلة',
  service_cancelled: 'تم إلغاء الشغلة',
};

export async function fetchAgreementByRequestId(requestId: string): Promise<ServiceAgreement | null> {
  const { data, error } = await supabase
    .from('service_agreements')
    .select('*')
    .eq('request_id', requestId)
    .maybeSingle();
  if (error) throw error;
  return (data as ServiceAgreement | null) ?? null;
}

export async function fetchAgreementsByRequestIds(requestIds: string[]): Promise<Map<string, ServiceAgreement>> {
  const map = new Map<string, ServiceAgreement>();
  if (requestIds.length === 0) return map;
  const { data, error } = await supabase
    .from('service_agreements')
    .select('*')
    .in('request_id', requestIds);
  if (error) throw error;
  for (const row of (data ?? []) as ServiceAgreement[]) {
    map.set(row.request_id, row);
  }
  return map;
}

export async function fetchAgreementEvents(agreementId: string): Promise<AgreementEvent[]> {
  const { data, error } = await supabase
    .from('service_agreement_events')
    .select('*')
    .eq('agreement_id', agreementId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as AgreementEvent[];
}
