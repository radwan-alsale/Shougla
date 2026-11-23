'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Clock, Loader2, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ErrorNotice } from '@/components/site/form-kit';
import { formatDate, formatPrice, formatRating, getErrorMessage } from '@/lib/format';
import { OFFER_STATUS_LABELS, OFFER_STATUS_STYLES } from '@/lib/request-labels';
import { supabase } from '@/lib/supabase/client';
import { cn } from '@/lib/utils';
import type { RequestOffer, ServiceRequest } from '@/lib/types';

interface CustomerOffersProps {
  requestId: string;
  requestStatus: ServiceRequest['status'];
  offers: RequestOffer[];
  onAccepted: () => void;
}

export function CustomerOffers({ requestId, requestStatus, offers, onAccepted }: CustomerOffersProps) {
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [acceptingId, setAcceptingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const acceptOffer = async (offerId: string) => {
    setError(null);
    setAcceptingId(offerId);
    const { error: rpcError } = await supabase.rpc('accept_offer', { p_offer_id: offerId });
    setAcceptingId(null);
    setConfirmingId(null);
    if (rpcError) {
      setError(getErrorMessage(rpcError, 'تعذّر قبول العرض، حاول مرة أخرى'));
      return;
    }
    onAccepted();
  };

  if (offers.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-white px-6 py-12 text-center">
        <p className="font-semibold text-foreground">لم تصل عروض بعد</p>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          سيصلك إشعار فور تقديم أي معلم لعرضه على شغلتك.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <ErrorNotice message={error} />
      {offers.map((offer) => {
        const canAccept = requestStatus === 'open' && offer.status === 'pending';
        const isConfirming = confirmingId === offer.id;
        const isAccepting = acceptingId === offer.id;
        return (
          <article
            key={offer.id}
            className={cn(
              'rounded-2xl border bg-white p-5 shadow-sm transition sm:p-6',
              offer.status === 'accepted' ? 'border-emerald-300 ring-1 ring-emerald-200' : 'border-border/70'
            )}
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                {offer.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={offer.avatar_url} alt="" className="h-12 w-12 rounded-2xl object-cover" />
                ) : (
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-lg font-bold text-primary-foreground">
                    {(offer.professional_name ?? 'م').charAt(0)}
                  </div>
                )}
                <div>
                  <Link
                    href={`/professionals/${offer.professional_id}`}
                    className="font-bold text-foreground underline-offset-4 transition hover:text-primary hover:underline"
                  >
                    {offer.professional_name?.trim() || 'معلم'}
                  </Link>
                  <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {formatRating(offer.avg_rating)} ({offer.review_count} تقييم)
                  </p>
                </div>
              </div>
              <span
                className={cn(
                  'inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset',
                  OFFER_STATUS_STYLES[offer.status]
                )}
              >
                {OFFER_STATUS_LABELS[offer.status]}
              </span>
            </div>

            <div className="mt-5 grid gap-4 rounded-xl bg-accent/50 p-4 sm:grid-cols-2">
              <div>
                <p className="text-xs text-muted-foreground">السعر المقترح</p>
                <p className="mt-1 text-lg font-bold text-primary-dark">{formatPrice(offer.price)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">المدة المتوقعة</p>
                <p className="mt-1 flex items-center gap-1.5 font-semibold text-foreground">
                  <Clock className="h-4 w-4 text-primary" />
                  {offer.estimated_duration}
                </p>
              </div>
            </div>

            <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{offer.description}</p>
            <p className="mt-3 text-xs text-muted-foreground/80">قُدّم في {formatDate(offer.created_at)}</p>

            {canAccept && (
              <div className="mt-5 border-t border-border/60 pt-5">
                {isConfirming ? (
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm leading-relaxed text-foreground">
                      بعد القبول تُرفض بقية العروض، وتظهر بيانات التواصل مع المعلم لك فقط.
                    </p>
                    <div className="flex shrink-0 gap-2">
                      <Button variant="ghost" onClick={() => setConfirmingId(null)} disabled={isAccepting}>
                        تراجع
                      </Button>
                      <Button onClick={() => acceptOffer(offer.id)} disabled={isAccepting}>
                        {isAccepting && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}
                        تأكيد القبول
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex justify-end">
                    <Button onClick={() => setConfirmingId(offer.id)}>اقبل هذا العرض</Button>
                  </div>
                )}
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
