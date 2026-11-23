'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Search, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CATEGORIES_DATA } from '@/lib/constants';

export function HeroSearch() {
  const router = useRouter();
  const [category, setCategory] = useState('');
  const [governorate, setGovernorate] = useState('');
  const [query, setQuery] = useState('');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (category) params.set('category', category);
    if (governorate) params.set('governorate', governorate);
    if (query) params.set('q', query);
    router.push(`/professionals?${params.toString()}`);
  };

  return (
    <form
      onSubmit={handleSearch}
      className="w-full rounded-2xl bg-white p-3 shadow-xl shadow-primary-dark/10 sm:p-4"
    >
      <div className="flex flex-col gap-3 sm:flex-row">
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="h-12 flex-1 rounded-xl border border-border bg-accent/40 px-3 text-sm font-medium text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
        >
          <option value="">كل الأقسام</option>
          {CATEGORIES_DATA.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name_ar}
            </option>
          ))}
        </select>

        <select
          value={governorate}
          onChange={(e) => setGovernorate(e.target.value)}
          className="h-12 flex-1 rounded-xl border border-border bg-accent/40 px-3 text-sm font-medium text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
        >
          <option value="">كل المحافظات</option>
          <option value="damascus">دمشق</option>
          <option value="rif-dimashq">ريف دمشق</option>
          <option value="aleppo">حلب</option>
          <option value="homs">حمص</option>
          <option value="hama">حماة</option>
          <option value="latakia">اللاذقية</option>
          <option value="tartus">طرطوس</option>
        </select>

        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="ابحث عن خدمة..."
          className="h-12 flex-1 rounded-xl border border-border bg-accent/40 px-4 text-sm font-medium text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20"
        />

        <Button
          type="submit"
          className="h-12 shrink-0 px-6 text-base font-semibold shadow-sm sm:px-8"
        >
          <Search className="ml-1 h-5 w-5" />
          بحث
        </Button>
      </div>
    </form>
  );
}

export function HeroActions() {
  return (
    <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
      <a
        href="/register?role=customer"
        className="group inline-flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-white px-8 text-base font-bold text-primary-dark shadow-lg transition hover:bg-accent sm:w-auto"
      >
        أنا زبون
        <ArrowLeft className="h-5 w-5 transition-transform group-hover:-translate-x-1" />
      </a>
      <a
        href="/register?role=professional"
        className="group inline-flex h-14 w-full items-center justify-center gap-2 rounded-2xl border-2 border-white/40 bg-white/10 px-8 text-base font-bold text-white backdrop-blur transition hover:bg-white/20 sm:w-auto"
      >
        أنا معلم
        <ArrowLeft className="h-5 w-5 transition-transform group-hover:-translate-x-1" />
      </a>
    </div>
  );
}
