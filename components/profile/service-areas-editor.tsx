'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Loader2, MapPin, Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ErrorNotice } from '@/components/site/form-kit';
import { LocationSelect, EMPTY_LOCATION, type LocationValue } from '@/components/site/location-select';
import { fetchGeography } from '@/lib/catalog';
import { getErrorMessage } from '@/lib/format';
import { supabase } from '@/lib/supabase/client';
import type { GeographyData, ProfessionalServiceArea } from '@/lib/types';

export function ServiceAreasEditor({ professionalId }: { professionalId: string }) {
  const [geography, setGeography] = useState<GeographyData | null>(null);
  const [rows, setRows] = useState<ProfessionalServiceArea[] | undefined>(undefined);
  const [location, setLocation] = useState<LocationValue>(EMPTY_LOCATION);
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [geo, areasRes] = await Promise.all([
          fetchGeography(),
          supabase
            .from('professional_service_areas')
            .select('id, professional_id, governorate_id, city_id, neighborhood_id')
            .eq('professional_id', professionalId),
        ]);
        if (areasRes.error) throw areasRes.error;
        if (!active) return;
        setGeography(geo);
        setRows((areasRes.data ?? []) as ProfessionalServiceArea[]);
      } catch (err) {
        if (!active) return;
        setError(getErrorMessage(err, 'تعذّر تحميل مناطق عملك'));
        setRows([]);
      }
    })();
    return () => {
      active = false;
    };
  }, [professionalId, reloadKey]);

  const describe = (row: ProfessionalServiceArea) => {
    if (!geography) return '';
    const gov = geography.governorates.find((g) => g.id === row.governorate_id)?.name_ar;
    const city = geography.cities.find((c) => c.id === row.city_id)?.name_ar;
    const nb = geography.neighborhoods.find((n) => n.id === row.neighborhood_id)?.name_ar;
    return [nb, city, gov].filter(Boolean).join('، ');
  };

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!location.governorateId) return setError('يرجى اختيار المحافظة على الأقل');

    setAdding(true);
    const { error: insertError } = await supabase.from('professional_service_areas').insert({
      professional_id: professionalId,
      governorate_id: location.governorateId,
      city_id: location.cityId || null,
      neighborhood_id: location.neighborhoodId || null,
    });
    setAdding(false);
    if (insertError) {
      setError(getErrorMessage(insertError, 'تعذّر إضافة المنطقة، حاول مرة أخرى'));
      return;
    }
    setLocation(EMPTY_LOCATION);
    setReloadKey((k) => k + 1);
  };

  const handleRemove = async (id: string) => {
    setError(null);
    setRemovingId(id);
    const { error: deleteError } = await supabase.from('professional_service_areas').delete().eq('id', id);
    setRemovingId(null);
    if (deleteError) {
      setError(getErrorMessage(deleteError, 'تعذّر حذف المنطقة، حاول مرة أخرى'));
      return;
    }
    setReloadKey((k) => k + 1);
  };

  return (
    <div className="space-y-6">
      <ErrorNotice message={error} />

      {rows === undefined || !geography ? (
        <div className="flex justify-center py-8 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
      ) : rows.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
          لم تحدد مناطق عملك بعد. أضف المناطق التي تعمل فيها ليصلك الطلب القريب منك.
        </p>
      ) : (
        <ul className="space-y-2">
          {rows.map((row) => (
            <li
              key={row.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-white px-4 py-3 text-sm"
            >
              <span className="flex min-w-0 items-center gap-2 text-foreground">
                <MapPin className="h-4 w-4 shrink-0 text-primary" />
                <span className="truncate">{describe(row)}</span>
              </span>
              <button
                type="button"
                onClick={() => handleRemove(row.id)}
                disabled={removingId === row.id}
                aria-label={`حذف منطقة ${describe(row)}`}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted-foreground transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
              >
                {removingId === row.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <X className="h-4 w-4" />}
              </button>
            </li>
          ))}
        </ul>
      )}

      {geography && (
        <form onSubmit={handleAdd} className="space-y-4 rounded-2xl bg-accent/40 p-5">
          <LocationSelect geography={geography} value={location} onChange={setLocation} idPrefix="area" />
          <div className="flex justify-end">
            <Button type="submit" disabled={adding || !location.governorateId} className="h-12 px-6 font-semibold">
              {adding ? <Loader2 className="ml-2 h-4 w-4 animate-spin" /> : <Plus className="ml-2 h-4 w-4" />}
              أضف المنطقة
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
