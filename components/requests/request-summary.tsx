import { CalendarDays, MapPin, Tag } from 'lucide-react';
import { REQUEST_STATUS_LABELS, REQUEST_STATUS_STYLES, URGENCY_LABELS } from '@/lib/request-labels';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { RequestImage } from '@/lib/types';
import type { RequestView } from '@/lib/requests';

export function RequestSummary({ request, images }: { request: RequestView; images: RequestImage[] }) {
  return (
    <section className="rounded-3xl border border-border/70 bg-white p-6 shadow-sm sm:p-8">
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

      <h1 className="mt-4 text-2xl font-bold leading-snug text-foreground sm:text-3xl">{request.title}</h1>

      <ul className="mt-5 flex flex-col gap-3 text-sm text-muted-foreground sm:flex-row sm:flex-wrap sm:gap-6">
        <li className="flex items-center gap-2">
          <Tag className="h-4 w-4 text-primary" />
          {request.categoryName}
          {request.subcategoryName && <span className="text-foreground/70">، {request.subcategoryName}</span>}
        </li>
        <li className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-primary" />
          {request.locationName}
        </li>
        <li className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-primary" />
          نُشر في {formatDate(request.created_at)}
          {request.preferred_date && <span className="text-foreground/70">، الموعد المفضل {formatDate(request.preferred_date)}</span>}
        </li>
      </ul>

      <div className="mt-6 whitespace-pre-line rounded-2xl bg-accent/50 p-5 text-sm leading-loose text-foreground">
        {request.description}
      </div>

      {request.address_detail && (
        <p className="mt-4 text-sm text-muted-foreground">وصف العنوان: {request.address_detail}</p>
      )}

      {images.length > 0 && (
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {images.map((img) => (
            <a
              key={img.id}
              href={img.image_url}
              target="_blank"
              rel="noopener noreferrer"
              className="group overflow-hidden rounded-2xl border border-border bg-accent"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={img.image_url}
                alt="صورة من الزبون"
                className="aspect-square w-full object-cover transition duration-500 group-hover:scale-105"
              />
            </a>
          ))}
        </div>
      )}
    </section>
  );
}
