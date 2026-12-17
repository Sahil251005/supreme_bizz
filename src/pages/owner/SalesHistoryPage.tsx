import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { QrCode } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { db, type Bill, type PaymentStatus } from '../../lib/db';
import { UpiQrModal } from '../../components/UpiQrModal';

type FilterStatus = 'all' | PaymentStatus;

export function SalesHistoryPage() {
  const { language, t } = useLanguage();
  const [filter, setFilter] = useState<FilterStatus>('all');
  const [selectedBill, setSelectedBill] = useState<Bill | null>(null);

  const bills = useLiveQuery(() => db.bills.orderBy('createdAt').reverse().toArray(), []) ?? [];
  const billItems = useLiveQuery(() => db.bill_items.toArray(), []) ?? [];
  const payments = useLiveQuery(() => db.payment_history.toArray(), []) ?? [];

  const totals = useMemo(() => {
    return bills.reduce(
      (acc, b) => {
        acc.sales += b.finalAmount;
        acc.collected += b.paidAmount;
        acc.pending += b.balanceAmount;
        return acc;
      },
      { sales: 0, collected: 0, pending: 0 }
    );
  }, [bills]);

  const filteredBills = useMemo(() => {
    if (filter === 'all') return bills;
    return bills.filter((b) => b.status === filter);
  }, [bills, filter]);

  const itemsByBill = useMemo(() => {
    const map = new Map<string, typeof billItems>();
    for (const item of billItems) {
      const list = map.get(item.billId) ?? [];
      list.push(item);
      map.set(item.billId, list);
    }
    return map;
  }, [billItems]);

  const paymentsByBill = useMemo(() => {
    const map = new Map<string, typeof payments>();
    for (const p of payments) {
      const list = map.get(p.billId) ?? [];
      list.push(p);
      map.set(p.billId, list);
    }
    return map;
  }, [payments]);

  const statusBadge = (status: PaymentStatus) => {
    if (status === 'paid') {
      return (
        <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
          {t.statusPaid}
        </span>
      );
    }
    if (status === 'partial') {
      return (
        <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] font-bold text-amber-200">
          {t.statusPartial}
        </span>
      );
    }
    return (
      <span className="rounded-full bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-300">
        {t.statusUnpaid}
      </span>
    );
  };

  return (
    <div className="space-y-3 pb-4">
      <h2 className="text-sm font-bold text-[#F2F5F0]">{t.salesHistoryTitle}</h2>

      {/* Compact Summary Strip */}
      <div className="grid grid-cols-3 gap-2">
        <div className="glass-card rounded-2xl p-2.5">
          <div className="text-[10px] font-medium text-[#9EB0A2]">{t.totalSales}</div>
          <div className="text-sm font-extrabold text-[#F2F5F0]">₹{totals.sales}</div>
        </div>
        <div className="rounded-2xl border border-emerald-400/20 bg-emerald-500/10 p-2.5">
          <div className="text-[10px] font-medium text-emerald-300">{t.totalCollected}</div>
          <div className="text-sm font-extrabold text-emerald-200">₹{totals.collected}</div>
        </div>
        <div className="rounded-2xl border border-rose-400/20 bg-rose-500/10 p-2.5">
          <div className="text-[10px] font-medium text-rose-300">{t.totalPending}</div>
          <div className="text-sm font-extrabold text-rose-200">₹{totals.pending}</div>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex gap-1.5 overflow-x-auto pb-0.5">
        {(
          [
            ['all', t.filterAll],
            ['unpaid', t.statusUnpaid],
            ['partial', t.statusPartial],
            ['paid', t.statusPaid],
          ] as Array<[FilterStatus, string]>
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`min-h-[36px] shrink-0 rounded-full px-3.5 text-xs font-bold transition ${
              filter === key
                ? 'bg-[#A7C796] text-[#0F1F18]'
                : 'border border-white/10 bg-white/[0.06] text-[#9EB0A2]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Compact Bills List */}
      {filteredBills.length === 0 ? (
        <div className="glass-card rounded-2xl p-6 text-center text-xs text-[#9EB0A2]">
          {t.noBillsYet}
        </div>
      ) : (
        <div className="space-y-2">
          {filteredBills.map((bill) => {
            const items = itemsByBill.get(bill.id) ?? [];
            const billPayments = paymentsByBill.get(bill.id) ?? [];
            const customerName = language === 'mr' ? bill.customerNameMr : bill.customerNameEn;

            return (
              <div key={bill.id} className="glass-card rounded-2xl p-3">
                {/* Single Compact Header Row */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-extrabold text-[#F2F5F0]">
                      #{bill.billNumber}
                    </span>
                    {statusBadge(bill.status)}
                  </div>
                  <span className="text-sm font-extrabold text-[#A7C796]">₹{bill.finalAmount}</span>
                </div>

                {/* Compact Meta Row */}
                <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-[#9EB0A2]">
                  <span className="truncate font-medium text-[#F2F5F0]/90">
                    {customerName} •{' '}
                    {new Date(bill.createdAt).toLocaleDateString(undefined, {
                      month: 'short',
                      day: 'numeric',
                    })}{' '}
                    {new Date(bill.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                  {bill.balanceAmount > 0 && (
                    <span className="shrink-0 font-bold text-rose-300">
                      {t.remainingBalance}: ₹{bill.balanceAmount}
                    </span>
                  )}
                </div>

                {/* Tight Single-Line Item & Payment Chips + Action Pill */}
                <div className="mt-2 flex items-center justify-between gap-2">
                  <div className="flex min-w-0 flex-1 flex-wrap gap-1">
                    {items.map((item) => (
                      <span
                        key={item.id}
                        className="rounded-md bg-white/[0.06] px-1.5 py-0.5 text-[10px] text-[#9EB0A2]"
                      >
                        {language === 'mr' ? item.productNameMr : item.productNameEn} (
                        {item.variantLabel})×{item.quantity}
                      </span>
                    ))}
                    {billPayments.map((p) => (
                      <span
                        key={p.id}
                        className="rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300"
                      >
                        {p.method === 'upi' ? t.methodUpi : t.methodCash} +₹{p.amount}
                      </span>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedBill(bill)}
                    className="flex min-h-[36px] shrink-0 items-center gap-1 rounded-full bg-[#A7C796]/20 px-3 text-[11px] font-bold text-[#A7C796]"
                  >
                    <QrCode className="h-3.5 w-3.5" />
                    {bill.balanceAmount > 0 ? t.collectPayment : t.viewQrAndPay}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {selectedBill && (
        <UpiQrModal
          bill={selectedBill}
          role="owner"
          onClose={() => setSelectedBill(null)}
          onBillUpdated={(updated) => setSelectedBill(updated)}
        />
      )}
    </div>
  );
}
