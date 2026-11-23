'use client';

import { useState, type FormEvent } from 'react';
import { Loader2, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ErrorNotice, Field, fieldClass, SuccessNotice, textareaClass } from '@/components/site/form-kit';
import { getErrorMessage } from '@/lib/format';
import { supabase } from '@/lib/supabase/client';

interface OfferFormProps {
  requestId: string;
  professionalId: string;
  onSubmitted: () => void;
}

export function OfferForm({ requestId, professionalId, onSubmitted }: OfferFormProps) {
  const [price, setPrice] = useState('');
  const [duration, setDuration] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const numericPrice = Number(price);
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) return setError('يرجى إدخال سعر صحيح أكبر من صفر');
    if (duration.trim().length < 2) return setError('يرجى تحديد المدة المتوقعة للإنجاز');
    if (description.trim().length < 15) return setError('يرجى توضيح ما ستقوم به في العرض (15 حرفاً على الأقل)');

    setSubmitting(true);
    const { error: insertError } = await supabase.from('offers').insert({
      request_id: requestId,
      professional_id: professionalId,
      price: numericPrice,
      estimated_duration: duration.trim(),
      description: description.trim(),
    });
    setSubmitting(false);

    if (insertError) {
      setError(getErrorMessage(insertError, 'تعذّر إرسال العرض، تأكد أن الطلب ما زال مفتوحاً'));
      return;
    }
    setSuccess('تم إرسال عرضك. سيصل الزبون إشعار به.');
    onSubmitted();
  };

  if (success) {
    return <SuccessNotice message={success} />;
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <ErrorNotice message={error} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="السعر المقترح (ل.س)" htmlFor="offer-price">
          <input
            id="offer-price"
            type="number"
            inputMode="numeric"
            min={1}
            step="any"
            required
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            className={fieldClass}
          />
        </Field>
        <Field label="المدة المتوقعة" htmlFor="offer-duration" hint="مثال: يوم واحد، ثلاثة أيام">
          <input
            id="offer-duration"
            required
            maxLength={60}
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            className={fieldClass}
          />
        </Field>
      </div>
      <Field label="تفاصيل العرض" htmlFor="offer-description" hint="اشرح ما ستقوم به وما تشمله الأسعار.">
        <textarea
          id="offer-description"
          required
          maxLength={1500}
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className={textareaClass}
        />
      </Field>
      <div className="flex justify-end">
        <Button type="submit" disabled={submitting} className="h-12 px-8 font-semibold">
          {submitting ? <Loader2 className="ml-2 h-4 w-4 animate-spin" /> : <Send className="ml-2 h-4 w-4" />}
          أرسل العرض
        </Button>
      </div>
    </form>
  );
}
