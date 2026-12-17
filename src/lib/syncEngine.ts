import { db, type Bill, type CustomerNote, type PaymentHistory, type PurchaseHistory, type SyncQueueItem } from './db';
import { isSupabaseConfigured, supabase } from './supabase';

export type HeaderSyncState = 'online' | 'offline' | 'syncing' | 'synced';

export interface SyncSnapshot {
  state: HeaderSyncState;
  pendingCount: number;
  lastSyncedAt: string | null;
}

type SyncListener = (snapshot: SyncSnapshot) => void;

const listeners = new Set<SyncListener>();
let isFlushing = false;
let lastSyncedAt: string | null = null;
let flushTimer: ReturnType<typeof setTimeout> | null = null;

async function computeSnapshot(): Promise<SyncSnapshot> {
  const pendingCount = await db.sync_queue.where('status').anyOf('pending', 'failed').count();
  const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;

  let state: HeaderSyncState;
  if (!isOnline) {
    state = 'offline';
  } else if (isFlushing) {
    state = 'syncing';
  } else if (pendingCount === 0 && lastSyncedAt !== null) {
    state = 'synced';
  } else {
    state = 'online';
  }

  return { state, pendingCount, lastSyncedAt };
}

export async function notifySyncListeners(): Promise<void> {
  const snapshot = await computeSnapshot();
  for (const listener of listeners) {
    listener(snapshot);
  }
}

export function subscribeSyncState(listener: SyncListener): () => void {
  listeners.add(listener);
  void notifySyncListeners();
  return () => {
    listeners.delete(listener);
  };
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

async function pushQueueItem(item: SyncQueueItem): Promise<boolean> {
  if (!supabase) return false;

  const payload = JSON.parse(item.payload) as Record<string, unknown>;

  switch (item.entityType) {
    case 'customer': {
      const { error } = await supabase.from('customers').upsert(
        {
          ...(isUuid(String(payload.id)) ? { id: payload.id } : {}),
          client_sync_id: item.client_sync_id,
          full_name: payload.nameEn,
          name_mr: payload.nameMr,
          phone: payload.phone || null,
        },
        { onConflict: 'client_sync_id' }
      );
      return !error;
    }

    case 'product': {
      const { error } = await supabase.from('products').upsert(
        {
          ...(isUuid(String(payload.id)) ? { id: payload.id } : {}),
          name_en: payload.nameEn,
          name_mr: payload.nameMr,
          image_url: null,
          is_active: true,
        },
        { onConflict: 'id' }
      );
      return !error;
    }

    case 'product_variant': {
      if (!isUuid(String(payload.id)) || !isUuid(String(payload.productId))) return false;
      const { error } = await supabase.from('product_variants').upsert(
        {
          id: payload.id,
          product_id: payload.productId,
          variant_label: payload.label,
          selling_price: payload.price,
          stock_qty: Math.trunc(Number(payload.stockQty) || 0),
        },
        { onConflict: 'id' }
      );
      return !error;
    }

    case 'purchase': {
      const p = payload as unknown as PurchaseHistory;
      if (!isUuid(p.variantId)) return false;
      const { error } = await supabase.from('purchase_history').upsert(
        {
          ...(isUuid(p.id) ? { id: p.id } : {}),
          client_sync_id: item.client_sync_id,
          variant_id: p.variantId,
          qty_purchased: p.quantity,
          total_cost: p.totalCost,
          supplier_note: p.supplierName,
          purchased_at: p.purchasedAt,
        },
        { onConflict: 'client_sync_id' }
      );
      if (!error) {
        await db.purchase_history.update(p.id, { syncStatus: 'synced' });
      }
      return !error;
    }

    case 'bill': {
      const { bill, billItems } = payload as {
        bill: Bill;
        billItems: Array<{
          id: string;
          variantId: string;
          productNameEn: string;
          variantLabel: string;
          quantity: number;
          unitPrice: number;
          lineTotal: number;
        }>;
      };
      const { error: billError } = await supabase.from('bills').upsert(
        {
          ...(isUuid(bill.id) ? { id: bill.id } : {}),
          client_sync_id: item.client_sync_id,
          bill_number: bill.billNumber,
          customer_id: bill.customerId && isUuid(bill.customerId) ? bill.customerId : null,
          subtotal_amount: bill.subtotal,
          discount_amount: bill.discountAmount,
          final_amount: bill.finalAmount,
          paid_amount: bill.paidAmount,
          balance_amount: bill.balanceAmount,
          payment_status: bill.status,
          sold_at: bill.createdAt,
        },
        { onConflict: 'client_sync_id' }
      );
      if (billError) return false;

      const validItems = billItems.filter((bi) => isUuid(bi.id) && isUuid(bi.variantId));
      if (validItems.length > 0) {
        await supabase.from('bill_items').upsert(
          validItems.map((bi) => ({
            id: bi.id,
            bill_id: bill.id,
            variant_id: bi.variantId,
            product_name_snapshot: bi.productNameEn,
            variant_label_snapshot: bi.variantLabel,
            qty: bi.quantity,
            unit_price: bi.unitPrice,
            line_total: bi.lineTotal,
          })),
          { onConflict: 'id' }
        );
      }

      await db.bills.update(bill.id, { syncStatus: 'synced' });
      return true;
    }

    case 'payment': {
      const p = payload as unknown as PaymentHistory;
      if (!isUuid(p.billId)) return false;
      const { error } = await supabase.from('payment_history').upsert(
        {
          ...(isUuid(p.id) ? { id: p.id } : {}),
          client_sync_id: item.client_sync_id,
          bill_id: p.billId,
          amount_paid: p.amount,
          payment_mode: p.method === 'upi' ? 'upi_qr' : 'cash',
          paid_at: p.paidAt,
        },
        { onConflict: 'client_sync_id' }
      );
      if (!error) {
        await db.payment_history.update(p.id, { syncStatus: 'synced' });
      }
      return !error;
    }

    case 'customer_note': {
      const n = payload as unknown as CustomerNote;
      if (!isUuid(n.customerId)) return false;
      const { error } = await supabase.from('customer_notes').upsert(
        {
          ...(isUuid(n.id) ? { id: n.id } : {}),
          client_sync_id: item.client_sync_id,
          customer_id: n.customerId,
          instruction_text: n.noteText,
          created_at: n.createdAt,
          updated_at: n.updatedAt,
        },
        { onConflict: 'client_sync_id' }
      );
      if (!error) {
        await db.customer_notes.update(n.id, { syncStatus: 'synced' });
      }
      return !error;
    }

    default:
      return false;
  }
}

async function pullLatestFromCloud(): Promise<void> {
  if (!supabase) return;
  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session) return;

  // Pull latest products & variants when authenticated
  const { data: cloudProducts } = await supabase
    .from('products')
    .select('id, name_en, name_mr, is_active, created_at')
    .eq('is_active', true);

  if (cloudProducts && cloudProducts.length > 0) {
    for (const cp of cloudProducts) {
      const existing = await db.products.get(cp.id);
      if (!existing) {
        await db.products.put({
          id: cp.id,
          nameEn: cp.name_en,
          nameMr: cp.name_mr,
          categoryEn: 'Catalog',
          categoryMr: 'उत्पादन',
          accentColor: 'rgba(167, 199, 150, 0.18)',
          emoji: '🌿',
          createdAt: cp.created_at,
        });
      }
    }
  }
}

