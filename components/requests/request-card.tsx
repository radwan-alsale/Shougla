import Link from 'next/link';
import { CalendarDays, ChevronLeft, MapPin, Tag } from 'lucide-react';
import { formatDate } from '@/lib/format';
import { REQUEST_STATUS_LABELS, REQUEST_STATUS_STYLES, URGENCY_LABELS } from '@/lib/request-labels';
import type { RequestView } from '@/lib/requests';
import { cn } from '@/lib/utils';

export function RequestCard({
  request,
  href,
  footer,
}: {
  request: RequestView;
  href: string;
  footer?: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="group flex flex-col gap-4 rounded-2xl border border-border/70 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md sm:p-6"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={cn(
            'inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset',
            REQUEST_STATUS_STYLES[request.status]
          )}
        >
          {REQUEST_STATUS_LABELS[request.status]}
        </span>
        {request.urgency === 'urgent' && (
          <span className="inline-flex items-center rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700 ring-1 ring-inset ring-red-200">
            {URGENCY_LABELS.urgent}
          </span>
        )}
      </div>

      <h3 className="text-lg font-bold leading-snug text-foreground transition-colors group-hover:text-primary">
        {request.title}
      </h3>

      <ul className="space-y-2 text-sm text-muted-foreground">
        <li className="flex items-center gap-2">
          <Tag className="h-4 w-4 shrink-0 text-primary" />
          <span className="truncate">
            {request.categoryName}
            {request.subcategoryName && `، ${request.subcategoryName}`}
          </span>
        </li>
        <li className="flex items-center gap-2">
          <MapPin className="h-4 w-4 shrink-0 text-primary" />
          <span className="truncate">{request.locationName}</span>
        </li>
        <li className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 shrink-0 text-primary" />
          {formatDate(request.created_at)}
        </li>
      </ul>

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-border/60 pt-4">
        <div className="text-sm font-medium text-foreground">{footer}</div>
        <span className="flex items-center gap-1 text-sm font-semibold text-primary">
          التفاصيل
          <ChevronLeft className="h-4 w-4 transition group-hover:-translate-x-0.5" />
        </span>
      </div>
    </Link>
  );
}
