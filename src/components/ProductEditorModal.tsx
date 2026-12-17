import { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import {
  saveProductWithVariantsOffline,
  type Product,
  type ProductVariant,
} from '../lib/db';

interface ProductEditorModalProps {
  product?: Product | null;
  existingVariants?: ProductVariant[];
  onClose: () => void;
}

interface EditableVariant {
  id?: string;
  label: string;
  price: string;
  stockQty: string;
}

export function ProductEditorModal({
  product,
  existingVariants = [],
  onClose,
}: ProductEditorModalProps) {
  const { t } = useLanguage();

  const [nameEn, setNameEn] = useState(product?.nameEn ?? '');
  const [nameMr, setNameMr] = useState(product?.nameMr ?? '');
  const [emoji, setEmoji] = useState(product?.emoji ?? '🌿');
  const [variants, setVariants] = useState<EditableVariant[]>(
    existingVariants.length > 0
      ? existingVariants.map((v) => ({
          id: v.id,
          label: v.label,
          price: String(v.price),
          stockQty: String(v.stockQty),
        }))
      : [
          { label: '1 L', price: '100', stockQty: '10' },
          { label: '1/2 L', price: '55', stockQty: '10' },
        ]
  );

  const handleAddVariantRow = () => {
    setVariants((prev) => [...prev, { label: '', price: '0', stockQty: '0' }]);
  };

  const handleUpdateRow = (index: number, field: keyof EditableVariant, value: string) => {
    setVariants((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row))
    );
  };

  const handleRemoveRow = (index: number) => {
    setVariants((prev) => (prev.length > 1 ? prev.filter((_, idx) => idx !== index) : prev));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameEn.trim()) return;

    await saveProductWithVariantsOffline({
      id: product?.id,
      nameEn,
      nameMr: nameMr.trim() || nameEn,
      categoryEn: product?.categoryEn ?? 'General',
      categoryMr: product?.categoryMr ?? 'सामान्य',
      emoji: emoji.trim() || '🌿',
      accentColor: product?.accentColor ?? 'rgba(167, 199, 150, 0.18)',
      variants: variants.map((v) => ({
        id: v.id,
        label: v.label,
        price: Number(v.price) || 0,
        stockQty: Math.max(0, Math.trunc(Number(v.stockQty) || 0)),
      })),
    });

    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <form
        onSubmit={handleSave}
        className="safe-bottom max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-white/15 bg-[#13261E] p-5 text-[#F2F5F0] shadow-2xl sm:rounded-3xl"
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <h2 className="text-base font-bold text-[#F2F5F0]">
            {product ? t.editProduct : t.addProduct}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeModal}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-white/10 text-[#F2F5F0]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-3">
          <div className="grid grid-cols-4 gap-2">
            <div className="col-span-3">
              <label className="mb-1 block text-[11px] font-semibold text-[#9EB0A2]">
                {t.productNameEn}
              </label>
              <input
                type="text"
                required
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                placeholder="e.g. A2 Cow Ghee"
                className="min-h-[44px] w-full rounded-xl border border-white/15 bg-[#0F1F18]/80 px-3 text-xs text-[#F2F5F0] focus:border-[#A7C796] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#9EB0A2]">Icon</label>
              <input
                type="text"
                value={emoji}
                onChange={(e) => setEmoji(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-white/15 bg-[#0F1F18]/80 text-center text-lg text-[#F2F5F0] focus:border-[#A7C796] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-[#9EB0A2]">
              {t.productNameMr}
            </label>
            <input
              type="text"
              value={nameMr}
              onChange={(e) => setNameMr(e.target.value)}
              placeholder="उदा. ए२ गाईचे तूप"
              className="min-h-[44px] w-full rounded-xl border border-white/15 bg-[#0F1F18]/80 px-3 text-xs text-[#F2F5F0] focus:border-[#A7C796] focus:outline-none"
            />
          </div>

          {/* Whole-Count Variants */}
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#9EB0A2]">
                {t.variantsTitle}
              </span>
              <button
                type="button"
                onClick={handleAddVariantRow}
                className="flex min-h-[34px] items-center gap-1 rounded-full bg-[#A7C796]/15 px-3 text-[11px] font-bold text-[#A7C796]"
              >
                <Plus className="h-3.5 w-3.5" />
                {t.addVariant}
              </button>
            </div>

            {variants.map((row, idx) => (
              <div
                key={row.id ?? `new-${idx}`}
                className="grid grid-cols-12 items-center gap-1.5 rounded-xl border border-white/10 bg-[#0F1F18]/60 p-2"
              >
                <div className="col-span-4">
                  <label className="block text-[10px] text-[#9EB0A2]">{t.variantLabel}</label>
                  <input
                    type="text"
                    required
                    value={row.label}
                    onChange={(e) => handleUpdateRow(idx, 'label', e.target.value)}
                    placeholder="1 L"
                    className="min-h-[36px] w-full rounded-lg border border-white/10 bg-[#13261E] px-2 text-xs font-semibold text-[#F2F5F0]"
                  />
                </div>
                <div className="col-span-4">
                  <label className="block text-[10px] text-[#9EB0A2]">{t.sellingPriceLabel}</label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step={1}
                    required
                    value={row.price}
                    onChange={(e) => handleUpdateRow(idx, 'price', e.target.value)}
                    className="min-h-[36px] w-full rounded-lg border border-white/10 bg-[#13261E] px-2 text-xs font-semibold text-[#F2F5F0]"
                  />
                </div>
                <div className="col-span-3">
                  <label className="block text-[10px] text-[#9EB0A2]">{t.stockQtyLabel}</label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step={1}
                    required
                    value={row.stockQty}
                    onChange={(e) => handleUpdateRow(idx, 'stockQty', e.target.value)}
                    className="min-h-[36px] w-full rounded-lg border border-white/10 bg-[#13261E] px-2 text-xs font-semibold text-[#F2F5F0]"
                  />
                </div>
                <div className="col-span-1 flex justify-end pt-3">
                  <button
                    type="button"
                    onClick={() => handleRemoveRow(idx)}
                    className="flex min-h-[32px] min-w-[28px] items-center justify-center rounded-lg text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <button
          type="submit"
          className="mt-5 min-h-[48px] w-full rounded-full bg-[#A7C796] px-4 text-sm font-bold text-[#0F1F18] shadow-sm active:scale-[0.99]"
        >
          {t.saveProduct}
        </button>
      </form>
    </div>
  );
}
