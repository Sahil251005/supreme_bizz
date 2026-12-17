import Dexie, { type Table } from 'dexie';

export type PaymentStatus = 'unpaid' | 'partial' | 'paid';
export type PaymentMethod = 'upi' | 'cash';
export type SyncEntityType =
  | 'bill'
  | 'payment'
  | 'purchase'
  | 'customer'
  | 'customer_note'
  | 'product'
  | 'product_variant';
export type SyncStatus = 'pending' | 'synced' | 'failed';

export interface Product {
  id: string;
  nameEn: string;
  nameMr: string;
  categoryEn: string;
  categoryMr: string;
  accentColor: string;
  emoji: string;
  createdAt: string;
}

export interface ProductVariant {
  id: string;
  productId: string;
  label: string;
  price: number; // in INR
  stockQty: number; // always whole-count integer
}

export interface Customer {
  id: string;
  nameEn: string;
  nameMr: string;
  phone: string;
}

export interface CustomerNote {
  id: string;
  customerId: string;
  client_sync_id: string;
  noteText: string;
  createdAt: string;
  updatedAt: string;
  syncStatus: SyncStatus;
}

export interface PurchaseHistory {
  id: string;
  client_sync_id: string;
  supplierName: string;
  productId: string;
  variantId: string;
  productNameEn: string;
  productNameMr: string;
  variantLabel: string;
  quantity: number; // whole-count integer
  unitCost: number;
  totalCost: number;
  purchasedAt: string;
  syncStatus: SyncStatus;
}

export interface Bill {
  id: string;
  billNumber: string;
  client_sync_id: string;
  customerId: string | null;
  customerNameEn: string;
  customerNameMr: string;
  customerPhone: string;
  subtotal: number;
  discountAmount: number; // flat INR discount
  finalAmount: number;
  paidAmount: number;
  balanceAmount: number;
  status: PaymentStatus;
  createdAt: string;
  syncStatus: SyncStatus;
}

export interface BillItem {
  id: string;
  billId: string;
  productId: string;
  variantId: string;
  productNameEn: string;
  productNameMr: string;
  variantLabel: string;
  unitPrice: number;
  quantity: number; // whole-count integer
  lineTotal: number;
}

export interface PaymentHistory {
  id: string;
  billId: string;
  client_sync_id: string;
  amount: number;
  method: PaymentMethod;
  paidAt: string;
  syncStatus: SyncStatus;
}

export interface SyncQueueItem {
  id?: number;
  client_sync_id: string;
  entityType: SyncEntityType;
  entityId: string;
  payload: string;
  status: SyncStatus;
  createdAt: string;
}

class SupremeBizzDatabase extends Dexie {
  products!: Table<Product, string>;
  product_variants!: Table<ProductVariant, string>;
  customers!: Table<Customer, string>;
  customer_notes!: Table<CustomerNote, string>;
  purchase_history!: Table<PurchaseHistory, string>;
  bills!: Table<Bill, string>;
  bill_items!: Table<BillItem, string>;
  payment_history!: Table<PaymentHistory, string>;
  sync_queue!: Table<SyncQueueItem, number>;

  constructor() {
    super('supreme_bizz_db');
    this.version(1).stores({
      products: 'id, nameEn',
      product_variants: 'id, productId, label',
      customers: 'id, phone',
      purchase_history: 'id, client_sync_id, productId, purchasedAt, syncStatus',
      bills: 'id, billNumber, client_sync_id, customerId, status, createdAt, syncStatus',
      bill_items: 'id, billId, productId, variantId',
      payment_history: 'id, billId, client_sync_id, paidAt, syncStatus',
      sync_queue: '++id, client_sync_id, entityType, entityId, status, createdAt',
    });
    this.version(2)
      .stores({
        products: 'id, nameEn',
        product_variants: 'id, productId, label',
        customers: 'id, phone',
        customer_notes: 'id, customerId, client_sync_id, updatedAt, syncStatus',
        purchase_history: 'id, client_sync_id, productId, purchasedAt, syncStatus',
        bills: 'id, billNumber, client_sync_id, customerId, status, createdAt, syncStatus',
        bill_items: 'id, billId, productId, variantId',
        payment_history: 'id, billId, client_sync_id, paidAt, syncStatus',
        sync_queue: '++id, client_sync_id, entityType, entityId, status, createdAt',
      })
      .upgrade(async (tx) => {
        const noteTable = tx.table<CustomerNote, string>('customer_notes');
        const count = await noteTable.count();
        if (count === 0) {
          const now = new Date().toISOString();
          await noteTable.add({
            id: 'note-seed-1',
            customerId: 'cust-rajesh',
            client_sync_id: createUuid(),
            noteText:
              'Take 1 spoon Desi Cow Ghee every morning with warm water — refill due in 30 days.',
            createdAt: now,
            updatedAt: now,
            syncStatus: 'pending',
          });
        }
      });
  }
}

