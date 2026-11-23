'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { SiteHeader } from '@/components/site/site-header';
import { SiteFooter } from '@/components/site/site-footer';
import { getCategoryIcon } from '@/lib/category-icons';
import { fetchCategories } from '@/lib/catalog';
import { CATEGORIES_DATA } from '@/lib/constants';
import type { CategoryWithSubcategories } from '@/lib/types';
import { Button } from '@/components/ui/button';

export default function CategoriesPage() {
  const [categories, setCategories] = useState<CategoryWithSubcategories[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchCategories()
      .then((data) => active && setCategories(data))
      .catch((err: Error) => active && setError(err.message));
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        <section className="border-b border-border/60 bg-gradient-to-b from-accent/70 to-white py-14 sm:py-20">
          <div className="container-shoghla text-center">
            <p className="text-sm font-semibold text-primary">الأقسام</p>
            <h1 className="mt-3 text-3xl font-bold text-foreground sm:text-4xl">ما نوع الشغلة اللي عندك؟</h1>
            <p className="mx-auto mt-4 max-w-xl leading-relaxed text-muted-foreground">
              اختر القسم المناسب لتشوف التخصصات الفرعية والمعلمين المتاحين، أو انشر طلبك مباشرة.
            </p>
          </div>
        </section>

        <section className="container-shoghla py-14">
          {error && (
            <div role="alert" className="mx-auto max-w-lg rounded-xl border border-red-200 bg-red-50 p-5 text-center text-red-700">
              {error}. حاول تحديث الصفحة.
            </div>
          )}

          {!categories && !error && (
            <div className="flex justify-center py-20 text-muted-foreground">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          )}

          {categories && (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {categories.map((category) => {
                const Icon = getCategoryIcon(category.icon_name);
                const image = CATEGORIES_DATA.find((c) => c.slug === category.slug)?.image;
                return (
                  <Link
                    key={category.id}
                    href={`/categories/${category.slug}`}
                    className="group relative flex flex-col overflow-hidden rounded-2xl border border-border/70 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-primary/10"
                  >
                    <div className="relative h-44 overflow-hidden bg-accent">
                      {image && (
                        <Image
                          src={image}
                          alt={category.name_ar}
                          fill
                          sizes="(max-width: 640px) 100vw, 33vw"
                          className="object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-primary-dark/70 via-primary-dark/10 to-transparent" />
                    </div>
                    <div className="flex flex-1 flex-col gap-3 p-6">
                      <div className="-mt-12 flex h-12 w-12 items-center justify-center rounded-xl bg-white text-primary shadow-md">
                        <Icon className="h-6 w-6" />
                      </div>
                      <h2 className="text-2xl font-bold text-foreground">{category.name_ar}</h2>
                      <p className="text-sm text-muted-foreground">
                        {category.subcategories.length > 0
                          ? category.subcategories.map((s) => s.name_ar).slice(0, 3).join('، ')
                          : 'تخصصات متنوعة'}
                      </p>
                      <span className="mt-auto inline-flex items-center gap-2 pt-2 text-sm font-semibold text-primary">
                        استعرض القسم
                        <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}

          <div className="mt-14 flex flex-col items-center gap-4 rounded-2xl bg-primary-dark px-6 py-10 text-center text-white">
            <h2 className="text-2xl font-bold">لم تجد ما تبحث عنه؟</h2>
            <p className="max-w-md text-white/80">انشر طلبك واكتب تفاصيل شغلتك، وسيتواصل معك المعلمون المناسبون بعروضهم.</p>
            <Button asChild className="bg-white font-semibold text-primary-dark hover:bg-accent">
              <Link href="/requests/new">انشر طلبك الآن</Link>
            </Button>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
