
CREATE TABLE public.staff_pins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  pin text NOT NULL,
  name text NOT NULL,
  role text NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(pin)
);

ALTER TABLE public.staff_pins ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage staff_pins" ON public.staff_pins
  FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'super_admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'super_admin'::app_role));

CREATE POLICY "Users view own pin" ON public.staff_pins
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);
