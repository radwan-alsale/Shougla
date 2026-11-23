
'use client';

import { useEffect, useState } from 'react';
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

  useEffect(() => {
    async function loadUsers() {
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        setError('يرجى تسجيل الدخول');
        setLoading(false);
        return;
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single();

      if (profile?.role !== 'admin') {
        setError('هذه الصفحة للمدير فقط');
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, phone, role, is_active, created_at')
        .order('created_at', { ascending: false });

      if (error) {
        setError('تعذر تحميل المستخدمين');
      } else {
        setUsers(data ?? []);
      }

      setLoading(false);
    }

    loadUsers();
  }, []);

  return (
    <AuthGuard>
      <main dir="rtl" className="container-shoghla min-h-screen py-12">
        <h1 className="mb-6 text-3xl font-bold">إدارة المستخدمين</h1>

        {loading && <p>جارٍ تحميل المستخدمين...</p>}

        {error && <p className="text-red-600">{error}</p>}

        {!loading && !error && (
          <div className="space-y-3">
            <p>عدد الحسابات: {users.length}</p>

            {users.map((item) => (
              <div key={item.id} className="rounded-xl border bg-white p-4">
                <p className="font-bold">{item.full_name || 'بدون اسم'}</p>
                <p>الهاتف: {item.phone || 'غير مسجل'}</p>
                <p>نوع الحساب: {item.role}</p>
                <p>الحالة: {item.is_active ? 'نشط' : 'موقوف'}</p>
              </div>
            ))}
          </div>
        )}
      </main>
    </AuthGuard>
  );
}
