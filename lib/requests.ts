import type {
  CategoryWithSubcategories,
  GeographyData,
  RequestImage,
  ServiceRequest,
} from '@/lib/types';
import { supabase } from '@/lib/supabase/client';

export interface RequestView extends ServiceRequest {
  categoryName: string;
  subcategoryName: string | null;
  locationName: string;
}

export function toRequestView(
  row: ServiceRequest,
  categories: CategoryWithSubcategories[],
  geography: GeographyData
): RequestView {
  const category = categories.find((c) => c.id === row.category_id);
  const subcategory = category?.subcategories.find((s) => s.id === row.subcategory_id);
  const governorate = geography.governorates.find((g) => g.id === row.governorate_id);
  const city = geography.cities.find((c) => c.id === row.city_id);
  const neighborhood = geography.neighborhoods.find((n) => n.id === row.neighborhood_id);
  return {
    ...row,
    categoryName: category?.name_ar ?? 'قسم غير معروف',
    subcategoryName: subcategory?.name_ar ?? null,
    locationName: [neighborhood?.name_ar, city?.name_ar, governorate?.name_ar].filter(Boolean).join('، '),
  };
}

export async function fetchRequestImages(requestId: string): Promise<RequestImage[]> {
  const { data, error } = await supabase
    .from('request_images')
    .select('id, request_id, image_url, created_at')
    .eq('request_id', requestId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as RequestImage[];
}
