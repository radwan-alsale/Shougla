/*
# Shoghla — Fix Grants, Function Search Paths, and Role Escalation Guard

## What this migration does
1. Revokes the broad default grants that Supabase applies to `anon` and `authenticated` on every table, then re-grants only the minimum privileges needed. This closes a gap where column-restricted grants (e.g. `UPDATE (full_name, phone, avatar_url) ON profiles`) were overridden by table-wide `UPDATE ALL` defaults.
2. Adds a `BEFORE UPDATE` trigger on `profiles` that prevents any user from changing their own `role` or `is_active` columns — defense in depth on top of the column-restricted grant.
3. Sets `search_path = public, auth` on every SECURITY DEFINER function to close the mutable-search-path advisory.
4. Revokes `EXECUTE` on `handle_new_user()` from all roles — it is a trigger function and must never be callable via the REST RPC endpoint.
5. `professional_rating` is intentionally callable by `anon` (public rating display) and stays SECURITY DEFINER — it only returns aggregate numbers, never review content.

## Security changes
- `REVOKE` all table-level privileges from `anon` and `authenticated` on every Shoghla table.
- Re-`GRANT` only the minimum: reference tables get SELECT only to `anon, authenticated`; transactional tables get specific verbs to `authenticated` only, with column-restricted UPDATE where needed.
- `profiles`: UPDATE restricted to `(full_name, phone, avatar_url)` — role and is_active are NOT user-editable.
- `service_requests`: UPDATE restricted to `(title, description, urgency, preferred_date, address_detail, status)` — accepted_offer_id is NOT user-settable (only the accept_offer RPC sets it).
- `offers`: UPDATE restricted to `(estimated_duration, description, status)` — price is not editable after insert, and status can only be 'withdrawn' per the RLS WITH CHECK.
- Added `protect_profile_role` trigger to block role/is_active changes at the DB level.
- All SECURITY DEFINER functions get explicit `search_path = public, auth`.
- `handle_new_user` EXECUTE revoked from PUBLIC, anon, authenticated.

## No data changes
No rows are inserted, deleted, or updated. No tables or columns are dropped or renamed.
*/

-- ============================================================
-- 1. Revoke broad default grants, re-grant minimum
-- ============================================================

-- reference tables: public SELECT only
REVOKE ALL ON categories FROM anon, authenticated;
GRANT SELECT ON categories TO anon, authenticated;

REVOKE ALL ON subcategories FROM anon, authenticated;
GRANT SELECT ON subcategories TO anon, authenticated;

REVOKE ALL ON governorates FROM anon, authenticated;
GRANT SELECT ON governorates TO anon, authenticated;

REVOKE ALL ON cities FROM anon, authenticated;
GRANT SELECT ON cities TO anon, authenticated;

REVOKE ALL ON neighborhoods FROM anon, authenticated;
GRANT SELECT ON neighborhoods TO anon, authenticated;

-- profiles: SELECT + column-restricted UPDATE (no role/is_active changes)
REVOKE ALL ON profiles FROM anon, authenticated;
GRANT SELECT ON profiles TO authenticated;
GRANT UPDATE (full_name, phone, avatar_url) ON profiles TO authenticated;

-- professional_services: SELECT (public) + INSERT/DELETE (own)
REVOKE ALL ON professional_services FROM anon, authenticated;
GRANT SELECT ON professional_services TO anon, authenticated;
GRANT INSERT, DELETE ON professional_services TO authenticated;

-- professional_service_areas: SELECT (public) + INSERT/DELETE (own)
REVOKE ALL ON professional_service_areas FROM anon, authenticated;
GRANT SELECT ON professional_service_areas TO anon, authenticated;
GRANT INSERT, DELETE ON professional_service_areas TO authenticated;

-- portfolio_images: SELECT (public) + INSERT/DELETE (own)
REVOKE ALL ON portfolio_images FROM anon, authenticated;
GRANT SELECT ON portfolio_images TO anon, authenticated;
GRANT INSERT, DELETE ON portfolio_images TO authenticated;

-- verification_requests: SELECT + INSERT (own)
REVOKE ALL ON verification_requests FROM anon, authenticated;
GRANT SELECT, INSERT ON verification_requests TO authenticated;

-- service_requests: SELECT + INSERT + column-restricted UPDATE
REVOKE ALL ON service_requests FROM anon, authenticated;
GRANT SELECT, INSERT ON service_requests TO authenticated;
GRANT UPDATE (title, description, urgency, preferred_date, address_detail, status) ON service_requests TO authenticated;

-- request_images: SELECT (public) + INSERT/DELETE (own)
REVOKE ALL ON request_images FROM anon, authenticated;
GRANT SELECT ON request_images TO anon, authenticated;
GRANT INSERT, DELETE ON request_images TO authenticated;

-- offers: SELECT + INSERT + column-restricted UPDATE
REVOKE ALL ON offers FROM anon, authenticated;
GRANT SELECT, INSERT ON offers TO authenticated;
GRANT UPDATE (estimated_duration, description, status) ON offers TO authenticated;

-- reviews: SELECT (public) + INSERT (own)
REVOKE ALL ON reviews FROM anon, authenticated;
GRANT SELECT ON reviews TO anon, authenticated;
GRANT INSERT ON reviews TO authenticated;

