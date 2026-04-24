
-- Allow staff to read all products
CREATE POLICY "Staff can view all products" ON public.products
FOR SELECT TO authenticated
USING (has_role(auth.uid(), 'staff'::app_role));

-- Allow staff to delete products
CREATE POLICY "Staff can delete products" ON public.products
FOR DELETE TO authenticated
USING (has_role(auth.uid(), 'staff'::app_role));

-- Allow staff to read all orders
CREATE POLICY "Staff can view all orders" ON public.orders
FOR SELECT TO authenticated
USING (has_role(auth.uid(), 'staff'::app_role));

-- Allow staff to update orders
CREATE POLICY "Staff can update orders" ON public.orders
FOR UPDATE TO authenticated
USING (has_role(auth.uid(), 'staff'::app_role));

-- Allow supplier to manage roles (admin insert)
CREATE POLICY "Staff can insert user_roles" ON public.user_roles
FOR INSERT TO authenticated
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
