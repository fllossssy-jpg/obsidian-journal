import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { JournalSettings, PeriodFilter, TagGroup, Trade } from '../types';
import {
  calcNetPnl,
  calcRealizedR,
  computeSummaryStats,
  filterTradesByPeriod,
  formatHold,
  formatMoney,
  getOutcome,
  pnlColorClass,
} from '../utils/metrics';

interface Props {
  trades: Trade[];
  tagGroups: TagGroup[];
  settings: JournalSettings;
}

type StatsTab = 'overview' | 'time' | 'markets' | 'tags' | 'psychology' | 'risk';

const TABS: { id: StatsTab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'time', label: 'Time' },
  { id: 'markets', label: 'Markets & setups' },
  { id: 'tags', label: 'Tags' },
  { id: 'psychology', label: 'Psychology' },
  { id: 'risk', label: 'Risk' },
];

const PERIODS: { id: PeriodFilter; label: string }[] = [
  { id: 'week', label: 'Week' },
  { id: 'month', label: 'Month' },
  { id: 'year', label: 'Year' },
  { id: 'all', label: 'All time' },
];

function groupStats(trades: Trade[], keyFn: (t: Trade) => string[], settings: JournalSettings) {
  const map = new Map<string, { label: string; count: number; wins: number; losses: number; pnl: number }>();
  for (const t of trades) {
    const keys = keyFn(t);
    const net = calcNetPnl(t);
    const outcome = getOutcome(t, settings);
    for (const k of keys) {
      const cur = map.get(k) ?? { label: k, count: 0, wins: 0, losses: 0, pnl: 0 };
      cur.count++;
      if (outcome === 'Win') cur.wins++;
      if (outcome === 'Loss') cur.losses++;
      cur.pnl += net;
      map.set(k, cur);
    }
  }
  return Array.from(map.values()).sort((a, b) => b.pnl - a.pnl);
}

