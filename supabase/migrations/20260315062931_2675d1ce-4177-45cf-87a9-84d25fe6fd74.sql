
-- Warehouses table
CREATE TABLE public.warehouses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  address text,
  city text,
  phone text,
  manager_id uuid,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.warehouses ENABLE ROW LEVEL SECURITY;

-- Warehouse inventory
CREATE TABLE public.warehouse_inventory (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  warehouse_id uuid NOT NULL REFERENCES public.warehouses(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  quantity integer NOT NULL DEFAULT 0,
  min_quantity integer NOT NULL DEFAULT 5,
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(warehouse_id, product_id)
);

ALTER TABLE public.warehouse_inventory ENABLE ROW LEVEL SECURITY;

-- Order fulfillment tracking (each stage logged)
CREATE TABLE public.order_fulfillment (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  stage text NOT NULL DEFAULT 'pending',
  notes text,
  handled_by uuid,
  warehouse_id uuid REFERENCES public.warehouses(id),
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.order_fulfillment ENABLE ROW LEVEL SECURITY;
