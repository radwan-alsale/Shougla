'use client';

import { useState, type FormEvent } from 'react';
import { Loader2, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ErrorNotice, Field, fieldClass, SuccessNotice } from '@/components/site/form-kit';
import { useAuth } from '@/lib/auth-context';
import { getErrorMessage } from '@/lib/format';
import { supabase } from '@/lib/supabase/client';

const PHONE_PATTERN = /^\+?[0-9\s]{9,15}$/;

export function DetailsForm() {
  const { user, profile, refreshProfile } = useAuth();
  const [fullName, setFullName] = useState(profile?.full_name ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    if (!user) return;
    if (fullName.trim().length < 3) return setError('يرجى كتابة اسمك الكامل (3 أحرف على الأقل)');
    const trimmedPhone = phone.trim();
    if (trimmedPhone && !PHONE_PATTERN.test(trimmedPhone)) {
      return setError('يرجى إدخال رقم هاتف صحيح، مثال: 0945590355');
    }

    setSaving(true);
    const { error: updateError } = await supabase
      .from('profiles')
      .update({ full_name: fullName.trim(), phone: trimmedPhone || null })
      .eq('id', user.id);
    setSaving(false);

    if (updateError) {
      setError(getErrorMessage(updateError, 'تعذّر حفظ البيانات، حاول مرة أخرى'));
      return;
    }
    await refreshProfile();
    setSuccess('تم حفظ بياناتك بنجاح.');
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <ErrorNotice message={error} />
      <SuccessNotice message={success} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="الاسم الكامل" htmlFor="profile-name">
          <input
            id="profile-name"
            required
            maxLength={100}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className={fieldClass}
          />
        </Field>
        <Field label="رقم الهاتف" htmlFor="profile-phone" hint="يظهر فقط للطرف الذي قبلت عرضه أو قدّمت عرضه.">
          <input
            id="profile-phone"
            inputMode="tel"
            dir="ltr"
            maxLength={20}
            placeholder="09xxxxxxxx"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className={fieldClass}
          />
        </Field>
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={saving} className="h-12 px-8 font-semibold">
          {saving ? <Loader2 className="ml-2 h-4 w-4 animate-spin" /> : <Save className="ml-2 h-4 w-4" />}
          احفظ التغييرات
        </Button>
      </div>
    </form>
  );
}
