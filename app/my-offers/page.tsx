'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { SiteHeader } from '@/components/site/site-header';
import { SiteFooter } from '@/components/site/site-footer';
import { AuthGuard } from '@/components/site/auth-guard';
import { ErrorNotice } from '@/components/site/form-kit';
import { MyOfferCard, type MyOfferItem } from '@/components/requests/my-offer-card';
import { Button } from '@/components/ui/button';
import { fetchAgreementsByRequestIds } from '@/lib/agreements';
import { fetchCategories, fetchGeography } from '@/lib/catalog';
import { useAuth } from '@/lib/auth-context';
import { getErrorMessage } from '@/lib/format';
import { toRequestView } from '@/lib/requests';
import { supabase } from '@/lib/supabase/client';
import type { Offer, ServiceRequest } from '@/lib/types';

export default function MyOffersPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<MyOfferItem[] | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  useEffect(() => {
    if (!user) return;
    let active = true;
    (async () => {
      try {
        const offersRes = await supabase
          .from('offers')
          .select('*')
          .eq('professional_id', user.id)
          .order('created_at', { ascending: false });
        if (offersRes.error) throw offersRes.error;
        const offers = (offersRes.data ?? []) as Offer[];

        const requestIds = Array.from(new Set(offers.map((o) => o.request_id)));
        const [categories, geography, requestsRes] = await Promise.all([
          fetchCategories(),
          fetchGeography(),
          requestIds.length > 0
            ? supabase.from('service_requests').select('*').in('id', requestIds)
            : Promise.resolve({ data: [] as ServiceRequest[], error: null }),
        ]);
        if (requestsRes.error) throw requestsRes.error;
        const requestRows = (requestsRes.data ?? []) as ServiceRequest[];
        const agreements = await fetchAgreementsByRequestIds(requestIds);

        if (!active) return;
        setError(null);
        setItems(
          offers.map((offer) => {
            const row = requestRows.find((r) => r.id === offer.request_id);
            return {
              offer,
              request: row ? toRequestView(row, categories, geography) : null,
              agreementStage:
                offer.status === 'accepted' ? (agreements.get(offer.request_id)?.stage ?? null) : null,
            };
          })
        );
      } catch (err) {
        if (!active) return;
        setError(getErrorMessage(err, 'تعذّر تحميل عروضك'));
      }
    })();
    return () => {
      active = false;
    };
  }, [user, reloadKey]);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <AuthGuard role="professional">
        <main className="container-shoghla flex-1 py-12 sm:py-16">
          <p className="text-sm font-semibold text-primary">عروضي</p>
          <h1 className="mt-2 text-3xl font-bold text-foreground">كل العروض التي قدّمتها</h1>
          <p className="mt-2 text-muted-foreground">تابع حالة عروضك، وعند قبول أحدها ستظهر بيانات التواصل مع الزبون.</p>

          <div className="mt-10 space-y-5">
            {error && <ErrorNotice message={error} />}

            {!error && items === undefined && (
              <div className="flex justify-center py-24 text-muted-foreground">
                <Loader2 className="h-6 w-6 animate-spin" />
              </div>
            )}

            {items && items.length === 0 && (
              <div className="flex flex-col items-center gap-5 rounded-3xl border border-dashed border-border bg-white px-6 py-20 text-center">
                <h2 className="text-xl font-bold text-foreground">لم تقدّم أي عرض بعد</h2>
                <p className="max-w-md leading-relaxed text-muted-foreground">
                  تصفح الشغلات المفتوحة في تخصصك وقدّم عرضك على ما يناسبك.
                </p>
                <Button asChild className="h-12 px-6 font-semibold">
                  <Link href="/available-requests">تصفح الشغلات المتاحة</Link>
                </Button>
              </div>
            )}

            {items?.map((item) => (
              <MyOfferCard key={item.offer.id} item={item} onWithdrawn={reload} />
            ))}
          </div>
        </main>
      </AuthGuard>
      <SiteFooter />
    </div>
  );
}
