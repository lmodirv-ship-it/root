
-- Site visits tracking table
CREATE TABLE public.site_visits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  visited_at timestamp with time zone NOT NULL DEFAULT now(),
  page text DEFAULT '/',
  ip_hash text,
  user_agent text,
  referrer text,
  user_id uuid
);

-- Enable RLS
ALTER TABLE public.site_visits ENABLE ROW LEVEL SECURITY;

-- Anyone can insert (anonymous visitors too)
CREATE POLICY "Anyone can insert visits" ON public.site_visits
  FOR INSERT TO anon, authenticated
  WITH CHECK (true);

-- Admins/super_admins can view all visits
CREATE POLICY "Admins view visits" ON public.site_visits
  FOR SELECT TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'super_admin'::app_role));

-- Indexes
CREATE INDEX idx_site_visits_visited_at ON public.site_visits(visited_at);
CREATE INDEX idx_site_visits_page ON public.site_visits(page);

-- Aggregated stats view for fast reads (total count)
CREATE OR REPLACE FUNCTION public.get_visitor_count()
RETURNS bigint
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT count(*) FROM public.site_visits;
$$;

-- Daily stats function for admin
CREATE OR REPLACE FUNCTION public.get_visitor_stats(days_back integer DEFAULT 30)
RETURNS TABLE(visit_date date, visit_count bigint)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT visited_at::date as visit_date, count(*) as visit_count
  FROM public.site_visits
  WHERE visited_at >= now() - (days_back || ' days')::interval
  GROUP BY visited_at::date
  ORDER BY visit_date DESC;
$$;
