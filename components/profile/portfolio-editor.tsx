'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { ImagePlus, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ErrorNotice, Field, fieldClass } from '@/components/site/form-kit';
import { getErrorMessage } from '@/lib/format';
import { supabase } from '@/lib/supabase/client';
import { uploadImage, validateImageFile } from '@/lib/storage';
import type { PortfolioImage } from '@/lib/types';

export function PortfolioEditor({ professionalId }: { professionalId: string }) {
  const [items, setItems] = useState<PortfolioImage[] | undefined>(undefined);
  const [file, setFile] = useState<File | null>(null);
  const [caption, setCaption] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    (async () => {
      const { data, error: loadError } = await supabase
        .from('portfolio_images')
        .select('id, professional_id, image_url, caption, created_at')
        .eq('professional_id', professionalId)
        .order('created_at', { ascending: false });
      if (!active) return;
      if (loadError) {
        setError(getErrorMessage(loadError, 'تعذّر تحميل أعمالك السابقة'));
        setItems([]);
        return;
      }
      setItems((data ?? []) as PortfolioImage[]);
    })();
    return () => {
      active = false;
    };
  }, [professionalId, reloadKey]);

  const handleUpload = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!file) return setError('يرجى اختيار صورة للعمل');
    const problem = validateImageFile(file);
    if (problem) return setError(problem);

    setUploading(true);
    try {
      const url = await uploadImage('portfolio-images', professionalId, file);
      const { error: insertError } = await supabase.from('portfolio_images').insert({
        professional_id: professionalId,
        image_url: url,
        caption: caption.trim() || null,
      });
      if (insertError) throw insertError;
      setFile(null);
      setCaption('');
      setReloadKey((k) => k + 1);
    } catch (err) {
      setError(getErrorMessage(err, 'تعذّر إضافة العمل، حاول مرة أخرى'));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      <ErrorNotice message={error} />

      {items === undefined ? (
        <div className="flex justify-center py-8 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
      ) : items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
          أضف صوراً لأعمالك السابقة. الصور الواضحة تزيد ثقة الزبائن بك.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {items.map((item) => (
            <figure key={item.id} className="overflow-hidden rounded-2xl border border-border bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.image_url} alt={item.caption ?? 'عمل سابق'} className="aspect-square w-full object-cover" />
              {item.caption && <figcaption className="truncate px-3 py-2 text-xs text-muted-foreground">{item.caption}</figcaption>}
            </figure>
          ))}
        </div>
      )}

      <form onSubmit={handleUpload} className="space-y-5 rounded-2xl bg-accent/40 p-5">
        <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-primary/40 bg-white px-4 py-8 text-center text-sm font-medium text-primary-dark transition hover:border-primary">
          <ImagePlus className="h-6 w-6" />
          {file ? file.name : 'اختر صورة من أعمالك'}
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
        </label>
        <Field label="وصف مختصر (اختياري)" htmlFor="portfolio-caption">
          <input
            id="portfolio-caption"
            maxLength={120}
            placeholder="مثال: تركيب خزانات مياه في دمشق"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            className={fieldClass}
          />
        </Field>
        <div className="flex justify-end">
          <Button type="submit" disabled={uploading || !file} className="h-12 px-6 font-semibold">
            {uploading && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}
            {uploading ? 'جارٍ الرفع...' : 'أضف العمل'}
          </Button>
        </div>
      </form>
    </div>
  );
}
