import React, { useMemo, useState } from 'react';
import { Plus, Search, Upload, ChevronDown, ChevronRight } from 'lucide-react';
import { JournalSettings, Trade } from '../types';
import {
  calcHoldMinutes,
  calcNetPnl,
  computeSummaryStats,
  formatHold,
  formatMoney,
  getOutcome,
  pnlColorClass,
} from '../utils/metrics';

interface Props {
  trades: Trade[];
  settings: JournalSettings;
  reviewOnly: boolean;
  onSetReviewOnly: (v: boolean) => void;
  onAddTrade: () => void;
  onOpenVantageImport: () => void;
  onSelectTrade: (id: string) => void;
}

export const JournalView: React.FC<Props> = ({
  trades,
  settings,
  reviewOnly,
  onSetReviewOnly,
  onAddTrade,
  onOpenVantageImport,
  onSelectTrade,
}) => {
  const [query, setQuery] = useState('');
  const [outcomeFilter, setOutcomeFilter] = useState<'all' | 'Win' | 'Breakeven' | 'Loss'>('all');
  const [dirFilter, setDirFilter] = useState<'all' | 'Long' | 'Short'>('all');
  const [collapsedDays, setCollapsedDays] = useState<Record<string, boolean>>({});

  const toReviewCount = useMemo(() => trades.filter((t) => !t.reviewed).length, [trades]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return trades
      .filter((t) => {
        if (reviewOnly && t.reviewed) return false;
        if (outcomeFilter !== 'all' && getOutcome(t, settings) !== outcomeFilter) return false;
        if (dirFilter !== 'all' && t.direction !== dirFilter) return false;
        if (q) {
          const tagText = Object.values(t.tags).flat().join(' ').toLowerCase();
          const hay = `${t.symbol} ${t.notes} ${t.source} ${tagText}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => new Date(b.entryTime).getTime() - new Date(a.entryTime).getTime());
  }, [trades, reviewOnly, outcomeFilter, dirFilter, query, settings]);

  const stats = useMemo(() => computeSummaryStats(filtered, settings), [filtered, settings]);

  // Group by Day
  const groupedDays = useMemo(() => {
    const map = new Map<string, Trade[]>();
    for (const t of filtered) {
      const key = t.entryTime.slice(0, 10);
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(t);
    }
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [filtered]);

  const toggleDay = (key: string) =>
    setCollapsedDays((prev) => ({ ...prev, [key]: !prev[key] }));

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="text-2xl font-semibold tracking-tight">Journal</h1>
          <button
            onClick={() => onSetReviewOnly(!reviewOnly)}
            className="text-xs px-3 py-1 rounded-full border font-medium transition"
            style={{
              background: reviewOnly ? 'var(--accent)' : 'var(--surface-hover)',
              color: reviewOnly ? 'var(--accent-ink)' : 'var(--text)',
              borderColor: reviewOnly ? 'var(--accent)' : 'var(--border)',
            }}
          >
            To review {toReviewCount}
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onOpenVantageImport}
            className="px-3.5 py-2 rounded-full text-xs font-medium border flex items-center gap-1.5 hover:bg-white/10 transition"
            style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}
          >
            <Upload className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
            Import Vantage
          </button>
          <button
            onClick={onAddTrade}
            className="m-btn-accent px-4 py-2 rounded-full text-xs flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            Add trade
          </button>
        </div>
      </div>

      {reviewOnly && (
        <div className="m-card px-4 py-3 text-xs text-muted border" style={{ borderColor: 'var(--accent)' }}>
          Grade it, tag the setup or write a line, and it leaves the queue. Start with the latest trade.
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
        {[
          {
            label: 'Net P&L',
            value: formatMoney(stats.netPnl, settings, { signed: true }),
            cls: pnlColorClass(stats.netPnl, settings.pnlColorMode),
          },
          {
            label: 'Trades',
            value: `${stats.count}`,
            sub: `${stats.wins}W · ${stats.losses}L`,
          },
          {
            label: 'Win rate',
            value: `${stats.winRate.toFixed(1)}%`,
            sub: `${stats.greenDays}G · ${stats.redDays}R days`,
          },
          {
            label: 'Profit factor',
            value: stats.profitFactor === 99.9 ? '∞' : stats.profitFactor.toFixed(2),
            sub: `${formatMoney(stats.expectancy, settings, { signed: true })}/trade`,
          },
          {
            label: 'Avg hold',
            value: formatHold(stats.avgHoldMin),
            sub: stats.avgR !== null ? `Avg ${stats.avgR.toFixed(2)}R` : 'No SL data',
          },
        ].map((k) => (
          <div key={k.label} className="m-card p-3.5">
            <p className="text-[11px] text-muted">{k.label}</p>
            <p className={`text-lg font-mono font-semibold mt-0.5 ${k.cls ?? ''}`}>{k.value}</p>
            {k.sub && <p className="text-[10px] font-mono text-muted mt-0.5">{k.sub}</p>}
          </div>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="m-card p-3 flex flex-col sm:flex-row gap-2.5 sm:items-center sm:justify-between">
        <div className="relative flex-1 min-w-0">
          <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search symbols, notes, tags…"
            className="m-input w-full pl-9 pr-3 py-2 text-xs"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          <div className="inline-flex rounded-full p-0.5 border" style={{ borderColor: 'var(--border)', background: 'var(--surface-hover)' }}>
            {(['all', 'Win', 'Breakeven', 'Loss'] as const).map((o) => (
              <button
                key={o}
                onClick={() => setOutcomeFilter(o)}
                className="px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap transition"
                style={{
                  background: outcomeFilter === o ? 'var(--accent)' : 'transparent',
                  color: outcomeFilter === o ? 'var(--accent-ink)' : 'var(--text-muted)',
                }}
              >
                {o === 'all' ? 'All' : o === 'Breakeven' ? 'BE' : o === 'Win' ? 'Wins' : 'Losses'}
              </button>
            ))}
          </div>

          <div className="inline-flex rounded-full p-0.5 border" style={{ borderColor: 'var(--border)', background: 'var(--surface-hover)' }}>
            {(['all', 'Long', 'Short'] as const).map((d) => (
              <button
                key={d}
                onClick={() => setDirFilter(d)}
                className="px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap transition"
                style={{
                  background: dirFilter === d ? 'var(--accent)' : 'transparent',
                  color: dirFilter === d ? 'var(--accent-ink)' : 'var(--text-muted)',
                }}
              >
                {d === 'all' ? 'Both' : d}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Grouped Trade List */}
      <div className="space-y-3">
        {groupedDays.length === 0 ? (
          <div className="m-card p-10 text-center">
            <p className="text-sm font-medium">No trades match these filters</p>
            <p className="text-xs text-muted mt-1">Log a trade manually or import your Vantage MT5 history.</p>
          </div>
        ) : (
          groupedDays.map(([dateKey, dayTrades]) => {
            const collapsed = !!collapsedDays[dateKey];
            const dayPnl = dayTrades.reduce((s, t) => s + calcNetPnl(t), 0);
            const dayWins = dayTrades.filter((t) => getOutcome(t, settings) === 'Win').length;
            const dayLosses = dayTrades.filter((t) => getOutcome(t, settings) === 'Loss').length;
            const label = new Date(`${dateKey}T12:00:00`).toLocaleDateString('en-US', {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            });

            return (
              <div key={dateKey} className="m-card overflow-hidden">
                <button
                  onClick={() => toggleDay(dateKey)}
                  className="w-full px-4 py-3 flex items-center justify-between hover:bg-white/5 transition border-b"
                  style={{ borderColor: collapsed ? 'transparent' : 'var(--border)' }}
                >
                  <div className="flex items-center gap-2">
                    {collapsed ? <ChevronRight className="w-4 h-4 text-muted" /> : <ChevronDown className="w-4 h-4 text-muted" />}
                    <span className="text-sm font-semibold">{label}</span>
                    <span className="text-[11px] font-mono text-muted">
                      {dayTrades.length} · {dayWins}W {dayLosses}L
                    </span>
                  </div>
                  <span className={`text-sm font-mono font-semibold ${pnlColorClass(dayPnl, settings.pnlColorMode)}`}>
                    {formatMoney(dayPnl, settings, { signed: true })}
                  </span>
                </button>

                {!collapsed && (
                  <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
                    {dayTrades.map((t) => {
                      const net = calcNetPnl(t);
                      const tags = [...(t.tags?.setups ?? []), ...(t.tags?.mistakes ?? [])].slice(0, 3);
                      return (
                        <button
                          key={t.id}
                          onClick={() => onSelectTrade(t.id)}
                          className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-white/5 transition text-left"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ background: t.reviewed ? 'rgba(255,255,255,0.18)' : 'var(--accent)' }}
                              title={t.reviewed ? 'Reviewed' : 'Not reviewed yet'}
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-sm font-semibold">{t.symbol}</span>
                                <span
                                  className="text-[10px] font-mono px-1.5 py-0.5 rounded-full"
                                  style={{ background: 'var(--surface-hover)' }}
                                >
                                  {t.direction}
                                </span>
                                {t.grade && (
                                  <span
                                    className="text-[10px] font-mono px-1.5 py-0.5 rounded-full border"
                                    style={{ borderColor: 'var(--border-strong)' }}
                                  >
                                    {t.grade}
                                  </span>
                                )}
                                <span className="text-[11px] font-mono text-muted">
                                  {new Date(t.entryTime).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })}
                                </span>
                              </div>
                              <div className="flex items-center gap-2 mt-1 text-[11px] text-muted font-mono flex-wrap">
                                <span>{t.size} lot · {formatHold(calcHoldMinutes(t))}</span>
                                <span className="hidden sm:inline">
                                  {t.entryPrice} → {t.exitPrice}
                                </span>
                                {tags.map((tg) => (
                                  <span
                                    key={tg}
                                    className="px-1.5 py-0.5 rounded-md font-sans text-[10px]"
                                    style={{ background: 'var(--surface-hover)' }}
                                  >
                                    {tg}
                                  </span>
                                ))}
                              </div>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <p className={`text-sm font-mono font-semibold ${pnlColorClass(net, settings.pnlColorMode)}`}>
                              {formatMoney(net, settings, { signed: true })}
                            </p>
                            <p className="text-[10px] text-muted font-mono mt-0.5">{t.source}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
