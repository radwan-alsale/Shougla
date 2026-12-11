'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useMemo, useState, type FormEvent } from 'react';
import { ImagePlus, Loader2, X } from 'lucide-react';
import { SiteHeader } from '@/components/site/site-header';
import { SiteFooter } from '@/components/site/site-footer';
import { AuthGuard } from '@/components/site/auth-guard';
import { ErrorNotice, Field, fieldClass, textareaClass } from '@/components/site/form-kit';
import { LocationSelect, EMPTY_LOCATION, type LocationValue } from '@/components/site/location-select';
import { Button } from '@/components/ui/button';
import { fetchCategories, fetchGeography } from '@/lib/catalog';
import { useAuth } from '@/lib/auth-context';
import { supabase } from '@/lib/supabase/client';
import { URGENCY_LABELS } from '@/lib/request-labels';
import { uploadImage, validateImageFile } from '@/lib/storage';
import type { CategoryWithSubcategories, GeographyData } from '@/lib/types';

const MAX_PHOTOS = 5;

function NewRequestForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();

  const [categories, setCategories] = useState<CategoryWithSubcategories[]>([]);
  const [geography, setGeography] = useState<GeographyData | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [categoryId, setCategoryId] = useState('');
  const [subcategoryId, setSubcategoryId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState<LocationValue>(EMPTY_LOCATION);
  const [addressDetail, setAddressDetail] = useState('');
  const [urgency, setUrgency] = useState<'normal' | 'urgent'>('normal');
  const [preferredDate, setPreferredDate] = useState('');
  const [photos, setPhotos] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [progress, setProgress] = useState('');

  const previews = useMemo(() => photos.map((file) => URL.createObjectURL(file)), [photos]);
  useEffect(() => () => previews.forEach((url) => URL.revokeObjectURL(url)), [previews]);

  useEffect(() => {
    Promise.all([fetchCategories(), fetchGeography()])
      .then(([cats, geo]) => {
        setCategories(cats);
        setGeography(geo);
        const preset = searchParams.get('category');
        const match = cats.find((c) => c.slug === preset);
        if (match) setCategoryId(match.id);
      })
      .catch((err: Error) => setLoadError(err.message));
  }, [searchParams]);

  const selectedCategory = categories.find((c) => c.id === categoryId);

  const handlePhotos = (files: FileList | null) => {
    if (!files) return;
    const incoming = Array.from(files);
    for (const file of incoming) {
      const problem = validateImageFile(file);
      if (problem) {
        setError(problem);
        return;
      }
    }
    setError(null);
    setPhotos((current) => [...current, ...incoming].slice(0, MAX_PHOTOS));
  };

  const removePhoto = (index: number) => {
    setPhotos((current) => current.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!categoryId) return setError('يرجى اختيار القسم');
    if (title.trim().length < 5) return setError('يرجى كتابة عنوان واضح للشغلة (5 أحرف على الأقل)');
    if (description.trim().length < 15) return setError('يرجى وصف الشغلة بالتفصيل (15 حرفاً على الأقل)');
    if (!location.governorateId) return setError('يرجى اختيار المحافظة');
    if (!user) return setError('يجب تسجيل الدخول أولاً');

    setSubmitting(true);
    setProgress('جارٍ نشر الطلب...');

    const { data: created, error: insertError } = await supabase
      .from('service_requests')
      .insert({
        category_id: categoryId,
        subcategory_id: subcategoryId || null,
        title: title.trim(),
        description: description.trim(),
        governorate_id: location.governorateId,
        city_id: location.cityId || null,
        neighborhood_id: location.neighborhoodId || null,
        address_detail: addressDetail.trim() || null,
        urgency,
        preferred_date: preferredDate || null,
      })
      .select('id')
      .single();

    if (insertError || !created) {
      setError('تعذّر نشر الطلب، حاول مرة أخرى');
      setSubmitting(false);
      setProgress('');
      return;
    }

    const failedUploads: string[] = [];
    for (let index = 0; index < photos.length; index++) {
      const file = photos[index];
      setProgress(`جارٍ رفع الصور (${index + 1} من ${photos.length})...`);
      try {
        const url = await uploadImage('request-images', user.id, file);
        const { error: linkError } = await supabase
          .from('request_images')
          .insert({ request_id: created.id, image_url: url });
        if (linkError) failedUploads.push(file.name);
      } catch {
        failedUploads.push(file.name);
      }
    }

    if (failedUploads.length > 0) {
      setProgress('');
      setSubmitting(false);
      setError(`تم نشر الطلب، لكن تعذّر رفع ${failedUploads.length} صورة.`);
      router.push(`/requests/${created.id}`);
      return;
    }

    router.push(`/requests/${created.id}`);
  };

  if (loadError) {
    return <ErrorNotice message={loadError} />;
  }

  if (!geography) {
    return (
      <div className="flex justify-center py-24 text-muted-foreground">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-10">
      <ErrorNotice message={error} />

      <fieldset className="space-y-6 rounded-3xl border border-border/70 bg-white p-6 shadow-sm sm:p-8">
        <legend className="mb-2 text-lg font-bold text-foreground">ما نوع الخدمة؟</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="القسم" htmlFor="category">
            <select
              id="category"
              required
              value={categoryId}
              onChange={(e) => {
                setCategoryId(e.target.value);
                setSubcategoryId('');
              }}
              className={fieldClass}
            >
              <option value="">اختر القسم</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name_ar}
                </option>
              ))}
            </select>
          </Field>
          <Field label="التخصص (اختياري)" htmlFor="subcategory">
            <select
              id="subcategory"
              value={subcategoryId}
              disabled={!selectedCategory || selectedCategory.subcategories.length === 0}
              onChange={(e) => setSubcategoryId(e.target.value)}
              className={fieldClass}
            >
              <option value="">{selectedCategory ? 'بدون تحديد' : 'اختر القسم أولاً'}</option>
              {selectedCategory?.subcategories.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name_ar}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="عنوان قصير للشغلة" htmlFor="title">
          <input
            id="title"
            required
            maxLength={120}
            placeholder="مثال: تسريب مياه تحت حوض المطبخ"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={fieldClass}
          />
        </Field>
        <Field label="وصف تفصيلي" htmlFor="description" hint="كلما كان الوصف أوضح، كانت العروض أدق.">
          <textarea
            id="description"
            required
            maxLength={2000}
            rows={5}
            placeholder="ماذا يحتاج الإصلاح؟ حجم العمل، المواد إن وجدت، أي تفاصيل مهمة للمعلم..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className={textareaClass}
          />
        </Field>
      </fieldset>

      <fieldset className="space-y-6 rounded-3xl border border-border/70 bg-white p-6 shadow-sm sm:p-8">
        <legend className="mb-2 text-lg font-bold text-foreground">أين الشغلة؟</legend>
        <LocationSelect
          geography={geography}
          value={location}
          onChange={setLocation}
          idPrefix="request"
        />
        <Field label="وصف إضافي للعنوان (اختياري)" htmlFor="address" hint="الشارع أو أقرب معلم. لا يظهر لعموم الناس.">
          <input
            id="address"
            maxLength={200}
            value={addressDetail}
            onChange={(e) => setAddressDetail(e.target.value)}
            className={fieldClass}
          />
        </Field>
      </fieldset>

      <fieldset className="space-y-6 rounded-3xl border border-border/70 bg-white p-6 shadow-sm sm:p-8">
        <legend className="mb-2 text-lg font-bold text-foreground">التوقيت والصور</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="الاستعجال" htmlFor="urgency">
            <select
              id="urgency"
              value={urgency}
              onChange={(e) => setUrgency(e.target.value as 'normal' | 'urgent')}
              className={fieldClass}
            >
              {(Object.keys(URGENCY_LABELS) as Array<'normal' | 'urgent'>).map((key) => (
                <option key={key} value={key}>
                  {URGENCY_LABELS[key]}
                </option>
              ))}
            </select>
          </Field>
         <Field label="الموعد المفضل (اختياري)" htmlFor="date">
  <input
    id="date"
    type="text"
    placeholder="يوم/شهر/سنة"
    value={
      preferredDate
        ? preferredDate.split("-").reverse().join("/")
        : ""
    }
    onChange={(e) => {
      const value = e.target.value;
      const match = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);

      if (match) {
        setPreferredDate(`${match[3]}-${match[2]}-${match[1]}`);
      } else if (value === "") {
        setPreferredDate("");
      }
    }}
    className={fieldClass}
    style={{ direction: "ltr", textAlign: "left", unicodeBidi: "isolate" }}
  />
