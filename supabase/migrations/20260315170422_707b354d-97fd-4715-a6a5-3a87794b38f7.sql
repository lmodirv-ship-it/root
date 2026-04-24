
-- Table for storing daily reports
CREATE TABLE public.daily_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_date date NOT NULL UNIQUE,
  total_orders integer DEFAULT 0,
  total_revenue numeric DEFAULT 0,
  new_customers integer DEFAULT 0,
  total_visitors integer DEFAULT 0,
  top_products jsonb DEFAULT '[]'::jsonb,
  security_alerts integer DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.daily_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins view daily_reports" ON public.daily_reports
  FOR SELECT TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'super_admin'::app_role));

-- Table for security events
CREATE TABLE public.security_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type text NOT NULL DEFAULT 'info',
  severity text NOT NULL DEFAULT 'low',
  description text NOT NULL,
  user_id uuid,
  ip_address text,
  user_agent text,
  metadata jsonb DEFAULT '{}'::jsonb,
  resolved boolean DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.security_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage security_events" ON public.security_events
  FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'super_admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'super_admin'::app_role));

-- Allow system inserts for security events
CREATE POLICY "System insert security_events" ON public.security_events
  FOR INSERT TO authenticated
  WITH CHECK (true);

-- Function to detect suspicious login patterns
CREATE OR REPLACE FUNCTION public.check_suspicious_login()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  login_count integer;
BEGIN
  -- Check for multiple logins in last 5 minutes from same user
  SELECT count(*) INTO login_count
  FROM public.login_history
  WHERE user_id = NEW.user_id
    AND login_at > now() - interval '5 minutes';

  IF login_count >= 5 THEN
    INSERT INTO public.security_events (event_type, severity, description, user_id, user_agent)
    VALUES ('brute_force_attempt', 'high', 
            'محاولة دخول متكررة: ' || login_count || ' محاولات في 5 دقائق',
            NEW.user_id, NEW.user_agent);
    
    -- Notify admins
    INSERT INTO public.notifications (user_id, title, message, type, link)
    SELECT ur.user_id,
           '⚠️ تنبيه أمني',
           'اكتشاف محاولة دخول مشبوهة متكررة',
           'security_alert',
           '/admin'
    FROM public.user_roles ur
    WHERE ur.role IN ('admin', 'super_admin');
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_check_suspicious_login
  AFTER INSERT ON public.login_history
  FOR EACH ROW
  EXECUTE FUNCTION public.check_suspicious_login();

-- Function to generate daily report data
CREATE OR REPLACE FUNCTION public.generate_daily_report()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_date date := current_date - interval '1 day';
  v_orders integer;
  v_revenue numeric;
  v_customers integer;
  v_visitors integer;
  v_alerts integer;
  v_top_products jsonb;
BEGIN
  -- Orders count
  SELECT count(*), COALESCE(sum(total), 0)
  INTO v_orders, v_revenue
  FROM public.orders
  WHERE created_at::date = v_date;

  -- New customers
  SELECT count(*)
  INTO v_customers
  FROM public.profiles
  WHERE created_at::date = v_date;

  -- Visitors
  SELECT count(*)
  INTO v_visitors
  FROM public.site_visits
  WHERE visited_at::date = v_date;

  -- Security alerts
  SELECT count(*)
  INTO v_alerts
  FROM public.security_events
  WHERE created_at::date = v_date AND severity IN ('high', 'critical');

  -- Top products
  SELECT COALESCE(jsonb_agg(row_to_json(t)), '[]'::jsonb)
  INTO v_top_products
  FROM (
    SELECT p.name, count(oi.id) as order_count
    FROM public.order_items oi
    JOIN public.products p ON p.id = oi.product_id
    JOIN public.orders o ON o.id = oi.order_id
    WHERE o.created_at::date = v_date
    GROUP BY p.name
    ORDER BY order_count DESC
    LIMIT 5
  ) t;

  INSERT INTO public.daily_reports (report_date, total_orders, total_revenue, new_customers, total_visitors, security_alerts, top_products)
  VALUES (v_date, v_orders, v_revenue, v_customers, v_visitors, v_alerts, v_top_products)
  ON CONFLICT (report_date) DO UPDATE SET
    total_orders = EXCLUDED.total_orders,
    total_revenue = EXCLUDED.total_revenue,
    new_customers = EXCLUDED.new_customers,
    total_visitors = EXCLUDED.total_visitors,
    security_alerts = EXCLUDED.security_alerts,
    top_products = EXCLUDED.top_products;

  -- Notify admin with daily summary
  INSERT INTO public.notifications (user_id, title, message, type, link)
  SELECT ur.user_id,
         '📊 التقرير اليومي - ' || v_date::text,
         'طلبات: ' || v_orders || ' | إيرادات: $' || v_revenue::text || ' | زوار: ' || v_visitors || ' | تنبيهات: ' || v_alerts,
         'daily_report',
         '/admin'
  FROM public.user_roles ur
  WHERE ur.role IN ('admin', 'super_admin');
END;
$$;
