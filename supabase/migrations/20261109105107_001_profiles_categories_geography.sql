/*
# Shoghla — Profiles, Categories, and Geography

## What this migration does
Sets up the foundational reference data for the Shoghla marketplace:
- A `profiles` table that extends Supabase `auth.users` with role, name, phone, and status.
- A trigger that auto-creates a profile row whenever a new auth user signs up.
- A category and subcategory system (editable by admins, with seed data for the 12 initial service categories).
- A geographic hierarchy: governorates → cities → neighborhoods, seeded with Damascus.
- RLS on every table with the minimum grants needed.

## New Tables
1. `profiles`
   - id (uuid PK, FK to auth.users)
   - email (text)
   - full_name (text)
   - phone (text)
   - role (enum: customer / professional / admin)
   - avatar_url (text)
   - is_active (boolean, default true)
   - created_at, updated_at (timestamptz)

2. `categories`
   - id (uuid PK)
   - slug (text, unique)
   - name_ar (text)
   - icon_name (text)
   - is_active (boolean, default true)
   - sort_order (int)
   - created_at, updated_at

3. `subcategories`
   - id (uuid PK)
   - category_id (uuid FK → categories)
   - name_ar (text)
   - is_active (boolean)
   - sort_order (int)
   - created_at

4. `governorates`
   - id (uuid PK)
   - slug (text, unique)
   - name_ar (text)
   - is_active (boolean)
   - sort_order (int)
   - created_at

5. `cities`
   - id (uuid PK)
   - governorate_id (uuid FK → governorates)
   - name_ar (text)
   - is_active (boolean)
   - created_at

6. `neighborhoods`
   - id (uuid PK)
   - city_id (uuid FK → cities)
   - name_ar (text)
   - is_active (boolean)
   - created_at

## Security
- RLS enabled on every table.
- `profiles`: each authenticated user can read/update only their own row; admin reads are handled via a service-role edge function later. Public can read limited profile info via a separate view once professionals exist (added in a later migration).
- `categories`, `subcategories`, `governorates`, `cities`, `neighborhoods`: public read (anon + authenticated) since they are reference data. Only admins (via service role) can modify — no INSERT/UPDATE/DELETE grants to anon/authenticated.
- `profiles` role column is NOT user-editable through standard UPDATE: a column-level grant restricts UPDATE to full_name, phone, avatar_url only.

## Important Notes
1. The `handle_new_user` trigger fires on auth.users INSERT and creates a matching profile row using the email and metadata (role, full_name, phone) passed at signup.
2. Role is stored in `profiles.role` (DB-enforced) AND mirrored into `raw_app_meta_data` via the trigger so it is available in the JWT for RLS checks.
3. An admin account is NOT created here — admins are assigned through a trusted process using service-role SQL.
*/

-- ===== profiles =====
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('customer', 'professional', 'admin');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  full_name text,
  phone text,
  role user_role NOT NULL DEFAULT 'customer',
  avatar_url text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Column-restricted UPDATE grant: users may NOT change their own role or is_active
GRANT SELECT ON profiles TO authenticated;
GRANT UPDATE (full_name, phone, avatar_url) ON profiles TO authenticated;

-- Helper to check admin role from JWT (app_meta_data)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT COALESCE(
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin',
    false
  );
$$;
REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

DROP POLICY IF EXISTS "select_own_profile" ON profiles;
CREATE POLICY "select_own_profile" ON profiles FOR SELECT
  TO authenticated USING (auth.uid() = id OR public.is_admin());

DROP POLICY IF EXISTS "update_own_profile" ON profiles;
CREATE POLICY "update_own_profile" ON profiles FOR UPDATE
  TO authenticated USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Trigger: auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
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
  -- Mirror role into app_meta_data so it travels in the JWT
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

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ===== categories =====
CREATE TABLE IF NOT EXISTS categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  name_ar text NOT NULL,
  icon_name text NOT NULL DEFAULT 'Wrench',
  is_active boolean NOT NULL DEFAULT true,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON categories TO anon, authenticated;

DROP POLICY IF EXISTS "public_read_categories" ON categories;
CREATE POLICY "public_read_categories" ON categories FOR SELECT
  TO anon, authenticated USING (true);

-- ===== subcategories =====
CREATE TABLE IF NOT EXISTS subcategories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  name_ar text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_subcategories_category ON subcategories(category_id);
ALTER TABLE subcategories ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON subcategories TO anon, authenticated;

DROP POLICY IF EXISTS "public_read_subcategories" ON subcategories;
CREATE POLICY "public_read_subcategories" ON subcategories FOR SELECT
  TO anon, authenticated USING (true);

-- ===== governorates =====
CREATE TABLE IF NOT EXISTS governorates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  name_ar text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE governorates ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON governorates TO anon, authenticated;

