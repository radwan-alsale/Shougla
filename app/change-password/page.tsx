
'use client';

import { useState } from 'react';

export default function ChangePasswordPage() {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage('');
    setSuccess(false);

    if (password.length < 8) {
      setMessage('كلمة المرور يجب أن تكون 8 أحرف على الأقل');
      return;
    }

    if (password !== confirmPassword) {
      setMessage('كلمتا المرور غير متطابقتين');
      return;
    }

    const token = new URLSearchParams(window.location.search).get('token');

    if (!token) {
      setMessage('رابط الاستعادة غير صالح. اطلب رابطاً جديداً من الدعم.');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ token, password }),
      });

      const result = await response.json();

      if (!response.ok) {
        setMessage(result.error || 'تعذر تغيير كلمة المرور');
        return;
      }

      setSuccess(true);
      setMessage('تم تغيير كلمة المرور بنجاح. يمكنك الآن تسجيل الدخول.');
      setPassword('');
      setConfirmPassword('');
    } catch {
      setMessage('حدث خطأ في الاتصال. حاول مرة أخرى.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main dir="rtl" className="min-h-screen flex items-center justify-center p-6">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md space-y-5 rounded-xl border p-6"
      >
        <h1 className="text-2xl font-bold">استعادة كلمة المرور</h1>

        <p className="text-sm text-gray-600">
          أدخل كلمة المرور الجديدة لحسابك.
        </p>

        <div className="relative">
          <input
            type={showPassword ? 'text' : 'password'}
            placeholder="كلمة المرور الجديدة"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
            autoComplete="new-password"
            className="w-full rounded-lg border p-3 pl-12"
            disabled={loading || success}
          />

          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            disabled={loading || success}
            aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-600"
          >
            {showPassword ? (
              <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 3l18 18" />
                <path d="M10.6 10.6a2 2 0 002.8 2.8" />
                <path d="M9.9 5.2A10.8 10.8 0 0112 5c5 0 9 4.5 10 7a11.8 11.8 0 01-3 4.3" />
                <path d="M6.6 6.6A12 12 0 002 12c1 2.5 5 7 10 7a10.8 10.8 0 004.1-.8" />
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            )}
          </button>
        </div>

        <div className="relative">
          <input
            type={showConfirmPassword ? 'text' : 'password'}
            placeholder="تأكيد كلمة المرور"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            minLength={8}
            autoComplete="new-password"
            className="w-full rounded-lg border p-3 pl-12"
            disabled={loading || success}
          />

          <button
            type="button"
            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
            disabled={loading || success}
            aria-label={showConfirmPassword ? 'إخفاء تأكيد كلمة المرور' : 'إظهار تأكيد كلمة المرور'}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-600"
          >
            {showConfirmPassword ? (
              <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 3l18 18" />
                <path d="M10.6 10.6a2 2 0 002.8 2.8" />
                <path d="M9.9 5.2A10.8 10.8 0 0112 5c5 0 9 4.5 10 7a11.8 11.8 0 01-3 4.3" />
                <path d="M6.6 6.6A12 12 0 002 12c1 2.5 5 7 10 7a10.8 10.8 0 004.1-.8" />
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            )}
          </button>
        </div>

        {message && (
          <p className={success ? 'text-green-700' : 'text-red-600'}>
            {message}
          </p>
        )}

        {success ? (
          <a
            href="/login"
            className="block w-full rounded-lg bg-blue-700 p-3 text-center text-white"
          >
            الانتقال إلى تسجيل الدخول
          </a>
        ) : (
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-blue-700 p-3 text-white disabled:opacity-50"
          >
            {loading ? 'جارٍ التغيير...' : 'حفظ كلمة المرور الجديدة'}
          </button>
        )}
      </form>
    </main>
  );
}
