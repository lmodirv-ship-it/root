
-- Create cart_items table (persistent cart in DB)
CREATE TABLE public.cart_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  quantity integer NOT NULL DEFAULT 1,
  selected_size text,
  selected_color text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(user_id, product_id, selected_size, selected_color)
);

ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;

-- Users can view own cart
CREATE POLICY "Users can view own cart"
ON public.cart_items FOR SELECT TO authenticated
USING (auth.uid() = user_id);

-- Users can manage own cart
CREATE POLICY "Users can insert own cart"
ON public.cart_items FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own cart"
ON public.cart_items FOR UPDATE TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own cart"
ON public.cart_items FOR DELETE TO authenticated
USING (auth.uid() = user_id);

-- Admins can view all carts
CREATE POLICY "Admins can view all carts"
ON public.cart_items FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Admins can view all reviews
CREATE POLICY "Admins can view all reviews"
ON public.reviews FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'));
