import React, { useState } from 'react';
import { Check, Edit3, Plus, X, ArrowRight } from 'lucide-react';
import { ChecklistItem, DailyPlan, JournalSettings, Trade } from '../types';
import { calcNetPnl, formatMoney, pnlColorClass } from '../utils/metrics';

interface Props {
  open: boolean;
  onClose: () => void;
  plan: DailyPlan;
  onUpdatePlan: (patch: Partial<DailyPlan>) => void;
  checklist: ChecklistItem[];
  onToggleCheck: (id: string) => void;
  onSaveChecklist: (labels: string[]) => void;
  trades: Trade[];
  settings: JournalSettings;
  onSelectTrade: (id: string) => void;
  onOpenJournal: () => void;
}

export const TodaySidebar: React.FC<Props> = ({
  open,
  onClose,
  plan,
  onUpdatePlan,
  checklist,
  onToggleCheck,
  onSaveChecklist,
  trades,
  settings,
  onSelectTrade,
  onOpenJournal,
}) => {
  const [editingList, setEditingList] = useState(false);
  const [draftList, setDraftList] = useState('');

  if (!open) return null;

  const recentTrades = [...trades]
    .sort((a, b) => new Date(b.entryTime).getTime() - new Date(a.entryTime).getTime())
    .slice(0, 6);

  const checkedCount = checklist.filter((c) => c.checked).length;

  const startEdit = () => {
    setDraftList(checklist.map((c) => c.label).join('\n'));
    setEditingList(true);
  };

  const commitEdit = () => {
    const lines = draftList
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    onSaveChecklist(lines);
    setEditingList(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end animate-fade-in">
      <div className="absolute inset-0 bg-black/55 backdrop-blur-sm" onClick={onClose} />
      <aside
        className="relative z-10 h-full w-full max-w-[360px] flex flex-col border-l overflow-y-auto"
        style={{
          background: 'var(--surface-solid)',
          borderColor: 'var(--border)',
          paddingTop: 'max(16px, env(safe-area-inset-top))',
          paddingBottom: 'max(24px, env(safe-area-inset-bottom))',
        }}
      >
        <div className="px-5 pb-4 flex items-center justify-between border-b" style={{ borderColor: 'var(--border)' }}>
          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] text-muted font-medium">Today</p>
            <h2 className="text-lg font-semibold mt-0.5">
              {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/10 transition"
            aria-label="Close sidebar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-6 flex-1">
          {/* The Plan */}
          <section className="space-y-3">
            <h3 className="text-xs uppercase tracking-[0.12em] text-muted font-medium">The plan</h3>
            {[
              { key: 'bias', label: 'Bias', placeholder: 'HTF direction & draw on liquidity…' },
              { key: 'keyLevels', label: 'Key levels', placeholder: 'PDH/PDL, FVG, session highs…' },
              { key: 'ruleReminders', label: 'Rule reminders', placeholder: 'Max risk, A+ only…' },
              { key: 'avoid', label: 'Avoid', placeholder: 'News windows, chop, revenge…' },
            ].map((field) => (
              <div key={field.key}>
                <label className="block text-[11px] text-muted mb-1">{field.label}</label>
                <textarea
                  rows={2}
                  value={(plan as any)[field.key] || ''}
                  onChange={(e) => onUpdatePlan({ [field.key]: e.target.value })}
                  placeholder={field.placeholder}
                  className="m-input w-full px-3 py-2 text-xs leading-relaxed resize-none"
                />
              </div>
            ))}
          </section>

          {/* Daily Checklist */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h3 className="text-xs uppercase tracking-[0.12em] text-muted font-medium">Checklist</h3>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded-full border" style={{ borderColor: 'var(--border)' }}>
                  {checkedCount}/{checklist.length}
                </span>
              </div>
              <button
                onClick={editingList ? commitEdit : startEdit}
                className="text-xs text-muted hover:text-[var(--text)] flex items-center gap-1"
              >
                <Edit3 className="w-3 h-3" />
                {editingList ? 'Save' : 'Edit'}
              </button>
            </div>

            {editingList ? (
              <div className="space-y-2">
                <p className="text-[11px] text-muted">One item per line. Ticks reset every day.</p>
                <textarea
                  rows={5}
                  value={draftList}
                  onChange={(e) => setDraftList(e.target.value)}
                  className="m-input w-full px-3 py-2 text-xs font-mono leading-relaxed"
                />
                <div className="flex gap-2 justify-end">
                  <button
                    onClick={() => setEditingList(false)}
                    className="px-3 py-1.5 rounded-full text-xs text-muted hover:bg-white/5"
                  >
                    Cancel
                  </button>
                  <button onClick={commitEdit} className="m-btn-accent px-3 py-1.5 rounded-full text-xs flex items-center gap-1">
                    <Plus className="w-3 h-3" /> Save
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-1.5">
                {checklist.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => onToggleCheck(item.id)}
                    className="w-full flex items-start gap-2.5 text-left p-2.5 rounded-xl transition hover:bg-white/5 border"
                    style={{ borderColor: item.checked ? 'var(--accent)' : 'var(--border)' }}
                  >
                    <span
                      className="mt-0.5 w-4 h-4 rounded-md flex items-center justify-center shrink-0 border transition"
                      style={{
                        background: item.checked ? 'var(--accent)' : 'transparent',
                        borderColor: item.checked ? 'var(--accent)' : 'var(--border-strong)',
                        color: 'var(--accent-ink)',
                      }}
                    >
                      {item.checked && <Check className="w-3 h-3 stroke-[3]" />}
                    </span>
                    <span className={`text-xs leading-snug ${item.checked ? 'line-through text-muted' : ''}`}>
                      {item.label}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Recent Trades */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs uppercase tracking-[0.12em] text-muted font-medium">Recent trades</h3>
              <button
                onClick={() => {
                  onOpenJournal();
                  onClose();
                }}
                className="text-xs text-muted hover:text-[var(--text)] flex items-center gap-1"
              >
                All trades <ArrowRight className="w-3 h-3" />
              </button>
            </div>
            <div className="space-y-1">
              {recentTrades.length === 0 ? (
                <p className="text-xs text-muted py-3">No trades logged yet.</p>
              ) : (
                recentTrades.map((t) => {
                  const net = calcNetPnl(t);
                  return (
                    <button
                      key={t.id}
                      onClick={() => {
                        onSelectTrade(t.id);
                        onClose();
                      }}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-white/5 transition text-left"
                    >
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-medium">{t.symbol}</span>
                          <span
                            className="text-[10px] px-1.5 py-0.5 rounded-full font-mono"
                            style={{ background: 'var(--surface-hover)' }}
                          >
                            {t.direction}
                          </span>
                        </div>
                        <span className="text-[11px] text-muted font-mono">
                          {new Date(t.entryTime).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                        </span>
                      </div>
                      <span className={`text-xs font-mono font-medium ${pnlColorClass(net, settings.pnlColorMode)}`}>
                        {formatMoney(net, settings, { signed: true })}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </section>
        </div>
      </aside>
    </div>
  );
};
