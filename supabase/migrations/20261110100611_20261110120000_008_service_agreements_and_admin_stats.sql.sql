/*
# Service agreements, progress tracking, and admin statistics

1. New tables
- service_agreements: one row per request that has an accepted offer. Holds the current stage (seven stages), the agreed price and expected service date recorded by the professional, the customer's confirmation time, the customer's dispute note, and completion timestamps. The customer and professional ids are copied from the accepted offer.
- service_agreement_events: append-only history of every stage change, with the acting user and time.

2. Modified functions
- accept_offer: also creates the agreement row in the "awaiting agreement" stage. Its behavior is otherwise unchanged.
- complete_request: now the customer's confirmation of completion. It only works after the professional has marked the service completed, and then sets the request status to completed, which is what unlocks reviews.

3. New functions
- record_agreement, confirm_agreement, report_agreement_issue, mark_agreement_not_reached, start_service, mark_service_completed, cancel_service: the only ways to change an agreement. Each checks the caller and the current stage.
- get_admin_overview and get_admin_requests: admin-only statistics and request listings.

4. Backfill (non-destructive)
- Every existing accepted request gets an agreement row in the "awaiting agreement" stage.
- Existing completed requests get the "completed and confirmed" stage. They were completed under the old rule, so no agreed price is recorded for them and they are not counted as agreements confirmed by both parties.
- No existing rows are changed or deleted.

5. Security
- Row level security is enabled on both new tables.
- Authenticated users can only read agreement rows where they are the customer, the selected professional, or an admin.
- No client write grants are given. All changes go through functions that check the caller.
- Admin functions reject non-admin callers.

Notes
- Stage values are checked by a constraint, so invalid stages cannot be stored.
- Re-running this migration is safe: tables and indexes use IF NOT EXISTS, policies are dropped before creation, functions are replaced, and the backfill skips existing rows.
*/

CREATE TABLE IF NOT EXISTS public.service_agreements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL UNIQUE REFERENCES public.service_requests(id) ON DELETE CASCADE,
  offer_id uuid NOT NULL REFERENCES public.offers(id) ON DELETE CASCADE,
  customer_id uuid NOT NULL REFERENCES public.profiles(id),
  professional_id uuid NOT NULL REFERENCES public.profiles(id),
  stage text NOT NULL DEFAULT 'awaiting_agreement'
    CHECK (stage IN (
      'awaiting_agreement',
      'agreement_confirmed',
      'in_progress',
      'completed_awaiting_confirmation',
      'completed_confirmed',
      'cancelled',
      'agreement_not_reached'
    )),
  agreed_price numeric CHECK (agreed_price IS NULL OR (agreed_price > 0 AND agreed_price <= 1000000000)),
  expected_service_date date,
  agreement_recorded_at timestamptz,
  customer_confirmed_at timestamptz,
  dispute_note text,
  professional_completed_at timestamptz,
  customer_completed_confirmed_at timestamptz,
  closed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS service_agreements_customer_idx ON public.service_agreements (customer_id);
CREATE INDEX IF NOT EXISTS service_agreements_professional_idx ON public.service_agreements (professional_id);
CREATE INDEX IF NOT EXISTS service_agreements_stage_idx ON public.service_agreements (stage);

CREATE TABLE IF NOT EXISTS public.service_agreement_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agreement_id uuid NOT NULL REFERENCES public.service_agreements(id) ON DELETE CASCADE,
  actor_id uuid NOT NULL REFERENCES public.profiles(id),
  event_type text NOT NULL CHECK (event_type IN (
    'agreement_recorded',
    'agreement_confirmed',
    'agreement_disputed',
    'agreement_not_reached',
    'service_started',
    'service_completed',
    'service_completion_confirmed',
    'service_cancelled'
  )),
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS service_agreement_events_agreement_idx
  ON public.service_agreement_events (agreement_id, created_at);

ALTER TABLE public.service_agreements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_agreement_events ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.service_agreements TO authenticated;
GRANT SELECT ON public.service_agreement_events TO authenticated;

