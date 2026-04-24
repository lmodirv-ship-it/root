
-- Create staff_assignments table
CREATE TABLE public.staff_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_user_id uuid NOT NULL,
  supervisor_user_id uuid NOT NULL,
  assigned_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(staff_user_id, supervisor_user_id)
);

ALTER TABLE public.staff_assignments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage staff_assignments"
ON public.staff_assignments FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Supervisors can view own assignments"
ON public.staff_assignments FOR SELECT TO authenticated
USING (supervisor_user_id = auth.uid());

CREATE POLICY "Supervisors can insert assignments"
ON public.staff_assignments FOR INSERT TO authenticated
WITH CHECK (supervisor_user_id = auth.uid() AND public.has_role(auth.uid(), 'supervisor'));

CREATE POLICY "Supervisors can delete own assignments"
ON public.staff_assignments FOR DELETE TO authenticated
USING (supervisor_user_id = auth.uid() AND public.has_role(auth.uid(), 'supervisor'));

CREATE POLICY "Staff can view own assignment"
ON public.staff_assignments FOR SELECT TO authenticated
USING (staff_user_id = auth.uid());

CREATE POLICY "Supervisors can view all orders"
ON public.orders FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'supervisor'));

CREATE POLICY "Supervisors can view all products"
ON public.products FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'supervisor'));

CREATE POLICY "Supervisors can view order_items"
ON public.order_items FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'supervisor'));
