-- supreme_bizz initial schema & RLS policies
-- Matches src/lib/db.ts and src/types/database.ts

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Profiles (linked 1:1 with auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'customer' CHECK (role IN ('owner', 'customer')),
  full_name text,
  phone text,
  preferred_lang text NOT NULL DEFAULT 'en' CHECK (preferred_lang IN ('en', 'mr')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Shop Settings
CREATE TABLE IF NOT EXISTS public.shop_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_name text NOT NULL DEFAULT 'supreme_bizz',
  upi_id text NOT NULL DEFAULT 'supremebizz@upi',
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 3. Customers (supports offline-created customers & optional linked auth profile)
CREATE TABLE IF NOT EXISTS public.customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_sync_id uuid UNIQUE,
  profile_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  full_name text NOT NULL,
  name_mr text,
  phone text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 4. Products
CREATE TABLE IF NOT EXISTS public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name_en text NOT NULL,
  name_mr text NOT NULL,
  image_url text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 5. Product Variants (whole-count stock_qty)
CREATE TABLE IF NOT EXISTS public.product_variants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  variant_label text NOT NULL,
  selling_price numeric(12, 2) NOT NULL CHECK (selling_price >= 0),
  stock_qty integer NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 6. Purchase History (separate from sales/payment history)
CREATE TABLE IF NOT EXISTS public.purchase_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_sync_id uuid UNIQUE NOT NULL,
  variant_id uuid NOT NULL REFERENCES public.product_variants(id) ON DELETE RESTRICT,
  qty_purchased integer NOT NULL CHECK (qty_purchased > 0),
  total_cost numeric(12, 2) NOT NULL CHECK (total_cost >= 0),
  supplier_note text,
  purchased_at timestamptz NOT NULL DEFAULT now()
);

-- 7. Bills (flat INR discount, partial/unpaid/paid tracking)
CREATE TABLE IF NOT EXISTS public.bills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_sync_id uuid UNIQUE NOT NULL,
  bill_number text NOT NULL,
  customer_id uuid REFERENCES public.customers(id) ON DELETE SET NULL,
  subtotal_amount numeric(12, 2) NOT NULL CHECK (subtotal_amount >= 0),
  discount_amount numeric(12, 2) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
  final_amount numeric(12, 2) NOT NULL CHECK (final_amount >= 0),
  paid_amount numeric(12, 2) NOT NULL DEFAULT 0 CHECK (paid_amount >= 0),
  balance_amount numeric(12, 2) NOT NULL CHECK (balance_amount >= 0),
  payment_status text NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid', 'partial', 'paid')),
  sold_at timestamptz NOT NULL DEFAULT now()
);

-- 8. Bill Items (whole-count qty)
CREATE TABLE IF NOT EXISTS public.bill_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bill_id uuid NOT NULL REFERENCES public.bills(id) ON DELETE CASCADE,
  variant_id uuid NOT NULL REFERENCES public.product_variants(id) ON DELETE RESTRICT,
  product_name_snapshot text NOT NULL,
  variant_label_snapshot text NOT NULL,
  qty integer NOT NULL CHECK (qty > 0),
  unit_price numeric(12, 2) NOT NULL CHECK (unit_price >= 0),
  line_total numeric(12, 2) NOT NULL CHECK (line_total >= 0)
);

-- 9. Payment History
CREATE TABLE IF NOT EXISTS public.payment_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_sync_id uuid UNIQUE NOT NULL,
  bill_id uuid NOT NULL REFERENCES public.bills(id) ON DELETE CASCADE,
  customer_id uuid REFERENCES public.customers(id) ON DELETE SET NULL,
  amount_paid numeric(12, 2) NOT NULL CHECK (amount_paid > 0),
  payment_mode text NOT NULL DEFAULT 'upi_qr' CHECK (payment_mode IN ('upi_qr', 'cash', 'other')),
  note text,
  paid_at timestamptz NOT NULL DEFAULT now()
);

-- 10. Customer Follow-Up Notes (Owner instructions)
CREATE TABLE IF NOT EXISTS public.customer_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_sync_id uuid UNIQUE NOT NULL,
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  instruction_text text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Helpful Indexes
CREATE INDEX IF NOT EXISTS idx_variants_product_id ON public.product_variants(product_id);
CREATE INDEX IF NOT EXISTS idx_purchase_variant_id ON public.purchase_history(variant_id);
CREATE INDEX IF NOT EXISTS idx_bills_customer_id ON public.bills(customer_id);
CREATE INDEX IF NOT EXISTS idx_bills_sold_at ON public.bills(sold_at DESC);
CREATE INDEX IF NOT EXISTS idx_bill_items_bill_id ON public.bill_items(bill_id);
CREATE INDEX IF NOT EXISTS idx_payment_bill_id ON public.payment_history(bill_id);
CREATE INDEX IF NOT EXISTS idx_customer_notes_customer_id ON public.customer_notes(customer_id);

