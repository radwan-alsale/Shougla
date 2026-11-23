'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Loader2, Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ErrorNotice, Field, fieldClass } from '@/components/site/form-kit';
import { fetchCategories } from '@/lib/catalog';
import { getErrorMessage } from '@/lib/format';
import { supabase } from '@/lib/supabase/client';
import type { CategoryWithSubcategories, ProfessionalService } from '@/lib/types';

interface ServiceRow extends ProfessionalService {
  categoryName: string;
  subcategoryName: string | null;
}

export function ServicesEditor({ professionalId }: { professionalId: string }) {
  const [categories, setCategories] = useState<CategoryWithSubcategories[]>([]);
  const [rows, setRows] = useState<ServiceRow[] | undefined>(undefined);
  const [categoryId, setCategoryId] = useState('');
  const [subcategoryId, setSubcategoryId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [cats, servicesRes] = await Promise.all([
          fetchCategories(),
          supabase
            .from('professional_services')
            .select('id, professional_id, category_id, subcategory_id')
            .eq('professional_id', professionalId),
        ]);
        if (servicesRes.error) throw servicesRes.error;
        if (!active) return;
        const services = (servicesRes.data ?? []) as ProfessionalService[];
        setCategories(cats);
        setRows(
          services.map((s) => {
            const category = cats.find((c) => c.id === s.category_id);
            return {
              ...s,
              categoryName: category?.name_ar ?? 'قسم غير معروف',
              subcategoryName: category?.subcategories.find((sub) => sub.id === s.subcategory_id)?.name_ar ?? null,
            };
          })
        );
      } catch (err) {
        if (!active) return;
        setError(getErrorMessage(err, 'تعذّر تحميل تخصصاتك'));
        setRows([]);
      }
    })();
    return () => {
      active = false;
    };
  }, [professionalId, reloadKey]);

  const selectedCategory = categories.find((c) => c.id === categoryId);

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!categoryId) return setError('يرجى اختيار القسم');
    const duplicate = (rows ?? []).some(
      (r) => r.category_id === categoryId && r.subcategory_id === (subcategoryId || null)
    );
    if (duplicate) return setError('هذا التخصص مضاف مسبقاً');

    setAdding(true);
    const { error: insertError } = await supabase.from('professional_services').insert({
      professional_id: professionalId,
      category_id: categoryId,
      subcategory_id: subcategoryId || null,
    });
    setAdding(false);
    if (insertError) {
      setError(getErrorMessage(insertError, 'تعذّر إضافة التخصص، حاول مرة أخرى'));
      return;
    }
    setCategoryId('');
    setSubcategoryId('');
    setReloadKey((k) => k + 1);
  };

  const handleRemove = async (id: string) => {
    setError(null);
    setRemovingId(id);
    const { error: deleteError } = await supabase.from('professional_services').delete().eq('id', id);
    setRemovingId(null);
    if (deleteError) {
      setError(getErrorMessage(deleteError, 'تعذّر حذف التخصص، حاول مرة أخرى'));
      return;
    }
    setReloadKey((k) => k + 1);
  };

  return (
    <div className="space-y-6">
      <ErrorNotice message={error} />

      {rows === undefined ? (
        <div className="flex justify-center py-8 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
      ) : rows.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
          لم تضف تخصصاً بعد. أضف تخصصك لتظهر في نتائج البحث وتصلك الشغلات المناسبة.
        </p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {rows.map((row) => (
            <li
              key={row.id}
              className="flex items-center gap-2 rounded-full bg-accent py-1.5 pr-4 pl-1.5 text-sm font-medium text-primary-dark"
            >
              {row.categoryName}
              {row.subcategoryName && <span className="text-foreground/70">· {row.subcategoryName}</span>}
              <button
                type="button"
                onClick={() => handleRemove(row.id)}
                disabled={removingId === row.id}
                aria-label={`حذف ${row.categoryName}`}
                className="flex h-6 w-6 items-center justify-center rounded-full text-muted-foreground transition hover:bg-white hover:text-red-600 disabled:opacity-50"
              >
                {removingId === row.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <X className="h-3.5 w-3.5" />}
              </button>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={handleAdd} className="grid gap-4 rounded-2xl bg-accent/40 p-5 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <Field label="القسم" htmlFor="service-category">
          <select
            id="service-category"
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
        <Field label="التخصص الفرعي (اختياري)" htmlFor="service-subcategory">
          <select
            id="service-subcategory"
            value={subcategoryId}
            onChange={(e) => setSubcategoryId(e.target.value)}
            disabled={!selectedCategory || selectedCategory.subcategories.length === 0}
            className={fieldClass}
          >
            <option value="">كل تخصصات القسم</option>
            {selectedCategory?.subcategories.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name_ar}
              </option>
            ))}
          </select>
        </Field>
        <Button type="submit" disabled={adding || !categoryId} className="h-12 font-semibold">
          {adding ? <Loader2 className="ml-2 h-4 w-4 animate-spin" /> : <Plus className="ml-2 h-4 w-4" />}
          أضف التخصص
        </Button>
      </form>
    </div>
  );
}