export const db = new SupremeBizzDatabase();

let onWriteHook: (() => void) | null = null;

export function registerOnWriteHook(fn: () => void): void {
  onWriteHook = fn;
}

function triggerWriteHook(): void {
  if (onWriteHook) {
    onWriteHook();
  }
}

export function createUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

let seedPromise: Promise<void> | null = null;

export async function ensureSeedData(): Promise<void> {
  if (seedPromise) return seedPromise;
  seedPromise = (async () => {
    const existingCount = await db.products.count();
    if (existingCount > 0) return;

    const now = new Date().toISOString();

    const products: Product[] = [
      {
        id: 'prod-ghee',
        nameEn: 'Desi Cow Ghee',
        nameMr: 'देशी गाईचे तूप',
        categoryEn: 'Dairy',
        categoryMr: 'दुग्धजन्य',
        accentColor: 'rgba(251, 191, 36, 0.16)',
        emoji: '🧈',
        createdAt: now,
      },
      {
        id: 'prod-oil',
        nameEn: 'Groundnut Oil',
        nameMr: 'शेंगदाणा तेल',
        categoryEn: 'Cold-Pressed',
        categoryMr: 'लाकडी घाणा',
        accentColor: 'rgba(251, 146, 60, 0.16)',
        emoji: '🫗',
        createdAt: now,
      },
      {
        id: 'prod-honey',
        nameEn: 'Organic Honey',
        nameMr: 'सेंद्रिय मध',
        categoryEn: 'Natural',
        categoryMr: 'नैसर्गिक',
        accentColor: 'rgba(250, 204, 21, 0.16)',
        emoji: '🍯',
        createdAt: now,
      },
      {
        id: 'prod-milk',
        nameEn: 'Fresh Buffalo Milk',
        nameMr: 'म्हशीचे ताजे दूध',
        categoryEn: 'Dairy',
        categoryMr: 'दुग्धजन्य',
        accentColor: 'rgba(125, 211, 252, 0.16)',
        emoji: '🥛',
        createdAt: now,
      },
    ];

    const variants: ProductVariant[] = [
      { id: 'var-ghee-1l', productId: 'prod-ghee', label: '1 L', price: 750, stockQty: 18 },
      { id: 'var-ghee-half', productId: 'prod-ghee', label: '1/2 L', price: 390, stockQty: 24 },
      { id: 'var-oil-1l', productId: 'prod-oil', label: '1 L', price: 280, stockQty: 30 },
      { id: 'var-oil-half', productId: 'prod-oil', label: '1/2 L', price: 145, stockQty: 40 },
      { id: 'var-honey-1l', productId: 'prod-honey', label: '1 L', price: 620, stockQty: 12 },
      { id: 'var-honey-half', productId: 'prod-honey', label: '1/2 L', price: 320, stockQty: 20 },
      { id: 'var-milk-1l', productId: 'prod-milk', label: '1 L', price: 80, stockQty: 50 },
      { id: 'var-milk-half', productId: 'prod-milk', label: '1/2 L', price: 42, stockQty: 60 },
    ];

    const customers: Customer[] = [
      {
        id: 'cust-rajesh',
        nameEn: 'Rajesh Patil',
        nameMr: 'राजेश पाटील',
        phone: '9823011223',
      },
      {
        id: 'cust-sneha',
        nameEn: 'Sneha Kulkarni',
        nameMr: 'स्नेहा कुलकर्णी',
        phone: '9765433445',
      },
    ];

    const initialPurchases: PurchaseHistory[] = [
      {
        id: 'pur-seed-1',
        client_sync_id: createUuid(),
        supplierName: 'Sahyadri Dairy Farm',
        productId: 'prod-ghee',
        variantId: 'var-ghee-1l',
        productNameEn: 'Desi Cow Ghee',
        productNameMr: 'देशी गाईचे तूप',
        variantLabel: '1 L',
        quantity: 10,
        unitCost: 620,
        totalCost: 6200,
        purchasedAt: new Date(Date.now() - 86400000).toISOString(),
        syncStatus: 'pending',
      },
      {
        id: 'pur-seed-2',
        client_sync_id: createUuid(),
        supplierName: 'Kisan Oil Mill',
        productId: 'prod-oil',
        variantId: 'var-oil-1l',
        productNameEn: 'Groundnut Oil',
        productNameMr: 'शेंगदाणा तेल',
        variantLabel: '1 L',
        quantity: 15,
        unitCost: 230,
        totalCost: 3450,
        purchasedAt: new Date(Date.now() - 43200000).toISOString(),
        syncStatus: 'pending',
      },
    ];

    const initialNotes: CustomerNote[] = [
      {
        id: 'note-seed-1',
        customerId: 'cust-rajesh',
        client_sync_id: createUuid(),
        noteText: 'Take 1 spoon Desi Cow Ghee every morning with warm water — refill due in 30 days.',
        createdAt: new Date(Date.now() - 3600000).toISOString(),
        updatedAt: new Date(Date.now() - 3600000).toISOString(),
        syncStatus: 'pending',
      },
    ];

    await db.transaction(
      'rw',
      [db.products, db.product_variants, db.customers, db.purchase_history, db.customer_notes],
      async () => {
        await db.products.bulkAdd(products);
        await db.product_variants.bulkAdd(variants);
        await db.customers.bulkAdd(customers);
        await db.purchase_history.bulkAdd(initialPurchases);
        await db.customer_notes.bulkAdd(initialNotes);
      }
    );
  })();
  return seedPromise;
}

