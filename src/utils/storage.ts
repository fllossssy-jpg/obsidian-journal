import { INITIAL_STORE, todayStr } from '../data/defaults';
import { JournalStore } from '../types';

const STORAGE_KEY = 'obsidian_journal_clean_v1';

export function loadStore(): JournalStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STORE;
    const parsed = JSON.parse(raw) as Partial<JournalStore>;
    const today = todayStr();
    const plan = parsed.plan ?? INITIAL_STORE.plan;
    // Auto-reset daily checklist ticks when a new day starts (Mercury behavior)
    const checklist = (parsed.checklist ?? INITIAL_STORE.checklist).map((item) =>
      plan.checklistDate !== today ? { ...item, checked: false } : item
    );
    const trades = (parsed.trades ?? INITIAL_STORE.trades).map((t) => ({
      ...t,
      symbol: t.symbol === 'USTEC' ? 'NAS100' : t.symbol,
    }));
    const styleVerKey = 'kuro_style_2093_applied';
    const rawSettings = { ...INITIAL_STORE.settings, ...(parsed.settings ?? {}) };
    if (!localStorage.getItem(styleVerKey)) {
      rawSettings.appearance = 'dark';
      rawSettings.themeId = 'aurora';
      rawSettings.accentColor = '#B8FF2C';
      rawSettings.cardRoundness = 16;
      localStorage.setItem(styleVerKey, '1');
    }
    return {
      trades,
      tagGroups: parsed.tagGroups ?? INITIAL_STORE.tagGroups,
      notes: parsed.notes ?? INITIAL_STORE.notes,
      plan: { ...plan, checklistDate: today },
      checklist,
      settings: rawSettings,
    };
  } catch {
    return INITIAL_STORE;
  }
}

export function saveStore(store: JournalStore): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch (e) {
    console.warn('Failed to persist Obsidian store:', e);
  }
}

export function exportBackupJson(store: JournalStore): void {
  const blob = new Blob([JSON.stringify(store, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `kuro-backup-${todayStr()}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
