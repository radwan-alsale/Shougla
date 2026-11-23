'use client';

import { Suspense, useEffect, useMemo, useState, type FormEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader2, Search, SearchX } from 'lucide-react';
import { SiteHeader } from '@/components/site/site-header';
import { SiteFooter } from '@/components/site/site-footer';
import { LocationSelect, type LocationValue, EMPTY_LOCATION } from '@/components/site/location-select';
import { ProfessionalCard } from '@/components/professionals/professional-card';
import { ErrorNotice, fieldClass } from '@/components/site/form-kit';
import { Button } from '@/components/ui/button';
import { fetchCategories, fetchGeography } from '@/lib/catalog';
import { supabase } from '@/lib/supabase/client';
import type {
  CategoryWithSubcategories,
  GeographyData,
  ProfessionalSearchResult,
} from '@/lib/types';

interface SearchState {
  query: string;
  category: string;
  governorate: string;
  city: string;
  neighborhood: string;
}

function ProfessionalsBrowser() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const urlState: SearchState = useMemo(
    () => ({
      query: searchParams.get('q') ?? '',
      category: searchParams.get('category') ?? '',
      governorate: searchParams.get('governorate') ?? '',
      city: searchParams.get('city') ?? '',
      neighborhood: searchParams.get('neighborhood') ?? '',
    }),
    [searchParams]
  );

  const [categories, setCategories] = useState<CategoryWithSubcategories[]>([]);
  const [geography, setGeography] = useState<GeographyData | null>(null);
  const [draftQuery, setDraftQuery] = useState(urlState.query);
  const [location, setLocation] = useState<LocationValue>(EMPTY_LOCATION);
  const [results, setResults] = useState<ProfessionalSearchResult[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([fetchCategories(), fetchGeography()])
      .then(([cats, geo]) => {
        setCategories(cats);
        setGeography(geo);
      })
      .catch((err: Error) => setError(err.message));
  }, []);

  useEffect(() => {
    if (!geography) return;
    setLocation({
      governorateId: geography.governorates.find((g) => g.slug === urlState.governorate)?.id ?? '',
      cityId: urlState.city,
      neighborhoodId: urlState.neighborhood,
    });
  }, [geography, urlState.governorate, urlState.city, urlState.neighborhood]);

  useEffect(() => {
    setDraftQuery(urlState.query);
  }, [urlState.query]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    supabase
      .rpc('search_professionals', {
        p_query: urlState.query || null,
        p_category_slug: urlState.category || null,
        p_governorate_slug: urlState.governorate || null,
        p_city_id: urlState.city || null,
        p_neighborhood_id: urlState.neighborhood || null,
        p_professional_id: null,
      })
      .then(({ data, error: rpcError }) => {
        if (!active) return;
        if (rpcError) {
          setError('تعذّر تنفيذ البحث، حاول مرة أخرى');
          setResults([]);
        } else {
          const rows = (data ?? []) as ProfessionalSearchResult[];
          setResults(rows.sort((a, b) => Number(b.avg_rating) - Number(a.avg_rating)));
        }
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [urlState]);

  const pushState = (next: Partial<SearchState>) => {
    const merged = { ...urlState, ...next };
    const params = new URLSearchParams();
    Object.entries(merged).forEach(([key, value]) => {
      if (value) params.set(key, value);
    });
    const qs = params.toString();
    router.replace(qs ? `/professionals?${qs}` : '/professionals', { scroll: false });
  };

  const handleLocationChange = (next: LocationValue) => {
    if (!geography) return;
    setLocation(next);
    pushState({
      governorate: geography.governorates.find((g) => g.id === next.governorateId)?.slug ?? '',
      city: next.cityId,
      neighborhood: next.neighborhoodId,
    });
  };

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    pushState({ query: draftQuery.trim() });
  };

  const activeFilters = [urlState.query, urlState.category, urlState.governorate].filter(Boolean).length;

  return (
    <>
      <section className="border-b border-border/60 bg-gradient-to-b from-accent/70 to-white py-12 sm:py-16">
        <div className="container-shoghla">
          <p className="text-sm font-semibold text-primary">تصفّح المعلمين</p>
          <h1 className="mt-2 text-3xl font-bold text-foreground sm:text-4xl">ابحث عن المعلم المناسب</h1>
          <p className="mt-3 max-w-2xl leading-relaxed text-muted-foreground">
            ابحث بالاسم أو بنوع الخدمة، وحدد المنطقة لتجد المعلمين الذين يغطّون منطقتك.
          </p>

          <div className="mt-8 space-y-4 rounded-3xl border border-border/70 bg-white p-4 shadow-lg shadow-primary-dark/5 sm:p-6">
            <form onSubmit={handleSearch} className="grid gap-4 md:grid-cols-[1.4fr_1fr_auto]">
              <input
                type="search"
                value={draftQuery}
                onChange={(e) => setDraftQuery(e.target.value)}
                placeholder="ابحث باسم المعلم أو التخصص، مثل: تسليك مجاري"
                aria-label="ابحث عن معلم أو خدمة"
                className={fieldClass}
              />
              <select
                aria-label="القسم"
                value={urlState.category}
                onChange={(e) => pushState({ category: e.target.value })}
                className={fieldClass}
              >
                <option value="">كل الأقسام</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.name_ar}
                  </option>
                ))}
              </select>
              <Button type="submit" className="h-12 px-8 font-semibold">
                <Search className="ml-2 h-4 w-4" />
                بحث
              </Button>
            </form>

            {geography && (
              <LocationSelect
                geography={geography}
                value={location}
                onChange={handleLocationChange}
                allowAll
                idPrefix="browse"
              />
            )}
          </div>
        </div>
      </section>

      <section className="container-shoghla py-12">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-medium text-muted-foreground" aria-live="polite">
            {loading ? 'جارٍ البحث...' : `${results?.length ?? 0} معلم`}
            {activeFilters > 0 && !loading && ' — نتائج مفلترة'}
          </p>
          {activeFilters > 0 && (
            <Button variant="ghost" size="sm" onClick={() => router.replace('/professionals')}>
              مسح الفلاتر
            </Button>
          )}
        </div>

        <ErrorNotice message={error} />

        {loading && (
          <div className="flex justify-center py-24 text-muted-foreground">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        )}

        {!loading && results && results.length === 0 && (
          <div className="mx-auto flex max-w-lg flex-col items-center rounded-3xl border border-dashed border-border bg-white px-6 py-16 text-center">
            <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-accent text-primary">
              <SearchX className="h-8 w-8" />
            </div>
            <h2 className="text-xl font-bold text-foreground">لا توجد نتائج مطابقة</h2>
            <p className="mt-3 leading-relaxed text-muted-foreground">
              جرّب كلمة بحث أخرى، أو وسّع نطاق المنطقة، أو انشر طلبك ليراه المعلمون ويرسلوا لك عروضهم.
            </p>
            <Button className="mt-6" onClick={() => router.push('/requests/new')}>
              انشر طلبك الآن
            </Button>
          </div>
        )}

        {!loading && results && results.length > 0 && (
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {results.map((professional) => (
              <ProfessionalCard key={professional.id} professional={professional} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}

export default function ProfessionalsPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        <Suspense fallback={null}>
          <ProfessionalsBrowser />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
