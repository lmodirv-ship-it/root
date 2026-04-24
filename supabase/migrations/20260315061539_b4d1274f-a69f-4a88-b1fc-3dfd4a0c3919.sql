
-- Create login_history table
CREATE TABLE public.login_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  login_at timestamp with time zone NOT NULL DEFAULT now(),
  ip_address text,
  user_agent text
);

ALTER TABLE public.login_history ENABLE ROW LEVEL SECURITY;

-- Users can view own login history
CREATE POLICY "Users can view own login history"
ON public.login_history FOR SELECT TO authenticated
USING (auth.uid() = user_id);

-- Users can insert own login history
CREATE POLICY "Users can insert own login history"
ON public.login_history FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

-- Admins can view all login history
CREATE POLICY "Admins can view all login history"
ON public.login_history FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Admins can view all wishlists
CREATE POLICY "Admins can view all wishlists"
ON public.wishlists FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Admins can view all notifications
CREATE POLICY "Admins can view all notifications"
ON public.notifications FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'));
