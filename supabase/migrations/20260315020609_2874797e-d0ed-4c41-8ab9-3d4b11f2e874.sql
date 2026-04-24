
-- Fix: restrict insert to system triggers only (no direct user inserts needed)
DROP POLICY "System can insert notifications" ON public.notifications;
CREATE POLICY "Only system can insert notifications"
  ON public.notifications FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);
