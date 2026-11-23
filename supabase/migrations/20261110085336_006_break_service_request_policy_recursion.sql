/*
# Break infinite recursion between service request and offer policies

## What was wrong
Creating a service request, attaching photos, submitting offers, and reading
requests all failed with "infinite recursion detected in policy". The
service_requests SELECT policy checked the offers table to see whether the
signed-in professional had the accepted offer. The offers policies check
service_requests to confirm the request is open or belongs to the customer.
Each policy triggered the other in a loop.

## What this migration changes
1. New function `is_professional_on_accepted_request(request_id)`. It is
   SECURITY DEFINER, so the offer lookup inside it does not re-trigger the
   policies. It returns true only when the signed-in user is the professional
   on that request's accepted offer. It is granted to signed-in users only.
2. The SELECT policy `sr_select` on service_requests now calls that function
   for the accepted-offer branch. Its access rules are otherwise unchanged:
   the customer, admins, professionals in the category for open requests, and
   the accepted professional still see the same rows.

## Security
- No policy is removed or loosened. The access predicate is the same; only the
  lookup mechanism changed.
- The function returns a single true/false value and exposes no row data.
- EXECUTE is revoked from PUBLIC and anon; only authenticated may call it.
- No tables, columns, or data are changed or deleted.

## Notes
1. The migration can be re-run safely (CREATE OR REPLACE, ALTER POLICY).
*/

CREATE OR REPLACE FUNCTION public.is_professional_on_accepted_request(p_request_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM service_requests sr
    JOIN offers o ON o.id = sr.accepted_offer_id
    WHERE sr.id = p_request_id
      AND o.professional_id = auth.uid()
  );
$$;

REVOKE EXECUTE ON FUNCTION public.is_professional_on_accepted_request(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_professional_on_accepted_request(uuid) TO authenticated;

ALTER POLICY "sr_select" ON service_requests
  USING (
    customer_id = auth.uid()
    OR is_admin()
    OR (
      status = 'open'::request_status
      AND EXISTS (
        SELECT 1 FROM professional_services ps
        WHERE ps.professional_id = auth.uid()
          AND ps.category_id = service_requests.category_id
      )
    )
    OR public.is_professional_on_accepted_request(service_requests.id)
  );
