import { supabase } from '@/lib/supabase/client';
import type {
  City,
  CategoryWithSubcategories,
  GeographyData,
  Governorate,
  Neighborhood,
} from '@/lib/types';

export async function fetchCategories(): Promise<CategoryWithSubcategories[]> {
  const { data, error } = await supabase
    .from('categories')
    .select('id, slug, name_ar, icon_name, is_active, sort_order, created_at, subcategories(id, category_id, name_ar, is_active, sort_order)')
    .eq('is_active', true)
    .order('sort_order');
  if (error) throw new Error('تعذّر تحميل الأقسام');
  return (data ?? []).map((category) => ({
    ...category,
    subcategories: ((category.subcategories as CategoryWithSubcategories['subcategories']) ?? [])
      .filter((sub) => sub.is_active)
      .sort((a, b) => a.sort_order - b.sort_order),
  })) as CategoryWithSubcategories[];
}

export async function fetchGeography(): Promise<GeographyData> {
  const [governorates, cities, neighborhoods] = await Promise.all([
    supabase.from('governorates').select('id, slug, name_ar, is_active, sort_order').eq('is_active', true).order('sort_order'),
    supabase.from('cities').select('id, governorate_id, name_ar, is_active').eq('is_active', true).order('name_ar'),
    supabase.from('neighborhoods').select('id, city_id, name_ar, is_active').eq('is_active', true).order('name_ar'),
  ]);
  if (governorates.error || cities.error || neighborhoods.error) {
    throw new Error('تعذّر تحميل المناطق');
  }
  return {
    governorates: (governorates.data ?? []) as Governorate[],
    cities: (cities.data ?? []) as City[],
    neighborhoods: (neighborhoods.data ?? []) as Neighborhood[],
  };
}
