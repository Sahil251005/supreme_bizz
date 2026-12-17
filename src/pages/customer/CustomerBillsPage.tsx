import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { QrCode, UserCheck } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { db, type Bill } from '../../lib/db';
import { UpiQrModal } from '../../components/UpiQrModal';

export function CustomerBillsPage() {
  const { language, t } = useLanguage();
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const bills = useLiveQuery(() => db.bills.orderBy('createdAt').reverse().toArray(), []) ?? [];
  const payments = useLiveQuery(() => db.payment_history.toArray(), []) ?? [];

  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [activeBill, setActiveBill] = useState<Bill | null>(null);

  const activeCustomerId = selectedCustomerId || customers[0]?.id || '';

  const customerBills = useMemo(
    () => bills.filter((b) => b.customerId === activeCustomerId),
    [bills, activeCustomerId]
  );

  const summary = useMemo(() => {
    return customerBills.reduce(
      (acc, b) => {
        acc.billed += b.finalAmount;
        acc.paid += b.paidAmount;
        acc.balance += b.balanceAmount;
        return acc;
      },
      { billed: 0, paid: 0, balance: 0 }
    );
  }, [customerBills]);

  const paymentsByBill = useMemo(() => {
    const map = new Map<string, typeof payments>();
    for (const p of payments) {
      const list = map.get(p.billId) ?? [];
      list.push(p);
      map.set(p.billId, list);
    }
    return map;
  }, [payments]);

  return (
    <div className="space-y-4 pb-6">
      {/* Customer Preview Selector */}
      <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-3.5">
        <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-teal-900">
          <UserCheck className="h-4 w-4" />
          {t.previewingCustomer}
        </label>
        <select
          value={activeCustomerId}
          onChange={(e) => setSelectedCustomerId(e.target.value)}
          className="min-h-[44px] w-full rounded-xl border border-teal-200 bg-white px-3 text-sm font-semibold text-slate-900"
        >
          {customers.map((c) => (
            <option key={c.id} value={c.id}>
              {language === 'mr' ? c.nameMr : c.nameEn} ({c.phone})
            </option>
          ))}
        </select>
      </div>

      {/* Customer Account Summary */}
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-3">
          <div className="text-[11px] font-medium text-slate-500">{t.totalBilled}</div>
          <div className="mt-0.5 text-base font-extrabold text-slate-900">₹{summary.billed}</div>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3">
          <div className="text-[11px] font-medium text-emerald-700">{t.totalPaid}</div>
          <div className="mt-0.5 text-base font-extrabold text-emerald-900">₹{summary.paid}</div>
        </div>
        <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-3">
          <div className="text-[11px] font-medium text-rose-700">{t.balanceDue}</div>
          <div className="mt-0.5 text-base font-extrabold text-rose-900">₹{summary.balance}</div>
        </div>
      </div>

      <h2 className="text-base font-bold text-slate-900">{t.myBillsTitle}</h2>

      {customerBills.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
          {t.noBillsYet}
        </div>
      ) : (
        <div className="space-y-3">
          {customerBills.map((bill) => {
            const billPayments = paymentsByBill.get(bill.id) ?? [];
            return (
              <div
                key={bill.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-sm font-extrabold text-slate-900">
                      #{bill.billNumber}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {new Date(bill.createdAt).toLocaleString()}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-extrabold text-slate-900">₹{bill.finalAmount}</div>
                    <div className="text-xs font-semibold text-rose-600">
                      {t.remainingBalance}: ₹{bill.balanceAmount}
                    </div>
                  </div>
                </div>

                {billPayments.length > 0 && (
                  <div className="mt-2.5 rounded-xl bg-slate-50 p-2.5 text-xs">
                    <div className="font-bold text-slate-500">{t.paymentHistoryLabel}</div>
                    {billPayments.map((p) => (
                      <div key={p.id} className="mt-1 flex justify-between text-slate-700">
                        <span>{new Date(p.paidAt).toLocaleDateString()}</span>
                        <span className="font-bold text-emerald-700">₹{p.amount}</span>
                      </div>
                    ))}
                  </div>
                )}

                {bill.balanceAmount > 0 && (
                  <button
                    type="button"
                    onClick={() => setActiveBill(bill)}
                    className="mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 text-xs font-bold text-white"
                  >
                    <QrCode className="h-4 w-4" />
                    {t.customerPayNow} (₹{bill.balanceAmount})
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {activeBill && (
        <UpiQrModal
          bill={activeBill}
          role="customer"
          onClose={() => setActiveBill(null)}
          onBillUpdated={(updated) => setActiveBill(updated)}
        />
      )}
    </div>
  );
}
