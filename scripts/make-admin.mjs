import { createClient } from '@supabase/supabase-js';
import pkg from '@next/env';

const { loadEnvConfig } = pkg;
loadEnvConfig(process.cwd());

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const userId = 'c4f8dd6e-beba-4f91-b892-1645af2e53ce';

const { error } = await supabase.auth.admin.updateUserById(userId, {
  app_metadata: { role: 'admin' },
});

if (error) {
  console.error('فشل:', error.message);
  process.exit(1);
}

console.log('تم تعيين المستخدم مدير بنجاح');