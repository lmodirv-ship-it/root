-- 1) Seller earnings ledger (auto-populated from commission_transactions)
CREATE TABLE IF NOT EXISTS public.seller_earnings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id uuid NOT NULL,
  store_id uuid,
  order_id uuid NOT NULL,
  commission_transaction_id uuid REFERENCES public.commission_transactions(id) ON DELETE CASCADE,
  gross_amount numeric NOT NULL DEFAULT 0,
  commission_amount numeric NOT NULL DEFAULT 0,
  net_amount numeric NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'usd',
  status text NOT NULL DEFAULT 'available', -- available | reserved | paid
  payout_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_seller_earnings_seller ON public.seller_earnings(seller_id);
CREATE INDEX IF NOT EXISTS idx_seller_earnings_status ON public.seller_earnings(status);

ALTER TABLE public.seller_earnings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Sellers view own earnings" ON public.seller_earnings
  FOR SELECT TO authenticated USING (auth.uid() = seller_id);

CREATE POLICY "Admins manage earnings" ON public.seller_earnings
  FOR ALL TO authenticated
  USING (has_role(auth.uid(),'admin') OR has_role(auth.uid(),'super_admin'))
  WITH CHECK (has_role(auth.uid(),'admin') OR has_role(auth.uid(),'super_admin'));

-- 2) Payout requests
CREATE TABLE IF NOT EXISTS public.payout_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id uuid NOT NULL,
  amount numeric NOT NULL,
  currency text NOT NULL DEFAULT 'usd',
  method text NOT NULL DEFAULT 'paypal', -- paypal | bank | stripe
  destination text, -- paypal email or iban
  status text NOT NULL DEFAULT 'pending', -- pending | approved | rejected | paid
  admin_notes text,
  processed_by uuid,
  processed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_payout_requests_seller ON public.payout_requests(seller_id);
CREATE INDEX IF NOT EXISTS idx_payout_requests_status ON public.payout_requests(status);

ALTER TABLE public.payout_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Sellers view own payouts" ON public.payout_requests
  FOR SELECT TO authenticated USING (auth.uid() = seller_id);

CREATE POLICY "Sellers create own payouts" ON public.payout_requests
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = seller_id);

CREATE POLICY "Admins manage payouts" ON public.payout_requests
  FOR ALL TO authenticated
  USING (has_role(auth.uid(),'admin') OR has_role(auth.uid(),'super_admin'))
  WITH CHECK (has_role(auth.uid(),'admin') OR has_role(auth.uid(),'super_admin'));

CREATE TRIGGER trg_payout_requests_updated
BEFORE UPDATE ON public.payout_requests
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 3) Auto-create earnings ledger entry when commission_transactions inserted
CREATE OR REPLACE FUNCTION public.create_seller_earning()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_seller uuid;
BEGIN
  SELECT owner_id INTO v_seller FROM public.stores WHERE id = NEW.store_id;
  IF v_seller IS NOT NULL THEN
    INSERT INTO public.seller_earnings(
      seller_id, store_id, order_id, commission_transaction_id,
      gross_amount, commission_amount, net_amount, status
    ) VALUES (
      v_seller, NEW.store_id, NEW.order_id, NEW.id,
      NEW.order_total, NEW.commission_amount, NEW.store_earning, 'available'
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_commission_to_earnings ON public.commission_transactions;
CREATE TRIGGER trg_commission_to_earnings
AFTER INSERT ON public.commission_transactions
FOR EACH ROW EXECUTE FUNCTION public.create_seller_earning();

-- 4) Add paypal columns to payments table
ALTER TABLE public.payments
  ADD COLUMN IF NOT EXISTS paypal_order_id text,
  ADD COLUMN IF NOT EXISTS paypal_capture_id text;

-- 5) Fix CRITICAL profiles PII leak
DROP POLICY IF EXISTS "Users can view all profiles" ON public.profiles;

CREATE POLICY "Users view own profile" ON public.profiles
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Admins view all profiles" ON public.profiles
  FOR SELECT TO authenticated
  USING (has_role(auth.uid(),'admin') OR has_role(auth.uid(),'super_admin') OR has_role(auth.uid(),'staff') OR has_role(auth.uid(),'supervisor'));