'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { Banknote, CalendarDays, CheckCheck, Handshake, Loader2, Play, XCircle, type LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ErrorNotice } from '@/components/site/form-kit';
import { AgreementDisputeForm, AgreementTermsForm } from '@/components/requests/agreement-forms';
import { AGREEMENT_STAGE_LABELS, AGREEMENT_STAGE_STYLES, fetchAgreementByRequestId } from '@/lib/agreements';
import { formatDate, formatPrice, getErrorMessage } from '@/lib/format';
import { supabase } from '@/lib/supabase/client';
import { cn } from '@/lib/utils';
import type { ServiceAgreement } from '@/lib/types';

type ConfirmKey = 'not_reached' | 'cancel' | 'complete_service' | 'complete_request';

const CONFIRM_COPY: Record<ConfirmKey, { message: string; action: string }> = {
  not_reached: {
    message: 'هل تأكد أنكم لم تتفقا؟ ستُغلق هذه الشغلة ولن يمكن متابعتها.',
    action: 'نعم، لم نتفق',
  },
  cancel: {
    message: 'هل تريد إلغاء هذه الشغلة؟ لن يمكن التراجع عن الإلغاء.',
    action: 'نعم، ألغِ الشغلة',
  },
  complete_service: {
    message: 'هل أنهيت الشغلة؟ بعدها يطلب النظام من الزبون تأكيد الإتمام.',
    action: 'نعم، أنهيت الشغلة',
  },
  complete_request: {
    message: 'هل تم إنجاز الشغلة فعلاً؟ بعد التأكيد يمكنك ترك تقييم للمعلم.',
    action: 'نعم، تم إنجازها',
  },
};

interface AgreementPanelProps {
  requestId: string;
  viewerIsCustomer: boolean;
  onChanged: () => void;
}

interface ActionButton {
  label: string;
  onClick: () => void;
  icon?: LucideIcon;
  variant?: 'default' | 'outline' | 'ghost';
}

function describeStage(agreement: ServiceAgreement, isCustomer: boolean): string {
  const recorded = agreement.agreement_recorded_at !== null;
  switch (agreement.stage) {
    case 'awaiting_agreement':
      if (isCustomer) {
        if (recorded) return 'سجّل المعلم الاتفاق. راجع السعر والموعد، ثم أكد الاتفاق أو أبلغ عن خطأ.';
        if (agreement.dispute_note) return 'أرسلت ملاحظتك، وبانتظار المعلم لإعادة تسجيل الاتفاق.';
        return 'بانتظار المعلم لتسجيل الاتفاق على السعر والموعد.';
      }
      if (recorded) return 'سجّلت الاتفاق. يبقى معلقاً حتى يؤكده الزبون.';
      return 'سجّل الاتفاق مع الزبون على السعر والموعد. لن يُعتمد الاتفاق قبل تأكيد الزبون.';
    case 'agreement_confirmed':
      return isCustomer
        ? 'تم تأكيد الاتفاق من الطرفين. بانتظار بدء المعلم للشغلة.'
        : 'أكد الزبون الاتفاق. ابدأ الشغلة عندما تبدأ العمل فعلياً.';
    case 'in_progress':
      return isCustomer ? 'الشغلة قيد التنفيذ.' : 'الشغلة قيد التنفيذ. حدّد إتمامها عند الانتهاء.';
    case 'completed_awaiting_confirmation':
      return isCustomer
        ? 'أعلن المعلم أنه أنهى الشغلة. أكّد ذلك إذا تمت الشغلة فعلاً.'
        : 'أعلنت إتمام الشغلة. بانتظار تأكيد الزبون.';
    case 'completed_confirmed':
      return isCustomer
        ? 'تمت الشغلة وتم تأكيد إتمامها. يمكنك ترك تقييم أدناه.'
        : 'تمت الشغلة وأكدها الزبون.';
    case 'cancelled':
      return 'ألغيت هذه الشغلة.';
    case 'agreement_not_reached':
      return 'لم يتم الاتفاق على هذه الشغلة.';
  }
}

