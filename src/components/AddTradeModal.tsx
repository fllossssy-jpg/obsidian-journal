import React, { useMemo, useRef, useState } from 'react';
import { ImagePlus, Minus, Plus, X } from 'lucide-react';
import { resolveInstrumentSpec } from '../data/defaults';
import { Direction, JournalSettings, Trade } from '../types';
import { formatHold, formatMoney, pnlColorClass } from '../utils/metrics';

interface Props {
  open: boolean;
  onClose: () => void;
  onSave: (trade: Trade) => void;
  settings: JournalSettings;
}

function toLocalDatetimeInput(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export const AddTradeModal: React.FC<Props> = ({ open, onClose, onSave, settings }) => {
  const [symbol, setSymbol] = useState('NAS100');
  const [direction, setDirection] = useState<Direction>('Long');
  const [size, setSize] = useState(1);
  const [entryPrice, setEntryPrice] = useState('');
  const [exitPrice, setExitPrice] = useState('');
  const [entryTime, setEntryTime] = useState(() => toLocalDatetimeInput(new Date(Date.now() - 30 * 60000)));
  const [exitTime, setExitTime] = useState(() => toLocalDatetimeInput(new Date()));
  const [commissions, setCommissions] = useState('0');
  const [pointValueInput, setPointValueInput] = useState('');
  const [stopLoss, setStopLoss] = useState('');
  const [target, setTarget] = useState('');
  const [screenshotUrl, setScreenshotUrl] = useState<string | null>(null);
  const shotRef = useRef<HTMLInputElement>(null);

  const handleShot = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setScreenshotUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const spec = useMemo(() => resolveInstrumentSpec(symbol || 'NAS100'), [symbol]);
  const pointValue = pointValueInput ? Number(pointValueInput) : spec.pointValue;

  const preview = useMemo(() => {
    const e = Number(entryPrice) || 0;
    const x = Number(exitPrice) || 0;
    const c = Number(commissions) || 0;
    const pts = direction === 'Long' ? x - e : e - x;
    const gross = e && x ? pts * size * pointValue : 0;
    const net = gross - c;
    const mins = Math.max(0, Math.round((new Date(exitTime).getTime() - new Date(entryTime).getTime()) / 60000));
    return { pts, gross, net, mins };
  }, [entryPrice, exitPrice, commissions, direction, size, pointValue, entryTime, exitTime]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!symbol.trim() || !entryPrice || !exitPrice) return;
    const trade: Trade = {
      id: `t-${Date.now()}`,
      symbol: symbol.trim().toUpperCase(),
      direction,
      size: Math.max(0.01, Number(size) || 1),
      entryPrice: Number(entryPrice),
      exitPrice: Number(exitPrice),
      entryTime: new Date(entryTime).toISOString(),
      exitTime: new Date(exitTime).toISOString(),
      commissions: Math.abs(Number(commissions) || 0),
      pointValue: pointValue || 1,
      stopLoss: stopLoss ? Number(stopLoss) : null,
      target: target ? Number(target) : null,
      source: 'Manual',
      reviewed: false,
      plan: null,
      grade: null,
      tags: {},
      notes: '',
      screenshotUrl,
    };
    onSave(trade);
    setEntryPrice('');
    setExitPrice('');
    setStopLoss('');
    setTarget('');
    setScreenshotUrl(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center animate-fade-in">
      <div className="absolute inset-0 bg-black/65 backdrop-blur-sm" onClick={onClose} />
      <form
        onSubmit={handleSubmit}
        className="relative z-10 w-full max-w-lg max-h-[92dvh] flex flex-col rounded-t-[28px] sm:rounded-[28px] border overflow-hidden animate-sheet-up"
        style={{ background: 'var(--surface-solid)', borderColor: 'var(--border)' }}
      >
        {/* Sticky header */}
        <div className="px-5 py-4 border-b flex items-center justify-between" style={{ borderColor: 'var(--border)' }}>
          <h2 className="text-base font-semibold">Add manual trade</h2>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="p-5 overflow-y-auto space-y-5 flex-1">
          {/* Quick Screenshot Attach (Vantage App) */}
          <div className="rounded-2xl border overflow-hidden" style={{ borderColor: 'var(--border)', background: 'var(--surface-hover)' }}>
            {screenshotUrl ? (
              <div className="relative">
                <img src={screenshotUrl} alt="Vantage trade screenshot" className="w-full max-h-40 object-cover" />
                <button
                  type="button"
                  onClick={() => setScreenshotUrl(null)}
                  className="absolute top-2 right-2 px-2.5 py-1 rounded-full text-[11px] bg-black/70 text-white"
                >
                  Убрать
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => shotRef.current?.click()}
                className="w-full py-3.5 px-4 flex items-center justify-center gap-2 text-xs text-muted hover:text-[var(--text)] transition"
              >
                <ImagePlus className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                <span>Загрузить скриншот сделки (Vantage App)</span>
              </button>
            )}
            <input
              ref={shotRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleShot(e.target.files?.[0])}
            />
          </div>

          {/* Core 3 Asset Quick Chips */}
          <div className="flex items-center gap-1.5">
            {['NAS100', 'UK100', 'XAUUSD'].map((sym) => (
              <button
                key={sym}
                type="button"
                onClick={() => setSymbol(sym)}
                className="px-3 py-1 rounded-full text-[11px] font-mono font-medium border transition"
                style={{
                  background: symbol.toUpperCase() === sym ? 'var(--accent)' : 'transparent',
                  color: symbol.toUpperCase() === sym ? 'var(--accent-ink)' : 'var(--text-muted)',
                  borderColor: symbol.toUpperCase() === sym ? 'var(--accent)' : 'var(--border)',
                }}
              >
                {sym}
              </button>
            ))}
          </div>

          {/* Position */}
          <div className="space-y-3">
            <p className="text-[11px] uppercase tracking-[0.12em] text-muted font-medium">Position</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-muted mb-1">Instrument</label>
                <input
                  required
                  value={symbol}
                  onChange={(e) => setSymbol(e.target.value)}
                  placeholder="NAS100"
                  className="m-input w-full px-3 py-2.5 text-sm font-mono uppercase"
                />
              </div>
              <div>
                <label className="block text-[11px] text-muted mb-1">Side</label>
                <div className="grid grid-cols-2 gap-1 p-1 rounded-xl border" style={{ borderColor: 'var(--border)', background: 'var(--surface-hover)' }}>
                  {(['Long', 'Short'] as Direction[]).map((side) => (
                    <button
                      key={side}
                      type="button"
                      onClick={() => setDirection(side)}
                      className="py-1.5 rounded-lg text-xs font-medium transition"
                      style={{
                        background: direction === side ? 'var(--accent)' : 'transparent',
                        color: direction === side ? 'var(--accent-ink)' : 'var(--text-muted)',
                      }}
                    >
                      {side}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-[11px] text-muted mb-1">Size (lots / contracts)</label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSize((s) => Math.max(0.01, Number((s - 0.1).toFixed(2))))}
                  className="w-10 h-10 rounded-xl border flex items-center justify-center hover:bg-white/10"
                  style={{ borderColor: 'var(--border)' }}
                >
                  <Minus className="w-4 h-4" />
                </button>
                <input
                  type="number"
                  step="any"
                  value={size}
                  onChange={(e) => setSize(Number(e.target.value))}
                  className="m-input flex-1 px-3 py-2.5 text-sm font-mono text-center"
                />
                <button
                  type="button"
                  onClick={() => setSize((s) => Number((s + 0.1).toFixed(2)))}
                  className="w-10 h-10 rounded-xl border flex items-center justify-center hover:bg-white/10"
                  style={{ borderColor: 'var(--border)' }}
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Entry & exit */}
          <div className="space-y-3">
            <p className="text-[11px] uppercase tracking-[0.12em] text-muted font-medium">Entry and exit</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-muted mb-1">Entry price</label>
                <input
                  required
                  type="number"
                  step="any"
                  value={entryPrice}
                  onChange={(e) => setEntryPrice(e.target.value)}
                  placeholder="0.00"
                  className="m-input w-full px-3 py-2.5 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] text-muted mb-1">Exit price</label>
                <input
                  required
                  type="number"
                  step="any"
                  value={exitPrice}
                  onChange={(e) => setExitPrice(e.target.value)}
                  placeholder="0.00"
                  className="m-input w-full px-3 py-2.5 text-sm font-mono"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-muted mb-1">Entry time</label>
                <input
                  type="datetime-local"
                  value={entryTime}
                  onChange={(e) => setEntryTime(e.target.value)}
                  className="m-input w-full px-2.5 py-2 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] text-muted mb-1">Exit time</label>
                <input
                  type="datetime-local"
                  value={exitTime}
                  onChange={(e) => setExitTime(e.target.value)}
                  className="m-input w-full px-2.5 py-2 text-xs font-mono"
                />
              </div>
            </div>
          </div>

          {/* Costs & risk */}
          <div className="space-y-3">
            <p className="text-[11px] uppercase tracking-[0.12em] text-muted font-medium">Costs and risk</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-muted mb-1">Commissions ({settings.baseCurrency})</label>
                <input
                  type="number"
                  step="any"
                  value={commissions}
                  onChange={(e) => setCommissions(e.target.value)}
                  className="m-input w-full px-3 py-2.5 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] text-muted mb-1">Point value ($)</label>
                <input
                  type="number"
                  step="any"
                  value={pointValueInput}
                  onChange={(e) => setPointValueInput(e.target.value)}
                  placeholder={`Auto · ${spec.pointValue}`}
                  className="m-input w-full px-3 py-2.5 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] text-muted mb-1">Stop loss</label>
                <input
                  type="number"
                  step="any"
                  value={stopLoss}
                  onChange={(e) => setStopLoss(e.target.value)}
                  placeholder="Optional"
                  className="m-input w-full px-3 py-2.5 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] text-muted mb-1">Target</label>
                <input
                  type="number"
                  step="any"
                  value={target}
                  onChange={(e) => setTarget(e.target.value)}
                  placeholder="Optional"
                  className="m-input w-full px-3 py-2.5 text-sm font-mono"
                />
              </div>
            </div>
          </div>

          {/* Live Trade Preview Card */}
          <div className="rounded-2xl p-4 border space-y-2" style={{ borderColor: 'var(--border)', background: 'var(--surface-hover)' }}>
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold">{symbol.toUpperCase() || '—'}</span>
              <span className="text-muted">{spec.name}</span>
            </div>
            <div className="grid grid-cols-3 gap-2 pt-2 border-t text-xs font-mono" style={{ borderColor: 'var(--border)' }}>
              <div>
                <p className="text-[10px] text-muted">Duration</p>
                <p className="mt-0.5">{formatHold(preview.mins)}</p>
              </div>
              <div>
                <p className="text-[10px] text-muted">Points</p>
                <p className="mt-0.5">{preview.pts.toFixed(2)}</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] text-muted">Est. Net P&amp;L</p>
                <p className={`mt-0.5 font-semibold ${pnlColorClass(preview.net, settings.pnlColorMode)}`}>
                  {formatMoney(preview.net, settings, { signed: true })}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Sticky Footer */}
        <div
          className="px-5 py-3.5 border-t flex items-center justify-end gap-2"
          style={{ borderColor: 'var(--border)', paddingBottom: 'max(14px, env(safe-area-inset-bottom))' }}
        >
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-full text-xs text-muted hover:bg-white/5">
            Cancel
          </button>
          <button type="submit" className="m-btn-accent px-5 py-2.5 rounded-full text-xs flex items-center gap-1.5">
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" /> Add trade
          </button>
        </div>
      </form>
    </div>
  );
};
