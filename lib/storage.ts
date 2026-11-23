import { supabase } from '@/lib/supabase/client';

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export type ImageBucket = 'request-images' | 'portfolio-images';

export function validateImageFile(file: File): string | null {
  if (!file.type.startsWith('image/')) return 'يرجى اختيار ملف صورة فقط';
  if (file.size > MAX_IMAGE_BYTES) return 'حجم الصورة يجب ألا يتجاوز 5 ميجابايت';
  return null;
}

export async function uploadImage(bucket: ImageBucket, userId: string, file: File): Promise<string> {
  const rawExt = file.name.split('.').pop()?.toLowerCase() ?? '';
  const ext = /^[a-z0-9]{2,5}$/.test(rawExt) ? rawExt : 'jpg';
  const path = `${userId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    contentType: file.type,
    upsert: false,
  });
  if (error) throw new Error('تعذّر رفع الصورة، حاول مرة أخرى');
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}
