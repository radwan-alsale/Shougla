'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { BellRing, Loader2, Search, Settings2 } from 'lucide-react';
import { SiteHeader } from '@/components/site/site-header';
import { SiteFooter } from '@/components/site/site-footer';
import { AuthGuard } from '@/components/site/auth-guard';
import { ErrorNotice, fieldClass } from '@/components/site/form-kit';
import { RequestCard } from '@/components/requests/request-card';
import { Button } from '@/components/ui/button';
import { fetchCategories, fetchGeography } from '@/lib/catalog';
import { useAuth } from '@/lib/auth-context';
import { getErrorMessage } from '@/lib/format';
import { toRequestView, type RequestView } from '@/lib/requests';
import { supabase } from '@/lib/supabase/client';
import type { ServiceRequest } from '@/lib/types';

interface AvailableItem {
  request: RequestView;
  hasOffer: boolean;
}

export default function AvailableRequestsPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<AvailableItem[] | undefined>(undefined);
  const [hasServices, setHasServices] = useState<boolean | null>(null);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;
    (async () => {
      try {
        const [categories, geography, servicesRes, requestsRes, offersRes] = await Promise.all([
          fetchCategories(),
          fetchGeography(),
          supabase.from('professional_services').select('id').eq('professional_id', user.id).limit(1),
          supabase
            .from('service_requests')
            .select('*')
            .eq('status', 'open')
            .order('created_at', { ascending: false }),
          supabase.from('offers').select('request_id').eq('professional_id', user.id),
        ]);
        if (servicesRes.error) throw servicesRes.error;
        if (requestsRes.error) throw requestsRes.error;
        if (offersRes.error) throw offersRes.error;

        const offered = new Set(((offersRes.data ?? []) as Array<{ request_id: string }>).map((o) => o.request_id));
        if (!active) return;
        setError(null);
        setHasServices((servicesRes.data ?? []).length > 0);
        setItems(
          ((requestsRes.data ?? []) as ServiceRequest[]).map((row) => ({
            request: toRequestView(row, categories, geography),
            hasOffer: offered.has(row.id),
          }))
        );
      } catch (err) {
        if (!active) return;
        setError(getErrorMessage(err, 'تعذّر تحميل الشغلات المتاحة'));
      }
    })();
    return () => {
      active = false;
    };
  }, [user]);

  const categoryOptions = useMemo(() => {
    const names = new Map<string, string>();
    for (const item of items ?? []) names.set(item.request.category_id, item.request.categoryName);
    return Array.from(names, ([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name, 'ar'));
  }, [items]);

  const visible = (items ?? []).filter((item) => !categoryFilter || item.request.category_id === categoryFilter);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <AuthGuard role="professional">
        <main className="container-shoghla flex-1 py-12 sm:py-16">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-primary">الشغلات المتاحة</p>
              <h1 className="mt-2 text-3xl font-bold text-foreground">طلبات مفتوحة في تخصصك</h1>
              <p className="mt-2 text-muted-foreground">قدّم عرضك على الشغلات التي تناسب خبرتك ومنطقتك.</p>
            </div>
            <Button asChild variant="outline" className="h-12 px-5 font-semibold">
              <Link href="/profile">
                <Settings2 className="ml-2 h-4 w-4" />
                تخصصاتي ومناطق عملي
              </Link>
            </Button>
          </div>

          {hasServices === false && (
            <div className="mt-8 flex flex-col gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <BellRing className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
                <p className="text-sm leading-relaxed text-amber-900">
                  لم تحدد تخصصاتك بعد. حدّد تخصصاتك لتظهر لك الشغلات المناسبة.
                </p>
              </div>
              <Button asChild className="shrink-0">
                <Link href="/profile">حدّد تخصصاتي</Link>
              </Button>
            </div>
          )}

          <div className="mt-10">
            {error && <ErrorNotice message={error} />}

            {!error && items === undefined && (
              <div className="flex justify-center py-24 text-muted-foreground">
                <Loader2 className="h-6 w-6 animate-spin" />
              </div>
            )}

            {items && items.length > 0 && (
              <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-muted-foreground">
                  {visible.length} شغلة مفتوحة
                </p>
                <div className="relative w-full sm:w-72">
                  <Search className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <select
                    aria-label="تصفية حسب القسم"
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className={`${fieldClass} pr-11`}
                  >
                    <option value="">كل الأقسام</option>
                    {categoryOptions.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {items && items.length === 0 && (
              <div className="rounded-3xl border border-dashed border-border bg-white px-6 py-20 text-center">
                <h2 className="text-xl font-bold text-foreground">لا توجد شغلات مفتوحة الآن</h2>
                <p className="mx-auto mt-3 max-w-md leading-relaxed text-muted-foreground">
                  ستظهر هنا الطلبات الجديدة في تخصصك فور نشرها. تحقق مرة أخرى لاحقاً.
                </p>
              </div>
            )}

            {items && items.length > 0 && visible.length === 0 && (
              <div className="rounded-3xl border border-dashed border-border bg-white px-6 py-16 text-center text-muted-foreground">
                لا توجد شغلات مفتوحة في هذا القسم حالياً.
              </div>
            )}

            {visible.length > 0 && (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {visible.map(({ request, hasOffer }) => (
                  <RequestCard
                    key={request.id}
                    request={request}
                    href={`/requests/${request.id}`}
                    footer={
                      hasOffer ? (
                        <span className="text-emerald-700">قدّمت عرضاً عليها</span>
                      ) : (
                        <span>بانتظار عرضك</span>
                      )
                    }
                  />
                ))}
              </div>
            )}
          </div>
        </main>
      </AuthGuard>
      <SiteFooter />
    </div>
  );
}
