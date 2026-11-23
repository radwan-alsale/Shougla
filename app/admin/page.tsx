'use client';

import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { SiteHeader } from '@/components/site/site-header';
import { SiteFooter } from '@/components/site/site-footer';
import { AuthGuard } from '@/components/site/auth-guard';
import { ErrorNotice } from '@/components/site/form-kit';
import { AdminRequestDialog } from '@/components/admin/admin-request-dialog';
import { AGREEMENT_STAGE_LABELS, AGREEMENT_STAGE_STYLES } from '@/lib/agreements';
import { formatDate, formatPrice, getErrorMessage } from '@/lib/format';
import { REQUEST_STATUS_LABELS } from '@/lib/request-labels';
import { supabase } from '@/lib/supabase/client';
import { cn } from '@/lib/utils';
import type { AdminOverview, AdminRequestRow, AgreementStage } from '@/lib/types';

type StageFilter = AgreementStage | 'all';

const STAGE_FILTERS: StageFilter[] = [
  'all',
  'awaiting_agreement',
  'agreement_confirmed',
  'in_progress',
  'completed_awaiting_confirmation',
  'completed_confirmed',
  'cancelled',
  'agreement_not_reached',
];

const count = (value: number) => value.toLocaleString('ar-SY');

export default function AdminPage() {
  const [overview, setOverview] = useState<AdminOverview | null | undefined>(undefined);
  const [rows, setRows] = useState<AdminRequestRow[] | undefined>(undefined);
  const [stage, setStage] = useState<StageFilter>('all');
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<AdminRequestRow | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const [overviewRes, rowsRes] = await Promise.all([
        supabase.rpc('get_admin_overview'),
        supabase.rpc('get_admin_requests', { p_stage: stage === 'all' ? null : stage, p_limit: 200 }),
      ]);
      if (!active) return;
      const failure = overviewRes.error ?? rowsRes.error;
      if (failure) {
        setError(getErrorMessage(failure, 'تعذّر تحميل لوحة الإدارة'));
        return;
      }
      setError(null);
      setOverview((overviewRes.data ?? null) as AdminOverview | null);
      setRows((rowsRes.data ?? []) as AdminRequestRow[]);
    })();
    return () => {
      active = false;
    };
  }, [stage]);

  const statCards = overview
    ? [
        { label: 'إجمالي الشغلات', value: count(overview.total_requests) },
        { label: 'شغلات وصلتها عروض', value: count(overview.requests_with_offers) },
        { label: 'اتفاق مؤكد من الطرفين', value: count(overview.agreements_confirmed_by_both) },
        { label: 'قيد التنفيذ', value: count(overview.in_progress) },
        { label: 'مكتملة ومؤكدة', value: count(overview.completed_confirmed) },
        { label: 'بانتظار تأكيد الإتمام', value: count(overview.completed_awaiting_confirmation) },
        { label: 'ملغاة', value: count(overview.cancelled_requests) },
        { label: 'لم يتم الاتفاق', value: count(overview.agreements_not_reached) },
        {
          label: 'متوسط السعر المتفق عليه',
          value: overview.average_agreed_price !== null ? formatPrice(overview.average_agreed_price) : 'لا يوجد بعد',
        },
      ]
    : [];

  const maxCategoryCount = Math.max(1, ...(overview?.top_categories.map((c) => c.count) ?? [1]));

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <AuthGuard>
        <main className="container-shoghla flex-1 py-12 sm:py-16">
          <p className="text-sm font-semibold text-primary">لوحة الإدارة</p>
          <h1 className="mt-2 text-3xl font-bold text-foreground">نظرة عامة على الشغلات</h1>
          <p className="mt-2 text-muted-foreground">إحصاءات محسوبة من السجلات الفعلية، مع متابعة كل شغلة على حدة.</p>

          <div className="mt-10 space-y-10">
            <ErrorNotice message={error} />

            {!error && overview === undefined && (
              <div className="flex justify-center py-24 text-muted-foreground">
                <Loader2 className="h-6 w-6 animate-spin" />
              </div>
            )}

            {overview && (
              <>
                <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {statCards.map((card) => (
                    <div
                      key={card.label}
                      className="rounded-2xl border border-border/70 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                    >
                      <p className="text-sm text-muted-foreground">{card.label}</p>
                      <p className="mt-2 text-2xl font-bold text-foreground">{card.value}</p>
                    </div>
                  ))}
                </section>

                <section className="rounded-3xl border border-border/70 bg-white p-6 shadow-sm sm:p-8">
                  <h2 className="text-lg font-bold text-foreground">أكثر الفئات طلباً</h2>
                  {overview.top_categories.length === 0 ? (
                    <p className="mt-4 text-sm text-muted-foreground">لا توجد طلبات بعد.</p>
                  ) : (
                    <ul className="mt-5 space-y-4">
                      {overview.top_categories.map((category) => (
                        <li key={category.name}>
                          <div className="flex items-center justify-between text-sm">
                            <span className="font-semibold text-foreground">{category.name}</span>
                            <span className="text-muted-foreground">{count(category.count)}</span>
                          </div>
                          <div className="mt-2 h-2 overflow-hidden rounded-full bg-accent">
                            <div
                              className="h-full rounded-full bg-primary transition-all duration-700"
                              style={{ width: `${(category.count / maxCategoryCount) * 100}%` }}
                            />
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </>
            )}

            {overview && (
              <section className="space-y-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <h2 className="text-xl font-bold text-foreground">كل الشغلات</h2>
                  <div className="flex flex-wrap gap-2">
                    {STAGE_FILTERS.map((value) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => {
                          setRows(undefined);
                          setStage(value);
                        }}
                        className={cn(
                          'rounded-full px-3.5 py-1.5 text-xs font-semibold ring-1 ring-inset transition',
                          stage === value
                            ? 'bg-primary text-white ring-primary'
                            : 'bg-white text-foreground ring-border hover:ring-primary'
                        )}
                      >
                        {value === 'all' ? 'الكل' : AGREEMENT_STAGE_LABELS[value]}
                      </button>
                    ))}
                  </div>
                </div>

                {rows === undefined && (
                  <div className="flex justify-center py-16 text-muted-foreground">
                    <Loader2 className="h-6 w-6 animate-spin" />
                  </div>
                )}

                {rows && rows.length === 0 && (
                  <p className="rounded-2xl border border-dashed border-border bg-white px-6 py-12 text-center text-muted-foreground">
                    لا توجد شغلات في هذه المرحلة.
                  </p>
                )}

                {rows && rows.length > 0 && (
                  <ul className="grid gap-3">
                    {rows.map((row) => (
                      <li key={row.request_id}>
                        <button
                          type="button"
                          onClick={() => setSelected(row)}
                          className="flex w-full flex-col gap-3 rounded-2xl border border-border/70 bg-white p-5 text-start shadow-sm transition hover:border-primary/40 hover:shadow-md sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-bold text-foreground">{row.title}</p>
                            <p className="mt-1 text-sm text-muted-foreground">
                              {row.category_name ?? 'بدون فئة'} · {formatDate(row.created_at)}
                            </p>
                            <p className="mt-1 text-xs text-muted-foreground">
                              الزبون: {row.customer_name?.trim() || 'بدون اسم'}
                              {row.professional_name ? ` · المعلم: ${row.professional_name}` : ''}
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                            {row.agreed_price !== null && (
                              <span className="text-sm font-semibold text-primary-dark">{formatPrice(row.agreed_price)}</span>
                            )}
                            <span
                              className={cn(
                                'inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset',
                                row.agreement_stage
                                  ? AGREEMENT_STAGE_STYLES[row.agreement_stage]
                                  : 'bg-slate-100 text-slate-600 ring-slate-200'
                              )}
                            >
                              {row.agreement_stage
                                ? AGREEMENT_STAGE_LABELS[row.agreement_stage]
                                : REQUEST_STATUS_LABELS[row.request_status]}
                            </span>
                          </div>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}
          </div>

          {selected && <AdminRequestDialog key={selected.request_id} row={selected} onClose={() => setSelected(null)} />}
        </main>
      </AuthGuard>
      <SiteFooter />
    </div>
  );
}