export async function createCustomerOffline(name: string, phone = ''): Promise<Customer> {
  const cleanName = name.trim();
  const cleanPhone = phone.trim();
  const id = createUuid();
  const clientSyncId = createUuid();
  const now = new Date().toISOString();

  const customer: Customer = {
    id,
    nameEn: cleanName,
    nameMr: cleanName,
    phone: cleanPhone,
  };

  await db.transaction('rw', [db.customers, db.sync_queue], async () => {
    await db.customers.add(customer);
    await db.sync_queue.add({
      client_sync_id: clientSyncId,
      entityType: 'customer',
      entityId: id,
      payload: JSON.stringify(customer),
      status: 'pending',
      createdAt: now,
    });
  });

  triggerWriteHook();
  return customer;
}

export async function addCustomerNoteOffline(
  customerId: string,
  noteText: string
): Promise<CustomerNote> {
  const id = createUuid();
  const clientSyncId = createUuid();
  const now = new Date().toISOString();

  const note: CustomerNote = {
    id,
    customerId,
    client_sync_id: clientSyncId,
    noteText: noteText.trim(),
    createdAt: now,
    updatedAt: now,
    syncStatus: 'pending',
  };

  await db.transaction('rw', [db.customer_notes, db.sync_queue], async () => {
    await db.customer_notes.add(note);
    await db.sync_queue.add({
      client_sync_id: clientSyncId,
      entityType: 'customer_note',
      entityId: id,
      payload: JSON.stringify(note),
      status: 'pending',
      createdAt: now,
    });
  });

  triggerWriteHook();
  return note;
}

export async function updateCustomerNoteOffline(
  noteId: string,
  noteText: string
): Promise<void> {
  const now = new Date().toISOString();
  const clientSyncId = createUuid();
  const cleanText = noteText.trim();

  await db.transaction('rw', [db.customer_notes, db.sync_queue], async () => {
    const existing = await db.customer_notes.get(noteId);
    if (!existing) return;

    await db.customer_notes.update(noteId, {
      noteText: cleanText,
      updatedAt: now,
      syncStatus: 'pending',
    });

    await db.sync_queue.add({
      client_sync_id: clientSyncId,
      entityType: 'customer_note',
      entityId: noteId,
      payload: JSON.stringify({ ...existing, noteText: cleanText, updatedAt: now }),
      status: 'pending',
      createdAt: now,
    });
  });
  triggerWriteHook();
}

