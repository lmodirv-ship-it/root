
-- Add location columns to driver_profiles
ALTER TABLE public.driver_profiles 
  ADD COLUMN IF NOT EXISTS latitude double precision DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS longitude double precision DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS location_updated_at timestamp with time zone DEFAULT NULL;

-- Enable realtime for driver_profiles
ALTER PUBLICATION supabase_realtime ADD TABLE public.driver_profiles;
