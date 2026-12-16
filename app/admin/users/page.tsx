
'use client';

import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import { AuthGuard } from '@/components/site/auth-guard';

type UserProfile = {
  id: string;
  full_name: string | null;
  phone: string | null;
  role: string;
  is_active: boolean;
  created_at: string;
};

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [adminId, setAdminId] = useState('');
  const [busyId, setBusyId] = useState('');
  const [resetBusyId, setResetBusyId] = useState('');
  const [resetLink, setResetLink] = useState('');
  const [resetLinkUserId, setResetLinkUserId] = useState('');

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');

    const { data: { user }, error: authError } =
      await supabase.auth.getUser();

    if (authError || !user) {
      setError('يرجى تسجيل الدخول');
      setLoading(false);
      return;
    }

    if (user.app_metadata?.role !== 'admin') {
      setError('هذه الصفحة للمدير فقط');
      setLoading(false);
      return;
    }

    setAdminId(user.id);

    const { data, error: loadError } = await supabase
      .from('profiles')
      .select('id, full_name, phone, role, is_active, created_at')
      .order('created_at', { ascending: false });

    if (loadError) {
      setError('تعذر تحميل المستخدمين');
    } else {
      setUsers(data ?? []);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  async function updateUser(
    userId: string,
    changes: { role?: string; is_active?: boolean }
  ) {
    setBusyId(userId);
    setError('');
    setMessage('');

    try {
      const { data: { session } } = await supabase.auth.getSession();

      if (!session) {
        setMessage('انتهت جلسة الدخول، سجل دخولك من جديد');
        return;
      }

      const response = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          userId,
          ...changes,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'تعذر تعديل الحساب');
      }

      setMessage('تم تحديث الحساب بنجاح');
      await loadUsers();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'حدث خطأ أثناء تعديل الحساب'
      );
    } finally {
      setBusyId('');
    }
  }

  async function createResetLink(userId: string) {
    setResetBusyId(userId);
    setResetLink('');
    setResetLinkUserId('');
    setError('');
    setMessage('');

    try {
      const { data: { session } } = await supabase.auth.getSession();

      if (!session) {
        throw new Error('انتهت جلسة الدخول، سجل دخولك من جديد');
      }

      const response = await fetch(
        '/api/admin/users/reset-password-link',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({ userId }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'تعذر إنشاء رابط الاستعادة');
      }

      setResetLink(result.resetUrl);
      setResetLinkUserId(userId);
      setMessage('تم إنشاء رابط الاستعادة. أرسله للمستخدم عبر واتساب.');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'حدث خطأ أثناء إنشاء الرابط'
      );
    } finally {
      setResetBusyId('');
    }
  }

  async function copyResetLink() {
    try {
      await navigator.clipboard.writeText(resetLink);
      setMessage('تم نسخ الرابط. يمكنك إرساله للمستخدم عبر واتساب.');
    } catch {
      setMessage('تعذر النسخ تلقائياً. انسخ الرابط من الحقل يدوياً.');
    }
  }

  return (
    <AuthGuard>
      <main
        dir="rtl"
        className="container-shoghla min-h-screen py-12"
      >
        <h1 className="mb-6 text-3xl font-bold">
          إدارة المستخدمين
        </h1>

        {loading && <p>جارٍ تحميل المستخدمين...</p>}

        {error && (
          <p className="mb-4 text-red-600">{error}</p>
        )}

        {message && (
          <p className="mb-4 text-green-700">{message}</p>
        )}

        {!loading && !error && (
          <div className="space-y-4">
            <p className="font-bold">
              عدد الحسابات: {users.length}
            </p>

            {users.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border bg-white p-4 shadow-sm space-y-3"
              >
                <p className="font-bold">
                  {item.full_name || 'بدون اسم'}
                </p>

                <p>
                  الهاتف: {item.phone || 'غير مسجل'}
                </p>

                <p>
                  نوع الحساب:{' '}
                  {item.role === 'professional'
                    ? 'معلم'
                    : item.role === 'customer'
                    ? 'زبون'
                    : item.role}
                </p>

                <p>
                  الحالة: {item.is_active ? 'نشط' : 'موقوف'}
                </p>

                <div className="flex flex-wrap gap-2 pt-2">
                  {item.id !== adminId && (
                    <>
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() =>
                          updateUser(item.id, {
                            role:
                              item.role === 'professional'
                                ? 'customer'
                                : 'professional',
                          })
                        }
                        className="rounded-lg bg-blue-600 px-4 py-2 text-white disabled:opacity-50"
                      >
                        {busyId === item.id
                          ? 'جارٍ التحديث...'
                          : item.role === 'professional'
                          ? 'تحويل إلى زبون'
                          : 'تحويل إلى معلم'}
                      </button>

                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() =>
                          updateUser(item.id, {
                            is_active: !item.is_active,
                          })
                        }
                        className={`rounded-lg px-4 py-2 text-white disabled:opacity-50 ${
                          item.is_active
                            ? 'bg-red-600'
                            : 'bg-green-600'
                        }`}
                      >
                        {item.is_active
                          ? 'إيقاف الحساب'
                          : 'تفعيل الحساب'}
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    disabled={resetBusyId === item.id}
                    onClick={() => createResetLink(item.id)}
                    className="rounded-lg bg-indigo-700 px-4 py-2 text-white disabled:opacity-50"
                  >
                    {resetBusyId === item.id
                      ? 'جارٍ إنشاء الرابط...'
                      : 'إنشاء رابط استعادة كلمة المرور'}
                  </button>
                </div>

                {resetLinkUserId === item.id && resetLink && (
                  <div className="space-y-2 rounded-lg bg-blue-50 p-3">
                    <p className="font-bold text-sm">
                      رابط الاستعادة الخاص بهذا المستخدم:
                    </p>

                    <input
                      type="text"
                      readOnly
                      value={resetLink}
                      dir="ltr"
                      className="w-full rounded-lg border bg-white p-2 text-sm"
                    />

                    <button
                      type="button"
                      onClick={copyResetLink}
                      className="rounded-lg bg-blue-700 px-4 py-2 text-white"
                    >
                      نسخ رابط الاستعادة
                    </button>

                    <p className="text-sm text-gray-600">
                      الرابط صالح لمدة ساعة واحدة ولمرة واحدة فقط.
                      أرسله فقط بعد التحقق من هوية المستخدم.
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </main>
    </AuthGuard>
  );
}
