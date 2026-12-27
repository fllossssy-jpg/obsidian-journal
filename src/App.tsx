import React, { useEffect, useState } from 'react';
import {
  Home,
  BookOpen,
  BarChart3,
  Newspaper,
  MoreHorizontal,
  PanelRightOpen,
  Palette,
  Eye,
  EyeOff,
  Upload,
  Settings as SettingsIcon,
  Plus,
} from 'lucide-react';
import { SAMPLE_NEWS, THEME_PRESETS } from './data/defaults';
import { JournalSettings, JournalStore, NavTab, NewsItem, Note, Trade } from './types';
import { exportBackupJson, loadStore, saveStore } from './utils/storage';
import { fetchLiveEconomicNews, getNextHighImpactAlert } from './utils/liveNews';
import { BrandMark } from './components/BrandMark';
import { LiquidBackdrop } from './components/LiquidBackdrop';
import { SplashIntro } from './components/SplashIntro';
import { DashboardView } from './components/DashboardView';
import { JournalView } from './components/JournalView';
import { AnalyticsView } from './components/AnalyticsView';
import { NotesView } from './components/NotesView';
import { NewsView } from './components/NewsView';
import { SettingsView } from './components/SettingsView';
import { TodaySidebar } from './components/TodaySidebar';
import { MoreSheet } from './components/MoreSheet';
import { AddTradeModal } from './components/AddTradeModal';
import { TradeDetailModal } from './components/TradeDetailModal';
import { VantageImportModal } from './components/VantageImportModal';
import { ThemesModal } from './components/ThemesModal';
import { WeeklyCoachModal } from './components/WeeklyCoachModal';

