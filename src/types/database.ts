export type UserRole = 'owner' | 'customer';
export type PreferredLang = 'en' | 'mr';
export type PaymentStatus = 'unpaid' | 'partial' | 'paid';
export type PaymentMode = 'upi_qr' | 'cash' | 'other';

export interface ProfileRow {
  id: string;
  role: UserRole;
  full_name: string | null;
  phone: string | null;
  preferred_lang: PreferredLang;
  created_at: string;
}

export interface ShopSettingsRow {
  id: string;
  shop_name: string;
  upi_id: string;
  updated_at: string;
}

export interface CustomerRow {
  id: string;
  client_sync_id: string | null;
  profile_id: string | null;
  full_name: string;
  name_mr: string | null;
  phone: string | null;
  created_at: string;
}

export interface ProductRow {
  id: string;
  name_en: string;
  name_mr: string;
  image_url: string | null;
  is_active: boolean;
  created_at: string;
}

export interface ProductVariantRow {
  id: string;
  product_id: string;
  variant_label: string;
  selling_price: number;
  stock_qty: number; // whole-count integer
  created_at: string;
}

export interface PurchaseHistoryRow {
  id: string;
  client_sync_id: string;
  variant_id: string;
  qty_purchased: number; // whole-count integer
  total_cost: number;
  supplier_note: string | null;
  purchased_at: string;
}

export interface BillRow {
  id: string;
  client_sync_id: string;
  bill_number: string;
  customer_id: string | null;
  subtotal_amount: number;
  discount_amount: number; // flat INR
  final_amount: number;
  paid_amount: number;
  balance_amount: number;
  payment_status: PaymentStatus;
  sold_at: string;
}

export interface BillItemRow {
  id: string;
  bill_id: string;
  variant_id: string;
  product_name_snapshot: string;
  variant_label_snapshot: string;
  qty: number; // whole-count integer
  unit_price: number;
  line_total: number;
}

export interface PaymentHistoryRow {
  id: string;
  client_sync_id: string;
  bill_id: string;
  customer_id: string | null;
  amount_paid: number;
  payment_mode: PaymentMode;
  note: string | null;
  paid_at: string;
}

export interface CustomerNoteRow {
  id: string;
  client_sync_id: string;
  customer_id: string;
  instruction_text: string;
  created_at: string;
  updated_at: string;
}
