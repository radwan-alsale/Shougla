/*
# Shoghla — Marketplace functions, storage buckets, and security tightening

## What this migration does
Adds the server-side pieces the website needs to browse professionals, search,
view offers, share contact details after an offer is accepted, and store
photos. It does not delete or modify any existing user data.

## New functions (all read-only except the trigger)
1. `search_professionals(...)` — searches professionals by name, category or
   subcategory, governorate, city and neighborhood. Returns only public fields
   (name, avatar, categories, service governorates, rating). Never returns phone
   or email.
2. `get_professional_portfolio(id)` — public portfolio images and captions.
3. `get_professional_reviews(id)` — visible reviews with the customer's first name only.
4. `get_request_offers(request_id)` — the request owner's list of offers, with the
   professional's public name and rating.
5. `get_request_contact(request_id)` — returns the phone and email of the other
   party ONLY when the request is accepted or completed and the caller is the
   customer or the accepted professional.
6. `notify_customer_new_offer()` — trigger that notifies the customer when a new offer arrives.

## Modified behaviour
- `handle_new_user`: the role supplied at sign-up is restricted to `customer` or
  `professional`. Any other value becomes `customer`. This closes a path where a
  new account could register itself as an admin.
- `service_requests` UPDATE policy: customers may only edit or cancel requests
  that are still open. Accepting and completing requests happens only through the
  secured functions.
- `public_professionals` view: removed. It returned no rows to visitors, and the
  functions above replace it.

## Storage
- Creates two public-read image buckets: `request-images` and `portfolio-images`.
- Authenticated users may upload and delete only files inside their own folder
  (the folder name is their user id).

## Seed data
- Adds three subcategories per service category, skipping any that already exist.

## Notes
1. Every function that is not meant to be an open endpoint is revoked from PUBLIC first.
2. No tables are dropped, renamed, or changed in type.
*/

-- ============================================================
-- 1. Restrict self-assigned sign-up role
-- ============================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_role text;
BEGIN
  v_role := CASE
    WHEN new.raw_user_meta_data ->> 'role' = 'professional' THEN 'professional'
    ELSE 'customer'
  END;
  INSERT INTO public.profiles (id, email, full_name, phone, role)
  VALUES (
    new.id,
    new.email,
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'phone',
    v_role::user_role
  );
  UPDATE auth.users
    SET raw_app_meta_data = jsonb_set(
      COALESCE(raw_app_meta_data, '{}'::jsonb),
      '{role}',
      to_jsonb(v_role)
    )
    WHERE id = new.id;
  RETURN new;
END;
$$;

-- ============================================================
-- 2. Tighten customer request updates
-- ============================================================
DROP POLICY IF EXISTS "sr_update_own" ON service_requests;
CREATE POLICY "sr_update_own" ON service_requests FOR UPDATE
  TO authenticated
  USING (customer_id = auth.uid() AND status = 'open')
  WITH CHECK (customer_id = auth.uid() AND status IN ('open', 'cancelled'));

-- ============================================================
-- 3. Remove the broken public professionals view
-- ============================================================
DROP VIEW IF EXISTS public_professionals;

-- ============================================================
-- 4. Subcategory seed data
-- ============================================================
INSERT INTO subcategories (category_id, name_ar, sort_order)
SELECT c.id, v.name_ar, v.sort_order
FROM (VALUES
  ('plumbing', 'تسليك مجاري', 1), ('plumbing', 'تمديدات مياه', 2), ('plumbing', 'تركيب سخانات', 3),
  ('electricity', 'تمديدات كهربائية', 1), ('electricity', 'تركيب إنارة', 2), ('electricity', 'صيانة لوحات', 3),
  ('painting', 'دهان داخلي', 1), ('painting', 'دهان خارجي', 2), ('painting', 'ديكور وجبس', 3),
  ('carpentry', 'أبواب وخزائن', 1), ('carpentry', 'أرضيات خشب', 2), ('carpentry', 'تركيب مطابخ', 3),
  ('aluminum-blacksmith', 'شبابيك ألمنيوم', 1), ('aluminum-blacksmith', 'أبواب حديد', 2), ('aluminum-blacksmith', 'دربزين وحدادة', 3),
  ('construction', 'ترميم', 1), ('construction', 'بناء جدران', 2), ('construction', 'تبليط', 3),
  ('hvac', 'تركيب مكيفات', 1), ('hvac', 'صيانة مكيفات', 2), ('hvac', 'تدفئة', 3),
  ('cleaning', 'تنظيف منازل', 1), ('cleaning', 'تنظيف بعد البناء', 2), ('cleaning', 'تنظيف سجاد وكنب', 3),
  ('moving', 'نقل داخل المدينة', 1), ('moving', 'نقل بين المحافظات', 2), ('moving', 'تفكيك وتركيب', 3),
  ('appliance-repair', 'غسالات', 1), ('appliance-repair', 'ثلاجات', 2), ('appliance-repair', 'أفران وغاز', 3),
  ('glass', 'زجاج شبابيك', 1), ('glass', 'مرايا', 2), ('glass', 'واجهات زجاجية', 3),
  ('other', 'خدمات متنوعة', 1), ('other', 'تركيب وتجميع', 2), ('other', 'خدمات عامة', 3)
) AS v(slug, name_ar, sort_order)
JOIN categories c ON c.slug = v.slug
WHERE NOT EXISTS (
  SELECT 1 FROM subcategories s WHERE s.category_id = c.id AND s.name_ar = v.name_ar
);

