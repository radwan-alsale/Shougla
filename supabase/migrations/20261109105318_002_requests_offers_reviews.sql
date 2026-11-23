/*
# Shoghla — Professional Data, Requests, Offers, Reviews, Reports, Notifications

Adds the transactional tables for the marketplace:
- Professional profile data: occupations, service areas, portfolio images, verification requests.
- Customer service requests with images.
- Price offers with status tracking.
- Reviews & ratings linked to completed requests.
- Reports (user safety) and notifications.
- A public-facing view for professionals (no private contact info).
- SECURITY DEFINER functions: accept_offer (atomic), complete_request, professional_rating.

Security: RLS on every table. Open requests visible to matching professionals.
Accepted requests visible to customer + accepted professional. Offer rows visible
to the offer author, the request owner, and admins. Reviews visible publicly when
is_visible=true. Contact details protected by policy + the accept flow.
*/

-- ============================================================
-- professional_services
-- ============================================================
CREATE TABLE IF NOT EXISTS professional_services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  professional_id uuid NOT NULL DEFAULT auth.uid() REFERENCES profiles(id) ON DELETE CASCADE,
  category_id uuid NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  subcategory_id uuid REFERENCES subcategories(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (professional_id, category_id)
);
CREATE INDEX IF NOT EXISTS idx_ps_professional ON professional_services(professional_id);
CREATE INDEX IF NOT EXISTS idx_ps_category ON professional_services(category_id);
ALTER TABLE professional_services ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, DELETE ON professional_services TO authenticated;

DROP POLICY IF EXISTS "ps_select" ON professional_services;
CREATE POLICY "ps_select" ON professional_services FOR SELECT
  TO authenticated USING (true);

DROP POLICY IF EXISTS "ps_insert_own" ON professional_services;
CREATE POLICY "ps_insert_own" ON professional_services FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = professional_id);

DROP POLICY IF EXISTS "ps_delete_own" ON professional_services;
CREATE POLICY "ps_delete_own" ON professional_services FOR DELETE
  TO authenticated USING (auth.uid() = professional_id);

-- ============================================================
-- professional_service_areas
-- ============================================================
CREATE TABLE IF NOT EXISTS professional_service_areas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  professional_id uuid NOT NULL DEFAULT auth.uid() REFERENCES profiles(id) ON DELETE CASCADE,
  governorate_id uuid NOT NULL REFERENCES governorates(id) ON DELETE CASCADE,
  city_id uuid REFERENCES cities(id) ON DELETE CASCADE,
  neighborhood_id uuid REFERENCES neighborhoods(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_psa_professional ON professional_service_areas(professional_id);
CREATE INDEX IF NOT EXISTS idx_psa_governorate ON professional_service_areas(governorate_id);
ALTER TABLE professional_service_areas ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, DELETE ON professional_service_areas TO authenticated;

DROP POLICY IF EXISTS "psa_select" ON professional_service_areas;
CREATE POLICY "psa_select" ON professional_service_areas FOR SELECT
  TO authenticated USING (true);

DROP POLICY IF EXISTS "psa_insert_own" ON professional_service_areas;
CREATE POLICY "psa_insert_own" ON professional_service_areas FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = professional_id);

DROP POLICY IF EXISTS "psa_delete_own" ON professional_service_areas;
CREATE POLICY "psa_delete_own" ON professional_service_areas FOR DELETE
  TO authenticated USING (auth.uid() = professional_id);

-- ============================================================
-- portfolio_images
-- ============================================================
CREATE TABLE IF NOT EXISTS portfolio_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  professional_id uuid NOT NULL DEFAULT auth.uid() REFERENCES profiles(id) ON DELETE CASCADE,
  image_url text NOT NULL,
  caption text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_portfolio_professional ON portfolio_images(professional_id);
ALTER TABLE portfolio_images ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, DELETE ON portfolio_images TO authenticated;

DROP POLICY IF EXISTS "portfolio_select" ON portfolio_images;
CREATE POLICY "portfolio_select" ON portfolio_images FOR SELECT
  TO authenticated USING (true);

