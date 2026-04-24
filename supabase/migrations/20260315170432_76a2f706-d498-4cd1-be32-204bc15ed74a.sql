
-- Fix: restrict security_events insert to only the trigger (via has_role check or system)
DROP POLICY "System insert security_events" ON public.security_events;

-- The trigger runs as SECURITY DEFINER so it bypasses RLS. No open insert policy needed.
