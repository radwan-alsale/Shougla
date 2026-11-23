/*
# Shoghla — Revoke EXECUTE on trigger-only functions

Trigger functions (protect_profile_role, touch_updated_at, handle_new_user)
should never be callable via the REST RPC endpoint. They are only invoked
by database triggers. This revokes EXECUTE from all roles.

The intentionally-callable RPC functions (accept_offer, complete_request,
is_admin, professional_rating) keep their grants — they are the app's
server-side interface and are properly secured.
*/

REVOKE EXECUTE ON FUNCTION public.protect_profile_role() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.touch_updated_at() FROM PUBLIC, anon, authenticated;
