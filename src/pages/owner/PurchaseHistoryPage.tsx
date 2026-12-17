import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { PackagePlus, Truck } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { db, logPurchaseOffline } from '../../lib/db';

export function PurchaseHistoryPage() {
  const { language, t } = useLanguage();

  const products = useLiveQuery(() => db.products.toArray(), []) ?? [];
  const variants = useLiveQuery(() => db.product_variants.toArray(), []) ?? [];
  const purchases =
    useLiveQuery(() => db.purchase_history.orderBy('purchasedAt').reverse().toArray(), []) ?? [];

  const [showForm, setShowForm] = useState(false);
  const [supplierName, setSupplierName] = useState('');
  const [productId, setProductId] = useState('');
  const [variantId, setVariantId] = useState('');
  const [quantity, setQuantity] = useState('10');
  const [unitCost, setUnitCost] = useState('250');

  const activeProductId = productId || products[0]?.id || '';
  const productVariants = useMemo(
    () => variants.filter((v) => v.productId === activeProductId),
    [variants, activeProductId]
  );
  const activeVariantId =
    productVariants.some((v) => v.id === variantId) ? variantId : productVariants[0]?.id || '';

  const parsedQty = Math.max(1, Math.trunc(Number(quantity) || 1));
  const parsedCost = Math.max(0, Math.round(Number(unitCost) || 0));

  const handleSavePurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    const product = products.find((p) => p.id === activeProductId);
    const variant = variants.find((v) => v.id === activeVariantId);
    if (!product || !variant) return;

    await logPurchaseOffline({
      supplierName,
      product,
      variant,
      quantity: parsedQty,
      unitCost: parsedCost,
    });

    setSupplierName('');
    setQuantity('10');
    setShowForm(false);
  };

  return (
    <div className="space-y-3 pb-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-[#F2F5F0]">{t.purchaseHistoryTitle}</h2>
        <button
          type="button"
          onClick={() => setShowForm((s) => !s)}
          className="flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#A7C796] px-3.5 text-xs font-bold text-[#0F1F18] shadow-sm"
        >
          <PackagePlus className="h-4 w-4" />
          {t.addPurchase}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSavePurchase}
          className="glass-card space-y-3 rounded-2xl border border-[#A7C796]/30 p-3.5"
        >
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#9EB0A2]">
              {t.supplierName}
            </label>
            <input
              type="text"
              required
              value={supplierName}
              onChange={(e) => setSupplierName(e.target.value)}
              placeholder={t.supplierPlaceholder}
              className="min-h-[44px] w-full rounded-xl border border-white/15 bg-[#0F1F18]/80 px-3 text-sm text-[#F2F5F0] placeholder-[#9EB0A2]/60 focus:border-[#A7C796] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#9EB0A2]">
                {t.productLabel}
              </label>
              <select
                value={activeProductId}
                onChange={(e) => {
                  setProductId(e.target.value);
                  setVariantId('');
                }}
                className="min-h-[44px] w-full rounded-xl border border-white/15 bg-[#0F1F18]/80 px-2.5 text-sm text-[#F2F5F0]"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {language === 'mr' ? p.nameMr : p.nameEn}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#9EB0A2]">
                {t.variantLabel}
              </label>
              <select
                value={activeVariantId}
                onChange={(e) => setVariantId(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-white/15 bg-[#0F1F18]/80 px-2.5 text-sm text-[#F2F5F0]"
              >
                {productVariants.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#9EB0A2]">
                {t.quantityPurchased}
              </label>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                step={1}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-white/15 bg-[#0F1F18]/80 px-3 text-sm font-semibold text-[#F2F5F0]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#9EB0A2]">
                {t.unitCostLabel}
              </label>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                step={1}
                value={unitCost}
                onChange={(e) => setUnitCost(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-white/15 bg-[#0F1F18]/80 px-3 text-sm font-semibold text-[#F2F5F0]"
              />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl bg-[#0F1F18]/70 px-3 py-2 text-xs font-semibold text-[#9EB0A2]">
            <span>{t.totalCostLabel}</span>
            <span className="text-sm font-extrabold text-[#A7C796]">₹{parsedQty * parsedCost}</span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="min-h-[44px] rounded-full border border-white/15 bg-white/[0.06] text-xs font-bold text-[#F2F5F0]"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              className="min-h-[44px] rounded-full bg-[#A7C796] text-xs font-bold text-[#0F1F18]"
            >
              {t.savePurchase}
            </button>
          </div>
        </form>
      )}

      {purchases.length === 0 ? (
        <div className="glass-card rounded-2xl p-6 text-center text-xs text-[#9EB0A2]">
          {t.noPurchasesYet}
        </div>
      ) : (
        <div className="space-y-2">
          {purchases.map((p) => (
            <div key={p.id} className="glass-card rounded-2xl p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#A7C796]/15 text-[#A7C796]">
                    <Truck className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[#F2F5F0]">
                      {language === 'mr' ? p.productNameMr : p.productNameEn} ({p.variantLabel})
                    </div>
                    <div className="text-[11px] font-medium text-[#9EB0A2]">{p.supplierName}</div>
                    <div className="text-[10px] text-[#9EB0A2]/80">
                      {new Date(p.purchasedAt).toLocaleDateString()} • +{p.quantity} {t.pcs} @ ₹
                      {p.unitCost}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-extrabold text-[#A7C796]">₹{p.totalCost}</div>
                  <div className="text-[10px] font-medium text-[#9EB0A2]">
                    {p.syncStatus === 'synced' ? t.synced : t.pendingSync}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
