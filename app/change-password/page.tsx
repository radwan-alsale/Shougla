
'use client';

import { useState } from 'react';

export default function ChangePasswordPage() {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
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

        <input
          type="password"
          placeholder="كلمة المرور الجديدة"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={8}
          autoComplete="new-password"
          className="w-full rounded-lg border p-3"
          disabled={loading || success}
        />

        <input
          type="password"
          placeholder="تأكيد كلمة المرور"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
          minLength={8}
          autoComplete="new-password"
          className="w-full rounded-lg border p-3"
          disabled={loading || success}
        />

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
