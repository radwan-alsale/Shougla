
import { NextRequest, NextResponse } from 'next/server';
import { createHash } from 'crypto';
import { createClient } from '@supabase/supabase-js';

export async function POST(request: NextRequest) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceKey) {
      return NextResponse.json(
        { error: 'إعدادات الخادم غير مكتملة' },
        { status: 500 }
      );
    }

    const body = await request.json();
    const { token, password } = body;

    if (
      typeof token !== 'string' ||
      !/^[a-f0-9]{64}$/i.test(token) ||
      typeof password !== 'string' ||
      password.length < 8
    ) {
      return NextResponse.json(
        { error: 'الرابط أو كلمة المرور غير صالحين' },
        { status: 400 }
      );
    }

    const adminSupabase = createClient(supabaseUrl, serviceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    const tokenHash = createHash('sha256')
      .update(token)
      .digest('hex');

    const { data: resetToken, error: lookupError } = await adminSupabase
      .from('password_reset_tokens')
      .select('id, user_id')
      .eq('token_hash', tokenHash)
      .is('used_at', null)
      .gt('expires_at', new Date().toISOString())
      .maybeSingle();

    if (lookupError || !resetToken) {
      return NextResponse.json(
        { error: 'رابط الاستعادة غير صالح أو منتهي الصلاحية أو مستخدم سابقاً' },
        { status: 400 }
      );
    }

    const { data: claimedToken, error: claimError } = await adminSupabase
      .from('password_reset_tokens')
      .update({ used_at: new Date().toISOString() })
      .eq('id', resetToken.id)
      .is('used_at', null)
      .gt('expires_at', new Date().toISOString())
      .select('id')
      .maybeSingle();

    if (claimError || !claimedToken) {
      return NextResponse.json(
        { error: 'تم استخدام الرابط مسبقاً أو انتهت صلاحيته' },
        { status: 400 }
      );
    }

    const { error: updateError } =
      await adminSupabase.auth.admin.updateUserById(
        resetToken.user_id,
        { password }
      );

    if (updateError) {
      console.error('PASSWORD UPDATE ERROR:', updateError);

      return NextResponse.json(
        { error: 'تعذر تغيير كلمة المرور. تواصل مع الدعم للحصول على رابط جديد.' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      message: 'تم تغيير كلمة المرور بنجاح',
    });
  } catch (error) {
    console.error('RESET PASSWORD ERROR:', error);

    return NextResponse.json(
      { error: 'حدث خطأ أثناء تغيير كلمة المرور' },
      { status: 500 }
    );
  }
}
