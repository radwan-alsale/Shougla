'use client';

import Link from 'next/link';
import { Suspense, useState, type FormEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { HardHat, Loader2, UserRound } from 'lucide-react';
import { SiteHeader } from '@/components/site/site-header';
import { SiteFooter } from '@/components/site/site-footer';
import { Field, ErrorNotice, fieldClass } from '@/components/site/form-kit';
import { Button } from '@/components/ui/button';
import { supabase } from '@/lib/supabase/client';
import { getErrorMessage } from '@/lib/format';
import { cn } from '@/lib/utils';
import { normalizePhoneNumber } from '@/lib/phone';

type AccountRole = 'customer' | 'professional';

const ROLE_OPTIONS: { value: AccountRole; label: string; description: string; icon: typeof UserRound }[] = [
  {
    value: 'customer',
    label: 'أنا زبون',
    description: 'أنشر طلبات الخدمة وأقارن العروض',
    icon: UserRound,
  },
  {
    value: 'professional',
    label: 'أنا معلم',
    description: 'أتصفح الطلبات وأقدّم عروض الأسعار',
    icon: HardHat,
  },
];

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialRole: AccountRole = searchParams.get('role') === 'professional' ? 'professional' : 'customer';

  const [role, setRole] = useState<AccountRole>(initialRole);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (fullName.trim().length < 3) {
      setError('يرجى كتابة الاسم الكامل');
      return;
    }
    const normalizedPhone = normalizePhoneNumber(phone);
    if (!normalizedPhone) {
      setError('يرجى كتابة رقم هاتف صحيح، مثال: 0941234567');
      return;
    }
    if (password.length < 6) {
      setError('كلمة المرور يجب أن تكون 6 أحرف على الأقل');
      return;
    }
    if (password !== confirm) {
      setError('كلمتا المرور غير متطابقتين');
      return;
    }
    setSubmitting(true);
    const internalEmail = `${normalizedPhone.replace(/\D/g, '')}@phone.shougla.invalid`;
const { data, error: signUpError } = await supabase.auth.signUp({
  email: internalEmail,
  password,
  options: {
    data: {
      role,
      full_name: fullName.trim(),
      phone: normalizedPhone,
    },
  },
});

    if (signUpError) {
      setError(signUpError.message);
      setSubmitting(false);
      return;
    }
    if (!data.session) {
      setError('لم يتم تسجيل الدخول تلقائياً. تأكد من تعطيل تأكيد رقم الهاتف في إعدادات Supabase ثم حاول مجدداً.');
      setSubmitting(false);
      return;
    }
    router.replace(role === 'professional' ? '/profile?welcome=1' : '/requests/new');
  };

  return (
    <div className="mx-auto w-full max-w-lg rounded-3xl border border-border/70 bg-white p-6 shadow-xl shadow-primary-dark/5 sm:p-10">
      <div className="mb-8 text-center">
        <h1 className="text-2xl font-bold text-foreground">إنشاء حساب جديد</h1>
        <p className="mt-2 text-sm text-muted-foreground">اختر نوع حسابك للبدء</p>
      </div>

      <div role="radiogroup" aria-label="نوع الحساب" className="mb-7 grid grid-cols-2 gap-3">
        {ROLE_OPTIONS.map((option) => {
          const active = role === option.value;
          const Icon = option.icon;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setRole(option.value)}
              className={cn(
                'flex flex-col items-start gap-2 rounded-2xl border-2 p-4 text-right transition-all',
                active
                  ? 'border-primary bg-accent shadow-sm'
                  : 'border-border bg-white hover:border-primary/40'
              )}
            >
              <span
                className={cn(
                  'flex h-10 w-10 items-center justify-center rounded-xl',
                  active ? 'bg-primary text-primary-foreground' : 'bg-accent text-primary'
                )}
              >
                <Icon className="h-5 w-5" />
              </span>
              <span className="font-bold text-foreground">{option.label}</span>
              <span className="text-xs leading-relaxed text-muted-foreground">{option.description}</span>
            </button>
          );
        })}
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <ErrorNotice message={error} />
        <Field label="الاسم الكامل" htmlFor="full-name">
          <input
            id="full-name"
            required
            autoComplete="name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className={fieldClass}
          />
        </Field>
        <Field label="رقم الهاتف" htmlFor="phone" hint="اكتب رقمك السوري، مثال: 0941234567. سنستخدمه لتسجيل الدخول.">
          <input
            id="phone"
            type="tel"
            dir="ltr"
            required
            autoComplete="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className={fieldClass}
          />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="كلمة المرور" htmlFor="password">
            <input
              id="password"
              type="password"
              dir="ltr"
              required
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={fieldClass}
            />
          </Field>
          <Field label="تأكيد كلمة المرور" htmlFor="confirm">
            <input
              id="confirm"
              type="password"
              dir="ltr"
              required
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className={fieldClass}
            />
          </Field>
        </div>
        <Button type="submit" disabled={submitting} className="h-12 w-full text-base font-semibold">
          {submitting && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}
          إنشاء الحساب
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        لديك حساب بالفعل؟{' '}
        <Link href="/login" className="font-semibold text-primary hover:underline">
          سجّل الدخول
        </Link>
      </p>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <div className="flex min-h-screen flex-col bg-accent/30">
      <SiteHeader />
      <main className="container-shoghla flex flex-1 items-center justify-center py-16">
        <Suspense fallback={null}>
          <RegisterForm />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
