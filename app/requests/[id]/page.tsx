'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, Loader2 } from 'lucide-react';
import { SiteHeader } from '@/components/site/site-header';
import { SiteFooter } from '@/components/site/site-footer';
import { AuthGuard } from '@/components/site/auth-guard';
import { ErrorNotice } from '@/components/site/form-kit';
import { Button } from '@/components/ui/button';
import { AgreementPanel } from '@/components/requests/agreement-panel';
import { ContactCard } from '@/components/requests/contact-card';
import { CustomerOffers } from '@/components/requests/customer-offers';
import { OfferForm } from '@/components/requests/offer-form';
import { OwnerRequestActions } from '@/components/requests/owner-request-actions';
import { RequestSummary } from '@/components/requests/request-summary';
import { ReviewSection } from '@/components/requests/review-section';
import { OFFER_STATUS_LABELS, OFFER_STATUS_STYLES, REQUEST_STATUS_LABELS } from '@/lib/request-labels';
import { fetchCategories, fetchGeography } from '@/lib/catalog';
import { useAuth } from '@/lib/auth-context';
import { formatPrice, getErrorMessage } from '@/lib/format';
import { fetchRequestImages, toRequestView, type RequestView } from '@/lib/requests';
import { supabase } from '@/lib/supabase/client';
import { cn } from '@/lib/utils';
import type { Offer, RequestImage, RequestOffer, ServiceRequest } from '@/lib/types';

interface RequestDetailData {
  request: RequestView;
  images: RequestImage[];
  offers: RequestOffer[];
  myOffer: Offer | null;
}

export default function RequestDetailPage() {
  const params = useParams<{ id: string }>();
  const requestId = params.id;
  const { user, profile } = useAuth();

  const [data, setData] = useState<RequestDetailData | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  useEffect(() => {
    if (!user) return;
    let active = true;
    (async () => {
      try {
        const [categories, geography, requestRes] = await Promise.all([
          fetchCategories(),
          fetchGeography(),
          supabase.from('service_requests').select('*').eq('id', requestId).maybeSingle(),
        ]);
        if (!active) return;
        if (requestRes.error) throw requestRes.error;
        const row = requestRes.data as ServiceRequest | null;
        if (!row) {
          setData(null);
          return;
        }

        const isOwner = row.customer_id === user.id;
        const [images, offers, myOffer] = await Promise.all([
          fetchRequestImages(row.id),
          isOwner
            ? supabase.rpc('get_request_offers', { p_request_id: row.id }).then((res) => {
                if (res.error) throw res.error;
                return (res.data ?? []) as RequestOffer[];
              })
            : Promise.resolve([] as RequestOffer[]),
          !isOwner && profile?.role === 'professional'
            ? supabase
                .from('offers')
                .select('*')
                .eq('request_id', row.id)
                .eq('professional_id', user.id)
                .maybeSingle()
                .then((res) => {
                  if (res.error) throw res.error;
                  return (res.data as Offer | null) ?? null;
                })
            : Promise.resolve(null),
        ]);
        if (!active) return;
        setError(null);
        setData({
          request: toRequestView(row, categories, geography),
          images,
          offers,
          myOffer,
        });
      } catch (err) {
        if (!active) return;
        setError(getErrorMessage(err, 'تعذّر تحميل تفاصيل الطلب'));
      }
    })();
    return () => {
      active = false;
    };
  }, [requestId, user, profile?.role, reloadKey]);

  const backHref = profile?.role === 'professional' ? '/available-requests' : '/my-requests';
  const backLabel = profile?.role === 'professional' ? 'العودة للشغلات المتاحة' : 'العودة لطلباتي';

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <AuthGuard>
        <main className="container-shoghla flex-1 py-10 sm:py-14">
          <Link
            href={backHref}
            className="mb-8 inline-flex items-center gap-2 text-sm font-semibold text-primary transition hover:-translate-x-0.5"
          >
            <ArrowRight className="h-4 w-4" />
            {backLabel}
          </Link>

          {data === undefined && !error && (
            <div className="flex justify-center py-32 text-muted-foreground">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          )}

          {error && !data && <ErrorNotice message={error} />}

          {data === null && (
            <div className="flex flex-col items-center gap-5 py-24 text-center">
              <h1 className="text-2xl font-bold text-foreground">هذا الطلب غير متاح</h1>
              <p className="text-muted-foreground">ربما تم حذفه أو ليس لديك صلاحية لعرضه.</p>
              <Button asChild>
                <Link href={backHref}>{backLabel}</Link>
              </Button>
            </div>
          )}

          {data && user && (
            <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
              <div className="space-y-8">
                <RequestSummary request={data.request} images={data.images} />
              </div>
              <div className="space-y-8">
                <RequestPanel data={data} viewerId={user.id} viewerRole={profile?.role} onChanged={reload} />
              </div>
            </div>
          )}
        </main>
      </AuthGuard>
      <SiteFooter />
    </div>
  );
}

