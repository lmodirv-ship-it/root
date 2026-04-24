
-- Driver profiles table
CREATE TABLE public.driver_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE,
  vehicle_type text NOT NULL DEFAULT 'car',
  vehicle_plate text,
  phone text,
  city text,
  delivery_zones text[] DEFAULT '{}',
  is_available boolean NOT NULL DEFAULT true,
  is_verified boolean NOT NULL DEFAULT false,
  total_deliveries integer NOT NULL DEFAULT 0,
  rating numeric DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.driver_profiles ENABLE ROW LEVEL SECURITY;

-- Driver can view/update own profile
CREATE POLICY "Drivers view own profile" ON public.driver_profiles
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Drivers update own profile" ON public.driver_profiles
  FOR UPDATE TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Drivers insert own profile" ON public.driver_profiles
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- Admin/super_admin full access
CREATE POLICY "Admins manage driver_profiles" ON public.driver_profiles
  FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'super_admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'super_admin'::app_role));

-- Staff can view drivers
CREATE POLICY "Staff view driver_profiles" ON public.driver_profiles
  FOR SELECT TO authenticated USING (has_role(auth.uid(), 'staff'::app_role));

-- Supervisors can view drivers
CREATE POLICY "Supervisors view driver_profiles" ON public.driver_profiles
  FOR SELECT TO authenticated USING (has_role(auth.uid(), 'supervisor'::app_role));

-- Add delivery_zones table for predefined zones
CREATE TABLE public.delivery_zones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  city text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  delivery_fee numeric DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.delivery_zones ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active zones" ON public.delivery_zones
  FOR SELECT TO public USING (is_active = true);

CREATE POLICY "Admins manage zones" ON public.delivery_zones
  FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'super_admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'super_admin'::app_role));
