'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ArrowLeft, Loader2, Wrench } from 'lucide-react';
import { SiteHeader } from '@/components/site/site-header';
import { SiteFooter } from '@/components/site/site-footer';
import { ProfessionalCard } from '@/components/professionals/professional-card';
import { getCategoryIcon } from '@/lib/category-icons';
import { fetchCategories } from '@/lib/catalog';
import { supabase } from '@/lib/supabase/client';
import type { CategoryWithSubcategories, ProfessionalSearchResult } from '@/lib/types';
import { Button } from '@/components/ui/button';

export default function CategoryDetailPage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;

  const [category, setCategory] = useState<CategoryWithSubcategories | null | undefined>(undefined);
  const [professionals, setProfessionals] = useState<ProfessionalSearchResult[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchCategories()
      .then((all) => {
        if (active) setCategory(all.find((c) => c.slug === slug) ?? null);
      })
      .catch(() => active && setError('تعذّر تحميل القسم'));
    supabase
      .rpc('search_professionals', {
        p_query: null,
        p_category_slug: slug,
        p_governorate_slug: null,
        p_city_id: null,
        p_neighborhood_id: null,
        p_professional_id: null,
      })
      .then(({ data, error: rpcError }) => {
        if (!active) return;
        if (rpcError) setError('تعذّر تحميل المعلمين في هذا القسم');
        setProfessionals((data ?? []) as ProfessionalSearchResult[]);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (category === undefined) {
    return (
      <div className="flex min-h-screen flex-col">
        <SiteHeader />
        <main className="flex flex-1 items-center justify-center text-muted-foreground">
          <Loader2 className="h-6 w-6 animate-spin" />
        </main>
        <SiteFooter />
      </div>
    );
  }

  if (category === null) {
    return (
      <div className="flex min-h-screen flex-col">
        <SiteHeader />
        <main className="container-shoghla flex flex-1 flex-col items-center justify-center py-24 text-center">
          <h1 className="text-2xl font-bold text-foreground">هذا القسم غير موجود</h1>
          <p className="mt-3 text-muted-foreground">تأكد من الرابط أو تصفّح الأقسام المتاحة.</p>
          <Button asChild className="mt-6">
            <Link href="/categories">عرض الأقسام</Link>
          </Button>
        </main>
        <SiteFooter />
      </div>
    );
  }

  const Icon = getCategoryIcon(category.icon_name);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        <section className="border-b border-border/60 bg-gradient-to-b from-accent/70 to-white py-12 sm:py-16">
          <div className="container-shoghla">
            <nav className="mb-6 flex items-center gap-2 text-sm text-muted-foreground">
              <Link href="/categories" className="hover:text-primary">
                الأقسام
              </Link>
              <span>/</span>
              <span className="text-foreground">{category.name_ar}</span>
            </nav>
            <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-md">
                  <Icon className="h-8 w-8" />
                </div>
                <div>
                  <h1 className="text-3xl font-bold text-foreground sm:text-4xl">{category.name_ar}</h1>
                  <p className="mt-2 text-muted-foreground">
                    {professionals ? `${professionals.length} معلم في هذا القسم` : 'جارٍ تحميل المعلمين...'}
                  </p>
                </div>
              </div>
              <Button asChild className="h-12 px-6 font-semibold">
                <Link href={`/requests/new?category=${category.slug}`}>
                  انشر طلباً في هذا القسم
                  <ArrowLeft className="mr-2 h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>
        </section>

        <section className="container-shoghla py-12">
          {category.subcategories.length > 0 && (
            <div className="mb-12">
              <h2 className="mb-4 text-lg font-bold text-foreground">التخصصات</h2>
              <div className="flex flex-wrap gap-3">
                {category.subcategories.map((sub) => (
                  <Link
                    key={sub.id}
                    href={`/professionals?category=${category.slug}&q=${encodeURIComponent(sub.name_ar)}`}
                    className="inline-flex items-center gap-2 rounded-full border border-border bg-white px-4 py-2 text-sm font-medium text-foreground transition-all hover:-translate-y-0.5 hover:border-primary hover:text-primary-dark hover:shadow-sm"
                  >
                    <Wrench className="h-3.5 w-3.5 text-primary" />
                    {sub.name_ar}
                  </Link>
                ))}
              </div>
            </div>
          )}

          <h2 className="mb-6 text-lg font-bold text-foreground">معلمون في {category.name_ar}</h2>

          {error && (
            <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
              {error}
            </div>
          )}

          {professionals === null && !error && (
            <div className="flex justify-center py-16 text-muted-foreground">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          )}

          {professionals && professionals.length === 0 && (
            <div className="rounded-3xl border border-dashed border-border bg-white px-6 py-14 text-center">
              <p className="text-lg font-semibold text-foreground">لا يوجد معلمون مسجلون في هذا القسم بعد</p>
              <p className="mt-2 text-muted-foreground">يمكنك نشر طلبك الآن، وسيصلك إشعار عند وصول المعلمين المناسبين.</p>
              <Button asChild className="mt-6">
                <Link href={`/requests/new?category=${category.slug}`}>انشر طلبك</Link>
              </Button>
            </div>
          )}

          {professionals && professionals.length > 0 && (
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {professionals.map((p) => (
                <ProfessionalCard key={p.id} professional={p} />
              ))}
            </div>
          )}
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
