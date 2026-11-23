'use client';

import Link from 'next/link';
import { Suspense, useState, type FormEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader2, LogIn } from 'lucide-react';
import { SiteHeader } from '@/components/site/site-header';
import { SiteFooter } from '@/components/site/site-footer';
import { Field, ErrorNotice, fieldClass } from '@/components/site/form-kit';
import { Button } from '@/components/ui/button';
import { supabase } from '@/lib/supabase/client';
import { getErrorMessage } from '@/lib/format';
import { normalizePhoneNumber } from '@/lib/phone';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const nextPath = searchParams.get('next');
  const safeNext = nextPath && nextPath.startsWith('/') && !nextPath.startsWith('//') ? nextPath : null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const normalizedPhone = normalizePhoneNumber(phone);
    if (!normalizedPhone) {
      setError('يرجى كتابة رقم هاتف صحيح، مثال: 0931234567');
      return;
    }
    setSubmitting(true);
    const internalEmail = `${normalizedPhone.replace(/\D/g, '')}@phone.shougla.invalid`;

const { data, error: signInError } = await supabase.auth.signInWithPassword({
  email: internalEmail,
  password,
});
    if (signInError || !data.user) {
      setError(getErrorMessage(signInError, 'تعذّر تسجيل الدخول، حاول مرة أخرى'));
      setSubmitting(false);
      return;
    }
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', data.user.id)
      .maybeSingle();
    const destination =
      safeNext ?? (profile?.role === 'professional' ? '/available-requests' : '/my-requests');
    router.replace(destination);
  };

  return (
    <div className="mx-auto w-full max-w-md rounded-3xl border border-border/70 bg-white p-6 shadow-xl shadow-primary-dark/5 sm:p-10">
      <div className="mb-8 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent text-primary">
          <LogIn className="h-7 w-7" />
        </div>
        <h1 className="text-2xl font-bold text-foreground">تسجيل الدخول</h1>
        <p className="mt-2 text-sm text-muted-foreground">أهلاً بعودتك إلى شغلة</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <ErrorNotice message={error} />
        <Field label="رقم الهاتف" htmlFor="phone">
          <input
            id="phone"
            type="tel"
            dir="ltr"
            autoComplete="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="0941234567"
            className={fieldClass}
          />
        </Field>
        <Field label="كلمة المرور" htmlFor="password">
          <input
            id="password"
            type="password"
            dir="ltr"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={fieldClass}
          />
        </Field>
        <a
  href="https://wa.me/963945590355"
  target="_blank"
  rel="noopener noreferrer"
  className="block text-sm text-blue-600 hover:underline text-left"
>
  نسيت كلمة المرور؟ تواصل معنا عبر واتساب
</a>
        <Button type="submit" disabled={submitting} className="h-12 w-full text-base font-semibold">
          {submitting && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}
          دخول
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        ليس لديك حساب؟{' '}
        <Link href="/register" className="font-semibold text-primary hover:underline">
          أنشئ حساباً جديداً
        </Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="flex min-h-screen flex-col bg-accent/30">
      <SiteHeader />
      <main className="container-shoghla flex flex-1 items-center justify-center py-16">
        <Suspense fallback={null}>
          <LoginForm />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