export interface CreateBillInput {
  customer: Customer | null;
  discountAmount: number;
  items: Array<{
    product: Product;
    variant: ProductVariant;
    quantity: number;
  }>;
}

export async function createBillOffline(input: CreateBillInput): Promise<Bill> {
  const billId = createUuid();
  const clientSyncId = createUuid();
  const now = new Date().toISOString();

  const subtotal = input.items.reduce(
    (sum, item) => sum + item.variant.price * Math.trunc(item.quantity),
    0
  );
  const safeDiscount = Math.max(0, Math.min(subtotal, Math.round(input.discountAmount)));
  const finalAmount = Math.max(0, subtotal - safeDiscount);

  const count = await db.bills.count();
  const billNumber = `SB-${String(count + 101).padStart(4, '0')}`;

  const bill: Bill = {
    id: billId,
    billNumber,
    client_sync_id: clientSyncId,
    customerId: input.customer?.id ?? null,
    customerNameEn: input.customer?.nameEn ?? 'Walk-in Customer',
    customerNameMr: input.customer?.nameMr ?? 'रोख ग्राहक',
    customerPhone: input.customer?.phone ?? '',
    subtotal,
    discountAmount: safeDiscount,
    finalAmount,
    paidAmount: 0,
    balanceAmount: finalAmount,
    status: finalAmount === 0 ? 'paid' : 'unpaid',
    createdAt: now,
    syncStatus: 'pending',
  };

  const billItems: BillItem[] = input.items.map((item) => {
    const qty = Math.max(1, Math.trunc(item.quantity));
    return {
      id: createUuid(),
      billId,
      productId: item.product.id,
      variantId: item.variant.id,
      productNameEn: item.product.nameEn,
      productNameMr: item.product.nameMr,
      variantLabel: item.variant.label,
      unitPrice: item.variant.price,
      quantity: qty,
      lineTotal: item.variant.price * qty,
    };
  });

  await db.transaction(
    'rw',
    [db.bills, db.bill_items, db.product_variants, db.sync_queue],
    async () => {
      await db.bills.add(bill);
      await db.bill_items.bulkAdd(billItems);

      for (const item of billItems) {
        const variant = await db.product_variants.get(item.variantId);
        if (variant) {
          await db.product_variants.update(item.variantId, {
            stockQty: Math.max(0, variant.stockQty - item.quantity),
          });
        }
      }

      await db.sync_queue.add({
        client_sync_id: clientSyncId,
        entityType: 'bill',
        entityId: billId,
        payload: JSON.stringify({ bill, billItems }),
        status: 'pending',
        createdAt: now,
      });
    }
  );

  triggerWriteHook();
  return bill;
}

export async function recordBillPaymentOffline(
  billId: string,
  amountReceived: number,
  method: PaymentMethod = 'upi'
): Promise<Bill | undefined> {
  const now = new Date().toISOString();
  const paymentSyncId = createUuid();

  const updated = await db.transaction(
    'rw',
    [db.bills, db.payment_history, db.sync_queue],
    async () => {
      const bill = await db.bills.get(billId);
      if (!bill) return undefined;

      const cleanAmount = Math.max(0, Math.min(bill.balanceAmount, Math.round(amountReceived)));
      if (cleanAmount <= 0) return bill;

      const newPaidAmount = bill.paidAmount + cleanAmount;
      const newBalanceAmount = Math.max(0, bill.finalAmount - newPaidAmount);
      const newStatus: PaymentStatus =
        newBalanceAmount === 0 ? 'paid' : newPaidAmount > 0 ? 'partial' : 'unpaid';

      const payment: PaymentHistory = {
        id: createUuid(),
        billId,
        client_sync_id: paymentSyncId,
        amount: cleanAmount,
        method,
        paidAt: now,
        syncStatus: 'pending',
      };

      await db.payment_history.add(payment);
      await db.bills.update(billId, {
        paidAmount: newPaidAmount,
        balanceAmount: newBalanceAmount,
        status: newStatus,
      });

      await db.sync_queue.add({
        client_sync_id: paymentSyncId,
        entityType: 'payment',
        entityId: payment.id,
        payload: JSON.stringify(payment),
        status: 'pending',
        createdAt: now,
      });

      return {
        ...bill,
        paidAmount: newPaidAmount,
        balanceAmount: newBalanceAmount,
        status: newStatus,
      };
    }
  );
  triggerWriteHook();
  return updated;
}