-- reports: SELECT + INSERT (own)
REVOKE ALL ON reports FROM anon, authenticated;
GRANT SELECT, INSERT ON reports TO authenticated;

-- notifications: SELECT + UPDATE (own, mark read)
REVOKE ALL ON notifications FROM anon, authenticated;
GRANT SELECT, UPDATE ON notifications TO authenticated;

-- public_professionals view: SELECT only
REVOKE ALL ON public_professionals FROM anon, authenticated;
GRANT SELECT ON public_professionals TO anon, authenticated;

-- ============================================================
-- 2. Protect profiles.role and profiles.is_active from changes
-- ============================================================
CREATE OR REPLACE FUNCTION public.protect_profile_role()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  -- Only allow role/is_active changes if called by an admin RPC (service role).
  -- The authenticated user updating their own profile via the Data API
  -- cannot change these columns because the column-restricted grant excludes them.
  -- This trigger is a defense-in-depth guard: if the old and new values differ
  -- and the current user is NOT an admin, block the change.
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    IF NOT public.is_admin() THEN
      RAISE EXCEPTION 'لا يمكن تغيير دور المستخدم';
    END IF;
  END IF;
  IF NEW.is_active IS DISTINCT FROM OLD.is_active THEN
    IF NOT public.is_admin() THEN
      RAISE EXCEPTION 'لا يمكن تغيير حالة الحساب';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_profile_role ON profiles;
CREATE TRIGGER trg_protect_profile_role
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_role();

-- ============================================================
-- 3. Fix function search_path and revoke handle_new_user EXECUTE
-- ============================================================

-- handle_new_user: trigger-only, never callable via RPC
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

-- Recreate functions with explicit search_path
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public, auth
AS $$
  SELECT COALESCE(
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin',
    false
  );
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_role text;
BEGIN
  v_role := COALESCE(
    (new.raw_user_meta_data ->> 'role'),
    'customer'
  );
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

CREATE OR REPLACE FUNCTION public.accept_offer(p_offer_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_offer RECORD;
  v_request_id uuid;
BEGIN
  SELECT o.id, o.request_id, o.professional_id, o.status
    INTO v_offer
  FROM offers o
  WHERE o.id = p_offer_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'العرض غير موجود';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM service_requests sr
    WHERE sr.id = v_offer.request_id
      AND sr.customer_id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'غير مصرح';
  END IF;

  IF v_offer.status <> 'pending' THEN
    RAISE EXCEPTION 'هذا العرض لم يعد متاحاً';
  END IF;

  SELECT id INTO v_request_id
  FROM service_requests
  WHERE id = v_offer.request_id
    AND status = 'open'
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'هذا الطلب مغلق أو تم قبول عرض آخر';
  END IF;

  UPDATE offers
    SET status = 'rejected', updated_at = now()
    WHERE request_id = v_request_id
      AND id <> p_offer_id
      AND status = 'pending';

  UPDATE offers
    SET status = 'accepted', updated_at = now()
    WHERE id = p_offer_id;

  UPDATE service_requests
    SET status = 'accepted',
        accepted_offer_id = p_offer_id,
        updated_at = now()
    WHERE id = v_request_id;

  INSERT INTO notifications (user_id, title, body, type, link)
  VALUES (
    v_offer.professional_id,
    'تم قبول عرضك!',
    'تم قبول عرضك على أحد الطلبات. تواصل مع الزبون لإتمام الشغلة.',
    'offer_accepted',
    ('/professional/offers/' || p_offer_id)
  );

  RETURN v_request_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.accept_offer(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.accept_offer(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.complete_request(p_request_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_req RECORD;
BEGIN
  SELECT id, status, accepted_offer_id, customer_id
    INTO v_req
  FROM service_requests
  WHERE id = p_request_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'الطلب غير موجود';
  END IF;

  IF v_req.customer_id <> auth.uid() THEN
    RAISE EXCEPTION 'غير مصرح';
  END IF;

  IF v_req.status <> 'accepted' THEN
    RAISE EXCEPTION 'لا يمكن إتمام طلب لم يُقبل بعد';
  END IF;

  UPDATE service_requests
    SET status = 'completed', updated_at = now()
    WHERE id = p_request_id;

  INSERT INTO notifications (user_id, title, body, type, link)
  SELECT o.professional_id,
    'تم إتمام الطلب',
    'حدّد الزبون أن الشغلة قد اكتملت. شكراً لك!',
    'request_completed',
    ('/professional/requests/' || p_request_id)
  FROM offers o
  WHERE o.id = v_req.accepted_offer_id;

  RETURN p_request_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.complete_request(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.complete_request(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.professional_rating(p_prof_id uuid)
RETURNS TABLE (avg_rating numeric, review_count bigint)
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public, auth
AS $$
  SELECT
    COALESCE(AVG(rating), 0)::numeric(2,1) AS avg_rating,
    COUNT(*)::bigint AS review_count
  FROM reviews
  WHERE professional_id = p_prof_id AND is_visible = true;
$$;
REVOKE EXECUTE ON FUNCTION public.professional_rating(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.professional_rating(uuid) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;
