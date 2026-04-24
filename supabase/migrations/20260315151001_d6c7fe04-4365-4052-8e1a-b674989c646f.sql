
-- Allow staff to insert products
CREATE POLICY "Staff can insert products"
ON public.products
FOR INSERT
TO authenticated
WITH CHECK (has_role(auth.uid(), 'staff'::app_role));

-- Allow staff to update products
CREATE POLICY "Staff can update products"
ON public.products
FOR UPDATE
TO authenticated
USING (has_role(auth.uid(), 'staff'::app_role));
