import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowLeft,
  Calendar,
  ChevronRight,
  Edit3,
  FileText,
  NotebookPen,
  Search,
  User,
} from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import {
  addCustomerNoteOffline,
  db,
  updateCustomerNoteOffline,
  type Customer,
} from '../../lib/db';

type PeriodMode = 'lifetime' | 'monthly';

function getCurrentMonthKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function getMonthKey(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function CustomersPage() {
  const { language, t } = useLanguage();

  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const bills = useLiveQuery(() => db.bills.orderBy('createdAt').reverse().toArray(), []) ?? [];
  const billItems = useLiveQuery(() => db.bill_items.toArray(), []) ?? [];
  const payments = useLiveQuery(() => db.payment_history.orderBy('paidAt').reverse().toArray(), []) ?? [];
  const allNotes = useLiveQuery(() => db.customer_notes.orderBy('updatedAt').reverse().toArray(), []) ?? [];

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [periodMode, setPeriodMode] = useState<PeriodMode>('lifetime');
  const [selectedMonth, setSelectedMonth] = useState<string>(getCurrentMonthKey());

  const [newNoteText, setNewNoteText] = useState('');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingNoteText, setEditingNoteText] = useState('');

  const balanceByCustomer = useMemo(() => {
    const map = new Map<string, number>();
    for (const b of bills) {
      if (!b.customerId) continue;
      map.set(b.customerId, (map.get(b.customerId) ?? 0) + b.balanceAmount);
    }
    return map;
  }, [bills]);

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.nameEn.toLowerCase().includes(q) ||
        c.nameMr.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q)
    );
  }, [customers, searchQuery]);

  // Detail View Computations
  const customerBills = useMemo(() => {
    if (!selectedCustomer) return [];
    return bills.filter((b) => {
      if (b.customerId !== selectedCustomer.id) return false;
      if (periodMode === 'monthly') {
        return getMonthKey(b.createdAt) === selectedMonth;
      }
      return true;
    });
  }, [bills, selectedCustomer, periodMode, selectedMonth]);

  const customerSummary = useMemo(() => {
    return customerBills.reduce(
      (acc, b) => {
        acc.count += 1;
        acc.spent += b.finalAmount;
        acc.paid += b.paidAmount;
        acc.balance += b.balanceAmount;
        return acc;
      },
      { count: 0, spent: 0, paid: 0, balance: 0 }
    );
  }, [customerBills]);

  const customerItemsInPeriod = useMemo(() => {
    const billMap = new Map(customerBills.map((b) => [b.id, b]));
    return billItems
      .filter((item) => billMap.has(item.billId))
      .map((item) => ({
        ...item,
        billDate: billMap.get(item.billId)?.createdAt ?? '',
      }))
      .sort((a, b) => (a.billDate < b.billDate ? 1 : -1));
  }, [billItems, customerBills]);

  const customerPaymentsInPeriod = useMemo(() => {
    if (!selectedCustomer) return [];
    const allCustomerBillIds = new Set(
      bills.filter((b) => b.customerId === selectedCustomer.id).map((b) => b.id)
    );
    return payments.filter((p) => {
      if (!allCustomerBillIds.has(p.billId)) return false;
      if (periodMode === 'monthly') {
        return getMonthKey(p.paidAt) === selectedMonth;
      }
      return true;
    });
  }, [bills, payments, selectedCustomer, periodMode, selectedMonth]);

  const customerNotes = useMemo(() => {
    if (!selectedCustomer) return [];
    return allNotes.filter((n) => n.customerId === selectedCustomer.id);
  }, [allNotes, selectedCustomer]);

  const handleSaveNewNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer || !newNoteText.trim()) return;
    await addCustomerNoteOffline(selectedCustomer.id, newNoteText);
    setNewNoteText('');
  };

  const handleSaveEditedNote = async (noteId: string) => {
    if (!editingNoteText.trim()) return;
    await updateCustomerNoteOffline(noteId, editingNoteText);
    setEditingNoteId(null);
    setEditingNoteText('');
  };

  if (selectedCustomer) {
    const custName = language === 'mr' ? selectedCustomer.nameMr : selectedCustomer.nameEn;

    return (
      <div className="space-y-3 pb-4">
        {/* Back + Customer Title */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              setSelectedCustomer(null);
              setEditingNoteId(null);
            }}
            className="flex min-h-[40px] items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] px-3 text-xs font-semibold text-[#F2F5F0]"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#A7C796]" />
            {t.backToCustomers}
          </button>
          <div className="text-right">
            <div className="text-sm font-bold text-[#F2F5F0]">{custName}</div>
            {selectedCustomer.phone && (
              <div className="text-[11px] text-[#9EB0A2]">{selectedCustomer.phone}</div>
            )}
          </div>
        </div>

        {/* Lifetime / Monthly Segmented Pill + Month Picker */}
        <div className="glass-card flex items-center justify-between gap-2 rounded-2xl p-2">
          <div className="grid flex-1 grid-cols-2 gap-1 rounded-xl bg-[#0F1F18]/80 p-1">
            <button
              type="button"
              onClick={() => setPeriodMode('lifetime')}
              className={`min-h-[36px] rounded-lg text-xs font-bold transition ${
                periodMode === 'lifetime'
                  ? 'bg-[#A7C796] text-[#0F1F18]'
                  : 'text-[#9EB0A2]'
              }`}
            >
              {t.lifetimeTab}
            </button>
            <button
              type="button"
              onClick={() => setPeriodMode('monthly')}
              className={`min-h-[36px] rounded-lg text-xs font-bold transition ${
                periodMode === 'monthly'
                  ? 'bg-[#A7C796] text-[#0F1F18]'
                  : 'text-[#9EB0A2]'
              }`}
            >
              {t.monthlyTab}
            </button>
          </div>

          {periodMode === 'monthly' && (
            <div className="flex items-center gap-1 rounded-xl border border-white/15 bg-[#0F1F18]/80 px-2 py-1">
              <Calendar className="h-3.5 w-3.5 text-[#A7C796]" />
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="min-h-[32px] bg-transparent text-xs font-semibold text-[#F2F5F0] focus:outline-none"
              />
            </div>
          )}
        </div>

        {/* Purchase Summary Grid */}
        <div className="grid grid-cols-4 gap-1.5">
          <div className="glass-card rounded-2xl p-2.5 text-center">
            <div className="text-[10px] text-[#9EB0A2]">{t.totalBillsCount}</div>
            <div className="text-sm font-extrabold text-[#F2F5F0]">{customerSummary.count}</div>
          </div>
          <div className="glass-card rounded-2xl p-2.5 text-center">
            <div className="text-[10px] text-[#9EB0A2]">{t.totalSpent}</div>
            <div className="text-sm font-extrabold text-[#F2F5F0]">₹{customerSummary.spent}</div>
          </div>
          <div className="rounded-2xl border border-emerald-400/20 bg-emerald-500/10 p-2.5 text-center">
            <div className="text-[10px] text-emerald-300">{t.totalPaid}</div>
            <div className="text-sm font-extrabold text-emerald-200">₹{customerSummary.paid}</div>
          </div>
          <div className="rounded-2xl border border-rose-400/20 bg-rose-500/10 p-2.5 text-center">
            <div className="text-[10px] text-rose-300">{t.balanceDue}</div>
            <div className="text-sm font-extrabold text-rose-200">₹{customerSummary.balance}</div>
          </div>
        </div>

        {/* Follow-Up Instructions (Owner Notes) */}
        <section className="glass-card space-y-2.5 rounded-2xl border border-[#A7C796]/25 p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#A7C796]">
            <NotebookPen className="h-3.5 w-3.5" />
            {t.followUpNotesTitle}
          </div>

          <form onSubmit={handleSaveNewNote} className="space-y-2">
            <textarea
              rows={2}
              value={newNoteText}
              onChange={(e) => setNewNoteText(e.target.value)}
              placeholder={t.followUpNotePlaceholder}
              className="w-full rounded-xl border border-white/15 bg-[#0F1F18]/80 p-2.5 text-xs text-[#F2F5F0] placeholder-[#9EB0A2]/60 focus:border-[#A7C796] focus:outline-none"
            />
            <button
              type="submit"
              disabled={!newNoteText.trim()}
              className="min-h-[40px] w-full rounded-full bg-[#A7C796] px-4 text-xs font-bold text-[#0F1F18] disabled:opacity-40"
            >
              {t.saveNote}
            </button>
          </form>

          {customerNotes.length === 0 ? (
            <p className="text-center text-[11px] text-[#9EB0A2]">{t.noNotesYet}</p>
          ) : (
            <div className="space-y-2 pt-1">
              {customerNotes.map((note) => (
                <div
                  key={note.id}
                  className="rounded-xl border border-white/10 bg-[#0F1F18]/60 p-2.5"
                >
                  {editingNoteId === note.id ? (
                    <div className="space-y-2">
                      <textarea
                        rows={2}
                        value={editingNoteText}
                        onChange={(e) => setEditingNoteText(e.target.value)}
                        className="w-full rounded-lg border border-white/15 bg-[#13261E] p-2 text-xs text-[#F2F5F0] focus:border-[#A7C796] focus:outline-none"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingNoteId(null)}
                          className="min-h-[34px] rounded-full border border-white/15 px-3 text-[11px] font-semibold text-[#9EB0A2]"
                        >
                          {t.cancel}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveEditedNote(note.id)}
                          className="min-h-[34px] rounded-full bg-[#A7C796] px-3 text-[11px] font-bold text-[#0F1F18]"
                        >
                          {t.updateNote}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <p className="text-xs leading-relaxed text-[#F2F5F0]">{note.noteText}</p>
                      <div className="mt-1.5 flex items-center justify-between text-[10px] text-[#9EB0A2]">
                        <span>{new Date(note.updatedAt).toLocaleString()}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingNoteId(note.id);
                            setEditingNoteText(note.noteText);
                          }}
                          className="flex items-center gap-1 font-semibold text-[#A7C796]"
                        >
                          <Edit3 className="h-3 w-3" />
                          {t.editNote}
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Chronological Items Purchased */}
        <section className="glass-card space-y-2 rounded-2xl p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#9EB0A2]">
            <FileText className="h-3.5 w-3.5 text-[#A7C796]" />
            {t.itemsPurchasedTitle}
          </div>
          {customerItemsInPeriod.length === 0 ? (
            <p className="text-xs text-[#9EB0A2]">{t.noItemsInPeriod}</p>
          ) : (
            <div className="divide-y divide-white/10">
              {customerItemsInPeriod.map((item) => (
                <div key={item.id} className="flex items-center justify-between py-2 text-xs">
                  <div>
                    <div className="font-semibold text-[#F2F5F0]">
                      {language === 'mr' ? item.productNameMr : item.productNameEn} (
                      {item.variantLabel}) × {item.quantity}
                    </div>
                    <div className="text-[10px] text-[#9EB0A2]">
                      {new Date(item.billDate).toLocaleDateString()}
                    </div>
                  </div>
                  <div className="font-bold text-[#A7C796]">₹{item.lineTotal}</div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Payment Records */}
        <section className="glass-card space-y-2 rounded-2xl p-3.5">
          <div className="text-xs font-bold uppercase tracking-wider text-[#9EB0A2]">
            {t.paymentsInPeriodTitle}
          </div>
          {customerPaymentsInPeriod.length === 0 ? (
            <p className="text-xs text-[#9EB0A2]">{t.noPaymentsInPeriod}</p>
          ) : (
            <div className="divide-y divide-white/10">
              {customerPaymentsInPeriod.map((p) => (
                <div key={p.id} className="flex items-center justify-between py-1.5 text-xs">
                  <span className="text-[#9EB0A2]">
                    {p.method === 'upi' ? t.methodUpi : t.methodCash} •{' '}
                    {new Date(p.paidAt).toLocaleDateString()}
                  </span>
                  <span className="font-bold text-emerald-300">+₹{p.amount}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-3 pb-4">
      <h2 className="text-sm font-bold text-[#F2F5F0]">{t.customersTitle}</h2>

      {/* Search Customers */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9EB0A2]" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={t.searchCustomersPlaceholder}
          className="min-h-[44px] w-full rounded-2xl border border-white/10 bg-white/[0.06] pl-10 pr-4 text-xs text-[#F2F5F0] placeholder-[#9EB0A2]/70 backdrop-blur-md focus:border-[#A7C796]/60 focus:outline-none"
        />
      </div>

      {filteredCustomers.length === 0 ? (
        <div className="glass-card rounded-2xl p-6 text-center text-xs text-[#9EB0A2]">
          {t.noCustomersFound}
        </div>
      ) : (
        <div className="space-y-2">
          {filteredCustomers.map((c) => {
            const pending = balanceByCustomer.get(c.id) ?? 0;
            const name = language === 'mr' ? c.nameMr : c.nameEn;

            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedCustomer(c)}
                className="glass-card flex min-h-[60px] w-full items-center justify-between gap-3 rounded-2xl p-3 text-left transition hover:border-[#A7C796]/40 active:scale-[0.99]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#A7C796]/15 text-[#A7C796]">
                    <User className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold text-[#F2F5F0]">{name}</div>
                    <div className="text-[11px] text-[#9EB0A2]">{c.phone || '—'}</div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {pending > 0 ? (
                    <span className="rounded-full bg-rose-500/20 px-2.5 py-1 text-[11px] font-bold text-rose-300">
                      {t.dueBadge} ₹{pending}
                    </span>
                  ) : (
                    <span className="rounded-full bg-emerald-500/20 px-2.5 py-1 text-[11px] font-bold text-emerald-300">
                      {t.allPaidBadge}
                    </span>
                  )}
                  <ChevronRight className="h-4 w-4 text-[#9EB0A2]" />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
