
-- Add email column to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS email text;

-- Backfill existing profiles with emails from auth.users
UPDATE public.profiles p
SET email = u.email
FROM auth.users u
WHERE p.user_id = u.id AND p.email IS NULL;

-- Update the handle_new_user function to also store email
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $function$
BEGIN
  INSERT INTO public.profiles (user_id, full_name, email)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', ''), NEW.email);
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'customer');
  RETURN NEW;
END;
$function$;

-- Add RLS policies for staff to view needed tables for customer management
CREATE POLICY "Staff can view all carts" ON public.cart_items FOR SELECT TO authenticated USING (has_role(auth.uid(), 'staff'::app_role));
CREATE POLICY "Staff can view all wishlists" ON public.wishlists FOR SELECT TO authenticated USING (has_role(auth.uid(), 'staff'::app_role));
CREATE POLICY "Staff can view all login_history" ON public.login_history FOR SELECT TO authenticated USING (has_role(auth.uid(), 'staff'::app_role));
CREATE POLICY "Staff can view all notifications" ON public.notifications FOR SELECT TO authenticated USING (has_role(auth.uid(), 'staff'::app_role));

-- Supervisor policies
CREATE POLICY "Supervisors can view all carts" ON public.cart_items FOR SELECT TO authenticated USING (has_role(auth.uid(), 'supervisor'::app_role));
CREATE POLICY "Supervisors can view all wishlists" ON public.wishlists FOR SELECT TO authenticated USING (has_role(auth.uid(), 'supervisor'::app_role));
CREATE POLICY "Supervisors can view all login_history" ON public.login_history FOR SELECT TO authenticated USING (has_role(auth.uid(), 'supervisor'::app_role));
CREATE POLICY "Supervisors can view all notifications" ON public.notifications FOR SELECT TO authenticated USING (has_role(auth.uid(), 'supervisor'::app_role));
