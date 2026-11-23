'use client';

import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ErrorNotice } from '@/components/site/form-kit';
import {
  AGREEMENT_EVENT_LABELS,
  AGREEMENT_STAGE_LABELS,
  fetchAgreementByRequestId,
  fetchAgreementEvents,
} from '@/lib/agreements';
import { formatDate, formatPrice, getErrorMessage } from '@/lib/format';
import { REQUEST_STATUS_LABELS } from '@/lib/request-labels';
import type { AdminRequestRow, AgreementEvent } from '@/lib/types';

const dateTimeFormatter = new Intl.DateTimeFormat('ar-SY', { dateStyle: 'medium', timeStyle: 'short' });

function formatTimestamp(value: string | null): string {
  return value ? dateTimeFormatter.format(new Date(value)) : 'لم يحدث بعد';
}

export function AdminRequestDialog({ row, onClose }: { row: AdminRequestRow; onClose: () => void }) {
  const [events, setEvents] = useState<AgreementEvent[] | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const agreement = await fetchAgreementByRequestId(row.request_id);
        const list = agreement ? await fetchAgreementEvents(agreement.id) : [];
        if (!active) return;
        setError(null);
        setEvents(list);
      } catch (err) {
        if (!active) return;
        setError(getErrorMessage(err, 'تعذّر تحميل سجل الشغلة'));
      }
    })();
    return () => {
      active = false;
    };
  }, [row.request_id]);

  const fields: Array<{ label: string; value: string }> = [
    { label: 'حالة الطلب', value: REQUEST_STATUS_LABELS[row.request_status] },
    { label: 'مرحلة الاتفاق', value: row.agreement_stage ? AGREEMENT_STAGE_LABELS[row.agreement_stage] : 'لا يوجد اتفاق' },
    { label: 'الزبون', value: row.customer_name?.trim() || 'بدون اسم' },
    { label: 'المعلم', value: row.professional_name?.trim() || 'لم يُختر بعد' },
    { label: 'السعر المتفق عليه', value: row.agreed_price !== null ? formatPrice(row.agreed_price) : 'لم يُحدد' },
    { label: 'موعد الشغلة', value: row.expected_service_date ? formatDate(row.expected_service_date) : 'لم يُحدد' },
    { label: 'عدد العروض', value: String(row.offer_count) },
    { label: 'تسجيل الاتفاق', value: formatTimestamp(row.agreement_recorded_at) },
    { label: 'تأكيد الزبون للاتفاق', value: formatTimestamp(row.customer_confirmed_at) },
    { label: 'إعلان الإتمام من المعلم', value: formatTimestamp(row.professional_completed_at) },
    { label: 'تأكيد إتمام الزبون', value: formatTimestamp(row.customer_completed_confirmed_at) },
  ];

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold text-foreground">{row.title}</DialogTitle>
          <DialogDescription>{row.category_name ?? 'بدون فئة'}</DialogDescription>
        </DialogHeader>

        <dl className="grid gap-3 sm:grid-cols-2">
          {fields.map((field) => (
            <div key={field.label} className="rounded-xl bg-accent/50 p-4">
              <dt className="text-xs text-muted-foreground">{field.label}</dt>
              <dd className="mt-1 text-sm font-semibold text-foreground">{field.value}</dd>
            </div>
          ))}
        </dl>

        {row.dispute_note && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-relaxed text-amber-900">
            <p className="font-semibold">آخر ملاحظة من الزبون</p>
            <p className="mt-1 whitespace-pre-line">{row.dispute_note}</p>
          </div>
        )}

        <section className="space-y-3">
          <h3 className="text-sm font-bold text-foreground">سجل الشغلة</h3>
          <ErrorNotice message={error} />
          {!error && events === undefined && (
            <div className="flex justify-center py-6 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin" />
            </div>
          )}
          {events && events.length === 0 && <p className="text-sm text-muted-foreground">لا توجد أحداث مسجلة.</p>}
          {events && events.length > 0 && (
            <ol className="space-y-3 border-s-2 border-border ps-5">
              {events.map((event) => (
                <li key={event.id} className="relative">
                  <span className="absolute -start-[27px] top-1.5 h-2.5 w-2.5 rounded-full bg-primary" />
                  <p className="text-sm font-semibold text-foreground">{AGREEMENT_EVENT_LABELS[event.event_type]}</p>
                  <p className="text-xs text-muted-foreground">{formatTimestamp(event.created_at)}</p>
                  {event.details.note && (
                    <p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">{event.details.note}</p>
                  )}
                </li>
              ))}
            </ol>
          )}
        </section>
      </DialogContent>
    </Dialog>
  );
}
