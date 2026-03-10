-- =============================================================
-- FIX 1: Admin role check helper (SECURITY DEFINER bypasses RLS,
-- preventing infinite recursion when admin policies query profiles)
-- =============================================================

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid() AND role = 'admin'
  );
END;
$$;

-- =============================================================
-- FIX 2: Drop all self-referencing admin policies and recreate
-- them using the is_admin() function
-- =============================================================

-- profiles
DROP POLICY IF EXISTS "Admins can view all profiles" ON profiles;
CREATE POLICY "Admins can view all profiles" ON profiles
  FOR SELECT USING (public.is_admin());

-- hospitals
DROP POLICY IF EXISTS "Admins can view all hospitals" ON hospitals;
CREATE POLICY "Admins can view all hospitals" ON hospitals
  FOR SELECT USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can update hospitals" ON hospitals;
CREATE POLICY "Admins can update hospitals" ON hospitals
  FOR UPDATE USING (public.is_admin());

-- doctors
DROP POLICY IF EXISTS "Admins can view all doctors" ON doctors;
CREATE POLICY "Admins can view all doctors" ON doctors
  FOR SELECT USING (public.is_admin());

-- appointments
DROP POLICY IF EXISTS "Admins can view all appointments" ON appointments;
CREATE POLICY "Admins can view all appointments" ON appointments
  FOR SELECT USING (public.is_admin());

-- prescriptions
DROP POLICY IF EXISTS "Admins can view all prescriptions" ON prescriptions;
CREATE POLICY "Admins can view all prescriptions" ON prescriptions
  FOR SELECT USING (public.is_admin());

-- =============================================================
-- FIX 3: Auto-create profile on user signup via DB trigger
-- (SECURITY DEFINER so it works even without an active session)
-- =============================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, role, full_name, phone)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'role', 'patient'),
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'phone', NULL)
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- =============================================================
-- FIX 4: Create profiles for any existing auth users that are
-- missing a profile row (fixes users who registered before this)
-- =============================================================

INSERT INTO public.profiles (user_id, role, full_name, phone)
SELECT
  u.id,
  COALESCE(u.raw_user_meta_data->>'role', 'patient'),
  COALESCE(u.raw_user_meta_data->>'full_name', 'User'),
  COALESCE(u.raw_user_meta_data->>'phone', NULL)
FROM auth.users u
LEFT JOIN public.profiles p ON p.user_id = u.id
WHERE p.id IS NULL;
