'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { MapPin, Loader2, Star, MessageSquareText } from 'lucide-react';
import { SiteHeader } from '@/components/site/site-header';
import { SiteFooter } from '@/components/site/site-footer';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/auth-context';
import { supabase } from '@/lib/supabase/client';
import { formatDate, formatRating } from '@/lib/format';
import type {
  PortfolioItem,
  ProfessionalReview,
  ProfessionalSearchResult,
} from '@/lib/types';

export default function ProfessionalProfilePage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const { profile } = useAuth();

  const [professional, setProfessional] = useState<ProfessionalSearchResult | null | undefined>(undefined);
  const [portfolio, setPortfolio] = useState<PortfolioItem[]>([]);
  const [reviews, setReviews] = useState<ProfessionalReview[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const [profileRes, portfolioRes, reviewsRes] = await Promise.all([
        supabase.rpc('search_professionals', {
          p_query: null,
          p_category_slug: null,
          p_governorate_slug: null,
          p_city_id: null,
          p_neighborhood_id: null,
          p_professional_id: id,
        }),
        supabase.rpc('get_professional_portfolio', { p_professional_id: id }),
        supabase.rpc('get_professional_reviews', { p_professional_id: id }),
      ]);
      if (!active) return;
      if (profileRes.error) {
        setError('تعذّر تحميل الملف المهني');
        setProfessional(null);
        return;
      }
      const row = ((profileRes.data ?? []) as ProfessionalSearchResult[])[0];
      setProfessional(row ?? null);
      setPortfolio((portfolioRes.data ?? []) as PortfolioItem[]);
      setReviews((reviewsRes.data ?? []) as ProfessionalReview[]);
    })();
    return () => {
      active = false;
    };
  }, [id]);

  if (professional === undefined) {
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

  if (!professional) {
    return (
      <div className="flex min-h-screen flex-col">
        <SiteHeader />
        <main className="container-shoghla flex flex-1 flex-col items-center justify-center py-24 text-center">
          <h1 className="text-2xl font-bold text-foreground">
            {error ?? 'هذا الملف المهني غير متاح'}
          </h1>
          <Button asChild className="mt-6">
            <Link href="/professionals">العودة لتصفّح المعلمين</Link>
          </Button>
        </main>
        <SiteFooter />
      </div>
    );
  }

  const name = professional.full_name?.trim() || 'معلم';
  const canRequest = profile?.role !== 'professional';

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        <section className="border-b border-border/60 bg-gradient-to-b from-accent/70 to-white py-12 sm:py-16">
          <div className="container-shoghla flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-5">
              {professional.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={professional.avatar_url} alt={name} className="h-24 w-24 rounded-3xl object-cover shadow-md" />
              ) : (
                <div className="flex h-24 w-24 items-center justify-center rounded-3xl bg-primary text-4xl font-bold text-primary-foreground shadow-md">
                  {name.charAt(0)}
                </div>
              )}
              <div>
                <h1 className="text-3xl font-bold text-foreground">{name}</h1>
                <div className="mt-2 flex items-center gap-2 text-sm">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                  <span className="font-semibold text-foreground">{formatRating(professional.avg_rating)}</span>
                  <span className="text-muted-foreground">({professional.review_count} تقييم)</span>
                </div>
              </div>
            </div>
            {canRequest && (
              <Button asChild className="h-12 px-6 font-semibold">
                <Link href="/requests/new">اطلب خدمة من المعلمين</Link>
              </Button>
            )}
          </div>
        </section>

        <div className="container-shoghla grid gap-10 py-12 lg:grid-cols-[1fr_340px]">
          <div className="space-y-12">
            <section>
              <h2 className="mb-4 text-xl font-bold text-foreground">التخصصات ومناطق العمل</h2>
              <div className="rounded-2xl border border-border/70 bg-white p-6 shadow-sm">
                <div className="flex flex-wrap gap-2">
                  {professional.category_names.length === 0 && (
                    <span className="text-muted-foreground">لم يحدد المعلم تخصصاته بعد</span>
                  )}
                  {professional.category_names.map((c) => (
                    <span key={c} className="rounded-full bg-accent px-3 py-1.5 text-sm font-medium text-primary-dark">
                      {c}
                    </span>
                  ))}
                </div>
                <p className="mt-5 flex items-start gap-2 text-sm text-muted-foreground">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    {professional.area_names.length > 0
                      ? `يعمل في: ${professional.area_names.join('، ')}`
                      : 'لم يحدد المعلم مناطق عمله بعد'}
                  </span>
                </p>
              </div>
            </section>

            <section>
              <h2 className="mb-4 text-xl font-bold text-foreground">أعمال سابقة</h2>
              {portfolio.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border bg-white px-6 py-12 text-center text-muted-foreground">
                  لم يضف المعلم صوراً لأعماله بعد.
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {portfolio.map((item) => (
                    <figure key={item.id} className="group overflow-hidden rounded-2xl border border-border/70 bg-white shadow-sm">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.image_url}
                        alt={item.caption ?? 'عمل سابق'}
                        className="h-56 w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      {item.caption && <figcaption className="p-4 text-sm text-muted-foreground">{item.caption}</figcaption>}
                    </figure>
                  ))}
                </div>
              )}
            </section>
          </div>

          <aside>
            <section className="rounded-2xl border border-border/70 bg-white p-6 shadow-sm">
              <h2 className="mb-5 flex items-center gap-2 text-xl font-bold text-foreground">
                <MessageSquareText className="h-5 w-5 text-primary" />
                آراء الزبائن
              </h2>
              {reviews.length === 0 ? (
                <p className="text-sm leading-relaxed text-muted-foreground">لا توجد تقييمات بعد. تظهر التقييمات بعد إتمام الأعمال.</p>
              ) : (
                <ul className="space-y-5">
                  {reviews.map((review) => (
                    <li key={review.id} className="border-b border-border/60 pb-5 last:border-0 last:pb-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-foreground">{review.customer_first_name || 'زبون'}</span>
                        <span className="flex items-center gap-0.5" aria-label={`${review.rating} من 5`}>
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              className={`h-4 w-4 ${i < review.rating ? 'fill-amber-400 text-amber-400' : 'text-border'}`}
                            />
                          ))}
                        </span>
                      </div>
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{review.review_text}</p>
                      <p className="mt-2 text-xs text-muted-foreground/80">{formatDate(review.created_at)}</p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </aside>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