export async function flushSyncQueue(): Promise<SyncSnapshot> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    await notifySyncListeners();
    return computeSnapshot();
  }

  if (isFlushing) {
    return computeSnapshot();
  }

  isFlushing = true;
  await notifySyncListeners();

  try {
    if (isSupabaseConfigured && supabase) {
      const { data: sessionData } = await supabase.auth.getSession();
      if (sessionData.session) {
        const pendingItems = await db.sync_queue
          .where('status')
          .anyOf('pending', 'failed')
          .sortBy('createdAt');

        let allSucceeded = true;
        for (const item of pendingItems) {
          try {
            const ok = await pushQueueItem(item);
            if (ok && item.id !== undefined) {
              await db.sync_queue.update(item.id, { status: 'synced' });
            } else {
              allSucceeded = false;
            }
          } catch {
            allSucceeded = false;
          }
        }

        await pullLatestFromCloud();
        if (allSucceeded) {
          lastSyncedAt = new Date().toISOString();
        }
      }
    }
  } finally {
    isFlushing = false;
    await notifySyncListeners();
  }

  return computeSnapshot();
}

export function scheduleSyncFlush(delayMs = 400): void {
  if (flushTimer) {
    clearTimeout(flushTimer);
  }
  flushTimer = setTimeout(() => {
    flushTimer = null;
    void flushSyncQueue();
  }, delayMs);
}

export function initSyncEngine(): () => void {
  const onOnline = () => {
    void flushSyncQueue();
  };
  const onOffline = () => {
    void notifySyncListeners();
  };

  window.addEventListener('online', onOnline);
  window.addEventListener('offline', onOffline);

  if (typeof navigator === 'undefined' || navigator.onLine) {
    void flushSyncQueue();
  } else {
    void notifySyncListeners();
  }

  return () => {
    window.removeEventListener('online', onOnline);
    window.removeEventListener('offline', onOffline);
    if (flushTimer) clearTimeout(flushTimer);
  };
}
