
-- Warehouses RLS
CREATE POLICY "Admins manage warehouses" ON public.warehouses FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'super_admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'super_admin'));

CREATE POLICY "Staff view warehouses" ON public.warehouses FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'staff'));

CREATE POLICY "Warehouse managers view own" ON public.warehouses FOR SELECT TO authenticated
USING (manager_id = auth.uid());

-- Warehouse inventory RLS
CREATE POLICY "Admins manage inventory" ON public.warehouse_inventory FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'super_admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'super_admin'));

CREATE POLICY "Staff manage inventory" ON public.warehouse_inventory FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'staff'))
WITH CHECK (public.has_role(auth.uid(), 'staff'));

-- Order fulfillment RLS
CREATE POLICY "Admins manage fulfillment" ON public.order_fulfillment FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'super_admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'super_admin'));

CREATE POLICY "Staff manage fulfillment" ON public.order_fulfillment FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'staff'))
WITH CHECK (public.has_role(auth.uid(), 'staff'));

CREATE POLICY "Drivers view fulfillment" ON public.order_fulfillment FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'driver'));

CREATE POLICY "Supervisors view fulfillment" ON public.order_fulfillment FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'supervisor'));

CREATE POLICY "Customer view own fulfillment" ON public.order_fulfillment FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.orders WHERE orders.id = order_fulfillment.order_id AND orders.customer_id = auth.uid()));
