'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowLeft, Clock, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ErrorNotice } from '@/components/site/form-kit';
import { ContactCard } from '@/components/requests/contact-card';
import { formatDate, formatPrice, getErrorMessage } from '@/lib/format';
import { AGREEMENT_STAGE_LABELS, AGREEMENT_STAGE_STYLES } from '@/lib/agreements';
import { OFFER_STATUS_LABELS, OFFER_STATUS_STYLES } from '@/lib/request-labels';
import type { RequestView } from '@/lib/requests';
import { supabase } from '@/lib/supabase/client';
import { cn } from '@/lib/utils';
import type { AgreementStage, Offer } from '@/lib/types';

export interface MyOfferItem {
  offer: Offer;
  request: RequestView | null;
  agreementStage: AgreementStage | null;
}

export function MyOfferCard({ item, onWithdrawn }: { item: MyOfferItem; onWithdrawn: () => void }) {
  const { offer, request, agreementStage } = item;
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const withdraw = async () => {
    setError(null);
    setBusy(true);
    const { error: updateError } = await supabase
      .from('offers')
      .update({ status: 'withdrawn' })
      .eq('id', offer.id);
    setBusy(false);
    if (updateError) {
      setError(getErrorMessage(updateError, 'تعذّر سحب العرض، حاول مرة أخرى'));
      return;
    }
    onWithdrawn();
  };

  return (
    <article
      className={cn(
        'rounded-2xl border bg-white p-5 shadow-sm sm:p-6',
        offer.status === 'accepted' ? 'border-emerald-300 ring-1 ring-emerald-200' : 'border-border/70'
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">قُدّم في {formatDate(offer.created_at)}</p>
          <h2 className="mt-1 text-lg font-bold text-foreground">
            {request ? request.title : 'طلب لم يعد متاحاً'}
          </h2>
          {request && <p className="mt-1 text-sm text-muted-foreground">{request.categoryName} · {request.locationName}</p>}
        </div>
        <span
          className={cn(
            'inline-flex shrink-0 items-center rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset',
            OFFER_STATUS_STYLES[offer.status]
          )}
        >
          {OFFER_STATUS_LABELS[offer.status]}
        </span>
      </div>

      {agreementStage && (
        <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-accent/40 px-4 py-3">
          <span className="text-sm text-muted-foreground">حالة الاتفاق</span>
          <span
            className={cn(
              'inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset',
              AGREEMENT_STAGE_STYLES[agreementStage]
            )}
          >
            {AGREEMENT_STAGE_LABELS[agreementStage]}
          </span>
        </div>
      )}

      <div className="mt-5 grid gap-4 rounded-xl bg-accent/50 p-4 sm:grid-cols-2">
        <div>
          <p className="text-xs text-muted-foreground">السعر</p>
          <p className="mt-1 font-bold text-primary-dark">{formatPrice(offer.price)}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">المدة</p>
          <p className="mt-1 flex items-center gap-1.5 font-semibold text-foreground">
            <Clock className="h-4 w-4 text-primary" />
            {offer.estimated_duration}
          </p>
        </div>
      </div>

      <ErrorNotice message={error} />

      {offer.status === 'accepted' && request && (
        <div className="mt-5 rounded-xl border border-emerald-200 bg-white p-4 sm:p-5">
          <p className="mb-4 text-sm font-semibold text-foreground">بيانات تواصل الزبون</p>
          <ContactCard requestId={request.id} requestTitle={request.title} />
        </div>
      )}

      <div className="mt-5 flex flex-col gap-3 border-t border-border/60 pt-5 sm:flex-row sm:items-center sm:justify-between">
        {offer.status === 'pending' && !confirming && (
          <Button variant="outline" onClick={() => setConfirming(true)}>
            سحب العرض
          </Button>
        )}
        {offer.status === 'pending' && confirming && (
          <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-foreground">هل تريد سحب عرضك؟ لن يراه الزبون بعد الآن.</p>
            <div className="flex shrink-0 gap-2">
              <Button variant="ghost" onClick={() => setConfirming(false)} disabled={busy}>
                تراجع
              </Button>
              <Button variant="destructive" onClick={withdraw} disabled={busy}>
                {busy && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}
                نعم، اسحب العرض
              </Button>
            </div>
          </div>
        )}
        {offer.status !== 'pending' && <span />}
        {request && (
          <Button asChild variant="ghost" className="text-primary">
            <Link href={`/requests/${request.id}`}>
              عرض تفاصيل الطلب
              <ArrowLeft className="mr-2 h-4 w-4" />
            </Link>
          </Button>
        )}
      </div>
    </article>
  );
}