export function AgreementPanel({ requestId, viewerIsCustomer, onChanged }: AgreementPanelProps) {
  const [agreement, setAgreement] = useState<ServiceAgreement | null | undefined>(undefined);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmKey, setConfirmKey] = useState<ConfirmKey | null>(null);
  const [disputeOpen, setDisputeOpen] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const row = await fetchAgreementByRequestId(requestId);
        if (!active) return;
        setLoadError(null);
        setAgreement(row);
      } catch (err) {
        if (!active) return;
        setLoadError(getErrorMessage(err, 'تعذّر تحميل حالة الاتفاق'));
      }
    })();
    return () => {
      active = false;
    };
  }, [requestId, refreshKey]);

  const run = async (rpc: string, params: Record<string, unknown>) => {
    setBusy(true);
    setActionError(null);
    const { error } = await supabase.rpc(rpc, params);
    setBusy(false);
    if (error) {
      setActionError(getErrorMessage(error, 'تعذّر تنفيذ الإجراء، حاول مرة أخرى'));
      return;
    }
    setConfirmKey(null);
    setDisputeOpen(false);
    setRefreshKey((k) => k + 1);
    onChanged();
  };

  const runConfirmed = (key: ConfirmKey) => {
    const rpcByKey: Record<ConfirmKey, string> = {
      not_reached: 'mark_agreement_not_reached',
      cancel: 'cancel_service',
      complete_service: 'mark_service_completed',
      complete_request: 'complete_request',
    };
    return run(rpcByKey[key], { p_request_id: requestId });
  };

  if (loadError) return <ErrorNotice message={loadError} />;
  if (agreement === undefined) {
    return (
      <div className="flex justify-center py-10 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  }
  if (agreement === null) return null;

  const stage = agreement.stage;
  const awaiting = stage === 'awaiting_agreement';
  const recorded = agreement.agreement_recorded_at !== null;

  const buttons: ActionButton[] = [];
  if (viewerIsCustomer) {
    if (awaiting && recorded) {
      buttons.push({ label: 'أؤكد الاتفاق', icon: CheckCheck, onClick: () => run('confirm_agreement', { p_request_id: requestId }) });
      buttons.push({ label: 'التفاصيل غير صحيحة', variant: 'outline', onClick: () => setDisputeOpen(true) });
    }
    if (awaiting) buttons.push({ label: 'لم نتفق', variant: 'ghost', onClick: () => setConfirmKey('not_reached') });
    if (stage === 'agreement_confirmed' || stage === 'in_progress') {
      buttons.push({ label: 'إلغاء الشغلة', variant: 'ghost', icon: XCircle, onClick: () => setConfirmKey('cancel') });
    }
    if (stage === 'completed_awaiting_confirmation') {
      buttons.push({ label: 'نعم، تم إنجازها', icon: CheckCheck, onClick: () => setConfirmKey('complete_request') });
    }
  } else {
    if (stage === 'agreement_confirmed') {
      buttons.push({ label: 'بدء الشغلة', icon: Play, onClick: () => run('start_service', { p_request_id: requestId }) });
    }
    if (stage === 'agreement_confirmed' || stage === 'in_progress') {
      buttons.push({ label: 'تم إنجاز الشغلة', icon: CheckCheck, onClick: () => setConfirmKey('complete_service') });
      buttons.push({ label: 'إلغاء الشغلة', variant: 'ghost', icon: XCircle, onClick: () => setConfirmKey('cancel') });
    }
    if (awaiting) buttons.push({ label: 'لم نتفق', variant: 'ghost', onClick: () => setConfirmKey('not_reached') });
  }

  const showTermsForm = awaiting && !viewerIsCustomer;
  const showButtons = confirmKey === null && !disputeOpen && buttons.length > 0;

  return (
    <section className="space-y-6 rounded-3xl border border-border/70 bg-white p-6 shadow-sm sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-foreground">حالة الاتفاق</h2>
        <span
          className={cn(
            'inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset',
            AGREEMENT_STAGE_STYLES[stage]
          )}
        >
          {AGREEMENT_STAGE_LABELS[stage]}
        </span>
      </div>

      <p className="text-sm leading-relaxed text-muted-foreground">{describeStage(agreement, viewerIsCustomer)}</p>

      <dl className="grid gap-4 rounded-2xl bg-accent/50 p-5 sm:grid-cols-2">
        <DetailItem icon={Banknote} label="السعر المتفق عليه">
          {agreement.agreed_price !== null ? formatPrice(agreement.agreed_price) : 'لم يُحدد بعد'}
        </DetailItem>
        <DetailItem icon={CalendarDays} label="موعد الشغلة">
          {agreement.expected_service_date ? formatDate(agreement.expected_service_date) : 'لم يُحدد بعد'}
        </DetailItem>
      </dl>

      {awaiting && !recorded && agreement.dispute_note && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm leading-relaxed text-amber-900">
          <p className="font-semibold">ملاحظة الزبون على الاتفاق السابق</p>
          <p className="mt-1 whitespace-pre-line">{agreement.dispute_note}</p>
        </div>
      )}

      <ErrorNotice message={actionError} />

      {showTermsForm && (
        <div className="space-y-4 border-t border-border/70 pt-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Handshake className="h-4 w-4 text-primary" />
            {recorded ? 'تعديل تفاصيل الاتفاق' : 'تسجيل الاتفاق'}
          </div>
          <AgreementTermsForm
            initialPrice={agreement.agreed_price}
            initialDate={agreement.expected_service_date}
            submitLabel={recorded ? 'تحديث تفاصيل الاتفاق' : 'تسجيل الاتفاق'}
            busy={busy}
            onSubmit={(price, serviceDate) =>
              run('record_agreement', {
                p_request_id: requestId,
                p_price: price,
                p_service_date: serviceDate,
              })
            }
          />
        </div>
      )}

      {disputeOpen && viewerIsCustomer && (
        <div className="border-t border-border/70 pt-6">
          <AgreementDisputeForm
            busy={busy}
            onSubmit={(note) => run('report_agreement_issue', { p_request_id: requestId, p_note: note })}
            onCancel={() => setDisputeOpen(false)}
          />
        </div>
      )}

      {confirmKey && (
        <div className="flex flex-col gap-3 rounded-2xl bg-slate-50 p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm leading-relaxed text-foreground">{CONFIRM_COPY[confirmKey].message}</p>
          <div className="flex shrink-0 gap-2">
            <Button variant="ghost" onClick={() => setConfirmKey(null)} disabled={busy}>
              تراجع
            </Button>
            <Button
              variant={confirmKey === 'cancel' || confirmKey === 'not_reached' ? 'destructive' : 'default'}
              onClick={() => runConfirmed(confirmKey)}
              disabled={busy}
            >
              {busy && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}
              {CONFIRM_COPY[confirmKey].action}
            </Button>
          </div>
        </div>
      )}

      {showButtons && (
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          {buttons.map((button) => {
            const Icon = button.icon;
            return (
              <Button
                key={button.label}
                variant={button.variant ?? 'default'}
                onClick={button.onClick}
                disabled={busy}
                className="h-11 font-semibold"
              >
                {busy ? <Loader2 className="ml-2 h-4 w-4 animate-spin" /> : Icon && <Icon className="ml-2 h-4 w-4" />}
                {button.label}
              </Button>
            );
          })}
        </div>
      )}
    </section>
  );
}

function DetailItem({ icon: Icon, label, children }: { icon: LucideIcon; label: string; children: ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-primary">
        <Icon className="h-4 w-4" />
      </div>
      <div>
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd className="mt-1 font-semibold text-foreground">{children}</dd>
      </div>
    </div>
  );
}
