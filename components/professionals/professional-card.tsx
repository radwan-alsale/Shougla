import Link from 'next/link';
import { ArrowLeft, MapPin, Star } from 'lucide-react';
import { formatRating } from '@/lib/format';
import type { ProfessionalSearchResult } from '@/lib/types';

export function ProfessionalCard({ professional }: { professional: ProfessionalSearchResult }) {
  const name = professional.full_name?.trim() || 'معلم';
  const initial = name.charAt(0);

  return (
    <Link
      href={`/professionals/${professional.id}`}
      className="group flex h-full flex-col rounded-2xl border border-border/70 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/10"
    >
      <div className="flex items-start gap-4">
        {professional.avatar_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={professional.avatar_url}
            alt={name}
            className="h-14 w-14 shrink-0 rounded-2xl object-cover"
          />
        ) : (
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-xl font-bold text-primary-foreground">
            {initial}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-lg font-bold text-foreground group-hover:text-primary-dark">{name}</h3>
          <div className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
            <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
            <span className="font-semibold text-foreground">{formatRating(professional.avg_rating)}</span>
            <span>({professional.review_count} تقييم)</span>
          </div>
        </div>
      </div>

      {professional.category_names.length > 0 && (
        <div className="mt-5 flex flex-wrap gap-2">
          {professional.category_names.slice(0, 3).map((category) => (
            <span
              key={category}
              className="rounded-full bg-accent px-3 py-1 text-xs font-medium text-primary-dark"
            >
              {category}
            </span>
          ))}
        </div>
      )}

      <div className="mt-auto flex items-end justify-between gap-3 pt-5">
        <p className="flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
          <MapPin className="h-4 w-4 shrink-0" />
          <span className="truncate">
            {professional.area_names.length > 0 ? professional.area_names.join('، ') : 'غير محدد'}
          </span>
        </p>
        <ArrowLeft className="h-5 w-5 shrink-0 text-primary transition-transform group-hover:-translate-x-1" />
      </div>
    </Link>
  );
}