-- ============================================================
-- 5. Storage buckets for request and portfolio photos
-- ============================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('request-images', 'request-images', true),
       ('portfolio-images', 'portfolio-images', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "shoghla_images_read" ON storage.objects;
CREATE POLICY "shoghla_images_read" ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id IN ('request-images', 'portfolio-images'));

DROP POLICY IF EXISTS "shoghla_images_upload_own" ON storage.objects;
CREATE POLICY "shoghla_images_upload_own" ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id IN ('request-images', 'portfolio-images')
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "shoghla_images_delete_own" ON storage.objects;
CREATE POLICY "shoghla_images_delete_own" ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id IN ('request-images', 'portfolio-images')
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- ============================================================
-- 6. Professional search (public fields only)
-- ============================================================
CREATE OR REPLACE FUNCTION public.search_professionals(
  p_query text DEFAULT NULL,
  p_category_slug text DEFAULT NULL,
  p_governorate_slug text DEFAULT NULL,
  p_city_id uuid DEFAULT NULL,
  p_neighborhood_id uuid DEFAULT NULL,
  p_professional_id uuid DEFAULT NULL
)
RETURNS TABLE (
  id uuid,
  full_name text,
  avatar_url text,
  category_names text[],
  area_names text[],
  avg_rating numeric,
  review_count bigint
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    p.id,
    p.full_name,
    p.avatar_url,
    COALESCE((
      SELECT array_agg(DISTINCT c.name_ar ORDER BY c.name_ar)
      FROM professional_services ps
      JOIN categories c ON c.id = ps.category_id
      WHERE ps.professional_id = p.id
    ), '{}'::text[]),
    COALESCE((
      SELECT array_agg(DISTINCT g.name_ar ORDER BY g.name_ar)
      FROM professional_service_areas a
      JOIN governorates g ON g.id = a.governorate_id
      WHERE a.professional_id = p.id
    ), '{}'::text[]),
    COALESCE((
      SELECT AVG(r.rating) FROM reviews r
      WHERE r.professional_id = p.id AND r.is_visible
    ), 0)::numeric(2,1),
    (SELECT COUNT(*) FROM reviews r
      WHERE r.professional_id = p.id AND r.is_visible)::bigint
  FROM profiles p
  WHERE p.role = 'professional'
    AND p.is_active
    AND (p_professional_id IS NULL OR p.id = p_professional_id)
    AND (
      p_query IS NULL OR p_query = ''
      OR p.full_name ILIKE '%' || p_query || '%'
      OR EXISTS (
        SELECT 1 FROM professional_services ps
        JOIN categories c ON c.id = ps.category_id
        LEFT JOIN subcategories sc ON sc.id = ps.subcategory_id
        WHERE ps.professional_id = p.id
          AND (c.name_ar ILIKE '%' || p_query || '%'
               OR sc.name_ar ILIKE '%' || p_query || '%')
      )
    )
    AND (
      p_category_slug IS NULL
      OR EXISTS (
        SELECT 1 FROM professional_services ps
        JOIN categories c ON c.id = ps.category_id
        WHERE ps.professional_id = p.id AND c.slug = p_category_slug
      )
    )
    AND (
      p_governorate_slug IS NULL
      OR EXISTS (
        SELECT 1 FROM professional_service_areas a
        JOIN governorates g ON g.id = a.governorate_id
        WHERE a.professional_id = p.id
          AND g.slug = p_governorate_slug
          AND (p_city_id IS NULL OR a.city_id IS NULL OR a.city_id = p_city_id)
          AND (p_neighborhood_id IS NULL OR a.neighborhood_id IS NULL OR a.neighborhood_id = p_neighborhood_id)
      )
    );
$$;
REVOKE EXECUTE ON FUNCTION public.search_professionals(text, text, text, uuid, uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.search_professionals(text, text, text, uuid, uuid, uuid) TO anon, authenticated;

-- ============================================================
-- 7. Public portfolio and reviews
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_professional_portfolio(p_professional_id uuid)
RETURNS TABLE (id uuid, image_url text, caption text, created_at timestamptz)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT pi.id, pi.image_url, pi.caption, pi.created_at
  FROM portfolio_images pi
  WHERE pi.professional_id = p_professional_id
  ORDER BY pi.created_at DESC;
$$;
REVOKE EXECUTE ON FUNCTION public.get_professional_portfolio(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_professional_portfolio(uuid) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.get_professional_reviews(p_professional_id uuid)
RETURNS TABLE (id uuid, rating int, review_text text, created_at timestamptz, customer_first_name text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT r.id, r.rating, r.review_text, r.created_at,
    split_part(COALESCE(p.full_name, ''), ' ', 1)
  FROM reviews r
  LEFT JOIN profiles p ON p.id = r.customer_id
  WHERE r.professional_id = p_professional_id AND r.is_visible
  ORDER BY r.created_at DESC;
$$;
REVOKE EXECUTE ON FUNCTION public.get_professional_reviews(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_professional_reviews(uuid) TO anon, authenticated;

-- ============================================================
-- 8. Offers on a customer's request, with public professional info
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_request_offers(p_request_id uuid)
RETURNS TABLE (
  id uuid,
  professional_id uuid,
  professional_name text,
  avatar_url text,
  avg_rating numeric,
  review_count bigint,
  price numeric,
  estimated_duration text,
  description text,
  status offer_status,
  created_at timestamptz
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM service_requests sr
    WHERE sr.id = p_request_id AND sr.customer_id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'غير مصرح';
  END IF;

  RETURN QUERY
  SELECT o.id, o.professional_id, p.full_name, p.avatar_url,
    (SELECT COALESCE(AVG(r.rating), 0)::numeric(2,1) FROM reviews r
      WHERE r.professional_id = o.professional_id AND r.is_visible),
    (SELECT COUNT(*)::bigint FROM reviews r
      WHERE r.professional_id = o.professional_id AND r.is_visible),
    o.price, o.estimated_duration, o.description, o.status, o.created_at
  FROM offers o
  LEFT JOIN profiles p ON p.id = o.professional_id
  WHERE o.request_id = p_request_id
  ORDER BY o.created_at;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.get_request_offers(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_request_offers(uuid) TO authenticated;

-- ============================================================
-- 9. Contact details shared only after an offer is accepted
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_request_contact(p_request_id uuid)
RETURNS TABLE (contact_name text, contact_phone text, contact_email text)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_customer uuid;
  v_professional uuid;
  v_status request_status;
  v_counterpart uuid;
BEGIN
  SELECT sr.customer_id, o.professional_id, sr.status
    INTO v_customer, v_professional, v_status
  FROM service_requests sr
  LEFT JOIN offers o ON o.id = sr.accepted_offer_id
  WHERE sr.id = p_request_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'الطلب غير موجود';
  END IF;

  IF v_status NOT IN ('accepted', 'completed') THEN
    RAISE EXCEPTION 'التواصل متاح بعد قبول العرض';
  END IF;

  IF auth.uid() = v_customer THEN
    v_counterpart := v_professional;
  ELSIF auth.uid() = v_professional THEN
    v_counterpart := v_customer;
  ELSE
    RAISE EXCEPTION 'غير مصرح';
  END IF;

  RETURN QUERY
  SELECT p.full_name, p.phone, p.email
  FROM profiles p
  WHERE p.id = v_counterpart;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.get_request_contact(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_request_contact(uuid) TO authenticated;

-- ============================================================
-- 10. Notify customer when a new offer arrives
-- ============================================================
CREATE OR REPLACE FUNCTION public.notify_customer_new_offer()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_customer uuid;
BEGIN
  SELECT customer_id INTO v_customer FROM service_requests WHERE id = NEW.request_id;
  INSERT INTO notifications (user_id, title, body, type, link)
  VALUES (
    v_customer,
    'عرض جديد على طلبك',
    'وصلك عرض سعر جديد على طلبك. اطلع عليه وقارن العروض.',
    'new_offer',
    '/requests/' || NEW.request_id
  );
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.notify_customer_new_offer() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_notify_new_offer ON offers;
CREATE TRIGGER trg_notify_new_offer
  AFTER INSERT ON offers
  FOR EACH ROW EXECUTE FUNCTION public.notify_customer_new_offer();