DROP POLICY IF EXISTS "portfolio_insert_own" ON portfolio_images;
CREATE POLICY "portfolio_insert_own" ON portfolio_images FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = professional_id);

DROP POLICY IF EXISTS "portfolio_delete_own" ON portfolio_images;
CREATE POLICY "portfolio_delete_own" ON portfolio_images FOR DELETE
  TO authenticated USING (auth.uid() = professional_id);

-- ============================================================
-- verification_requests
-- ============================================================
CREATE TABLE IF NOT EXISTS verification_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  professional_id uuid NOT NULL DEFAULT auth.uid() REFERENCES profiles(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  admin_notes text,
  reviewed_by uuid REFERENCES profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz
);
CREATE INDEX IF NOT EXISTS idx_vr_professional ON verification_requests(professional_id);
CREATE INDEX IF NOT EXISTS idx_vr_status ON verification_requests(status);
ALTER TABLE verification_requests ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT ON verification_requests TO authenticated;

DROP POLICY IF EXISTS "vr_select_own_or_admin" ON verification_requests;
CREATE POLICY "vr_select_own_or_admin" ON verification_requests FOR SELECT
  TO authenticated USING (auth.uid() = professional_id OR public.is_admin());

DROP POLICY IF EXISTS "vr_insert_own" ON verification_requests;
CREATE POLICY "vr_insert_own" ON verification_requests FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = professional_id);

-- ============================================================
-- service_requests (table only, policies after offers exists)
-- ============================================================
DO $$ BEGIN
  CREATE TYPE request_status AS ENUM ('open', 'accepted', 'completed', 'cancelled');
  CREATE TYPE request_urgency AS ENUM ('normal', 'urgent');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS service_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL DEFAULT auth.uid() REFERENCES profiles(id) ON DELETE CASCADE,
  category_id uuid NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  subcategory_id uuid REFERENCES subcategories(id) ON DELETE SET NULL,
  title text NOT NULL,
  description text NOT NULL,
  governorate_id uuid NOT NULL REFERENCES governorates(id) ON DELETE RESTRICT,
  city_id uuid REFERENCES cities(id) ON DELETE SET NULL,
  neighborhood_id uuid REFERENCES neighborhoods(id) ON DELETE SET NULL,
  address_detail text,
  urgency request_urgency NOT NULL DEFAULT 'normal',
  preferred_date date,
  status request_status NOT NULL DEFAULT 'open',
  accepted_offer_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_sr_customer ON service_requests(customer_id);
CREATE INDEX IF NOT EXISTS idx_sr_category ON service_requests(category_id);
CREATE INDEX IF NOT EXISTS idx_sr_governorate ON service_requests(governorate_id);
CREATE INDEX IF NOT EXISTS idx_sr_status ON service_requests(status);
CREATE INDEX IF NOT EXISTS idx_sr_created ON service_requests(created_at DESC);
ALTER TABLE service_requests ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE (title, description, urgency, preferred_date, address_detail, status) ON service_requests TO authenticated;

-- request_images (depends on service_requests table)
CREATE TABLE IF NOT EXISTS request_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL REFERENCES service_requests(id) ON DELETE CASCADE,
  image_url text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_ri_request ON request_images(request_id);
ALTER TABLE request_images ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, DELETE ON request_images TO authenticated;

-- ============================================================
-- offers (depends on service_requests table)
-- ============================================================
DO $$ BEGIN
  CREATE TYPE offer_status AS ENUM ('pending', 'accepted', 'rejected', 'withdrawn');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS offers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL REFERENCES service_requests(id) ON DELETE CASCADE,
  professional_id uuid NOT NULL DEFAULT auth.uid() REFERENCES profiles(id) ON DELETE CASCADE,
  price numeric(12,0) NOT NULL CHECK (price > 0),
  estimated_duration text NOT NULL,
  description text NOT NULL,
  status offer_status NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (request_id, professional_id)
);
CREATE INDEX IF NOT EXISTS idx_offers_request ON offers(request_id);
CREATE INDEX IF NOT EXISTS idx_offers_professional ON offers(professional_id);
CREATE INDEX IF NOT EXISTS idx_offers_status ON offers(status);
ALTER TABLE offers ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE (estimated_duration, description, status) ON offers TO authenticated;

