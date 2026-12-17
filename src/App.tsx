import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  FileText,
  Languages,
  Package,
  PlusCircle,
  RefreshCw,
  Store,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useLanguage } from './contexts/LanguageContext';
import { ensureSeedData, registerOnWriteHook } from './lib/db';
import {
  flushSyncQueue,
  initSyncEngine,
  scheduleSyncFlush,
  subscribeSyncState,
  type SyncSnapshot,
} from './lib/syncEngine';
import { NewBillPage } from './pages/owner/NewBillPage';
import { SalesHistoryPage } from './pages/owner/SalesHistoryPage';
import { CustomersPage } from './pages/owner/CustomersPage';
import { PurchaseHistoryPage } from './pages/owner/PurchaseHistoryPage';

type OwnerTab = 'new-bill' | 'sales' | 'customers' | 'purchases';

export function App() {
  const { t, toggleLanguage } = useLanguage();
  const [ownerTab, setOwnerTab] = useState<OwnerTab>('new-bill');
  const [syncSnapshot, setSyncSnapshot] = useState<SyncSnapshot>({
    state: typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'online',
    pendingCount: 0,
    lastSyncedAt: null,
  });
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    registerOnWriteHook(() => scheduleSyncFlush());
    let cleanupSync: (() => void) | undefined;
    const unsubscribe = subscribeSyncState(setSyncSnapshot);

    ensureSeedData().then(() => {
      setIsReady(true);
      cleanupSync = initSyncEngine();
    });

    return () => {
      unsubscribe();
      cleanupSync?.();
    };
  }, []);

  const renderSyncPill = () => {
    const { state, pendingCount } = syncSnapshot;

    if (state === 'offline') {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-300">
          <WifiOff className="h-3 w-3" />
          {t.offline}
          {pendingCount > 0 ? ` (${pendingCount})` : ''}
        </span>
      );
    }

    if (state === 'syncing') {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#A7C796]">
          <RefreshCw className="h-3 w-3 animate-spin" />
          {t.syncingLabel} ({pendingCount})
        </span>
      );
    }

    if (state === 'synced') {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-300">
          <CheckCircle2 className="h-3 w-3" />
          {t.syncedLabel}
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#A7C796]">
        <Wifi className="h-3 w-3" />
        {t.online}
        {pendingCount > 0 ? ` (${pendingCount})` : ''}
      </span>
    );
  };

  return (
    <div className="mx-auto flex min-h-[100dvh] max-w-md flex-col bg-gradient-to-b from-[#0F1F18] via-[#13261E] to-[#0F1F18] text-[#F2F5F0] shadow-2xl">
      {/* Compact Sticky Top Header (Owner-only, no search bar, no role switcher) */}
      <header className="safe-top sticky top-0 z-30 border-b border-white/10 bg-[#0F1F18]/85 backdrop-blur-md">
        <div className="flex items-center justify-between px-4 py-2.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#A7C796] text-[#0F1F18] shadow-sm">
              <Store className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-extrabold tracking-tight text-[#F2F5F0]">
                {t.appName}
              </h1>
              <button
                type="button"
                onClick={() => void flushSyncQueue()}
                className="flex items-center text-left focus:outline-none"
                title="Sync now"
              >
                {renderSyncPill()}
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleLanguage}
            aria-label="Toggle language"
            className="flex min-h-[44px] items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3.5 text-xs font-bold text-[#F2F5F0] backdrop-blur-md active:scale-[0.97]"
          >
            <Languages className="h-4 w-4 text-[#A7C796]" />
            <span>{t.languageToggleLabel}</span>
          </button>
        </div>
      </header>

      {/* Main Scrollable Content */}
      <main className="flex-1 px-3.5 pb-24 pt-3">
        {!isReady ? (
          <div className="flex h-48 items-center justify-center text-sm font-medium text-[#9EB0A2]">
            Loading...
          </div>
        ) : (
          <>
            {ownerTab === 'new-bill' && <NewBillPage />}
            {ownerTab === 'sales' && <SalesHistoryPage />}
            {ownerTab === 'customers' && <CustomersPage />}
            {ownerTab === 'purchases' && <PurchaseHistoryPage />}
          </>
        )}
      </main>

      {/* Sleek Floating Dark Bottom Navigation */}
      <div className="safe-bottom pointer-events-none fixed inset-x-0 bottom-0 z-30 mx-auto max-w-md px-3 pb-3">
        <nav className="pointer-events-auto grid grid-cols-4 rounded-2xl border border-white/15 bg-[#13261E]/90 p-1 shadow-2xl backdrop-blur-xl">
          {(
            [
              ['new-bill', PlusCircle, t.tabNewBill],
              ['sales', FileText, t.tabSalesHistory],
              ['customers', Users, t.tabCustomers],
              ['purchases', Package, t.tabPurchaseHistory],
            ] as Array<[OwnerTab, typeof PlusCircle, string]>
          ).map(([tabKey, Icon, label]) => {
            const active = ownerTab === tabKey;
            return (
              <button
                key={tabKey}
                type="button"
                onClick={() => setOwnerTab(tabKey)}
                className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-bold transition ${
                  active ? 'bg-[#A7C796] text-[#0F1F18]' : 'text-[#9EB0A2] hover:text-[#F2F5F0]'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}

export default App;