DROP POLICY IF EXISTS "agreements_select_parties_or_admin" ON public.service_agreements;
CREATE POLICY "agreements_select_parties_or_admin" ON public.service_agreements FOR SELECT
TO authenticated
USING (customer_id = auth.uid() OR professional_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "agreement_events_select_parties_or_admin" ON public.service_agreement_events;
CREATE POLICY "agreement_events_select_parties_or_admin" ON public.service_agreement_events FOR SELECT
TO authenticated
USING (
  public.is_admin()
  OR EXISTS (
    SELECT 1 FROM public.service_agreements a
    WHERE a.id = service_agreement_events.agreement_id
      AND (a.customer_id = auth.uid() OR a.professional_id = auth.uid())
  )
);

-- Accepting an offer now also opens the agreement workflow.
CREATE OR REPLACE FUNCTION public.accept_offer(p_offer_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'auth'
AS $function$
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

INSERT INTO service_agreements (request_id, offer_id, customer_id, professional_id)
SELECT v_request_id, p_offer_id, sr.customer_id, v_offer.professional_id
FROM service_requests sr
WHERE sr.id = v_request_id;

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
$function$;

-- Backfill: accepted requests start awaiting agreement; completed requests keep their completed state.
INSERT INTO service_agreements (request_id, offer_id, customer_id, professional_id, stage, customer_completed_confirmed_at)
SELECT sr.id,
  sr.accepted_offer_id,
  sr.customer_id,
  o.professional_id,
  CASE WHEN sr.status = 'completed' THEN 'completed_confirmed' ELSE 'awaiting_agreement' END,
  CASE WHEN sr.status = 'completed' THEN sr.updated_at END
FROM service_requests sr
JOIN offers o ON o.id = sr.accepted_offer_id
WHERE sr.status IN ('accepted', 'completed')
ON CONFLICT (request_id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.record_agreement(
  p_request_id uuid,
  p_price numeric,
  p_service_date date
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
v_agreement service_agreements%ROWTYPE;
BEGIN
SELECT * INTO v_agreement
FROM service_agreements
WHERE request_id = p_request_id
FOR UPDATE;

IF NOT FOUND OR v_agreement.professional_id <> auth.uid() THEN
RAISE EXCEPTION 'غير مصرح';
END IF;

IF v_agreement.stage <> 'awaiting_agreement' THEN
RAISE EXCEPTION 'لا يمكن تسجيل الاتفاق في هذه المرحلة';
END IF;

IF p_price IS NOT NULL AND (p_price <= 0 OR p_price > 1000000000) THEN
RAISE EXCEPTION 'السعر المتفق عليه غير صالح';
END IF;

IF p_service_date IS NOT NULL
AND (p_service_date < CURRENT_DATE OR p_service_date > CURRENT_DATE + INTERVAL '2 years') THEN
RAISE EXCEPTION 'تاريخ الشغلة غير صالح';
END IF;

UPDATE service_agreements
SET agreed_price = p_price,
expected_service_date = p_service_date,
agreement_recorded_at = now(),
dispute_note = NULL,
updated_at = now()
WHERE id = v_agreement.id;

INSERT INTO service_agreement_events (agreement_id, actor_id, event_type, details)
VALUES (
v_agreement.id,
auth.uid(),
'agreement_recorded',
jsonb_build_object('price', p_price, 'service_date', p_service_date)
);
END;
$$;

CREATE OR REPLACE FUNCTION public.confirm_agreement(p_request_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
v_agreement service_agreements%ROWTYPE;
BEGIN
SELECT * INTO v_agreement
FROM service_agreements
WHERE request_id = p_request_id
FOR UPDATE;

IF NOT FOUND OR v_agreement.customer_id <> auth.uid() THEN
RAISE EXCEPTION 'غير مصرح';
END IF;

IF v_agreement.customer_confirmed_at IS NOT NULL THEN
RAISE EXCEPTION 'تم تأكيد الاتفاق مسبقاً';
END IF;

IF v_agreement.stage <> 'awaiting_agreement' THEN
RAISE EXCEPTION 'لا يمكن تأكيد الاتفاق في هذه المرحلة';
END IF;

IF v_agreement.agreement_recorded_at IS NULL THEN
RAISE EXCEPTION 'لم يسجل المعلم الاتفاق بعد';
END IF;

UPDATE service_agreements
SET stage = 'agreement_confirmed',
customer_confirmed_at = now(),
updated_at = now()
WHERE id = v_agreement.id;

INSERT INTO service_agreement_events (agreement_id, actor_id, event_type, details)
VALUES (v_agreement.id, auth.uid(), 'agreement_confirmed', '{}'::jsonb);
END;
$$;

CREATE OR REPLACE FUNCTION public.report_agreement_issue(p_request_id uuid, p_note text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
v_agreement service_agreements%ROWTYPE;
v_note text := btrim(COALESCE(p_note, ''));
BEGIN
SELECT * INTO v_agreement
FROM service_agreements
WHERE request_id = p_request_id
FOR UPDATE;

IF NOT FOUND OR v_agreement.customer_id <> auth.uid() THEN
RAISE EXCEPTION 'غير مصرح';
END IF;

IF v_agreement.stage <> 'awaiting_agreement' OR v_agreement.customer_confirmed_at IS NOT NULL THEN
RAISE EXCEPTION 'لا يمكن الإبلاغ عن الاتفاق في هذه المرحلة';
END IF;

IF v_agreement.agreement_recorded_at IS NULL THEN
RAISE EXCEPTION 'لا يوجد اتفاق مسجل لمراجعته';
END IF;

IF char_length(v_note) < 5 OR char_length(v_note) > 500 THEN
RAISE EXCEPTION 'يرجى كتابة ملاحظة توضح ما هو غير صحيح (من 5 إلى 500 حرف)';
END IF;

UPDATE service_agreements
SET agreed_price = NULL,
expected_service_date = NULL,
agreement_recorded_at = NULL,
dispute_note = v_note,
updated_at = now()
WHERE id = v_agreement.id;

INSERT INTO service_agreement_events (agreement_id, actor_id, event_type, details)
VALUES (v_agreement.id, auth.uid(), 'agreement_disputed', jsonb_build_object('note', v_note));
END;
$$;

CREATE OR REPLACE FUNCTION public.mark_agreement_not_reached(p_request_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
v_agreement service_agreements%ROWTYPE;
BEGIN
SELECT * INTO v_agreement
FROM service_agreements
WHERE request_id = p_request_id
FOR UPDATE;

IF NOT FOUND OR auth.uid() NOT IN (v_agreement.customer_id, v_agreement.professional_id) THEN
RAISE EXCEPTION 'غير مصرح';
END IF;

IF v_agreement.stage <> 'awaiting_agreement' THEN
RAISE EXCEPTION 'لا يمكن تحديد عدم الاتفاق في هذه المرحلة';
END IF;

UPDATE service_agreements
SET stage = 'agreement_not_reached',
closed_at = now(),
updated_at = now()
WHERE id = v_agreement.id;

INSERT INTO service_agreement_events (agreement_id, actor_id, event_type, details)
VALUES (v_agreement.id, auth.uid(), 'agreement_not_reached', '{}'::jsonb);
END;
$$;

CREATE OR REPLACE FUNCTION public.start_service(p_request_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
v_agreement service_agreements%ROWTYPE;
BEGIN
SELECT * INTO v_agreement
FROM service_agreements
WHERE request_id = p_request_id
FOR UPDATE;

IF NOT FOUND OR v_agreement.professional_id <> auth.uid() THEN
RAISE EXCEPTION 'غير مصرح';
END IF;

IF v_agreement.stage <> 'agreement_confirmed' THEN
RAISE EXCEPTION 'لا يمكن بدء الشغلة في هذه المرحلة';
END IF;

UPDATE service_agreements
SET stage = 'in_progress', updated_at = now()
WHERE id = v_agreement.id;

INSERT INTO service_agreement_events (agreement_id, actor_id, event_type, details)
VALUES (v_agreement.id, auth.uid(), 'service_started', '{}'::jsonb);
END;
$$;

CREATE OR REPLACE FUNCTION public.mark_service_completed(p_request_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
v_agreement service_agreements%ROWTYPE;
BEGIN
SELECT * INTO v_agreement
FROM service_agreements
WHERE request_id = p_request_id
FOR UPDATE;

IF NOT FOUND OR v_agreement.professional_id <> auth.uid() THEN
RAISE EXCEPTION 'غير مصرح';
END IF;

IF v_agreement.stage NOT IN ('agreement_confirmed', 'in_progress') THEN
RAISE EXCEPTION 'لا يمكن تسجيل إتمام الشغلة في هذه المرحلة';
END IF;

UPDATE service_agreements
SET stage = 'completed_awaiting_confirmation',
professional_completed_at = now(),
updated_at = now()
WHERE id = v_agreement.id;

INSERT INTO service_agreement_events (agreement_id, actor_id, event_type, details)
VALUES (v_agreement.id, auth.uid(), 'service_completed', '{}'::jsonb);
END;
$$;

CREATE OR REPLACE FUNCTION public.complete_request(p_request_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
v_agreement service_agreements%ROWTYPE;
BEGIN
SELECT * INTO v_agreement
FROM service_agreements
WHERE request_id = p_request_id
FOR UPDATE;

IF NOT FOUND OR v_agreement.customer_id <> auth.uid() THEN
RAISE EXCEPTION 'غير مصرح';
END IF;

IF v_agreement.stage = 'completed_confirmed' THEN
RAISE EXCEPTION 'تم تأكيد إتمام الشغلة مسبقاً';
END IF;

IF v_agreement.stage <> 'completed_awaiting_confirmation' THEN
RAISE EXCEPTION 'لم يسجل المعلم إتمام الشغلة بعد';
END IF;

UPDATE service_agreements
SET stage = 'completed_confirmed',
customer_completed_confirmed_at = now(),
updated_at = now()
WHERE id = v_agreement.id;

UPDATE service_requests
SET status = 'completed', updated_at = now()
WHERE id = p_request_id AND status = 'accepted';

INSERT INTO service_agreement_events (agreement_id, actor_id, event_type, details)
VALUES (v_agreement.id, auth.uid(), 'service_completion_confirmed', '{}'::jsonb);

INSERT INTO notifications (user_id, title, body, type, link)
VALUES (
v_agreement.professional_id,
'تم إتمام الشغلة',
'أكد الزبون اكتمال الشغلة. شكراً لك!',
'request_completed',
('/requests/' || p_request_id)
);

RETURN p_request_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.cancel_service(p_request_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
v_agreement service_agreements%ROWTYPE;
BEGIN
SELECT * INTO v_agreement
FROM service_agreements
WHERE request_id = p_request_id
FOR UPDATE;

IF NOT FOUND OR auth.uid() NOT IN (v_agreement.customer_id, v_agreement.professional_id) THEN
RAISE EXCEPTION 'غير مصرح';
END IF;

IF v_agreement.stage NOT IN ('awaiting_agreement', 'agreement_confirmed', 'in_progress') THEN
RAISE EXCEPTION 'لا يمكن إلغاء الشغلة في هذه المرحلة';
END IF;

UPDATE service_agreements
SET stage = 'cancelled',
closed_at = now(),
updated_at = now()
WHERE id = v_agreement.id;

UPDATE service_requests
SET status = 'cancelled', updated_at = now()
WHERE id = p_request_id AND status = 'accepted';

INSERT INTO service_agreement_events (agreement_id, actor_id, event_type, details)
VALUES (v_agreement.id, auth.uid(), 'service_cancelled', '{}'::jsonb);
END;
$$;

CREATE OR REPLACE FUNCTION public.get_admin_overview()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
IF NOT public.is_admin() THEN
RAISE EXCEPTION 'غير مصرح';
END IF;

RETURN jsonb_build_object(
'total_requests', (SELECT count(*) FROM service_requests),
'requests_with_offers', (SELECT count(DISTINCT request_id) FROM offers),
'agreements_confirmed_by_both', (SELECT count(*) FROM service_agreements WHERE customer_confirmed_at IS NOT NULL),
'in_progress', (SELECT count(*) FROM service_agreements WHERE stage = 'in_progress'),
'completed_awaiting_confirmation', (SELECT count(*) FROM service_agreements WHERE stage = 'completed_awaiting_confirmation'),
'completed_confirmed', (SELECT count(*) FROM service_agreements WHERE stage = 'completed_confirmed'),
'cancelled_requests', (SELECT count(*) FROM service_requests WHERE status = 'cancelled'),
'agreements_not_reached', (SELECT count(*) FROM service_agreements WHERE stage = 'agreement_not_reached'),
'average_agreed_price', (
SELECT round(avg(agreed_price), 0)
FROM service_agreements
WHERE customer_confirmed_at IS NOT NULL AND agreed_price IS NOT NULL
),
'top_categories', (
SELECT COALESCE(jsonb_agg(t), '[]'::jsonb)
FROM (
SELECT c.name_ar AS name, count(*) AS count
FROM service_requests sr
JOIN categories c ON c.id = sr.category_id
GROUP BY c.name_ar
ORDER BY count(*) DESC, c.name_ar
LIMIT 5
) t
)
);
END;
$$;

CREATE OR REPLACE FUNCTION public.get_admin_requests(p_stage text DEFAULT NULL, p_limit integer DEFAULT 100)
RETURNS TABLE (
request_id uuid,
title text,
category_name text,
request_status text,
agreement_stage text,
customer_name text,
professional_name text,
agreed_price numeric,
expected_service_date date,
agreement_recorded_at timestamptz,
customer_confirmed_at timestamptz,
professional_completed_at timestamptz,
customer_completed_confirmed_at timestamptz,
dispute_note text,
offer_count bigint,
created_at timestamptz
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
IF NOT public.is_admin() THEN
RAISE EXCEPTION 'غير مصرح';
END IF;

RETURN QUERY
SELECT sr.id,
  sr.title,
  c.name_ar,
  sr.status::text,
  a.stage,
  cust.full_name,
  pro.full_name,
  a.agreed_price,
  a.expected_service_date,
  a.agreement_recorded_at,
  a.customer_confirmed_at,
  a.professional_completed_at,
  a.customer_completed_confirmed_at,
  a.dispute_note,
  (SELECT count(*) FROM offers o WHERE o.request_id = sr.id),
  sr.created_at
FROM service_requests sr
LEFT JOIN categories c ON c.id = sr.category_id
LEFT JOIN service_agreements a ON a.request_id = sr.id
LEFT JOIN profiles cust ON cust.id = sr.customer_id
LEFT JOIN profiles pro ON pro.id = a.professional_id
WHERE p_stage IS NULL OR a.stage = p_stage
ORDER BY sr.created_at DESC
LIMIT LEAST(GREATEST(p_limit, 1), 200);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.record_agreement(uuid, numeric, date) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.confirm_agreement(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.report_agreement_issue(uuid, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.mark_agreement_not_reached(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.start_service(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.mark_service_completed(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.complete_request(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.cancel_service(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_admin_overview() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_admin_requests(text, integer) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.record_agreement(uuid, numeric, date) TO authenticated;
GRANT EXECUTE ON FUNCTION public.confirm_agreement(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.report_agreement_issue(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.mark_agreement_not_reached(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.start_service(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.mark_service_completed(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.complete_request(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_service(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_admin_overview() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_admin_requests(text, integer) TO authenticated;