export const AnalyticsView: React.FC<Props> = ({ trades, tagGroups, settings }) => {
  const [tab, setTab] = useState<StatsTab>('overview');
  const [period, setPeriod] = useState<PeriodFilter>('all');

  const filtered = useMemo(() => filterTradesByPeriod(trades, period), [trades, period]);
  const stats = useMemo(() => computeSummaryStats(filtered, settings), [filtered, settings]);

  const barColor = (val: number) =>
    settings.pnlColorMode === 'classic'
      ? val >= 0
        ? '#4ade80'
        : '#f87171'
      : val >= 0
        ? settings.accentColor
        : '#66666e';

  const dailyChart = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of filtered) {
      const k = t.entryTime.slice(0, 10);
      map.set(k, (map.get(k) ?? 0) + calcNetPnl(t));
    }
    return Array.from(map.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .slice(-30)
      .map(([date, pnl]) => ({
        label: date.slice(5),
        pnl: Number(pnl.toFixed(2)),
      }));
  }, [filtered]);

  const hourChart = useMemo(
    () =>
      groupStats(filtered, (t) => [`${String(new Date(t.entryTime).getHours()).padStart(2, '0')}:00`], settings).sort(
        (a, b) => a.label.localeCompare(b.label)
      ),
    [filtered, settings]
  );

  const weekdayChart = useMemo(() => {
    const order = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return groupStats(filtered, (t) => [names[new Date(t.entryTime).getDay()]], settings).sort(
      (a, b) => order.indexOf(a.label) - order.indexOf(b.label)
    );
  }, [filtered, settings]);

  const marketRows = useMemo(() => groupStats(filtered, (t) => [t.symbol], settings), [filtered, settings]);
  const setupRows = useMemo(
    () => groupStats(filtered, (t) => t.tags?.setups ?? [], settings),
    [filtered, settings]
  );
  const planRows = useMemo(
    () => groupStats(filtered, (t) => [t.plan ?? 'Unreviewed'], settings),
    [filtered, settings]
  );
  const gradeRows = useMemo(
    () => groupStats(filtered, (t) => [t.grade ?? 'Ungraded'], settings),
    [filtered, settings]
  );
  const mistakeRows = useMemo(
    () => groupStats(filtered, (t) => t.tags?.mistakes ?? [], settings),
    [filtered, settings]
  );
  const rChart = useMemo(
    () =>
      filtered
        .map((t, i) => ({ label: `#${i + 1} ${t.symbol}`, r: calcRealizedR(t) }))
        .filter((x): x is { label: string; r: number } => x.r !== null),
    [filtered]
  );

  const renderTable = (rows: Array<{ label: string; count: number; wins: number; losses: number; pnl: number }>, emptyMsg: string) => {
    if (rows.length === 0) return <p className="text-xs text-muted py-6 text-center">{emptyMsg}</p>;
    return (
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="text-muted text-left border-b" style={{ borderColor: 'var(--border)' }}>
              <th className="py-2 font-medium">Label</th>
              <th className="py-2 font-medium text-right">Trades</th>
              <th className="py-2 font-medium text-right">Win rate</th>
              <th className="py-2 font-medium text-right">Net P&amp;L</th>
            </tr>
          </thead>
          <tbody className="divide-y font-mono" style={{ borderColor: 'var(--border)' }}>
            {rows.map((r) => {
              const wr = r.wins + r.losses > 0 ? ((r.wins / (r.wins + r.losses)) * 100).toFixed(0) : '—';
              return (
                <tr key={r.label}>
                  <td className="py-2.5 font-sans font-medium">{r.label}</td>
                  <td className="py-2.5 text-right text-muted">{r.count}</td>
                  <td className="py-2.5 text-right">{wr}%</td>
                  <td className={`py-2.5 text-right font-semibold ${pnlColorClass(r.pnl, settings.pnlColorMode)}`}>
                    {formatMoney(r.pnl, settings, { signed: true })}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Analytics</h1>
        <div className="m-pill inline-flex p-1 rounded-full gap-0.5">
          {PERIODS.map((p) => (
            <button
              key={p.id}
              onClick={() => setPeriod(p.id)}
              className="px-3 py-1.5 rounded-full text-xs font-medium transition"
              style={{
                background: period === p.id ? 'var(--accent)' : 'transparent',
                color: period === p.id ? 'var(--accent-ink)' : 'var(--text-muted)',
              }}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className="px-3.5 py-2 rounded-full text-xs font-medium whitespace-nowrap border transition"
            style={{
              background: tab === t.id ? 'var(--accent)' : 'var(--surface)',
              color: tab === t.id ? 'var(--accent-ink)' : 'var(--text-muted)',
              borderColor: tab === t.id ? 'var(--accent)' : 'var(--border)',
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {[
              { l: 'Net P&L', v: formatMoney(stats.netPnl, settings, { signed: true }), cls: pnlColorClass(stats.netPnl, settings.pnlColorMode) },
              { l: 'Gross P&L', v: formatMoney(stats.grossPnl, settings, { signed: true }) },
              { l: 'Commissions', v: formatMoney(-stats.commissions, settings) },
              { l: 'Trades', v: `${stats.count} (${stats.wins}W · ${stats.losses}L · ${stats.be}BE)` },
              { l: 'Win rate', v: `${stats.winRate.toFixed(1)}%` },
              { l: 'Profit factor', v: stats.profitFactor === 99.9 ? '∞' : stats.profitFactor.toFixed(2) },
              { l: 'Expectancy', v: formatMoney(stats.expectancy, settings, { signed: true }) },
              { l: 'Avg R', v: stats.avgR !== null ? `${stats.avgR >= 0 ? '+' : ''}${stats.avgR.toFixed(2)}R` : '—' },
              { l: 'Max drawdown', v: formatMoney(-stats.maxDrawdown, settings) },
              { l: 'Green days', v: `${stats.greenDays} / ${stats.greenDays + stats.redDays}` },
              { l: 'Longest streaks', v: `${stats.longestWinStreak}W · ${stats.longestLossStreak}L` },
              { l: 'Avg hold', v: formatHold(stats.avgHoldMin) },
            ].map((k) => (
              <div key={k.l} className="m-card p-3.5">
                <p className="text-[11px] text-muted">{k.l}</p>
                <p className={`text-base font-mono font-semibold mt-1 ${k.cls ?? ''}`}>{k.v}</p>
              </div>
            ))}
          </div>

          <section className="m-card p-5">
            <h2 className="text-xs uppercase tracking-[0.12em] text-muted font-medium mb-4">Daily P&amp;L (last 30 days)</h2>
            <div className="h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailyChart}>
                  <XAxis dataKey="label" tick={{ fill: '#8a8a92', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#8a8a92', fontSize: 10 }} axisLine={false} tickLine={false} width={44} />
                  <Tooltip
                    contentStyle={{ background: 'var(--surface-solid)', border: '1px solid var(--border-strong)', borderRadius: 12, fontSize: 12 }}
                    formatter={(v: any) => [formatMoney(Number(v), settings, { signed: true }), 'P&L']}
                  />
                  <Bar dataKey="pnl" radius={[6, 6, 0, 0]}>
                    {dailyChart.map((d, i) => (
                      <Cell key={i} fill={barColor(d.pnl)} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>
      )}

      {tab === 'time' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <section className="m-card p-5">
            <h2 className="text-xs uppercase tracking-[0.12em] text-muted font-medium mb-4">By hour of entry</h2>
            <div className="h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={hourChart}>
                  <XAxis dataKey="label" tick={{ fill: '#8a8a92', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#8a8a92', fontSize: 10 }} axisLine={false} tickLine={false} width={44} />
                  <Tooltip
                    contentStyle={{ background: 'var(--surface-solid)', border: '1px solid var(--border-strong)', borderRadius: 12, fontSize: 12 }}
                    formatter={(v: any) => [formatMoney(Number(v), settings, { signed: true }), 'Net P&L']}
                  />
                  <Bar dataKey="pnl" radius={[6, 6, 0, 0]}>
                    {hourChart.map((d, i) => (
                      <Cell key={i} fill={barColor(d.pnl)} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
          <section className="m-card p-5">
            <h2 className="text-xs uppercase tracking-[0.12em] text-muted font-medium mb-4">By weekday</h2>
            {renderTable(weekdayChart, 'No trades yet.')}
          </section>
        </div>
      )}

      {tab === 'markets' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <section className="m-card p-5">
            <h2 className="text-xs uppercase tracking-[0.12em] text-muted font-medium mb-3">Instruments</h2>
            {renderTable(marketRows, 'No instrument data yet.')}
          </section>
          <section className="m-card p-5">
            <h2 className="text-xs uppercase tracking-[0.12em] text-muted font-medium mb-3">Setups</h2>
            {renderTable(setupRows, 'Tag your trades with setups to see performance.')}
          </section>
        </div>
      )}

      {tab === 'tags' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {tagGroups.map((g) => {
            const rows = groupStats(filtered, (t) => t.tags?.[g.id] ?? [], settings);
            return (
              <section key={g.id} className="m-card p-5">
                <h2 className="text-xs uppercase tracking-[0.12em] text-muted font-medium mb-3">{g.name}</h2>
                {renderTable(rows, `No trades tagged with ${g.name.toLowerCase()} yet.`)}
              </section>
            );
          })}
        </div>
      )}

      {tab === 'psychology' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <section className="m-card p-5">
            <h2 className="text-xs uppercase tracking-[0.12em] text-muted font-medium mb-3">Plan adherence</h2>
            {renderTable(planRows, 'Mark trades Followed or Off plan.')}
          </section>
          <section className="m-card p-5">
            <h2 className="text-xs uppercase tracking-[0.12em] text-muted font-medium mb-3">By grade</h2>
            {renderTable(gradeRows, 'Grade your trades A+ to F.')}
          </section>
          <section className="m-card p-5">
            <h2 className="text-xs uppercase tracking-[0.12em] text-muted font-medium mb-3">Cost of mistakes</h2>
            {renderTable(mistakeRows, 'No mistakes logged — keep it clean.')}
          </section>
        </div>
      )}

      {tab === 'risk' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="m-card p-3.5">
              <p className="text-[11px] text-muted">Trades with stop</p>
              <p className="text-lg font-mono font-semibold mt-1">
                {filtered.filter((t) => t.stopLoss).length} / {filtered.length}
              </p>
            </div>
            <div className="m-card p-3.5">
              <p className="text-[11px] text-muted">Avg loss</p>
              <p className={`text-lg font-mono font-semibold mt-1 ${pnlColorClass(-stats.avgLoss, settings.pnlColorMode)}`}>
                {formatMoney(-stats.avgLoss, settings)}
              </p>
            </div>
            <div className="m-card p-3.5">
              <p className="text-[11px] text-muted">Max drawdown</p>
              <p className="text-lg font-mono font-semibold mt-1">{formatMoney(-stats.maxDrawdown, settings)}</p>
            </div>
            <div className="m-card p-3.5">
              <p className="text-[11px] text-muted">Worst day</p>
              <p className={`text-lg font-mono font-semibold mt-1 ${pnlColorClass(stats.worstDay?.pnl ?? 0, settings.pnlColorMode)}`}>
                {stats.worstDay ? formatMoney(stats.worstDay.pnl, settings, { signed: true }) : '—'}
              </p>
            </div>
          </div>

          <section className="m-card p-5">
            <h2 className="text-xs uppercase tracking-[0.12em] text-muted font-medium mb-4">Realized R per trade</h2>
            {rChart.length === 0 ? (
              <p className="text-xs text-muted py-8 text-center">Add Stop Loss levels to trades to plot R multiples.</p>
            ) : (
              <div className="h-[220px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={rChart}>
                    <XAxis dataKey="label" tick={{ fill: '#8a8a92', fontSize: 10 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: '#8a8a92', fontSize: 10 }} axisLine={false} tickLine={false} width={36} />
                    <Tooltip
                      contentStyle={{ background: 'var(--surface-solid)', border: '1px solid var(--border-strong)', borderRadius: 12, fontSize: 12 }}
                      formatter={(v: any) => [`${Number(v).toFixed(2)}R`, 'Realized R']}
                    />
                    <Bar dataKey="r" radius={[6, 6, 0, 0]}>
                      {rChart.map((d, i) => (
                        <Cell key={i} fill={barColor(d.r)} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
