'use client';

import { useState, type FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field, fieldClass, textareaClass } from '@/components/site/form-kit';

const MAX_PRICE = 1_000_000_000;
const MAX_NOTE = 500;
const MIN_NOTE = 5;

function todayIso(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

export function AgreementTermsForm({
  initialPrice,
  initialDate,
  submitLabel,
  busy,
  onSubmit,
}: {
  initialPrice: number | null;
  initialDate: string | null;
  submitLabel: string;
  busy: boolean;
  onSubmit: (price: number | null, serviceDate: string | null) => void;
}) {
  const [price, setPrice] = useState(initialPrice === null ? '' : String(initialPrice));
  const [serviceDate, setServiceDate] = useState(initialDate ?? '');
  const [localError, setLocalError] = useState<string | null>(null);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLocalError(null);
    const trimmedPrice = price.trim();
    const priceValue = trimmedPrice === '' ? null : Number(trimmedPrice);
    if (priceValue !== null && (!Number.isFinite(priceValue) || priceValue <= 0 || priceValue > MAX_PRICE)) {
      setLocalError('أدخل سعراً صحيحاً أكبر من صفر');
      return;
    }
    if (serviceDate !== '' && serviceDate < todayIso()) {
      setLocalError('لا يمكن أن يكون موعد الشغلة في الماضي');
      return;
    }
    onSubmit(priceValue, serviceDate === '' ? null : serviceDate);
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="السعر المتفق عليه (ل.س)" htmlFor="agreed-price" hint="اختياري. اتركه فارغاً إن لم يتحدد السعر بعد.">
          <input
            id="agreed-price"
            type="number"
            inputMode="numeric"
            min={1}
            dir="ltr"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            className={fieldClass}
            placeholder="مثال: 150000"
          />
        </Field>
        <Field label="موعد الشغلة" htmlFor="service-date" hint="اختياري. التاريخ المتوقع لبدء الشغلة.">
          <input
            id="service-date"
            type="date"
            min={todayIso()}
            dir="ltr"
            value={serviceDate}
            onChange={(e) => setServiceDate(e.target.value)}
            className={fieldClass}
          />
        </Field>
      </div>
      {localError && <p className="text-sm font-medium text-red-700">{localError}</p>}
      <Button type="submit" disabled={busy} className="h-12 w-full px-6 font-semibold sm:w-auto">
        {busy && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}
        {submitLabel}
      </Button>
    </form>
  );
}

export function AgreementDisputeForm({
  busy,
  onSubmit,
  onCancel,
}: {
  busy: boolean;
  onSubmit: (note: string) => void;
  onCancel: () => void;
}) {
  const [note, setNote] = useState('');
  const trimmed = note.trim();
  const valid = trimmed.length >= MIN_NOTE && trimmed.length <= MAX_NOTE;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) onSubmit(trimmed);
      }}
      className="space-y-4"
    >
      <Field
        label="ما الذي هو غير صحيح؟"
        htmlFor="dispute-note"
        hint={`اكتب ما لا يطابق اتفاقكم (من ${MIN_NOTE} إلى ${MAX_NOTE} حرف). سيعيد المعلم تسجيل الاتفاق.`}
      >
        <textarea
          id="dispute-note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={MAX_NOTE}
          className={textareaClass}
          placeholder="مثال: السعر المتفق عليه كان أقل من المكتوب"
        />
      </Field>
      <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
        <Button type="button" variant="ghost" onClick={onCancel} disabled={busy}>
          تراجع
        </Button>
        <Button type="submit" variant="outline" disabled={busy || !valid}>
          {busy && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}
          إرسال الملاحظة
        </Button>
      </div>
    </form>
  );
}