</Field>
        </div>

        <div className="space-y-3">
          <p className="text-sm font-semibold text-foreground">صور للشغلة (حتى {MAX_PHOTOS} صور)</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {previews.map((src, index) => (
              <div key={src} className="group relative aspect-square overflow-hidden rounded-2xl border border-border bg-accent">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="صورة مرفقة" className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={() => removePhoto(index)}
                  aria-label="إزالة الصورة"
                  className="absolute left-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-foreground shadow transition hover:bg-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ))}
            {photos.length < MAX_PHOTOS && (
              <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-primary/40 bg-accent/40 text-sm font-medium text-primary-dark transition hover:border-primary hover:bg-accent">
                <ImagePlus className="h-6 w-6" />
                أضف صورة
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="sr-only"
                  onChange={(e) => {
                    handlePhotos(e.target.files);
                    e.target.value = '';
                  }}
                />
              </label>
            )}
          </div>
        </div>
      </fieldset>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
        <Button asChild variant="ghost" className="h-12">
          <Link href="/my-requests">إلغاء</Link>
        </Button>
        <Button type="submit" disabled={submitting} className="h-12 px-10 text-base font-semibold">
          {submitting && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}
          {submitting ? progress || 'جارٍ النشر...' : 'انشر الطلب'}
        </Button>
      </div>
    </form>
  );
}

export default function NewRequestPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <AuthGuard role="customer">
        <main className="container-shoghla flex-1 py-12 sm:py-16">
          <div className="mx-auto max-w-3xl">
            <p className="text-sm font-semibold text-primary">طلب خدمة جديد</p>
            <h1 className="mt-2 text-3xl font-bold text-foreground">صف شغلتك وخلّي المعلمين يرسلوا لك عروضهم</h1>
            <p className="mt-3 leading-relaxed text-muted-foreground">
              لن يظهر رقم هاتفك لأي معلم. يتم التواصل بعد أن تقبل أحد العروض.
            </p>
            <div className="mt-10">
              <Suspense fallback={null}>
                <NewRequestForm />
              </Suspense>
            </div>
          </div>
        </main>
      </AuthGuard>
      <SiteFooter />
    </div>
  );
}