function RequestPanel({
  data,
  viewerId,
  viewerRole,
  onChanged,
}: {
  data: RequestDetailData;
  viewerId: string;
  viewerRole: string | undefined;
  onChanged: () => void;
}) {
  const { request, offers, myOffer } = data;
  const isOwner = request.customer_id === viewerId;

  if (isOwner) {
    const hasAcceptedOffer = request.status === 'accepted' || request.status === 'completed';
    return (
      <>
        {request.status === 'open' && (
          <section className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-foreground">العروض المقدمة</h2>
              <span className="rounded-full bg-accent px-3 py-1 text-sm font-semibold text-primary-dark">
                {offers.length}
              </span>
            </div>
            <CustomerOffers
              requestId={request.id}
              requestStatus={request.status}
              offers={offers}
              onAccepted={onChanged}
            />
          </section>
        )}

        {request.status !== 'open' && (
          <AgreementPanel requestId={request.id} viewerIsCustomer onChanged={onChanged} />
        )}

        {hasAcceptedOffer && (
          <section className="rounded-3xl border border-border/70 bg-white p-6 shadow-sm sm:p-8">
            <h2 className="mb-5 text-lg font-bold text-foreground">المعلم المختار</h2>
            <ContactCard requestId={request.id} requestTitle={request.title} />
          </section>
        )}

        {request.status === 'cancelled' && (
          <p className="rounded-2xl bg-slate-100 px-5 py-4 text-sm text-muted-foreground">
            ألغيت هذه الشغلة، ولن تستقبل عروضاً جديدة.
          </p>
        )}

        <OwnerRequestActions request={request} onChanged={onChanged} />

        <ReviewSection
          request={request}
          viewerId={viewerId}
          viewerIsCustomer
        />
      </>
    );
  }

  if (viewerRole !== 'professional') {
    return null;
  }

  if (!myOffer && request.status !== 'open') {
    return (
      <section className="rounded-3xl border border-border/70 bg-white p-6 text-sm leading-relaxed text-muted-foreground shadow-sm">
        هذا الطلب لم يعد يستقبل عروضاً. الحالة الحالية: {REQUEST_STATUS_LABELS[request.status]}.
      </section>
    );
  }

  if (!myOffer) {
    return (
      <section className="rounded-3xl border border-border/70 bg-white p-6 shadow-sm sm:p-8">
        <h2 className="text-lg font-bold text-foreground">قدّم عرضك</h2>
        <p className="mb-6 mt-2 text-sm leading-relaxed text-muted-foreground">
          اذكر السعر والمدة وما يشمله العمل، وسيتواصل معك الزبون إن قبل عرضك.
        </p>
        <OfferForm requestId={request.id} professionalId={viewerId} onSubmitted={onChanged} />
      </section>
    );
  }

  const accepted = myOffer.status === 'accepted' && request.accepted_offer_id === myOffer.id;

  return (
    <>
      <section className="rounded-3xl border border-border/70 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-foreground">عرضك على هذه الشغلة</h2>
          <span
            className={cn(
              'inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset',
              OFFER_STATUS_STYLES[myOffer.status]
            )}
          >
            {OFFER_STATUS_LABELS[myOffer.status]}
          </span>
        </div>
        <dl className="mt-5 grid gap-4 rounded-xl bg-accent/50 p-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs text-muted-foreground">السعر</dt>
            <dd className="mt-1 font-bold text-primary-dark">{formatPrice(myOffer.price)}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">المدة</dt>
            <dd className="mt-1 font-semibold text-foreground">{myOffer.estimated_duration}</dd>
          </div>
        </dl>
        <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{myOffer.description}</p>
      </section>

      {accepted && (
        <AgreementPanel requestId={request.id} viewerIsCustomer={false} onChanged={onChanged} />
      )}

      {accepted && (
        <section className="rounded-3xl border border-emerald-200 bg-white p-6 shadow-sm sm:p-8">
          <h2 className="mb-5 text-lg font-bold text-foreground">بيانات تواصل الزبون</h2>
          <ContactCard requestId={request.id} requestTitle={request.title} />
        </section>
      )}

      <ReviewSection request={request} viewerId={viewerId} viewerIsCustomer={false} />
    </>
  );
}
