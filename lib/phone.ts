/** Normalize Syrian local mobile numbers and international numbers to E.164. */
export function normalizePhoneNumber(value: string): string | null {
  const compact = value.trim().replace(/[\s()-]/g, '');
  if (!compact) return null;

  let normalized = compact;
  if (normalized.startsWith('00')) normalized = `+${normalized.slice(2)}`;
  else if (normalized.startsWith('963')) normalized = `+${normalized}`;
  else if (normalized.startsWith('0')) normalized = `+963${normalized.slice(1)}`;
  else if (!normalized.startsWith('+')) normalized = `+${normalized}`;

  return /^\+[1-9]\d{7,14}$/.test(normalized) ? normalized : null;
}
