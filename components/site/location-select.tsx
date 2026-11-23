'use client';

import type { GeographyData } from '@/lib/types';
import { fieldClass } from '@/components/site/form-kit';

export interface LocationValue {
  governorateId: string;
  cityId: string;
  neighborhoodId: string;
}

export const EMPTY_LOCATION: LocationValue = { governorateId: '', cityId: '', neighborhoodId: '' };

export function LocationSelect({
  geography,
  value,
  onChange,
  allowAll = false,
  idPrefix = 'location',
}: {
  geography: GeographyData;
  value: LocationValue;
  onChange: (next: LocationValue) => void;
  allowAll?: boolean;
  idPrefix?: string;
}) {
  const cities = geography.cities.filter((c) => c.governorate_id === value.governorateId);
  const neighborhoods = geography.neighborhoods.filter((n) => n.city_id === value.cityId);
  const emptyLabel = allowAll ? 'الكل' : 'اختر';

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <select
        id={`${idPrefix}-governorate`}
        aria-label="المحافظة"
        value={value.governorateId}
        onChange={(e) => onChange({ governorateId: e.target.value, cityId: '', neighborhoodId: '' })}
        className={fieldClass}
      >
        <option value="">{allowAll ? 'كل المحافظات' : 'اختر المحافظة'}</option>
        {geography.governorates.map((g) => (
          <option key={g.id} value={g.id}>
            {g.name_ar}
          </option>
        ))}
      </select>

      <select
        id={`${idPrefix}-city`}
        aria-label="المدينة"
        value={value.cityId}
        disabled={!value.governorateId || cities.length === 0}
        onChange={(e) => onChange({ ...value, cityId: e.target.value, neighborhoodId: '' })}
        className={fieldClass}
      >
        <option value="">{cities.length === 0 ? 'لا توجد مدن مسجلة' : `${emptyLabel} المدن`}</option>
        {cities.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name_ar}
          </option>
        ))}
      </select>

      <select
        id={`${idPrefix}-neighborhood`}
        aria-label="الحي"
        value={value.neighborhoodId}
        disabled={!value.cityId || neighborhoods.length === 0}
        onChange={(e) => onChange({ ...value, neighborhoodId: e.target.value })}
        className={fieldClass}
      >
        <option value="">{neighborhoods.length === 0 ? 'لا توجد أحياء مسجلة' : `${emptyLabel} الأحياء`}</option>
        {neighborhoods.map((n) => (
          <option key={n.id} value={n.id}>
            {n.name_ar}
          </option>
        ))}
      </select>
    </div>
  );
}
