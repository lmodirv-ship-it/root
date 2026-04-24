
-- Function to calculate and insert commission when order is delivered
CREATE OR REPLACE FUNCTION public.calculate_order_commission()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_commission_rate NUMERIC;
  v_commission_amount NUMERIC;
  v_store_earning NUMERIC;
BEGIN
  -- Only trigger when status changes to 'delivered'
  IF NEW.status = 'delivered' AND (OLD.status IS DISTINCT FROM 'delivered') THEN
    -- Check if commission already exists for this order
    IF EXISTS (SELECT 1 FROM commission_transactions WHERE order_id = NEW.id) THEN
      RETURN NEW;
    END IF;

    -- Get store-specific rate, fallback to platform default
    SELECT COALESCE(
      (SELECT cs.commission_rate FROM commission_settings cs WHERE cs.store_id = NEW.store_id AND cs.is_active = true),
      (SELECT cs.commission_rate FROM commission_settings cs WHERE cs.store_id IS NULL AND cs.is_active = true LIMIT 1),
      10
    ) INTO v_commission_rate;

    v_commission_amount := ROUND((NEW.total * v_commission_rate / 100), 2);
    v_store_earning := NEW.total - v_commission_amount;

    INSERT INTO commission_transactions (order_id, store_id, order_total, commission_rate, commission_amount, store_earning, status)
    VALUES (NEW.id, NEW.store_id, NEW.total, v_commission_rate, v_commission_amount, v_store_earning, 'pending');
  END IF;

  RETURN NEW;
END;
$$;

-- Create trigger on orders
CREATE TRIGGER trg_calculate_commission
  AFTER UPDATE ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.calculate_order_commission();