export interface LogPurchaseInput {
  supplierName: string;
  product: Product;
  variant: ProductVariant;
  quantity: number;
  unitCost: number;
}

export async function logPurchaseOffline(input: LogPurchaseInput): Promise<PurchaseHistory> {
  const id = createUuid();
  const clientSyncId = createUuid();
  const now = new Date().toISOString();
  const qty = Math.max(1, Math.trunc(input.quantity));
  const unitCost = Math.max(0, Math.round(input.unitCost));

  const purchase: PurchaseHistory = {
    id,
    client_sync_id: clientSyncId,
    supplierName: input.supplierName.trim() || 'Local Supplier',
    productId: input.product.id,
    variantId: input.variant.id,
    productNameEn: input.product.nameEn,
    productNameMr: input.product.nameMr,
    variantLabel: input.variant.label,
    quantity: qty,
    unitCost,
    totalCost: qty * unitCost,
    purchasedAt: now,
    syncStatus: 'pending',
  };

  await db.transaction(
    'rw',
    [db.purchase_history, db.product_variants, db.sync_queue],
    async () => {
      await db.purchase_history.add(purchase);
      await db.product_variants.update(input.variant.id, {
        stockQty: input.variant.stockQty + qty,
      });
      await db.sync_queue.add({
        client_sync_id: clientSyncId,
        entityType: 'purchase',
        entityId: id,
        payload: JSON.stringify(purchase),
        status: 'pending',
        createdAt: now,
      });
    }
  );

  triggerWriteHook();
  return purchase;
}

export interface SaveProductInput {
  id?: string;
  nameEn: string;
  nameMr: string;
  categoryEn: string;
  categoryMr: string;
  emoji: string;
  accentColor: string;
  variants: Array<{
    id?: string;
    label: string;
    price: number;
    stockQty: number;
  }>;
}

export async function saveProductWithVariantsOffline(input: SaveProductInput): Promise<Product> {
  const now = new Date().toISOString();
  const productId = input.id || createUuid();
  const existing = input.id ? await db.products.get(input.id) : undefined;

  const product: Product = {
    id: productId,
    nameEn: input.nameEn.trim(),
    nameMr: input.nameMr.trim() || input.nameEn.trim(),
    categoryEn: input.categoryEn.trim() || 'General',
    categoryMr: input.categoryMr.trim() || input.categoryEn.trim() || 'सामान्य',
    emoji: input.emoji.trim() || '🌿',
    accentColor: input.accentColor || 'rgba(167, 199, 150, 0.18)',
    createdAt: existing?.createdAt ?? now,
  };

  await db.transaction('rw', [db.products, db.product_variants, db.sync_queue], async () => {
    await db.products.put(product);
    await db.sync_queue.add({
      client_sync_id: createUuid(),
      entityType: 'product',
      entityId: productId,
      payload: JSON.stringify(product),
      status: 'pending',
      createdAt: now,
    });

    for (const v of input.variants) {
      const label = v.label.trim();
      if (!label) continue;
      const variantId = v.id || createUuid();
      const variant: ProductVariant = {
        id: variantId,
        productId,
        label,
        price: Math.max(0, Math.round(v.price)),
        stockQty: Math.max(0, Math.trunc(v.stockQty)),
      };
      await db.product_variants.put(variant);
      await db.sync_queue.add({
        client_sync_id: createUuid(),
        entityType: 'product_variant',
        entityId: variantId,
        payload: JSON.stringify(variant),
        status: 'pending',
        createdAt: now,
      });
    }
  });

  triggerWriteHook();
  return product;
}