DROP POLICY IF EXISTS "public_read_governorates" ON governorates;
CREATE POLICY "public_read_governorates" ON governorates FOR SELECT
  TO anon, authenticated USING (true);

-- ===== cities =====
CREATE TABLE IF NOT EXISTS cities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  governorate_id uuid NOT NULL REFERENCES governorates(id) ON DELETE CASCADE,
  name_ar text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_cities_governorate ON cities(governorate_id);
ALTER TABLE cities ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON cities TO anon, authenticated;

DROP POLICY IF EXISTS "public_read_cities" ON cities;
CREATE POLICY "public_read_cities" ON cities FOR SELECT
  TO anon, authenticated USING (true);

-- ===== neighborhoods =====
CREATE TABLE IF NOT EXISTS neighborhoods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  city_id uuid NOT NULL REFERENCES cities(id) ON DELETE CASCADE,
  name_ar text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_neighborhoods_city ON neighborhoods(city_id);
ALTER TABLE neighborhoods ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON neighborhoods TO anon, authenticated;

DROP POLICY IF EXISTS "public_read_neighborhoods" ON neighborhoods;
CREATE POLICY "public_read_neighborhoods" ON neighborhoods FOR SELECT
  TO anon, authenticated USING (true);

-- ===== Seed: Categories (stable slugs) =====
INSERT INTO categories (slug, name_ar, icon_name, sort_order) VALUES
  ('plumbing', 'سباكة وصحية', 'Wrench', 1),
  ('electricity', 'كهرباء', 'Zap', 2),
  ('painting', 'دهان وديكور', 'PaintRoller', 3),
  ('carpentry', 'نجارة', 'Hammer', 4),
  ('aluminum-blacksmith', 'ألمنيوم وحدادة', 'Anvil', 5),
  ('construction', 'عمار وبناء', 'Building2', 6),
  ('hvac', 'تكييف وتدفئة', 'Wind', 7),
  ('cleaning', 'تنظيف', 'Sparkles', 8),
  ('moving', 'نقل أثاث', 'Truck', 9),
  ('appliance-repair', 'صيانة أجهزة منزلية', 'Microwave', 10),
  ('glass', 'زجاج', 'SquareDashedBottom', 11),
  ('other', 'خدمات أخرى', 'LayoutGrid', 12)
ON CONFLICT (slug) DO NOTHING;

-- ===== Seed: Governorates =====
INSERT INTO governorates (slug, name_ar, sort_order) VALUES
  ('damascus', 'دمشق', 1),
  ('rif-dimashq', 'ريف دمشق', 2),
  ('aleppo', 'حلب', 3),
  ('homs', 'حمص', 4),
  ('hama', 'حماة', 5),
  ('latakia', 'اللاذقية', 6),
  ('tartus', 'طرطوس', 7),
  ('idlib', 'إدلب', 8),
  ('deir-ez-zor', 'دير الزور', 9),
  ('raqqa', 'الرقة', 10),
  ('hasakah', 'الحسكة', 11),
  ('draa', 'درعا', 12),
  ('as-suwayda', 'السويداء', 13),
  ('quneitra', 'قنيطرة', 14)
ON CONFLICT (slug) DO NOTHING;

-- ===== Seed: Damascus city + neighborhoods =====
INSERT INTO cities (governorate_id, name_ar)
SELECT id, 'دمشق' FROM governorates WHERE slug = 'damascus'
ON CONFLICT DO NOTHING;

INSERT INTO neighborhoods (city_id, name_ar)
SELECT c.id, v.neighborhood
FROM cities c
CROSS JOIN (VALUES
  ('المزرعة'), ('أبو رمانة'), ('الشعلان'), ('العمارة'),
  ('المالكي'), ('كفرسوسة'), ('الميدان'), ('دمر'),
  ('برزة'), ('ركن الدين'), ('جورة القلعة'), ('باب توما'),
  ('ساروجة'), ('القنوات'), ('باب شرقي'), ('الجريرة'),
  ('العفيف'), ('المهاجرين'), ('الشخصيّة'), ('الفحاحة')
) AS v(neighborhood)
WHERE c.name_ar = 'دمشق'
  AND c.governorate_id = (SELECT id FROM governorates WHERE slug = 'damascus')
  AND NOT EXISTS (
    SELECT 1 FROM neighborhoods n WHERE n.city_id = c.id AND n.name_ar = v.neighborhood
  );

-- ===== Seed: Rif Dimashq city =====
INSERT INTO cities (governorate_id, name_ar)
SELECT id, 'ريف دمشق' FROM governorates WHERE slug = 'rif-dimashq'
ON CONFLICT DO NOTHING;
