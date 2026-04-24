
-- Create type_mode enum
CREATE TYPE public.business_type_mode AS ENUM ('products', 'services', 'both');

-- Create business_categories table
CREATE TABLE public.business_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name_ar text NOT NULL,
  name_en text NOT NULL,
  slug text NOT NULL UNIQUE,
  parent_id uuid REFERENCES public.business_categories(id) ON DELETE SET NULL,
  icon text,
  description text,
  type_mode business_type_mode NOT NULL DEFAULT 'both',
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.business_categories ENABLE ROW LEVEL SECURITY;

-- Anyone can view active business categories
CREATE POLICY "Anyone can view active business_categories"
ON public.business_categories FOR SELECT TO public
USING (is_active = true OR has_role(auth.uid(), 'admin'::app_role));

-- Admins can manage
CREATE POLICY "Admins can manage business_categories"
ON public.business_categories FOR ALL TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Create index for parent lookups
CREATE INDEX idx_business_categories_parent ON public.business_categories(parent_id);
CREATE INDEX idx_business_categories_slug ON public.business_categories(slug);
