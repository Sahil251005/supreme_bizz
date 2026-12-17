import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Check, Edit3, Minus, Plus, Receipt, Search, Trash2, User, UserPlus, X } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import {
  createBillOffline,
  createCustomerOffline,
  db,
  type Bill,
  type Customer,
  type Product,
  type ProductVariant,
} from '../../lib/db';
import { UpiQrModal } from '../../components/UpiQrModal';
import { ProductEditorModal } from '../../components/ProductEditorModal';

interface DraftBillItem {
  product: Product;
  variant: ProductVariant;
  quantity: number; // whole-count integer
}

export function NewBillPage() {
  const { language, t } = useLanguage();

  const products = useLiveQuery(() => db.products.toArray(), []) ?? [];
  const variants = useLiveQuery(() => db.product_variants.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [qtyInput, setQtyInput] = useState<number>(1);

  const [inlineItemQuery, setInlineItemQuery] = useState<string>('');
  const [billItems, setBillItems] = useState<DraftBillItem[]>([]);

  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [customerQuery, setCustomerQuery] = useState<string>('');
  const [isCustomerDropdownOpen, setIsCustomerDropdownOpen] = useState<boolean>(false);
  const [newCustomerPhone, setNewCustomerPhone] = useState<string>('');

  const [discountInput, setDiscountInput] = useState<string>('');
  const [formError, setFormError] = useState<string>('');
  const [activeBillForQr, setActiveBillForQr] = useState<Bill | null>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null | undefined>(undefined);

  const variantsByProduct = useMemo(() => {
    const map = new Map<string, ProductVariant[]>();
    for (const v of variants) {
      const list = map.get(v.productId) ?? [];
      list.push(v);
      map.set(v.productId, list);
    }
    return map;
  }, [variants]);

  const inlineSearchMatches = useMemo(() => {
    const q = inlineItemQuery.trim().toLowerCase();
    if (!q) return [];
    const results: Array<{ product: Product; variant: ProductVariant }> = [];
    for (const product of products) {
      const prodVariants = variantsByProduct.get(product.id) ?? [];
      for (const variant of prodVariants) {
        const match =
          product.nameEn.toLowerCase().includes(q) ||
          product.nameMr.toLowerCase().includes(q) ||
          variant.label.toLowerCase().includes(q);
        if (match) {
          results.push({ product, variant });
        }
      }
    }
    return results.slice(0, 6);
  }, [inlineItemQuery, products, variantsByProduct]);

  const filteredCustomers = useMemo(() => {
    const q = customerQuery.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.nameEn.toLowerCase().includes(q) ||
        c.nameMr.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q)
    );
  }, [customers, customerQuery]);

  const hasExactCustomerMatch = useMemo(() => {
    const q = customerQuery.trim().toLowerCase();
    if (!q) return true;
    return customers.some(
      (c) => c.nameEn.toLowerCase() === q || c.nameMr.toLowerCase() === q
    );
  }, [customers, customerQuery]);

  const subtotal = useMemo(
    () => billItems.reduce((sum, item) => sum + item.variant.price * item.quantity, 0),
    [billItems]
  );

  const parsedDiscount = Math.max(0, Math.round(Number(discountInput) || 0));
  const finalAmount = Math.max(0, subtotal - parsedDiscount);

  const openProductPicker = (product: Product) => {
    const prodVariants = variantsByProduct.get(product.id) ?? [];
    setSelectedProduct(product);
    setSelectedVariantId(prodVariants[0]?.id ?? '');
    setQtyInput(1);
    setFormError('');
  };

  const addItemToDraft = (product: Product, variant: ProductVariant, qty: number) => {
    const wholeQty = Math.max(1, Math.trunc(qty));
    setBillItems((prev) => {
      const idx = prev.findIndex((item) => item.variant.id === variant.id);
      if (idx >= 0) {
        return prev.map((item, i) =>
          i === idx ? { ...item, quantity: item.quantity + wholeQty } : item
        );
      }
      return [...prev, { product, variant, quantity: wholeQty }];
    });
    setFormError('');
  };

  const handleAddVariantToBill = () => {
    if (!selectedProduct) return;
    const prodVariants = variantsByProduct.get(selectedProduct.id) ?? [];
    const variant = prodVariants.find((v) => v.id === selectedVariantId);
    if (!variant) return;
    addItemToDraft(selectedProduct, variant, qtyInput);
    setSelectedProduct(null);
  };

  const updateDraftQty = (variantId: string, delta: number) => {
    setBillItems((prev) =>
      prev
        .map((item) =>
          item.variant.id === variantId
            ? { ...item, quantity: Math.max(0, item.quantity + delta) }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const removeDraftItem = (variantId: string) => {
    setBillItems((prev) => prev.filter((item) => item.variant.id !== variantId));
  };

  const handleCreateAndSelectCustomer = async () => {
    const trimmed = customerQuery.trim();
    if (!trimmed) return;
    const created = await createCustomerOffline(trimmed, newCustomerPhone);
    setSelectedCustomer(created);
    setCustomerQuery(language === 'mr' ? created.nameMr : created.nameEn);
    setNewCustomerPhone('');
    setIsCustomerDropdownOpen(false);
  };

  const handleGenerateBill = async () => {
    if (billItems.length === 0) {
      setFormError(t.addAtLeastOneItem);
      return;
    }
    if (parsedDiscount > subtotal) {
      setFormError(t.discountExceedsSubtotal);
      return;
    }
    setFormError('');

    const createdBill = await createBillOffline({
      customer: selectedCustomer,
      discountAmount: parsedDiscount,
      items: billItems,
    });

    setBillItems([]);
    setDiscountInput('');
    setSelectedCustomer(null);
    setCustomerQuery('');
    setInlineItemQuery('');
    setActiveBillForQr(createdBill);
  };

  return (
    <div className="space-y-3 pb-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-[#F2F5F0]">{t.newBillTitle}</h2>
          <p className="text-[11px] text-[#9EB0A2]">{t.selectProductHint}</p>
        </div>
        <button
          type="button"
          onClick={() => setEditingProduct(null)}
          className="flex min-h-[36px] shrink-0 items-center rounded-full border border-white/15 bg-white/[0.06] px-3 text-[11px] font-bold text-[#A7C796]"
        >
          {t.addProduct}
        </button>
      </div>

      {/* Compact 3-Column Product Grid */}
      <div className="grid grid-cols-3 gap-2">
        {products.map((product) => {
          const prodVariants = variantsByProduct.get(product.id) ?? [];
          const minPrice = prodVariants.reduce(
            (min, v) => Math.min(min, v.price),
            prodVariants[0]?.price ?? 0
          );
          const totalStock = prodVariants.reduce((sum, v) => sum + v.stockQty, 0);
          const name = language === 'mr' ? product.nameMr : product.nameEn;

          return (
            <button
              key={product.id}
              type="button"
              onClick={() => openProductPicker(product)}
              className="glass-card flex min-h-[104px] flex-col justify-between rounded-2xl p-2 text-left transition hover:border-[#A7C796]/40 active:scale-[0.97]"
            >
              <div className="flex items-start justify-between gap-1">
                <div
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-lg"
                  style={{ backgroundColor: product.accentColor }}
                >
                  {product.emoji}
                </div>
                <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#9EB0A2]">
                  {t.stockShort}: {totalStock}
                </span>
              </div>
              <div className="mt-1.5">
                <div className="line-clamp-2 text-[11px] font-semibold leading-tight text-[#F2F5F0]">
                  {name}
                </div>
                <div className="mt-0.5 text-[11px] font-bold text-[#A7C796]">₹{minPrice}+</div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Bill Items Card + Inline Search */}
      <section className="glass-card space-y-2.5 rounded-2xl p-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#9EB0A2]">
            {t.billItemsTitle}
          </h3>
          <span className="rounded-full bg-[#A7C796]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#A7C796]">
            {billItems.reduce((sum, i) => sum + i.quantity, 0)} {t.pcs}
          </span>
        </div>

        {/* Inline Glassmorphic Item Search */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9EB0A2]" />
          <input
            type="text"
            value={inlineItemQuery}
            onChange={(e) => setInlineItemQuery(e.target.value)}
            placeholder={t.inlineSearchPlaceholder}
            className="min-h-[40px] w-full rounded-xl border border-white/10 bg-[#0F1F18]/70 pl-8 pr-8 text-xs text-[#F2F5F0] placeholder-[#9EB0A2]/70 focus:border-[#A7C796]/60 focus:outline-none"
          />
          {inlineItemQuery && (
            <button
              type="button"
              onClick={() => setInlineItemQuery('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#9EB0A2]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {inlineSearchMatches.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {inlineSearchMatches.map(({ product, variant }) => (
              <button
                key={variant.id}
                type="button"
                onClick={() => {
                  addItemToDraft(product, variant, 1);
                  setInlineItemQuery('');
                }}
                className="flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#A7C796]/30 bg-[#A7C796]/15 px-2.5 text-[11px] font-semibold text-[#F2F5F0] active:scale-95"
              >
                <span>{product.emoji}</span>
                <span>
                  {language === 'mr' ? product.nameMr : product.nameEn} ({variant.label})
                </span>
                <span className="font-bold text-[#A7C796]">+₹{variant.price}</span>
              </button>
            ))}
          </div>
        )}

        {/* Cart Rows */}
        {billItems.length === 0 ? (
          <p className="rounded-xl bg-[#0F1F18]/50 px-3 py-3 text-center text-xs text-[#9EB0A2]">
            {t.emptyBillHint}
          </p>
        ) : (
          <div className="divide-y divide-white/10">
            {billItems.map((item) => {
              const pName = language === 'mr' ? item.product.nameMr : item.product.nameEn;
              return (
                <div
                  key={item.variant.id}
                  className="flex items-center justify-between gap-2 py-2"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2">
                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-base"
                      style={{ backgroundColor: item.product.accentColor }}
                    >
                      {item.product.emoji}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-bold text-[#F2F5F0]">
                        {pName} <span className="text-[#9EB0A2]">({item.variant.label})</span>
                      </div>
                      <div className="text-[11px] text-[#9EB0A2]">
                        ₹{item.variant.price} × {item.quantity} ={' '}
                        <span className="font-bold text-[#A7C796]">
                          ₹{item.variant.price * item.quantity}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => updateDraftQty(item.variant.id, -1)}
                      aria-label="Decrease quantity"
                      className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-[#F2F5F0]"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-5 text-center text-xs font-bold text-[#F2F5F0]">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateDraftQty(item.variant.id, 1)}
                      aria-label="Increase quantity"
                      className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-[#F2F5F0]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeDraftItem(item.variant.id)}
                      aria-label={t.removeItem}
                      className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full text-rose-300 hover:bg-rose-500/15"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Customer Combobox + Flat Discount + Checkout */}
      <section className="glass-card space-y-3 rounded-2xl p-3.5">
        {/* Searchable Customer Combobox */}
        <div className="relative">
          <label className="mb-1 flex items-center justify-between text-[11px] font-semibold text-[#9EB0A2]">
            <span className="flex items-center gap-1.5">
              <User className="h-3.5 w-3.5 text-[#A7C796]" />
              {t.selectCustomer}
            </span>
            <span className="font-bold text-[#F2F5F0]">
              {selectedCustomer
                ? language === 'mr'
                  ? selectedCustomer.nameMr
                  : selectedCustomer.nameEn
                : t.walkInCustomer}
            </span>
          </label>

          <div className="relative">
            <input
              type="text"
              value={customerQuery}
              onFocus={() => setIsCustomerDropdownOpen(true)}
              onChange={(e) => {
                setCustomerQuery(e.target.value);
                setIsCustomerDropdownOpen(true);
              }}
              placeholder={t.customerSearchPlaceholder}
              className="min-h-[44px] w-full rounded-xl border border-white/10 bg-[#0F1F18]/80 px-3 pr-9 text-xs font-medium text-[#F2F5F0] placeholder-[#9EB0A2]/70 focus:border-[#A7C796]/60 focus:outline-none"
            />
            {(customerQuery || selectedCustomer) && (
              <button
                type="button"
                onClick={() => {
                  setCustomerQuery('');
                  setSelectedCustomer(null);
                  setIsCustomerDropdownOpen(false);
                }}
                aria-label="Clear customer"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-[#9EB0A2]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {isCustomerDropdownOpen && (
            <div className="mt-1.5 max-h-52 overflow-y-auto rounded-xl border border-white/15 bg-[#13261E] p-1.5 shadow-xl">
              <button
                type="button"
                onClick={() => {
                  setSelectedCustomer(null);
                  setCustomerQuery('');
                  setIsCustomerDropdownOpen(false);
                }}
                className="flex min-h-[40px] w-full items-center justify-between rounded-lg px-2.5 text-left text-xs font-semibold text-[#F2F5F0] hover:bg-white/10"
              >
                <span>{t.walkInCustomer}</span>
                {selectedCustomer === null && <Check className="h-3.5 w-3.5 text-[#A7C796]" />}
              </button>

              {filteredCustomers.map((c) => {
                const name = language === 'mr' ? c.nameMr : c.nameEn;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setSelectedCustomer(c);
                      setCustomerQuery(name);
                      setIsCustomerDropdownOpen(false);
                    }}
                    className="flex min-h-[40px] w-full items-center justify-between rounded-lg px-2.5 text-left text-xs text-[#F2F5F0] hover:bg-white/10"
                  >
                    <span className="font-semibold">{name}</span>
                    <span className="text-[11px] text-[#9EB0A2]">{c.phone}</span>
                  </button>
                );
              })}

              {customerQuery.trim() !== '' && !hasExactCustomerMatch && (
                <div className="mt-1 space-y-1.5 border-t border-white/10 p-2">
                  <input
                    type="tel"
                    inputMode="tel"
                    value={newCustomerPhone}
                    onChange={(e) => setNewCustomerPhone(e.target.value)}
                    placeholder={t.optionalPhonePlaceholder}
                    className="min-h-[38px] w-full rounded-lg border border-white/15 bg-[#0F1F18] px-2.5 text-xs text-[#F2F5F0] placeholder-[#9EB0A2]/70 focus:border-[#A7C796] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleCreateAndSelectCustomer}
                    className="flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-lg bg-[#A7C796] px-3 text-xs font-bold text-[#0F1F18]"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    + {t.addNewCustomerPrefix} "{customerQuery.trim()}"
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Promo-style Flat Discount Row */}
        <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0F1F18]/70 px-3 py-1.5">
          <label className="text-xs font-semibold text-[#9EB0A2]">{t.flatDiscountLabel}</label>
          <div className="flex items-center gap-1">
            <span className="text-xs font-bold text-[#A7C796]">₹</span>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              value={discountInput}
              onChange={(e) => {
                setDiscountInput(e.target.value);
                setFormError('');
              }}
              placeholder={t.flatDiscountPlaceholder}
              className="min-h-[36px] w-20 bg-transparent text-right text-sm font-bold text-[#F2F5F0] placeholder-[#9EB0A2]/50 focus:outline-none"
            />
          </div>
        </div>

        {/* Totals */}
        <div className="space-y-1 border-t border-white/10 pt-2.5 text-xs">
          <div className="flex justify-between text-[#9EB0A2]">
            <span>{t.subtotal}</span>
            <span className="font-semibold text-[#F2F5F0]">₹{subtotal}</span>
          </div>
          {parsedDiscount > 0 && (
            <div className="flex justify-between text-[#A7C796]">
              <span>{t.discount}</span>
              <span className="font-semibold">- ₹{parsedDiscount}</span>
            </div>
          )}
          <div className="flex justify-between pt-0.5 text-sm font-extrabold text-[#F2F5F0]">
            <span>{t.finalAmount}</span>
            <span className="text-base text-[#A7C796]">₹{finalAmount}</span>
          </div>
        </div>

        {formError && <p className="text-xs font-medium text-rose-300">{formError}</p>}

        <button
          type="button"
          onClick={handleGenerateBill}
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#A7C796] px-4 text-sm font-bold text-[#0F1F18] shadow-md active:scale-[0.99]"
        >
          <Receipt className="h-4 w-4" />
          {t.generateBill} • ₹{finalAmount}
        </button>
      </section>

      {/* Variant & Whole-Count Quantity Picker Bottom Sheet */}
      {selectedProduct && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="safe-bottom w-full max-w-md rounded-t-3xl border border-white/15 bg-[#13261E] p-5 text-[#F2F5F0] shadow-2xl sm:rounded-3xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-3">
                <div
                  className="flex h-11 w-11 items-center justify-center rounded-xl text-2xl"
                  style={{ backgroundColor: selectedProduct.accentColor }}
                >
                  {selectedProduct.emoji}
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#F2F5F0]">
                    {language === 'mr' ? selectedProduct.nameMr : selectedProduct.nameEn}
                  </h3>
                  <p className="text-xs text-[#9EB0A2]">{t.chooseVariant}</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const p = selectedProduct;
                    setSelectedProduct(null);
                    setEditingProduct(p);
                  }}
                  aria-label={t.editProduct}
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-white/10 text-[#A7C796]"
                >
                  <Edit3 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedProduct(null)}
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-white/10 text-[#F2F5F0]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              {(variantsByProduct.get(selectedProduct.id) ?? []).map((v) => {
                const isSelected = v.id === selectedVariantId;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedVariantId(v.id)}
                    className={`min-h-[56px] rounded-2xl border p-3 text-left transition ${
                      isSelected
                        ? 'border-[#A7C796] bg-[#A7C796]/15'
                        : 'border-white/10 bg-white/[0.04]'
                    }`}
                  >
                    <div className="text-sm font-bold text-[#F2F5F0]">{v.label}</div>
                    <div className="text-xs font-semibold text-[#A7C796]">
                      ₹{v.price} • {t.stockShort}: {v.stockQty}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-4">
              <label className="block text-xs font-semibold text-[#F2F5F0]">
                {t.quantityLabel}
              </label>
              <p className="text-[11px] text-[#9EB0A2]">{t.wholeCountHint}</p>
              <div className="mt-2 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setQtyInput((q) => Math.max(1, q - 1))}
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-[#F2F5F0]"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  step={1}
                  value={qtyInput}
                  onChange={(e) => {
                    const parsed = parseInt(e.target.value, 10);
                    setQtyInput(Number.isNaN(parsed) ? 1 : Math.max(1, parsed));
                  }}
                  className="min-h-[44px] w-full rounded-xl border border-white/15 bg-[#0F1F18] text-center text-lg font-bold text-[#F2F5F0] focus:border-[#A7C796] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setQtyInput((q) => q + 1)}
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-[#F2F5F0]"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={handleAddVariantToBill}
              className="mt-5 min-h-[48px] w-full rounded-full bg-[#A7C796] px-4 text-sm font-bold text-[#0F1F18] shadow-sm active:scale-[0.99]"
            >
              {t.addToBill}
            </button>
          </div>
        </div>
      )}

      {/* Immediate UPI QR Modal after Generate Bill */}
      {activeBillForQr && (
        <UpiQrModal
          bill={activeBillForQr}
          role="owner"
          onClose={() => setActiveBillForQr(null)}
          onBillUpdated={(updated) => setActiveBillForQr(updated)}
        />
      )}

      {/* Product & Variant Editor Modal */}
      {editingProduct !== undefined && (
        <ProductEditorModal
          product={editingProduct}
          existingVariants={
            editingProduct ? variantsByProduct.get(editingProduct.id) ?? [] : []
          }
          onClose={() => setEditingProduct(undefined)}
        />
      )}
    </div>
  );
}
