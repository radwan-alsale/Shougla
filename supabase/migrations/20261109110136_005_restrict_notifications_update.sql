/*
# Shoghla — Restrict notifications UPDATE to is_read only

Previously notifications had a table-level UPDATE grant, allowing authenticated
users to modify title, body, type, user_id, and link. This restricts UPDATE
to only the is_read column — users can only mark their own notifications as read.
*/

REVOKE UPDATE ON notifications FROM authenticated;
GRANT UPDATE (is_read) ON notifications TO authenticated;