-- ============================================================
-- NOW add service_requests policies (can reference offers)
-- ============================================================
DROP POLICY IF EXISTS "sr_select" ON service_requests;
CREATE POLICY "sr_select" ON service_requests FOR SELECT
  TO authenticated USING (
    customer_id = auth.uid()
    OR public.is_admin()
    OR (
      status = 'open'
      AND EXISTS (
        SELECT 1 FROM professional_services ps
        WHERE ps.professional_id = auth.uid() AND ps.category_id = service_requests.category_id
      )
    )
    OR (
      accepted_offer_id IS NOT NULL
      AND EXISTS (
        SELECT 1 FROM offers o
        WHERE o.id = service_requests.accepted_offer_id
          AND o.professional_id = auth.uid()
      )
    )
  );

DROP POLICY IF EXISTS "sr_insert_own" ON service_requests;
CREATE POLICY "sr_insert_own" ON service_requests FOR INSERT
  TO authenticated
  WITH CHECK (
    customer_id = auth.uid()
    AND EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'customer')
  );

DROP POLICY IF EXISTS "sr_update_own" ON service_requests;
CREATE POLICY "sr_update_own" ON service_requests FOR UPDATE
  TO authenticated USING (customer_id = auth.uid())
  WITH CHECK (customer_id = auth.uid());

-- request_images policies
DROP POLICY IF EXISTS "ri_select" ON request_images;
CREATE POLICY "ri_select" ON request_images FOR SELECT
  TO authenticated USING (true);

