import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { CheckCircle2, Clock, IndianRupee, Share2, X } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { recordBillPaymentOffline, type Bill } from '../lib/db';

interface UpiQrModalProps {
  bill: Bill;
  role: 'owner' | 'customer';
  onClose: () => void;
  onBillUpdated: (updated: Bill) => void;
}

const DEFAULT_UPI_ID = 'supremebizz@upi';

export function UpiQrModal({ bill, role, onClose, onBillUpdated }: UpiQrModalProps) {
  const { language, t } = useLanguage();
  const [showPartialForm, setShowPartialForm] = useState(false);
  const [partialInput, setPartialInput] = useState('');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const amountDue = bill.balanceAmount;
  const upiUri = `upi://pay?pa=${encodeURIComponent(DEFAULT_UPI_ID)}&pn=supreme_bizz&am=${amountDue}&cu=INR&tn=${encodeURIComponent(bill.billNumber)}`;

  const customerName = language === 'mr' ? bill.customerNameMr : bill.customerNameEn;

  const parsedPartial = Number(partialInput);
  const isPartialValid =
    partialInput.trim() !== '' &&
    Number.isFinite(parsedPartial) &&
    parsedPartial > 0 &&
    parsedPartial <= amountDue;
  const previewRemaining = isPartialValid ? Math.max(0, amountDue - Math.round(parsedPartial)) : amountDue;

  const handleWhatsAppShare = () => {
    const message =
      language === 'mr'
        ? `नमस्कार ${customerName}, *supreme_bizz* चे बिल ${bill.billNumber} तयार आहे.\nएकूण रक्कम: ₹${bill.finalAmount}\nभरलेले: ₹${bill.paidAmount}\nबाकी रक्कम: ₹${amountDue}\nUPI ने भरा: ${upiUri}`
        : `Hello ${customerName}, your *supreme_bizz* bill ${bill.billNumber} is ready.\nTotal: ₹${bill.finalAmount}\nPaid: ₹${bill.paidAmount}\nBalance Due: ₹${amountDue}\nPay via UPI: ${upiUri}`;

    const phoneDigits = bill.customerPhone.replace(/\D/g, '');
    const waBase = phoneDigits.length >= 10 ? `https://wa.me/91${phoneDigits.slice(-10)}` : 'https://wa.me/';
    const url = `${waBase}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleMarkAsPaid = async () => {
    if (amountDue <= 0 || isSaving) return;
    setIsSaving(true);
    setError('');
    try {
      const updated = await recordBillPaymentOffline(bill.id, amountDue, 'upi');
      if (updated) {
        onBillUpdated(updated);
      }
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  const handleSavePartial = async () => {
    if (isSaving) return;
    if (!Number.isFinite(parsedPartial) || parsedPartial <= 0) {
      setError(t.invalidPartialAmount);
      return;
    }
    if (parsedPartial > amountDue) {
      setError(t.partialExceedsBalance);
      return;
    }
    setIsSaving(true);
    setError('');
    try {
      const updated = await recordBillPaymentOffline(bill.id, Math.round(parsedPartial), 'upi');
      if (updated) {
        onBillUpdated(updated);
      }
      setShowPartialForm(false);
      setPartialInput('');
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upi-qr-modal-title"
    >
      <div className="safe-bottom max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-white/15 bg-[#13261E] p-5 text-[#F2F5F0] shadow-2xl sm:rounded-3xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div>
            <h2 id="upi-qr-modal-title" className="text-base font-bold text-[#F2F5F0]">
              {t.upiModalTitle}
            </h2>
            <p className="text-xs font-medium text-[#9EB0A2]">
              {t.billNumber} #{bill.billNumber} • {customerName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeModal}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-white/10 text-[#F2F5F0] hover:bg-white/15"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 flex flex-col items-center">
          {/* QR requires crisp white quiet-zone for UPI camera scanners */}
          <div className="rounded-2xl border border-white/20 bg-white p-3.5 shadow-lg">
            <QRCodeSVG value={upiUri} size={184} level="M" includeMargin={false} />
          </div>

          <p className="mt-2 text-xs font-medium text-[#9EB0A2]">{t.scanToPay}</p>

          <div className="mt-3 w-full rounded-2xl border border-[#A7C796]/25 bg-[#A7C796]/10 p-3 text-center">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#A7C796]">
              {t.amountToPay}
            </div>
            <div className="mt-0.5 text-3xl font-extrabold text-[#F2F5F0]">₹{amountDue}</div>
            {bill.paidAmount > 0 && (
              <div className="mt-1 flex justify-center gap-4 text-xs text-[#9EB0A2]">
                <span>
                  {t.finalAmount}: ₹{bill.finalAmount}
                </span>
                <span>
                  {t.paidSoFar}: ₹{bill.paidAmount}
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="mt-4 space-y-2.5">
          <button
            type="button"
            onClick={handleWhatsAppShare}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/20 px-4 py-2.5 text-sm font-semibold text-emerald-200 active:scale-[0.99]"
          >
            <Share2 className="h-4 w-4" />
            {t.shareOnWhatsApp}
          </button>

          {role === 'owner' && amountDue > 0 ? (
            <>
              {!showPartialForm ? (
                <div className="grid grid-cols-1 gap-2.5 pt-0.5">
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={handleMarkAsPaid}
                    className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[#A7C796] px-4 py-2.5 text-sm font-bold text-[#0F1F18] shadow-sm active:scale-[0.99] disabled:opacity-60"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {t.markAsPaid} (₹{amountDue})
                  </button>

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setShowPartialForm(true);
                        setError('');
                      }}
                      className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/15 px-3 py-2 text-xs font-semibold text-amber-200"
                    >
                      <IndianRupee className="h-4 w-4" />
                      {t.recordPartialPayment}
                    </button>

                    <button
                      type="button"
                      onClick={onClose}
                      className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] px-3 py-2 text-xs font-semibold text-[#F2F5F0]"
                    >
                      <Clock className="h-4 w-4 text-[#9EB0A2]" />
                      {t.payLater}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-amber-400/25 bg-amber-400/10 p-3.5">
                  <label className="block text-xs font-semibold text-[#F2F5F0]">
                    {t.enterReceivedAmount}
                  </label>
                  <div className="mt-1.5 flex items-center gap-2">
                    <span className="text-base font-bold text-[#A7C796]">₹</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={amountDue}
                      step={1}
                      value={partialInput}
                      onChange={(e) => {
                        setPartialInput(e.target.value);
                        setError('');
                      }}
                      placeholder={`1 - ${amountDue}`}
                      className="min-h-[44px] w-full rounded-xl border border-white/15 bg-[#0F1F18]/80 px-3 text-base font-semibold text-[#F2F5F0] placeholder-[#9EB0A2]/60 focus:border-[#A7C796] focus:outline-none"
                    />
                  </div>

                  <div className="mt-2 flex items-center justify-between text-xs text-[#9EB0A2]">
                    <span>{t.remainingBalance}:</span>
                    <span className="font-bold text-[#F2F5F0]">₹{previewRemaining}</span>
                  </div>

                  {error && <p className="mt-1.5 text-xs font-medium text-rose-300">{error}</p>}

                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowPartialForm(false);
                        setError('');
                      }}
                      className="min-h-[44px] rounded-full border border-white/15 bg-white/[0.06] px-3 text-xs font-semibold text-[#F2F5F0]"
                    >
                      {t.cancel}
                    </button>
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={handleSavePartial}
                      className="min-h-[44px] rounded-full bg-[#A7C796] px-3 text-xs font-bold text-[#0F1F18] disabled:opacity-60"
                    >
                      {t.confirmPartialPayment}
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="pt-1 text-center">
              {role === 'customer' && (
                <p className="mb-2 text-xs text-[#9EB0A2]">{t.customerReadOnlyNote}</p>
              )}
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] w-full rounded-full border border-white/15 bg-white/[0.06] px-4 text-sm font-semibold text-[#F2F5F0]"
              >
                {t.closeModal}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
