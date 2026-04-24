
-- Notifications table
CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  title text NOT NULL,
  message text NOT NULL,
  type text NOT NULL DEFAULT 'info',
  read boolean NOT NULL DEFAULT false,
  link text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Users can view their own notifications
CREATE POLICY "Users can view own notifications"
  ON public.notifications FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Users can update (mark read) own notifications
CREATE POLICY "Users can update own notifications"
  ON public.notifications FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

-- Users can delete own notifications
CREATE POLICY "Users can delete own notifications"
  ON public.notifications FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- System can insert notifications (via trigger)
CREATE POLICY "System can insert notifications"
  ON public.notifications FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;

-- Trigger function: notify staff on new order
CREATE OR REPLACE FUNCTION public.notify_staff_new_order()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  INSERT INTO public.notifications (user_id, title, message, type, link)
  SELECT ur.user_id, 
         'طلب جديد #' || NEW.order_number,
         'تم استلام طلب جديد بقيمة $' || NEW.total::text,
         'new_order',
         '/staff'
  FROM public.user_roles ur
  WHERE ur.role IN ('staff', 'admin');
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_new_order_notify
  AFTER INSERT ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_staff_new_order();

-- Trigger function: notify admin on order status change
CREATE OR REPLACE FUNCTION public.notify_admin_order_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    INSERT INTO public.notifications (user_id, title, message, type, link)
    SELECT ur.user_id,
           'تحديث طلب #' || NEW.order_number,
           'تم تغيير حالة الطلب من ' || OLD.status || ' إلى ' || NEW.status,
           'order_update',
           '/admin'
    FROM public.user_roles ur
    WHERE ur.role = 'admin';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_order_status_change_notify
  AFTER UPDATE ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_admin_order_update();

-- Trigger: notify supplier when their product is ordered
CREATE OR REPLACE FUNCTION public.notify_supplier_new_order_item()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_store_owner uuid;
  v_product_name text;
  v_order_number text;
BEGIN
  SELECT s.owner_id, p.name INTO v_store_owner, v_product_name
  FROM public.products p
  JOIN public.stores s ON s.id = p.store_id
  WHERE p.id = NEW.product_id;

  SELECT o.order_number INTO v_order_number
  FROM public.orders o WHERE o.id = NEW.order_id;

  IF v_store_owner IS NOT NULL THEN
    INSERT INTO public.notifications (user_id, title, message, type, link)
    VALUES (v_store_owner, 
            'طلب على منتجك: ' || v_product_name,
            'تم طلب ' || NEW.quantity || ' وحدة في الطلب #' || v_order_number,
            'supplier_order',
            '/supplier');
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_new_order_item_notify_supplier
  AFTER INSERT ON public.order_items
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_supplier_new_order_item();