export default function App() {
  const [store, setStore] = useState<JournalStore>(() => loadStore());
  const [tab, setTab] = useState<NavTab>('home');
  const [reviewOnly, setReviewOnly] = useState(false);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [addTradeOpen, setAddTradeOpen] = useState(false);
  const [vantageOpen, setVantageOpen] = useState(false);
  const [themesOpen, setThemesOpen] = useState(false);
  const [coachOpen, setCoachOpen] = useState(false);
  const [selectedTradeId, setSelectedTradeId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showSplash, setShowSplash] = useState(true);

  const [news, setNews] = useState<NewsItem[]>(SAMPLE_NEWS);
  const [newsLive, setNewsLive] = useState(false);
  const [newsRefreshing, setNewsRefreshing] = useState(false);

  const refreshNews = async () => {
    setNewsRefreshing(true);
    const res = await fetchLiveEconomicNews();
    setNews(res.items);
    setNewsLive(res.isLive);
    setNewsRefreshing(false);
  };

  useEffect(() => {
    refreshNews();
  }, []);

  const upcomingAlert = getNextHighImpactAlert(news, 12);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2600);
  };

  // Persist to localStorage
  useEffect(() => {
    saveStore(store);
  }, [store]);

  // Apply Mercury theme tokens to :root
  useEffect(() => {
    const preset = THEME_PRESETS.find((t) => t.id === store.settings.themeId) ?? THEME_PRESETS[0];
    const activeAccent = store.settings.accentColor || preset.accent;
    const root = document.documentElement;
    root.setAttribute('data-theme', store.settings.appearance);
    root.style.setProperty('--accent', activeAccent);
    // Automatically pick crisp dark or white text on accent buttons
    const hex = activeAccent.replace('#', '');
    if (hex.length === 6) {
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      root.style.setProperty('--accent-ink', lum > 0.62 ? '#160c05' : '#ffffff');
    }
    root.style.setProperty('--glow-1', preset.glow1);
    root.style.setProperty('--glow-2', preset.glow2);
    root.style.setProperty('--card-radius', `${store.settings.cardRoundness}px`);
    if (store.settings.appearance === 'dark') {
      root.style.setProperty('--bg', preset.bg);
      root.style.setProperty('--surface', preset.cardDark);
      const themeMeta = document.querySelector('meta[name="theme-color"]');
      if (themeMeta) themeMeta.setAttribute('content', preset.bg);
    } else {
      root.style.setProperty('--bg', '#f3f2ef');
      root.style.setProperty('--surface', preset.cardLight);
      const themeMeta = document.querySelector('meta[name="theme-color"]');
      if (themeMeta) themeMeta.setAttribute('content', '#f3f2ef');
    }
  }, [store.settings]);

  // Keyboard shortcuts (H, ], Esc)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const inInput = target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
      if (e.key === 'Escape') {
        setAddTradeOpen(false);
        setVantageOpen(false);
        setThemesOpen(false);
        setMoreOpen(false);
        setSidebarOpen(false);
        setSelectedTradeId(null);
      } else if (!inInput && e.key.toLowerCase() === 'h') {
        updateSettings({ hideAmounts: !store.settings.hideAmounts });
      } else if (!inInput && e.key === ']') {
        setSidebarOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [store.settings.hideAmounts]);

  const updateSettings = (patch: Partial<JournalSettings>) =>
    setStore((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));

  const addTrade = (trade: Trade) => {
    setStore((prev) => ({ ...prev, trades: [trade, ...prev.trades] }));
    notify(`Logged ${trade.symbol} ${trade.direction}`);
  };

  const updateTrade = (updated: Trade) => {
    setStore((prev) => ({
      ...prev,
      trades: prev.trades.map((t) => (t.id === updated.id ? updated : t)),
    }));
  };

  const deleteTrade = (id: string) => {
    setStore((prev) => ({ ...prev, trades: prev.trades.filter((t) => t.id !== id) }));
    notify('Trade deleted');
  };

  const importVantageTrades = (incoming: Trade[]) => {
    setStore((prev) => ({ ...prev, trades: [...incoming, ...prev.trades] }));
    notify(`Imported ${incoming.length} Vantage trades`);
    setTab('journal');
  };

  const saveNote = (note: Note) => {
    setStore((prev) => {
      const exists = prev.notes.some((n) => n.id === note.id);
      return {
        ...prev,
        notes: exists ? prev.notes.map((n) => (n.id === note.id ? note : n)) : [note, ...prev.notes],
      };
    });
    notify('Note saved');
  };

  const deleteNote = (id: string) => {
    setStore((prev) => ({ ...prev, notes: prev.notes.filter((n) => n.id !== id) }));
    notify('Note deleted');
  };

  const toggleCheck = (id: string) => {
    setStore((prev) => ({
      ...prev,
      checklist: prev.checklist.map((c) => (c.id === id ? { ...c, checked: !c.checked } : c)),
    }));
  };

  const saveChecklist = (labels: string[]) => {
    setStore((prev) => ({
      ...prev,
      checklist: labels.map((label, i) => ({ id: `c-${Date.now()}-${i}`, label, checked: false })),
    }));
    notify('Checklist updated');
  };

  const selectedTrade = selectedTradeId ? store.trades.find((t) => t.id === selectedTradeId) ?? null : null;

  const desktopNav: { id: NavTab; label: string }[] = [
    { id: 'home', label: 'Dashboard' },
    { id: 'journal', label: 'Journal' },
    { id: 'notes', label: 'Notes' },
    { id: 'stats', label: 'Analytics' },
    { id: 'news', label: 'News' },
  ];

  const mobileNav: { id: NavTab | 'more'; label: string; icon: React.ComponentType<any> }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'journal', label: 'Journal', icon: BookOpen },
    { id: 'stats', label: 'Stats', icon: BarChart3 },
    { id: 'news', label: 'News', icon: Newspaper },
    { id: 'more', label: 'More', icon: MoreHorizontal },
  ];

  return (
    <>
      {showSplash && <SplashIntro onDone={() => setShowSplash(false)} />}
      <div className="mercury-bg" />
      <LiquidBackdrop appearance={store.settings.appearance} />
      <div className="mercury-grain" />

      <div className="app-shell">
        {/* Top Header Bar */}
        <header className="sticky top-0 z-30 px-4 sm:px-6 py-3">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
            {/* Brand */}
            <button onClick={() => setTab('home')} className="flex items-center gap-2.5 shrink-0">
              <BrandMark size={30} />
              <span className="brand-word font-bold text-[15px] uppercase tracking-[0.06em]">Kuro</span>
            </button>

            {/* Desktop Center Floating Pill Nav */}
            <nav className="hidden lg:flex m-pill items-center p-1 rounded-full gap-0.5">
              {desktopNav.map((item) => {
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setTab(item.id);
                      if (item.id !== 'journal') setReviewOnly(false);
                    }}
                    className="px-4 py-1.5 rounded-full text-xs font-medium transition"
                    style={{
                      background: active ? 'var(--accent)' : 'transparent',
                      color: active ? 'var(--accent-ink)' : 'var(--text-muted)',
                    }}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>

            {/* Right Utility Pill Cluster */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setAddTradeOpen(true)}
                className="m-btn-accent px-3.5 py-2 rounded-full text-xs flex items-center gap-1 shrink-0 shadow-sm"
                title="Add trade"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Add trade</span>
              </button>

              <div className="m-pill flex items-center p-1 rounded-full gap-0.5">
                <button
                  onClick={() => setVantageOpen(true)}
                  className="hidden sm:flex w-8 h-8 rounded-full items-center justify-center hover:bg-black/5 text-muted hover:text-[var(--text)] transition"
                  title="Import Vantage"
                >
                  <Upload className="w-4 h-4" />
                </button>
                <button
                  onClick={() => updateSettings({ hideAmounts: !store.settings.hideAmounts })}
                  className="hidden sm:flex w-8 h-8 rounded-full items-center justify-center hover:bg-black/5 text-muted hover:text-[var(--text)] transition"
                  title="Hide P&L (H)"
                >
                  {store.settings.hideAmounts ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </button>
                <button
                  onClick={() => setThemesOpen(true)}
                  className="hidden sm:flex w-8 h-8 rounded-full items-center justify-center hover:bg-black/5 text-muted hover:text-[var(--text)] transition"
                  title="Themes"
                >
                  <Palette className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setSidebarOpen(true)}
                  className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-black/5 text-muted hover:text-[var(--text)] transition"
                  title="Today plan & checklist (])"
                >
                  <PanelRightOpen className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setTab('settings')}
                  className="hidden sm:flex w-8 h-8 rounded-full items-center justify-center hover:bg-black/5 text-muted hover:text-[var(--text)] transition"
                  title="Settings"
                >
                  <SettingsIcon className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main key={tab} className="max-w-7xl mx-auto px-4 sm:px-6 pt-2 pb-6 animate-tab-enter">
          {tab === 'home' && (
            <DashboardView
              trades={store.trades}
              settings={store.settings}
              checklist={store.checklist}
              upcomingAlert={upcomingAlert}
              onToggleCheck={toggleCheck}
              onToggleHide={() => updateSettings({ hideAmounts: !store.settings.hideAmounts })}
              onOpenJournal={(rev = false) => {
                setReviewOnly(rev);
                setTab('journal');
              }}
              onOpenAnalytics={() => setTab('stats')}
              onOpenNews={() => setTab('news')}
              onOpenCoach={() => setCoachOpen(true)}
              onSelectTrade={(id) => setSelectedTradeId(id)}
              onOpenSidebar={() => setSidebarOpen(true)}
            />
          )}

          {tab === 'journal' && (
            <JournalView
              trades={store.trades}
              settings={store.settings}
              reviewOnly={reviewOnly}
              onSetReviewOnly={setReviewOnly}
              onAddTrade={() => setAddTradeOpen(true)}
              onOpenVantageImport={() => setVantageOpen(true)}
              onSelectTrade={(id) => setSelectedTradeId(id)}
            />
          )}

          {tab === 'stats' && (
            <AnalyticsView trades={store.trades} tagGroups={store.tagGroups} settings={store.settings} />
          )}

          {tab === 'notes' && (
            <NotesView notes={store.notes} onSave={saveNote} onDelete={deleteNote} />
          )}

          {tab === 'news' && (
            <NewsView
              news={news}
              isLive={newsLive}
              onRefresh={refreshNews}
              refreshing={newsRefreshing}
            />
          )}

          {tab === 'settings' && (
            <SettingsView
              settings={store.settings}
              store={store}
              onUpdateSettings={updateSettings}
              onOpenThemes={() => setThemesOpen(true)}
              onOpenVantageImport={() => setVantageOpen(true)}
              onExportBackup={() => {
                exportBackupJson(store);
                notify('Backup JSON downloaded');
              }}
              onImportBackup={(data) => {
                setStore(data);
                notify('Backup restored');
              }}
              onClearTrades={() => {
                setStore((prev) => ({ ...prev, trades: [] }));
                notify('All trades cleared');
              }}
            />
          )}
        </main>

        {/* Mobile Floating Liquid-Chrome Pill Tab Bar with smooth sliding indicator */}
        <nav
          className="lg:hidden fixed left-1/2 -translate-x-1/2 z-40 m-pill rounded-full p-1.5 w-[calc(100vw-28px)] max-w-[376px] shadow-2xl"
          style={{ bottom: 'calc(10px + env(safe-area-inset-bottom))' }}
        >
          <div className="relative grid grid-cols-5 items-center">
            {(() => {
              const activeIndex = moreOpen || tab === 'notes' || tab === 'settings'
                ? 4
                : Math.max(0, mobileNav.findIndex((m) => m.id === tab));
              return (
                <div
                  aria-hidden="true"
                  className="nav-spring-pill pointer-events-none absolute top-0 bottom-0 left-0 w-1/5 rounded-full"
                  style={{ transform: `translateX(${activeIndex * 100}%)` }}
                />
              );
            })()}
            {mobileNav.map((item) => {
              const Icon = item.icon;
              const active =
                item.id === 'more'
                  ? moreOpen || tab === 'notes' || tab === 'settings'
                  : tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    if (item.id === 'more') setMoreOpen(true);
                    else {
                      setTab(item.id);
                      if (item.id !== 'journal') setReviewOnly(false);
                    }
                  }}
                  className="relative z-10 flex flex-col items-center justify-center min-h-[46px] py-1.5 rounded-full transition-transform duration-150 active:scale-90"
                  style={{
                    color: active ? '#0b0a0c' : 'var(--text-muted)',
                  }}
                >
                  <Icon
                    className={`w-[18px] h-[18px] transition-all duration-300 ${
                      active ? 'nav-icon-active stroke-[2.3]' : 'stroke-[1.8]'
                    }`}
                  />
                  <span
                    className={`text-[10px] mt-0.5 leading-none transition-all duration-300 ${
                      active ? 'font-bold tracking-tight' : 'font-medium'
                    }`}
                  >
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>

      {/* Drawers & Modals */}
      <TodaySidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        plan={store.plan}
        onUpdatePlan={(patch) => setStore((prev) => ({ ...prev, plan: { ...prev.plan, ...patch } }))}
        checklist={store.checklist}
        onToggleCheck={toggleCheck}
        onSaveChecklist={saveChecklist}
        trades={store.trades}
        settings={store.settings}
        onSelectTrade={(id) => setSelectedTradeId(id)}
        onOpenJournal={() => setTab('journal')}
      />

      <MoreSheet
        open={moreOpen}
        onClose={() => setMoreOpen(false)}
        hideAmounts={store.settings.hideAmounts}
        onToggleHide={() => updateSettings({ hideAmounts: !store.settings.hideAmounts })}
        onNavigate={(t) => setTab(t)}
        onOpenVantageImport={() => setVantageOpen(true)}
        onOpenThemes={() => setThemesOpen(true)}
        onOpenSidebar={() => setSidebarOpen(true)}
        onOpenCoach={() => setCoachOpen(true)}
        onExportBackup={() => {
          exportBackupJson(store);
          notify('Backup JSON downloaded');
        }}
      />

      <AddTradeModal
        open={addTradeOpen}
        onClose={() => setAddTradeOpen(false)}
        onSave={addTrade}
        settings={store.settings}
      />

      {selectedTrade && (
        <TradeDetailModal
          trade={selectedTrade}
          allTrades={store.trades}
          tagGroups={store.tagGroups}
          settings={store.settings}
          onClose={() => setSelectedTradeId(null)}
          onUpdate={updateTrade}
          onDelete={deleteTrade}
          onSelectTrade={(id) => setSelectedTradeId(id)}
        />
      )}

      <VantageImportModal
        open={vantageOpen}
        onClose={() => setVantageOpen(false)}
        existingTrades={store.trades}
        settings={store.settings}
        onImport={importVantageTrades}
      />

      <ThemesModal
        open={themesOpen}
        onClose={() => setThemesOpen(false)}
        settings={store.settings}
        onChange={updateSettings}
      />

      <WeeklyCoachModal
        open={coachOpen}
        onClose={() => setCoachOpen(false)}
        trades={store.trades}
        settings={store.settings}
        onSaveToNotes={saveNote}
      />

      {/* Toast */}
      {toast && (
        <div
          className="fixed left-1/2 -translate-x-1/2 z-[60] px-4 py-2 rounded-full text-xs font-medium shadow-xl border animate-fade-in"
          style={{
            top: 'calc(68px + env(safe-area-inset-top))',
            background: 'var(--surface-solid)',
            borderColor: 'var(--accent)',
          }}
        >
          {toast}
        </div>
      )}
    </>
  );
}
