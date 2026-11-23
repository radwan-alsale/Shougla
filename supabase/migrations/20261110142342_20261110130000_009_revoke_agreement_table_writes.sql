/*
# Narrow direct table access on service agreement tables

1. Summary
- The two agreement tables were created in migration 008. Supabase's default privileges had granted the anonymous and signed-in roles full write access to them.
- Row policies already blocked direct writes, but this migration removes the grants too, so the database refuses writes before policies are even checked.

2. Changes
- `service_agreements`: all privileges revoked from `anon`. For `authenticated`, every privilege is revoked except SELECT.
- `service_agreement_events`: same treatment.

3. Unchanged
- Row policies (parties and admin can read) are untouched.
- All agreement changes continue to go through the SECURITY DEFINER functions, which run with the owner's rights and are not affected by these table grants.
- No data is changed or deleted. This only removes unused write privileges.

4. Notes
- Idempotent: REVOKE on a privilege that is already absent does nothing.
*/

REVOKE ALL ON service_agreements FROM anon;
REVOKE ALL ON service_agreement_events FROM anon;

REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON service_agreements FROM authenticated;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON service_agreement_events FROM authenticated;

GRANT SELECT ON service_agreements TO authenticated;
GRANT SELECT ON service_agreement_events TO authenticated;