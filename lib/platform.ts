export const PLATFORM_PHONE_DISPLAY = '0945590355';
export const PLATFORM_WHATSAPP_INTERNATIONAL = '+963945590355';
export const PLATFORM_WHATSAPP_MESSAGE = 'مرحباً، أريد التواصل مع منصة شغلات';

export function toWhatsAppDigits(phone: string): string | null {
  const digits = phone.replace(/\D/g, '');
  if (!digits) return null;
  if (digits.startsWith('00')) return digits.slice(2);
  if (digits.startsWith('963')) return digits;
  if (digits.startsWith('0')) return `963${digits.slice(1)}`;
  return `963${digits}`;
}

export function buildWhatsAppUrl(phone: string, message: string): string | null {
  const digits = toWhatsAppDigits(phone);
  if (!digits) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export const PLATFORM_WHATSAPP_URL =
  buildWhatsAppUrl(PLATFORM_WHATSAPP_INTERNATIONAL, PLATFORM_WHATSAPP_MESSAGE) ?? '#';