DROP POLICY IF EXISTS "ri_insert_own" ON request_images;
CREATE POLICY "ri_insert_own" ON request_images FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (
      SELECT 1 FROM service_requests sr
      WHERE sr.id = request_id AND sr.customer_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "ri_delete_own" ON request_images;
CREATE POLICY "ri_delete_own" ON request_images FOR DELETE
  TO authenticated USING (
    EXISTS (
      SELECT 1 FROM service_requests sr
      WHERE sr.id = request_id AND sr.customer_id = auth.uid()
    )
  );

-- offers policies
DROP POLICY IF EXISTS "offers_select" ON offers;
CREATE POLICY "offers_select" ON offers FOR SELECT
  TO authenticated USING (
    professional_id = auth.uid()
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM service_requests sr
      WHERE sr.id = offers.request_id AND sr.customer_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "offers_insert_own" ON offers;
CREATE POLICY "offers_insert_own" ON offers FOR INSERT
  TO authenticated WITH CHECK (
    professional_id = auth.uid()
    AND EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'professional')
    AND EXISTS (
      SELECT 1 FROM service_requests sr
      WHERE sr.id = request_id AND sr.status = 'open'
    )
    AND EXISTS (
      SELECT 1 FROM professional_services ps
      WHERE ps.professional_id = auth.uid() AND ps.category_id = (
        SELECT category_id FROM service_requests WHERE id = request_id
      )
    )
    AND NOT EXISTS (
      SELECT 1 FROM offers o
      WHERE o.request_id = offers.request_id
        AND o.professional_id = auth.uid()
        AND o.status IN ('pending','accepted')
    )
  );

DROP POLICY IF EXISTS "offers_update_own" ON offers;
CREATE POLICY "offers_update_own" ON offers FOR UPDATE
  TO authenticated USING (professional_id = auth.uid())
  WITH CHECK (
    professional_id = auth.uid()
    AND status IN ('pending','withdrawn')
  );

-- ============================================================
-- accept_offer — SECURITY DEFINER RPC
-- ============================================================
CREATE OR REPLACE FUNCTION public.accept_offer(p_offer_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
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

-- ============================================================
-- complete_request — customer marks a request as completed
-- ============================================================
CREATE OR REPLACE FUNCTION public.complete_request(p_request_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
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

-- ============================================================
-- reviews
-- ============================================================
CREATE TABLE IF NOT EXISTS reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL REFERENCES service_requests(id) ON DELETE CASCADE,
  customer_id uuid NOT NULL DEFAULT auth.uid() REFERENCES profiles(id) ON DELETE CASCADE,
  professional_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  rating int NOT NULL CHECK (rating >= 1 AND rating <= 5),
  review_text text NOT NULL,
  is_visible boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (request_id)
);
CREATE INDEX IF NOT EXISTS idx_reviews_professional ON reviews(professional_id);
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT ON reviews TO authenticated;

DROP POLICY IF EXISTS "reviews_select" ON reviews;
CREATE POLICY "reviews_select" ON reviews FOR SELECT
  TO authenticated USING (
    is_visible = true
    OR customer_id = auth.uid()
    OR professional_id = auth.uid()
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "reviews_insert_own" ON reviews;
CREATE POLICY "reviews_insert_own" ON reviews FOR INSERT
  TO authenticated WITH CHECK (
    customer_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM service_requests sr
      WHERE sr.id = request_id
        AND sr.customer_id = auth.uid()
        AND sr.status = 'completed'
    )
    AND NOT EXISTS (SELECT 1 FROM reviews r WHERE r.request_id = reviews.request_id)
  );

CREATE OR REPLACE FUNCTION public.professional_rating(p_prof_id uuid)
RETURNS TABLE (avg_rating numeric, review_count bigint)
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT
    COALESCE(AVG(rating), 0)::numeric(2,1) AS avg_rating,
    COUNT(*)::bigint AS review_count
  FROM reviews
  WHERE professional_id = p_prof_id AND is_visible = true;
$$;
REVOKE EXECUTE ON FUNCTION public.professional_rating(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.professional_rating(uuid) TO anon, authenticated;

-- ============================================================
-- reports
-- ============================================================
CREATE TABLE IF NOT EXISTS reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid NOT NULL DEFAULT auth.uid() REFERENCES profiles(id) ON DELETE CASCADE,
  target_type text NOT NULL CHECK (target_type IN ('professional','request','offer','review')),
  target_id uuid NOT NULL,
  reason text NOT NULL,
  details text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','resolved','dismissed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz
);
CREATE INDEX IF NOT EXISTS idx_reports_status ON reports(status);
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT ON reports TO authenticated;

DROP POLICY IF EXISTS "reports_select_own_or_admin" ON reports;
CREATE POLICY "reports_select_own_or_admin" ON reports FOR SELECT
  TO authenticated USING (reporter_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "reports_insert_own" ON reports;
CREATE POLICY "reports_insert_own" ON reports FOR INSERT
  TO authenticated WITH CHECK (reporter_id = auth.uid());

-- ============================================================
-- notifications
-- ============================================================
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  body text NOT NULL,
  type text NOT NULL DEFAULT 'general',
  is_read boolean NOT NULL DEFAULT false,
  link text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_unread ON notifications(user_id) WHERE is_read = false;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
GRANT SELECT, UPDATE ON notifications TO authenticated;

DROP POLICY IF EXISTS "notif_select_own" ON notifications;
CREATE POLICY "notif_select_own" ON notifications FOR SELECT
  TO authenticated USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "notif_update_own" ON notifications;
CREATE POLICY "notif_update_own" ON notifications FOR UPDATE
  TO authenticated USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- ============================================================
-- public_professionals view (no private contact info)
-- ============================================================
CREATE OR REPLACE VIEW public_professionals AS
SELECT
  p.id,
  p.full_name,
  p.avatar_url,
  p.role,
  p.is_active,
  p.created_at,
  (SELECT ps.category_id FROM professional_services ps
     WHERE ps.professional_id = p.id LIMIT 1) AS primary_category_id
FROM profiles p
WHERE p.role = 'professional' AND p.is_active = true;

ALTER VIEW public_professionals SET (security_invoker = true);
GRANT SELECT ON public_professionals TO anon, authenticated;

-- updated_at trigger helper
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_updated ON profiles;
CREATE TRIGGER trg_profiles_updated
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS trg_sr_updated ON service_requests;
CREATE TRIGGER trg_sr_updated
  BEFORE UPDATE ON service_requests
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS trg_offers_updated ON offers;
CREATE TRIGGER trg_offers_updated
  BEFORE UPDATE ON offers
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS trg_categories_updated ON categories;
CREATE TRIGGER trg_categories_updated
  BEFORE UPDATE ON categories
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
