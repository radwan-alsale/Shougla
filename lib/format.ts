const numberFormatter = new Intl.NumberFormat('ar-SY');
const dateFormatter = new Intl.DateTimeFormat('ar-SY', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

export function formatPrice(value: number | string): string {
  return `${numberFormatter.format(Number(value))} ل.س`;
}

export function formatDate(value: string): string {
  return dateFormatter.format(new Date(value));
}

export function formatRating(value: number | string): string {
  return Number(value).toFixed(1);
}

const KNOWN_AUTH_ERRORS: Record<string, string> = {
  'Invalid login credentials': 'البريد الإلكتروني أو كلمة المرور غير صحيحة',
  'User already registered': 'هذا البريد الإلكتروني مسجّل مسبقاً',
  'Password should be at least 6 characters.': 'كلمة المرور يجب أن تكون 6 أحرف على الأقل',
  'Email not confirmed': 'يجب تأكيد البريد الإلكتروني قبل الدخول',
};

export function getErrorMessage(error: unknown, fallback: string): string {
  const raw =
    error && typeof error === 'object' && 'message' in error
      ? String((error as { message: unknown }).message)
      : '';
  if (!raw) return fallback;
  if (KNOWN_AUTH_ERRORS[raw]) return KNOWN_AUTH_ERRORS[raw];
  if (/[\u0600-\u06FF]/.test(raw)) return raw;
  return fallback;
}
