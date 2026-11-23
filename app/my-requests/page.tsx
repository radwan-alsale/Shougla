'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Loader2, Plus, Inbox } from 'lucide-react';
import { SiteHeader } from '@/components/site/site-header';
import { SiteFooter } from '@/components/site/site-footer';
import { AuthGuard } from '@/components/site/auth-guard';
import { ErrorNotice } from '@/components/site/form-kit';
import { RequestCard } from '@/components/requests/request-card';
import { Button } from '@/components/ui/button';
import { AGREEMENT_STAGE_LABELS, fetchAgreementsByRequestIds } from '@/lib/agreements';
import { fetchCategories, fetchGeography } from '@/lib/catalog';
import { useAuth } from '@/lib/auth-context';
import { getErrorMessage } from '@/lib/format';
import { toRequestView, type RequestView } from '@/lib/requests';
import { supabase } from '@/lib/supabase/client';
import type { AgreementStage, ServiceRequest } from '@/lib/types';

interface MyRequestItem {
  request: RequestView;
  offerCount: number;
  agreementStage: AgreementStage | null;
}

export default function MyRequestsPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<MyRequestItem[] | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;
    (async () => {
      try {
        const [categories, geography, requestsRes] = await Promise.all([
          fetchCategories(),
          fetchGeography(),
          supabase
            .from('service_requests')
            .select('*')
            .eq('customer_id', user.id)
            .order('created_at', { ascending: false }),
        ]);
        if (requestsRes.error) throw requestsRes.error;
        const rows = (requestsRes.data ?? []) as ServiceRequest[];

        const offerCounts = new Map<string, number>();
        if (rows.length > 0) {
          const offersRes = await supabase
            .from('offers')
            .select('request_id')
            .in('request_id', rows.map((r) => r.id));
          if (offersRes.error) throw offersRes.error;
          for (const row of (offersRes.data ?? []) as Array<{ request_id: string }>) {
            offerCounts.set(row.request_id, (offerCounts.get(row.request_id) ?? 0) + 1);
          }
        }

        const agreements = await fetchAgreementsByRequestIds(rows.map((r) => r.id));

        if (!active) return;
        setError(null);
        setItems(
          rows.map((row) => ({
            request: toRequestView(row, categories, geography),
            offerCount: offerCounts.get(row.id) ?? 0,
            agreementStage: agreements.get(row.id)?.stage ?? null,
          }))
        );
      } catch (err) {
        if (!active) return;
        setError(getErrorMessage(err, 'تعذّر تحميل طلباتك'));
      }
    })();
    return () => {
      active = false;
    };
  }, [user]);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <AuthGuard role="customer">
        <main className="container-shoghla flex-1 py-12 sm:py-16">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-primary">طلباتي</p>
              <h1 className="mt-2 text-3xl font-bold text-foreground">الشغلات التي طلبتها</h1>
              <p className="mt-2 text-muted-foreground">تابع العروض الواردة واختر المعلم المناسب.</p>
            </div>
            <Button asChild className="h-12 px-6 font-semibold">
              <Link href="/requests/new">
                <Plus className="ml-2 h-4 w-4" />
                طلب خدمة جديدة
              </Link>
            </Button>
          </div>

          <div className="mt-10">
            {error && <ErrorNotice message={error} />}

            {!error && items === undefined && (
              <div className="flex justify-center py-24 text-muted-foreground">
                <Loader2 className="h-6 w-6 animate-spin" />
              </div>
            )}

            {items && items.length === 0 && (
              <div className="flex flex-col items-center gap-5 rounded-3xl border border-dashed border-border bg-white px-6 py-20 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-accent text-primary">
                  <Inbox className="h-8 w-8" />
                </div>
                <h2 className="text-xl font-bold text-foreground">لم تطلب أي خدمة بعد</h2>
                <p className="max-w-md leading-relaxed text-muted-foreground">
                  صف الشغلة التي تحتاجها، وسيرسل لك المعلمون المناسبون عروضهم بالسعر والمدة.
                </p>
                <Button asChild className="h-12 px-6 font-semibold">
                  <Link href="/requests/new">ابدأ أول طلب</Link>
                </Button>
              </div>
            )}

            {items && items.length > 0 && (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {items.map(({ request, offerCount, agreementStage }) => (
                  <RequestCard
                    key={request.id}
                    request={request}
                    href={`/requests/${request.id}`}
                    footer={
                      agreementStage
                        ? AGREEMENT_STAGE_LABELS[agreementStage]
                        : offerCount > 0
                          ? `${offerCount} ${offerCount === 1 ? 'عرض' : 'عروض'} مستلمة`
                          : 'بانتظار العروض'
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
