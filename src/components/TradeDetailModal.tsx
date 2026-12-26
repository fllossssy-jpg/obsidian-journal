import React, { useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  Trash2,
  X,
  Check,
} from 'lucide-react';
import { Grade, JournalSettings, Outcome, PlanStatus, TagGroup, Trade } from '../types';
import {
  calcGrossPnl,
  calcHoldMinutes,
  calcMercuryScale,
  calcNetPnl,
  calcPlannedR,
  calcPoints,
  calcRealizedR,
  calcRisk,
  formatHold,
  formatMoney,
  getOutcome,
  pnlColorClass,
} from '../utils/metrics';

interface Props {
  trade: Trade;
  allTrades: Trade[];
  tagGroups: TagGroup[];
  settings: JournalSettings;
  onClose: () => void;
  onUpdate: (updated: Trade) => void;
  onDelete: (id: string) => void;
  onSelectTrade: (id: string) => void;
}

const GRADES: Exclude<Grade, null>[] = ['A+', 'A', 'B', 'C', 'D', 'F'];

export const TradeDetailModal: React.FC<Props> = ({
  trade,
  allTrades,
  tagGroups,
  settings,
  onClose,
  onUpdate,
  onDelete,
  onSelectTrade,
}) => {
  const [infoTab, setInfoTab] = useState<'details' | 'executions'>('details');
  const [tagSearch, setTagSearch] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const sorted = useMemo(
    () => [...allTrades].sort((a, b) => new Date(b.entryTime).getTime() - new Date(a.entryTime).getTime()),
    [allTrades]
  );
  const idx = sorted.findIndex((t) => t.id === trade.id);

  const net = calcNetPnl(trade);
  const gross = calcGrossPnl(trade);
  const pts = calcPoints(trade);
  const risk = calcRisk(trade);
  const realizedR = calcRealizedR(trade);
  const plannedR = calcPlannedR(trade);
  const hold = formatHold(calcHoldMinutes(trade));
  const outcome = getOutcome(trade, settings);
  const scale = calcMercuryScale(trade, settings);

  const patch = (partial: Partial<Trade>) => {
    onUpdate({ ...trade, ...partial, reviewed: true });
  };

  const toggleTag = (group: TagGroup, option: string) => {
    const current = trade.tags?.[group.id] ?? [];
    let next: string[];
    if (group.mode === 'single') {
      next = current.includes(option) ? [] : [option];
    } else {
      next = current.includes(option) ? current.filter((o) => o !== option) : [...current, option];
    }
    patch({ tags: { ...trade.tags, [group.id]: next } });
  };

  const handleImageUpload = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        patch({ screenshotUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center animate-fade-in">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div
        className="relative z-10 w-full max-w-4xl max-h-[94dvh] flex flex-col rounded-t-[28px] sm:rounded-[28px] border overflow-hidden animate-sheet-up"
        style={{ background: 'var(--surface-solid)', borderColor: 'var(--border)' }}
      >
        {/* Top bar */}
        <div className="px-4 sm:px-6 py-3.5 border-b flex items-center justify-between gap-2" style={{ borderColor: 'var(--border)' }}>
          <div className="flex items-center gap-2">
            <button
              disabled={idx <= 0}
              onClick={() => idx > 0 && onSelectTrade(sorted[idx - 1].id)}
              className="w-8 h-8 rounded-full border flex items-center justify-center disabled:opacity-30 hover:bg-white/10"
              style={{ borderColor: 'var(--border)' }}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-mono text-muted">
              {idx + 1} of {sorted.length}
            </span>
            <button
              disabled={idx >= sorted.length - 1}
              onClick={() => idx < sorted.length - 1 && onSelectTrade(sorted[idx + 1].id)}
              className="w-8 h-8 rounded-full border flex items-center justify-center disabled:opacity-30 hover:bg-white/10"
              style={{ borderColor: 'var(--border)' }}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => patch({ reviewed: !trade.reviewed })}
              className="px-3 py-1.5 rounded-full text-xs border flex items-center gap-1.5 transition"
              style={{
                borderColor: trade.reviewed ? 'var(--pos)' : 'var(--border)',
                color: trade.reviewed ? 'var(--pos)' : 'var(--text-muted)',
              }}
            >
              <Check className="w-3.5 h-3.5" />
              {trade.reviewed ? 'Reviewed' : 'Mark reviewed'}
            </button>
            <button
              onClick={() => {
                if (confirm('Delete this trade?')) {
                  onDelete(trade.id);
                  onClose();
                }
              }}
              className="w-8 h-8 rounded-full flex items-center justify-center text-muted hover:text-red-400 hover:bg-white/10"
              title="Delete trade"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/10"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left column */}
            <div className="lg:col-span-7 space-y-4">
              {/* Header */}
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-2xl font-semibold tracking-tight">{trade.symbol}</h2>
                    <span
                      className="text-xs font-mono uppercase px-2.5 py-0.5 rounded-full"
                      style={{ background: 'var(--surface-hover)' }}
                    >
                      {trade.direction}
                    </span>
                  </div>
                  <p className="text-xs text-muted font-mono mt-1">
                    {new Date(trade.entryTime).toLocaleString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                      hour12: false,
                    })}{' '}
                    · {trade.source} · Held {hold}
                  </p>
                </div>

                <div className="text-right">
                  <p className={`text-2xl font-mono font-semibold ${pnlColorClass(net, settings.pnlColorMode)}`}>
                    {formatMoney(net, settings, { signed: true })}
                  </p>
                  <p className="text-[11px] font-mono text-muted">
                    Gross {formatMoney(gross, settings, { signed: true })} · Fees {formatMoney(-trade.commissions, settings)}
                  </p>
                </div>
              </div>

              {/* Metrics strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="rounded-2xl p-3 border" style={{ borderColor: 'var(--border)', background: 'var(--surface-hover)' }}>
                  <p className="text-[10px] uppercase tracking-wider text-muted">Obsidian scale</p>
                  <p className="text-base font-mono font-semibold mt-0.5">
                    {scale.score} <span className="text-xs text-muted font-sans font-normal">· {scale.label}</span>
                  </p>
                  <div className="h-1 rounded-full mt-2 bg-white/10 overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${scale.score}%`, background: 'var(--accent)' }} />
                  </div>
                </div>
                <div className="rounded-2xl p-3 border" style={{ borderColor: 'var(--border)', background: 'var(--surface-hover)' }}>
                  <p className="text-[10px] uppercase tracking-wider text-muted">Realized R</p>
                  <p className="text-base font-mono font-semibold mt-0.5">
                    {realizedR !== null ? `${realizedR >= 0 ? '+' : ''}${realizedR.toFixed(2)}R` : '—'}
                  </p>
                  <p className="text-[10px] font-mono text-muted mt-0.5">
                    {plannedR !== null ? `Planned ${plannedR.toFixed(2)}R` : 'No SL/TP'}
                  </p>
                </div>
                <div className="rounded-2xl p-3 border" style={{ borderColor: 'var(--border)', background: 'var(--surface-hover)' }}>
                  <p className="text-[10px] uppercase tracking-wider text-muted">Points</p>
                  <p className="text-base font-mono font-semibold mt-0.5">{pts >= 0 ? `+${pts.toFixed(2)}` : pts.toFixed(2)}</p>
                  <p className="text-[10px] font-mono text-muted mt-0.5">Size {trade.size}</p>
                </div>
                <div className="rounded-2xl p-3 border" style={{ borderColor: 'var(--border)', background: 'var(--surface-hover)' }}>
                  <p className="text-[10px] uppercase tracking-wider text-muted">Entry → Exit</p>
                  <p className="text-xs font-mono font-semibold mt-1">{trade.entryPrice}</p>
                  <p className="text-xs font-mono text-muted">→ {trade.exitPrice}</p>
                </div>
              </div>

              {/* Screenshot Upload / Display */}
              <div className="rounded-2xl border overflow-hidden" style={{ borderColor: 'var(--border)', background: 'var(--surface-hover)' }}>
                {trade.screenshotUrl ? (
                  <div className="relative">
                    <img src={trade.screenshotUrl} alt="Trade chart" className="w-full max-h-64 object-cover" />
                    <button
                      onClick={() => patch({ screenshotUrl: null })}
                      className="absolute top-2 right-2 px-2.5 py-1 rounded-full text-[11px] bg-black/70 text-white hover:bg-black"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="w-full py-7 flex flex-col items-center justify-center gap-1.5 text-muted hover:text-[var(--text)] transition"
                  >
                    <ImagePlus className="w-5 h-5" />
                    <span className="text-xs font-medium">Attach chart screenshot</span>
                    <span className="text-[11px]">Tap to choose from iPhone Photos or desktop</span>
                  </button>
                )}
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleImageUpload(e.target.files?.[0])}
                />
              </div>

              {/* Notes */}
              <div>
                <label className="block text-[11px] uppercase tracking-[0.12em] text-muted font-medium mb-1.5">
                  Notes
                </label>
                <textarea
                  rows={4}
                  value={trade.notes}
                  onChange={(e) => patch({ notes: e.target.value })}
                  placeholder="Why did you take it? What did you see? What would you do differently?"
                  className="m-input w-full px-3.5 py-3 text-sm leading-relaxed resize-none"
                />
              </div>

              {/* Details / Executions tabs */}
              <div className="rounded-2xl border overflow-hidden" style={{ borderColor: 'var(--border)' }}>
                <div className="flex border-b px-2 pt-2 gap-1" style={{ borderColor: 'var(--border)', background: 'var(--surface-hover)' }}>
                  {(['details', 'executions'] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => setInfoTab(t)}
                      className="px-3.5 py-2 text-xs font-medium rounded-t-xl capitalize transition"
                      style={{
                        background: infoTab === t ? 'var(--surface-solid)' : 'transparent',
                        color: infoTab === t ? 'var(--text)' : 'var(--text-muted)',
                      }}
                    >
                      {t}
                    </button>
                  ))}
                </div>
                {infoTab === 'details' ? (
                  <div className="p-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[10px] text-muted mb-1">Stop loss</label>
                      <input
                        type="number"
                        step="any"
                        value={trade.stopLoss ?? ''}
                        onChange={(e) => patch({ stopLoss: e.target.value ? Number(e.target.value) : null })}
                        placeholder="Optional"
                        className="m-input w-full px-2.5 py-1.5 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-muted mb-1">Target</label>
                      <input
                        type="number"
                        step="any"
                        value={trade.target ?? ''}
                        onChange={(e) => patch({ target: e.target.value ? Number(e.target.value) : null })}
                        placeholder="Optional"
                        className="m-input w-full px-2.5 py-1.5 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-muted mb-1">Risk override ($)</label>
                      <input
                        type="number"
                        step="any"
                        value={trade.riskOverride ?? ''}
                        onChange={(e) => patch({ riskOverride: e.target.value ? Number(e.target.value) : null })}
                        placeholder={risk ? risk.toFixed(2) : 'Auto'}
                        className="m-input w-full px-2.5 py-1.5 text-xs font-mono"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="p-4 overflow-x-auto">
                    <table className="w-full text-xs font-mono">
                      <thead>
                        <tr className="text-muted text-left border-b" style={{ borderColor: 'var(--border)' }}>
                          <th className="pb-2">Time</th>
                          <th className="pb-2">Side</th>
                          <th className="pb-2">Qty</th>
                          <th className="pb-2">Price</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y" style={{ borderColor: 'var(--border)' }}>
                        <tr>
                          <td className="py-2">{new Date(trade.entryTime).toLocaleTimeString('en-US', { hour12: false })}</td>
                          <td className="py-2">{trade.direction === 'Long' ? 'Buy' : 'Sell'}</td>
                          <td className="py-2">{trade.size}</td>
                          <td className="py-2">{trade.entryPrice}</td>
                        </tr>
                        <tr>
                          <td className="py-2">{new Date(trade.exitTime).toLocaleTimeString('en-US', { hour12: false })}</td>
                          <td className="py-2">{trade.direction === 'Long' ? 'Sell' : 'Buy'}</td>
                          <td className="py-2">{trade.size}</td>
                          <td className="py-2">{trade.exitPrice}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            {/* Right column: Review & Tagging */}
            <div className="lg:col-span-5 space-y-4">
              {/* Result */}
              <div>
                <p className="text-[11px] uppercase tracking-[0.12em] text-muted font-medium mb-1.5">Result</p>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['Win', 'Breakeven', 'Loss'] as Outcome[]).map((res) => (
                    <button
                      key={res}
                      onClick={() => patch({ resultOverride: res })}
                      className="py-2 rounded-xl text-xs font-medium border transition"
                      style={{
                        background: outcome === res ? 'var(--accent)' : 'var(--surface-hover)',
                        color: outcome === res ? 'var(--accent-ink)' : 'var(--text-muted)',
                        borderColor: outcome === res ? 'var(--accent)' : 'var(--border)',
                      }}
                    >
                      {res}
                    </button>
                  ))}
                </div>
              </div>

              {/* Plan */}
              <div>
                <p className="text-[11px] uppercase tracking-[0.12em] text-muted font-medium mb-1.5">Plan</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['Followed', 'Off plan'] as Exclude<PlanStatus, null>[]).map((pl) => (
                    <button
                      key={pl}
                      onClick={() => patch({ plan: trade.plan === pl ? null : pl })}
                      className="py-2 rounded-xl text-xs font-medium border transition"
                      style={{
                        background: trade.plan === pl ? 'var(--accent)' : 'var(--surface-hover)',
                        color: trade.plan === pl ? 'var(--accent-ink)' : 'var(--text-muted)',
                        borderColor: trade.plan === pl ? 'var(--accent)' : 'var(--border)',
                      }}
                    >
                      {pl}
                    </button>
                  ))}
                </div>
              </div>

              {/* Grade */}
              <div>
                <p className="text-[11px] uppercase tracking-[0.12em] text-muted font-medium mb-1.5">Grade</p>
                <div className="grid grid-cols-6 gap-1.5">
                  {GRADES.map((g) => (
                    <button
                      key={g}
                      onClick={() => patch({ grade: trade.grade === g ? null : g })}
                      className="py-2 rounded-xl text-xs font-mono font-semibold border transition"
                      style={{
                        background: trade.grade === g ? 'var(--accent)' : 'var(--surface-hover)',
                        color: trade.grade === g ? 'var(--accent-ink)' : 'var(--text-muted)',
                        borderColor: trade.grade === g ? 'var(--accent)' : 'var(--border)',
                      }}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tag Search */}
              <input
                value={tagSearch}
                onChange={(e) => setTagSearch(e.target.value)}
                placeholder="Find a tag…"
                className="m-input w-full px-3 py-2 text-xs"
              />

              {/* Tag Groups */}
              <div className="space-y-3.5">
                {tagGroups.map((group) => {
                  const q = tagSearch.trim().toLowerCase();
                  const opts = q ? group.options.filter((o) => o.toLowerCase().includes(q)) : group.options;
                  if (opts.length === 0) return null;
                  const selected = trade.tags?.[group.id] ?? [];
                  return (
                    <div key={group.id}>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[11px] font-medium text-muted">{group.name}</span>
                        <span className="text-[10px] text-muted italic">
                          {group.mode === 'single' ? 'pick one' : 'any'}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {opts.map((opt) => {
                          const active = selected.includes(opt);
                          return (
                            <button
                              key={opt}
                              onClick={() => toggleTag(group, opt)}
                              className="px-2.5 py-1 rounded-full text-[11px] font-medium border transition"
                              style={{
                                background: active ? 'var(--accent)' : 'var(--surface-hover)',
                                color: active ? 'var(--accent-ink)' : 'var(--text-muted)',
                                borderColor: active ? 'var(--accent)' : 'var(--border)',
                              }}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