-- Auth User -> Profile Trigger
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, role, full_name, phone, preferred_lang)
  VALUES (
    NEW.id,
    'customer',
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''),
    NEW.raw_user_meta_data ->> 'phone',
    COALESCE(NEW.raw_user_meta_data ->> 'preferred_lang', 'en')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- RLS Helper: is_owner()
CREATE OR REPLACE FUNCTION public.is_owner()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = (SELECT auth.uid())
      AND role = 'owner'
  );
$$;

REVOKE ALL ON FUNCTION public.is_owner() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_owner() TO authenticated;

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shop_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bill_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_notes ENABLE ROW LEVEL SECURITY;

-- Profiles Policies
CREATE POLICY "profiles_select_own_or_owner"
  ON public.profiles FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = id OR public.is_owner());

CREATE POLICY "profiles_update_own"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = id)
  WITH CHECK ((SELECT auth.uid()) = id AND role = (SELECT p.role FROM public.profiles p WHERE p.id = (SELECT auth.uid())));

-- Shop Settings Policies
CREATE POLICY "shop_settings_read_authenticated"
  ON public.shop_settings FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "shop_settings_owner_all"
  ON public.shop_settings FOR ALL
  TO authenticated
  USING (public.is_owner())
  WITH CHECK (public.is_owner());

-- Customers Policies
CREATE POLICY "customers_owner_all"
  ON public.customers FOR ALL
  TO authenticated
  USING (public.is_owner())
  WITH CHECK (public.is_owner());

CREATE POLICY "customers_read_own"
  ON public.customers FOR SELECT
  TO authenticated
  USING (profile_id = (SELECT auth.uid()));

-- Products & Variants Policies
CREATE POLICY "products_read_authenticated"
  ON public.products FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "products_owner_all"
  ON public.products FOR ALL
  TO authenticated
  USING (public.is_owner())
  WITH CHECK (public.is_owner());

CREATE POLICY "variants_read_authenticated"
  ON public.product_variants FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "variants_owner_all"
  ON public.product_variants FOR ALL
  TO authenticated
  USING (public.is_owner())
  WITH CHECK (public.is_owner());

-- Purchase History Policies (Owner Only)
CREATE POLICY "purchase_history_owner_all"
  ON public.purchase_history FOR ALL
  TO authenticated
  USING (public.is_owner())
  WITH CHECK (public.is_owner());

-- Bills Policies (Owner full CRUD; Customer read-only own bills)
CREATE POLICY "bills_owner_all"
  ON public.bills FOR ALL
  TO authenticated
  USING (public.is_owner())
  WITH CHECK (public.is_owner());

CREATE POLICY "bills_customer_read_own"
  ON public.bills FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.customers c
      WHERE c.id = bills.customer_id
        AND c.profile_id = (SELECT auth.uid())
    )
  );

-- Bill Items Policies (Owner full CRUD; Customer read-only own bill items)
CREATE POLICY "bill_items_owner_all"
  ON public.bill_items FOR ALL
  TO authenticated
  USING (public.is_owner())
  WITH CHECK (public.is_owner());

CREATE POLICY "bill_items_customer_read_own"
  ON public.bill_items FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.bills b
      JOIN public.customers c ON c.id = b.customer_id
      WHERE b.id = bill_items.bill_id
        AND c.profile_id = (SELECT auth.uid())
    )
  );

-- Payment History Policies (Owner full CRUD; Customer read-only own payments)
CREATE POLICY "payment_history_owner_all"
  ON public.payment_history FOR ALL
  TO authenticated
  USING (public.is_owner())
  WITH CHECK (public.is_owner());

CREATE POLICY "payment_history_customer_read_own"
  ON public.payment_history FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.customers c
      WHERE c.id = payment_history.customer_id
        AND c.profile_id = (SELECT auth.uid())
    )
  );

-- Customer Notes Policies (Owner full CRUD)
CREATE POLICY "customer_notes_owner_all"
  ON public.customer_notes FOR ALL
  TO authenticated
  USING (public.is_owner())
  WITH CHECK (public.is_owner());
