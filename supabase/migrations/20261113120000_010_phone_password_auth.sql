-- Enable phone + password accounts without requiring an email address.
-- Phone confirmation must also be disabled in Supabase Auth dashboard settings.

ALTER TABLE public.profiles
  ALTER COLUMN email DROP NOT NULL;

CREATE INDEX IF NOT EXISTS profiles_phone_idx
  ON public.profiles (phone)
  WHERE phone IS NOT NULL;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_role text;
  v_phone text;
BEGIN
  v_role := COALESCE(new.raw_user_meta_data ->> 'role', 'customer');
  IF v_role NOT IN ('customer', 'professional') THEN
    v_role := 'customer';
  END IF;
  v_phone := COALESCE(new.phone, new.raw_user_meta_data ->> 'phone');

  INSERT INTO public.profiles (id, email, full_name, phone, role)
  VALUES (
    new.id,
    new.email,
    new.raw_user_meta_data ->> 'full_name',
    v_phone,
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

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
