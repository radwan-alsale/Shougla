'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Loader2, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ErrorNotice, Field, SuccessNotice, textareaClass } from '@/components/site/form-kit';
import { formatDate, getErrorMessage } from '@/lib/format';
import { supabase } from '@/lib/supabase/client';
import { cn } from '@/lib/utils';
import type { Review, ServiceRequest } from '@/lib/types';

const MIN_REVIEW_LENGTH = 10;

export function ReviewSection({
  request,
  viewerId,
  viewerIsCustomer,
}: {
  request: Pick<ServiceRequest, 'id' | 'status' | 'customer_id' | 'accepted_offer_id'>;
  viewerId: string;
  viewerIsCustomer: boolean;
}) {
  const [review, setReview] = useState<Review | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [professionalId, setProfessionalId] = useState<string | null>(null);
  const [rating, setRating] = useState(0);
  const [hovered, setHovered] = useState(0);
  const [text, setText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (request.status !== 'completed') return;
    let active = true;
    (async () => {
      const [reviewRes, offerRes] = await Promise.all([
        supabase.from('reviews').select('*').eq('request_id', request.id).maybeSingle(),
        request.accepted_offer_id
          ? supabase.from('offers').select('professional_id').eq('id', request.accepted_offer_id).maybeSingle()
          : Promise.resolve({ data: null, error: null }),
      ]);
      if (!active) return;
      if (reviewRes.error) {
        setError(getErrorMessage(reviewRes.error, 'تعذّر تحميل التقييم'));
        return;
      }
      setReview((reviewRes.data as Review | null) ?? null);
      setProfessionalId((offerRes.data as { professional_id: string } | null)?.professional_id ?? null);
    })();
    return () => {
      active = false;
    };
  }, [request.id, request.status, request.accepted_offer_id]);

  if (request.status !== 'completed') return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (rating < 1) return setError('يرجى اختيار عدد النجوم');
    if (text.trim().length < MIN_REVIEW_LENGTH) return setError(`يرجى كتابة تعليق من ${MIN_REVIEW_LENGTH} أحرف على الأقل`);
    if (!professionalId) return setError('تعذّر تحديد المعلم لهذا الطلب');

    setSubmitting(true);
    const { data, error: insertError } = await supabase
      .from('reviews')
      .insert({
        request_id: request.id,
        customer_id: viewerId,
        professional_id: professionalId,
        rating,
        review_text: text.trim(),
      })
      .select('*')
      .single();
    setSubmitting(false);

    if (insertError || !data) {
      setError(getErrorMessage(insertError, 'تعذّر حفظ التقييم، حاول مرة أخرى'));
      return;
    }
    setReview(data as Review);
    setSubmitted(true);
  };

  const shell = 'rounded-3xl border border-border/70 bg-white p-6 shadow-sm sm:p-8';

  if (review === undefined) {
    return (
      <section className={cn(shell, 'flex justify-center')}>
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </section>
    );
  }

  if (review) {
    return (
      <section className={shell}>
        <h2 className="text-lg font-bold text-foreground">التقييم</h2>
        {submitted && <div className="mt-4"><SuccessNotice message="شكراً! تم حفظ تقييمك." /></div>}
        <div className="mt-5 space-y-3">
          <div className="flex items-center gap-1" aria-label={`${review.rating} من 5`}>
            {Array.from({ length: 5 }).map((_, i) => (
              <Star
                key={i}
                className={cn('h-5 w-5', i < review.rating ? 'fill-amber-400 text-amber-400' : 'text-border')}
              />
            ))}
          </div>
          <p className="whitespace-pre-line leading-relaxed text-foreground">{review.review_text}</p>
          <p className="text-xs text-muted-foreground">{formatDate(review.created_at)}</p>
        </div>
      </section>
    );
  }

  if (!viewerIsCustomer) {
    return (
      <section className={shell}>
        <h2 className="text-lg font-bold text-foreground">التقييم</h2>
        <p className="mt-3 text-sm text-muted-foreground">لم يقم الزبون بتقييم هذه الشغلة بعد.</p>
      </section>
    );
  }

  return (
    <section className={shell}>
      <h2 className="text-lg font-bold text-foreground">قيّم المعلم</h2>
      <p className="mt-2 text-sm text-muted-foreground">رأيك يساعد الزبائن الآخرين على اختيار المعلم المناسب.</p>
      <form onSubmit={handleSubmit} className="mt-6 space-y-6">
        <ErrorNotice message={error} />
        <div className="space-y-3">
          <p className="text-sm font-semibold text-foreground">عدد النجوم</p>
          <div className="flex gap-1" onMouseLeave={() => setHovered(0)}>
            {[1, 2, 3, 4, 5].map((value) => {
              const active = value <= (hovered || rating);
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => setRating(value)}
                  onMouseEnter={() => setHovered(value)}
                  aria-label={`${value} من 5`}
                  className="rounded-lg p-1 transition hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  <Star className={cn('h-9 w-9 transition', active ? 'fill-amber-400 text-amber-400' : 'text-border')} />
                </button>
              );
            })}
          </div>
        </div>
        <Field label="تعليقك" htmlFor="review-text">
          <textarea
            id="review-text"
            required
            maxLength={1000}
            rows={4}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="كيف كان الالتزام بالموعد، وجودة العمل، والتعامل؟"
            className={textareaClass}
          />
        </Field>
        <div className="flex justify-end">
          <Button type="submit" disabled={submitting} className="h-12 px-8 font-semibold">
            {submitting && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}
            أرسل التقييم
          </Button>
        </div>
      </form>
    </section>
  );
}
