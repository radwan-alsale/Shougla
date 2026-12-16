
import { NextRequest, NextResponse } from 'next/server';
import { createHash, randomBytes } from 'crypto';
import { createClient } from '@supabase/supabase-js';

export async function POST(request: NextRequest) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

    if (!supabaseUrl || !anonKey || !serviceKey) {
      return NextResponse.json(
        { error: 'إعدادات Supabase غير مكتملة' },
        { status: 500 }
      );
    }

    const authorization = request.headers.get('authorization');
    const token = authorization?.replace(/^Bearer\s+/i, '');

    if (!token) {
      return NextResponse.json(
        { error: 'يجب تسجيل الدخول أولاً' },
        { status: 401 }
      );
    }

    const authClient = createClient(supabaseUrl, anonKey);
    const { data: authData, error: authError } =
      await authClient.auth.getUser(token);

    if (authError || !authData.user ||
        authData.user.app_metadata?.role !== 'admin') {
      return NextResponse.json(
        { error: 'غير مصرح لك بتنفيذ هذه العملية' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const userId = body.userId;

    if (
      typeof userId !== 'string' ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId)
    ) {
      return NextResponse.json(
        { error: 'معرّف المستخدم غير صالح' },
        { status: 400 }
      );
    }

    const adminSupabase = createClient(supabaseUrl, serviceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    const { data: profile, error: profileError } = await adminSupabase
      .from('profiles')
      .select('id')
      .eq('id', userId)
      .maybeSingle();

    if (profileError || !profile) {
      return NextResponse.json(
        { error: 'المستخدم غير موجود' },
        { status: 404 }
      );
    }

    const rawToken = randomBytes(32).toString('hex');
    const tokenHash = createHash('sha256')
      .update(rawToken)
      .digest('hex');

    const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();

    await adminSupabase
      .from('password_reset_tokens')
      .update({ used_at: new Date().toISOString() })
      .eq('user_id', userId)
      .is('used_at', null);

    const { error: insertError } = await adminSupabase
      .from('password_reset_tokens')
      .insert({
        user_id: userId,
        token_hash: tokenHash,
        expires_at: expiresAt,
        created_by: authData.user.id,
      });

    if (insertError) {
      console.error('RESET TOKEN INSERT ERROR:', insertError);
      return NextResponse.json(
        { error: 'تعذر إنشاء رابط الاستعادة' },
        { status: 500 }
      );
    }

    const baseUrl =
      process.env.NEXT_PUBLIC_SITE_URL || request.nextUrl.origin;

    const resetUrl = `${baseUrl}/change-password?token=${rawToken}`;

    return NextResponse.json({ resetUrl });
  } catch (error) {
    console.error('RESET LINK ERROR:', error);
    return NextResponse.json(
      { error: 'حدث خطأ أثناء إنشاء رابط الاستعادة' },
      { status: 500 }
    );
  }
}
