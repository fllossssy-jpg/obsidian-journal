import React, { useRef } from 'react';
import { Download, Upload, Palette, Trash2, FileSpreadsheet } from 'lucide-react';
import { JournalSettings, JournalStore } from '../types';

interface Props {
  settings: JournalSettings;
  store: JournalStore;
  onUpdateSettings: (patch: Partial<JournalSettings>) => void;
  onOpenThemes: () => void;
  onOpenVantageImport: () => void;
  onExportBackup: () => void;
  onImportBackup: (data: JournalStore) => void;
  onClearTrades: () => void;
}

export const SettingsView: React.FC<Props> = ({
  settings,
  onUpdateSettings,
  onOpenThemes,
  onOpenVantageImport,
  onExportBackup,
  onImportBackup,
  onClearTrades,
}) => {
  const backupRef = useRef<HTMLInputElement>(null);

  const handleBackupFile = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (parsed && Array.isArray(parsed.trades)) {
          onImportBackup(parsed);
        }
      } catch {
        alert('Invalid backup JSON file.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-4 max-w-3xl">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="text-xs text-muted mt-0.5">Personal Obsidian Journal · Clean edition (Vantage ready)</p>
      </div>

      {/* Vantage Import */}
      <section className="m-card p-5 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4" style={{ color: 'var(--accent)' }} />
            Vantage MT5 / MT4 Import
          </h2>
          <p className="text-xs text-muted mt-1">Upload HTML or CSV trade history reports with automatic deduplication.</p>
        </div>
        <button onClick={onOpenVantageImport} className="m-btn-accent px-4 py-2 rounded-full text-xs shrink-0">
          Import
        </button>
      </section>

      {/* Journal Rules */}
      <section className="m-card p-5 space-y-4">
        <h2 className="text-xs uppercase tracking-[0.12em] text-muted font-medium">Journal rules</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] text-muted mb-1">Base currency</label>
            <select
              value={settings.baseCurrency}
              onChange={(e) => onUpdateSettings({ baseCurrency: e.target.value as any })}
              className="m-input w-full px-3 py-2 text-xs"
            >
              <option value="USD">$ USD</option>
              <option value="EUR">€ EUR</option>
              <option value="AUD">A$ AUD</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] text-muted mb-1">BE win under ($)</label>
            <input
              type="number"
              value={settings.breakevenWinThreshold}
              onChange={(e) => onUpdateSettings({ breakevenWinThreshold: Number(e.target.value) })}
              className="m-input w-full px-3 py-2 text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] text-muted mb-1">BE loss under ($)</label>
            <input
              type="number"
              value={settings.breakevenLossThreshold}
              onChange={(e) => onUpdateSettings({ breakevenLossThreshold: Number(e.target.value) })}
              className="m-input w-full px-3 py-2 text-xs font-mono"
            />
          </div>
        </div>
      </section>

      {/* Goals */}
      <section className="m-card p-5 space-y-4">
        <h2 className="text-xs uppercase tracking-[0.12em] text-muted font-medium">Goals &amp; Limits</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] text-muted mb-1">Weekly max loss (R)</label>
            <input
              type="number"
              step="0.5"
              value={settings.weeklyMaxLossR}
              onChange={(e) => onUpdateSettings({ weeklyMaxLossR: Number(e.target.value) })}
              className="m-input w-full px-3 py-2 text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] text-muted mb-1">Default 1R risk ($)</label>
            <input
              type="number"
              value={settings.defaultRiskUsd}
              onChange={(e) => onUpdateSettings({ defaultRiskUsd: Number(e.target.value) })}
              className="m-input w-full px-3 py-2 text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] text-muted mb-1">Monthly profit goal ($)</label>
            <input
              type="number"
              value={settings.monthlyGoal}
              onChange={(e) => onUpdateSettings({ monthlyGoal: Number(e.target.value) })}
              className="m-input w-full px-3 py-2 text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] text-muted mb-1">Max trades / day</label>
            <input
              type="number"
              value={settings.maxTradesPerDay}
              onChange={(e) => onUpdateSettings({ maxTradesPerDay: Number(e.target.value) })}
              className="m-input w-full px-3 py-2 text-xs font-mono"
            />
          </div>
        </div>
      </section>

      {/* Appearance */}
      <section className="m-card p-5 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold flex items-center gap-2">
            <Palette className="w-4 h-4" style={{ color: 'var(--accent)' }} />
            Themes &amp; Appearance
          </h2>
          <p className="text-xs text-muted mt-1">
            Current: {settings.themeId} · {settings.appearance} · {settings.pnlColorMode} P&amp;L
          </p>
        </div>
        <button
          onClick={onOpenThemes}
          className="px-4 py-2 rounded-full text-xs border hover:bg-white/10"
          style={{ borderColor: 'var(--border)' }}
        >
          Customize
        </button>
      </section>

      {/* Data & Privacy */}
      <section className="m-card p-5 space-y-3">
        <h2 className="text-xs uppercase tracking-[0.12em] text-muted font-medium">Data &amp; privacy</h2>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={onExportBackup}
            className="px-4 py-2 rounded-full text-xs border flex items-center gap-1.5 hover:bg-white/10"
            style={{ borderColor: 'var(--border)' }}
          >
            <Download className="w-3.5 h-3.5" /> Export Backup (.json)
          </button>
          <button
            onClick={() => backupRef.current?.click()}
            className="px-4 py-2 rounded-full text-xs border flex items-center gap-1.5 hover:bg-white/10"
            style={{ borderColor: 'var(--border)' }}
          >
            <Upload className="w-3.5 h-3.5" /> Restore Backup
          </button>
          <input
            ref={backupRef}
            type="file"
            accept=".json"
            className="hidden"
            onChange={(e) => handleBackupFile(e.target.files?.[0])}
          />
          <button
            onClick={() => {
              if (confirm('Clear all trades and start fresh? (You can export a backup first.)')) {
                onClearTrades();
              }
            }}
            className="px-4 py-2 rounded-full text-xs border border-red-500/30 text-red-400 flex items-center gap-1.5 hover:bg-red-500/10"
          >
            <Trash2 className="w-3.5 h-3.5" /> Start fresh (delete trades)
          </button>
        </div>
        <p className="text-[11px] text-muted">
          All trades, notes, and screenshots are stored locally on your device. No subscriptions, accounts, or discount codes.
        </p>
      </section>
    </div>
  );
};
