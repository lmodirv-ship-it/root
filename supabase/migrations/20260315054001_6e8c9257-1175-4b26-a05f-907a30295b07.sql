
-- Add service_provider to app_role enum
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'service_provider';

-- Services table
CREATE TABLE public.services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id uuid NOT NULL,
  title text NOT NULL,
  description text,
  category_id uuid REFERENCES public.business_categories(id) ON DELETE SET NULL,
  price_type text NOT NULL DEFAULT 'negotiable',
  price numeric DEFAULT 0,
  image_url text,
  images text[] DEFAULT '{}',
  status text NOT NULL DEFAULT 'active',
  rating numeric DEFAULT 0,
  city text,
  phone text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;

-- Anyone can view active services
CREATE POLICY "Anyone can view active services" ON public.services
  FOR SELECT TO public USING (status = 'active');

-- Providers can manage own services
CREATE POLICY "Providers can manage own services" ON public.services
  FOR ALL TO authenticated USING (auth.uid() = provider_id) WITH CHECK (auth.uid() = provider_id);

-- Admins can manage all services
CREATE POLICY "Admins can manage all services" ON public.services
  FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin')) WITH CHECK (has_role(auth.uid(), 'admin'));

-- Staff can view all services
CREATE POLICY "Staff can view all services" ON public.services
  FOR SELECT TO authenticated USING (has_role(auth.uid(), 'staff'));

-- Service requests table
CREATE TABLE public.service_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  service_id uuid REFERENCES public.services(id) ON DELETE CASCADE NOT NULL,
  customer_id uuid NOT NULL,
  provider_id uuid NOT NULL,
  description text,
  status text NOT NULL DEFAULT 'pending',
  address text,
  phone text,
  scheduled_date timestamptz,
  total_price numeric DEFAULT 0,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.service_requests ENABLE ROW LEVEL SECURITY;

-- Customers can view own requests
CREATE POLICY "Customers can view own service requests" ON public.service_requests
  FOR SELECT TO authenticated USING (auth.uid() = customer_id);

-- Customers can create requests
CREATE POLICY "Customers can create service requests" ON public.service_requests
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = customer_id);

-- Providers can view their requests
CREATE POLICY "Providers can view service requests" ON public.service_requests
  FOR SELECT TO authenticated USING (auth.uid() = provider_id);

-- Providers can update their requests
CREATE POLICY "Providers can update service requests" ON public.service_requests
  FOR UPDATE TO authenticated USING (auth.uid() = provider_id);

-- Admins can manage all
CREATE POLICY "Admins can manage service requests" ON public.service_requests
  FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin')) WITH CHECK (has_role(auth.uid(), 'admin'));

-- Trigger for updated_at
CREATE TRIGGER update_services_updated_at BEFORE UPDATE ON public.services
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_service_requests_updated_at BEFORE UPDATE ON public.service_requests
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
