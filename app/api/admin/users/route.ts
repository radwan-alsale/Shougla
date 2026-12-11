
import { NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { createClient } from '@supabase/supabase-js';

export async function PATCH(request: Request) {
  try {
    const cookieStore = cookies();

    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          },
        },
      }
    );

    const token = request.headers
  .get('Authorization')
  ?.replace('Bearer ', '');

if (!token) {
  return NextResponse.json(
    { error: 'جلسة الدخول غير موجودة' },
    { status: 401 }
  );
}

const {
  data: { user },
  error: authError,
} = await supabase.auth.getUser(token);

if (authError || !user || user.app_metadata?.role !== 'admin') {
  return NextResponse.json(
    { error: 'غير مصرح لك بتنفيذ العملية' },
    { status: 403 }
  );
}

    const body = await request.json();
    const { userId, role, is_active } = body;

    if (!userId || userId === user.id) {
      return NextResponse.json(
        { error: 'لا يمكن تعديل حسابك بهذه الطريقة' },
        { status: 400 }
      );
    }

   const adminSupabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
);

if (role !== undefined) {
  const { error } = await adminSupabase
    .from('profiles')
    .update({ role })
    .eq('id', userId);

  if (error) throw error;
}

if (is_active !== undefined) {
  const { error } = await adminSupabase
    .from('profiles')
    .update({ is_active })
    .eq('id', userId);

  if (error) throw error;
}
    return NextResponse.json({ success: true });
  } catch (error) {
  console.error('ADMIN UPDATE ERROR:', error);

  return NextResponse.json(
    { error: 'تعذر تنفيذ التعديل، راجع سجل الأخطاء' },
    { status: 500 }
  );
}
}
