/*
# Break self-referencing checks in offer and review insert policies

## What was wrong
Submitting an offer failed with "infinite recursion detected in policy for
relation offers". The offer INSERT policy checked for an existing active offer by
querying the offers table from inside its own policy. The review INSERT policy
did the same with the reviews table. Postgres rejects policies that re-enter
their own table this way.

## What this migration changes
1. New function `has_active_offer(request_id, professional_id)`. SECURITY
   DEFINER. Returns true when that professional already has a pending or
   accepted offer on that request.
2. New function `request_has_review(request_id)`. SECURITY DEFINER. Returns true
   when any review already exists for that request.
3. `offers_insert_own` now calls `has_active_offer` instead of querying offers.
4. `reviews_insert_own` now calls `request_has_review` instead of querying reviews.

## Security
- The rules are the same. Each professional still cannot hold two active offers
  on one request, and each request still accepts only one review.
- The helpers return a single true/false value and expose no row data.
- EXECUTE is granted to authenticated only; PUBLIC and anon are revoked.
- No tables, columns, or existing data are changed or deleted.

## Notes
1. The migration can be re-run safely (CREATE OR REPLACE, ALTER POLICY).
*/

CREATE OR REPLACE FUNCTION public.has_active_offer(p_request_id uuid, p_professional_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM offers o
    WHERE o.request_id = p_request_id
      AND o.professional_id = p_professional_id
      AND o.status IN ('pending', 'accepted')
  );
$$;

CREATE OR REPLACE FUNCTION public.request_has_review(p_request_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM reviews r WHERE r.request_id = p_request_id);
$$;

REVOKE EXECUTE ON FUNCTION public.has_active_offer(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_active_offer(uuid, uuid) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.request_has_review(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.request_has_review(uuid) TO authenticated;

ALTER POLICY "offers_insert_own" ON offers
  WITH CHECK (
    professional_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid() AND p.role = 'professional'::user_role
    )
    AND EXISTS (
      SELECT 1 FROM service_requests sr
      WHERE sr.id = offers.request_id AND sr.status = 'open'::request_status
    )
    AND EXISTS (
      SELECT 1 FROM professional_services ps
      WHERE ps.professional_id = auth.uid()
        AND ps.category_id = (
          SELECT service_requests.category_id FROM service_requests
          WHERE service_requests.id = offers.request_id
        )
    )
    AND NOT public.has_active_offer(offers.request_id, auth.uid())
  );

ALTER POLICY "reviews_insert_own" ON reviews
  WITH CHECK (
    customer_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM service_requests sr
      WHERE sr.id = reviews.request_id
        AND sr.customer_id = auth.uid()
        AND sr.status = 'completed'::request_status
    )
    AND NOT public.request_has_review(reviews.request_id)
  );
