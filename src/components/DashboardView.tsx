import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Check,
  Sparkles,
  TrendingUp,
  ShieldAlert,
  AlertTriangle,
} from 'lucide-react';
import { ChecklistItem, JournalSettings, NewsItem, PeriodFilter, Trade } from '../types';
import { computeWeeklyRisk } from '../utils/weeklyCoach';
import { SessionBanner } from './SessionBanner';
import {
  calcNetPnl,
  computeSummaryStats,
  filterTradesByPeriod,
  formatMoney,
  pnlColorClass,
} from '../utils/metrics';

interface Props {
  trades: Trade[];
  settings: JournalSettings;
  checklist: ChecklistItem[];
  upcomingAlert: NewsItem | null;
  onToggleCheck: (id: string) => void;
  onToggleHide: () => void;
  onOpenJournal: (reviewOnly?: boolean) => void;
  onOpenAnalytics: () => void;
  onOpenNews: () => void;
  onOpenCoach: () => void;
  onSelectTrade: (id: string) => void;
  onOpenSidebar: () => void;
}

const PERIODS: { id: PeriodFilter; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'week', label: 'Week' },
  { id: 'month', label: 'Month' },
  { id: 'year', label: 'Year' },
  { id: 'all', label: 'All time' },
];

export const DashboardView: React.FC<Props> = ({
  trades,
  settings,
  checklist,
  upcomingAlert,
  onToggleCheck,
  onToggleHide,
  onOpenJournal,
  onOpenAnalytics,
  onOpenNews,
  onOpenCoach,
  onSelectTrade,
  onOpenSidebar,
}) => {
  const [period, setPeriod] = useState<PeriodFilter>('all');
  const [calDate, setCalDate] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  const periodTrades = useMemo(() => filterTradesByPeriod(trades, period), [trades, period]);
  const stats = useMemo(() => computeSummaryStats(periodTrades, settings), [periodTrades, settings]);
  const weeklyRisk = useMemo(() => computeWeeklyRisk(trades, settings), [trades, settings]);

  // Equity curve data
  const curveData = useMemo(() => {
    const sorted = [...periodTrades].sort(
      (a, b) => new Date(a.entryTime).getTime() - new Date(b.entryTime).getTime()
    );
    let running = 0;
    return [
      { label: 'Start', equity: 0 },
      ...sorted.map((t, i) => {
        running += calcNetPnl(t);
        return {
          label: new Date(t.entryTime).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          symbol: t.symbol,
          equity: Number(running.toFixed(2)),
          idx: i + 1,
        };
      }),
    ];
  }, [periodTrades]);

  // Insights: best market & costliest hour
  const insights = useMemo(() => {
    const bySymbol = new Map<string, number>();
    const byHour = new Map<number, number>();
    for (const t of periodTrades) {
      const net = calcNetPnl(t);
      bySymbol.set(t.symbol, (bySymbol.get(t.symbol) ?? 0) + net);
      const h = new Date(t.entryTime).getHours();
      byHour.set(h, (byHour.get(h) ?? 0) + net);
    }
    let bestMarket: { symbol: string; pnl: number } | null = null;
    bySymbol.forEach((pnl, symbol) => {
      if (!bestMarket || pnl > bestMarket.pnl) bestMarket = { symbol, pnl };
    });
    let worstHour: { hour: number; pnl: number } | null = null;
    byHour.forEach((pnl, hour) => {
      if (!worstHour || pnl < worstHour.pnl) worstHour = { hour, pnl };
    });
    return { bestMarket, worstHour };
  }, [periodTrades]);

  // Calendar grid
  const calData = useMemo(() => {
    const year = calDate.getFullYear();
    const month = calDate.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const dailyPnl = new Map<number, { pnl: number; count: number }>();

    let monthTotal = 0;
    for (const t of trades) {
      const d = new Date(t.entryTime);
      if (d.getFullYear() === year && d.getMonth() === month) {
        const day = d.getDate();
        const net = calcNetPnl(t);
        monthTotal += net;
        const prev = dailyPnl.get(day) ?? { pnl: 0, count: 0 };
        dailyPnl.set(day, { pnl: prev.pnl + net, count: prev.count + 1 });
      }
    }

    const cells: Array<{ day: number | null; pnl?: number; count?: number }> = [];
    for (let i = 0; i < firstDay; i++) cells.push({ day: null });
    for (let d = 1; d <= daysInMonth; d++) {
      const entry = dailyPnl.get(d);
      cells.push({ day: d, pnl: entry?.pnl, count: entry?.count });
    }
    return { cells, monthTotal };
  }, [trades, calDate]);

  const todayKey = new Date().toISOString().slice(0, 10);
  const todayPnl = useMemo(
    () => trades.filter((t) => t.entryTime.slice(0, 10) === todayKey).reduce((s, t) => s + calcNetPnl(t), 0),
    [trades, todayKey]
  );

  const recentTrades = useMemo(
    () => [...trades].sort((a, b) => new Date(b.entryTime).getTime() - new Date(a.entryTime).getTime()).slice(0, 5),
    [trades]
  );

  const checkedCount = checklist.filter((c) => c.checked).length;
  const chartStroke =
    settings.pnlColorMode === 'classic'
      ? stats.netPnl >= 0
        ? '#4ade80'
        : '#f87171'
      : settings.accentColor;

  return (
    <div className="space-y-4">
      {/* Live Market Session HUD */}
      <SessionBanner />

      {/* Period Selector Row + AI Coach Button */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="m-pill inline-flex items-center p-1 rounded-full gap-0.5 overflow-x-auto no-scrollbar max-w-full">
          {PERIODS.map((p) => {
            const active = period === p.id;
            return (
              <button
                key={p.id}
                onClick={() => setPeriod(p.id)}
                className="px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition"
                style={{
                  background: active ? 'var(--accent)' : 'transparent',
                  color: active ? 'var(--accent-ink)' : 'var(--text-muted)',
                }}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        <button
          onClick={onOpenCoach}
          className="px-3.5 py-2 rounded-full text-xs font-medium border flex items-center gap-1.5 hover:opacity-90 transition"
          style={{
            borderColor: 'var(--accent)',
            background: 'var(--surface)',
            color: 'var(--text)',
          }}
        >
          <Sparkles className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
          Разбор недели (AI)
        </button>
      </div>

      {/* Discipline Guard (-5R weekly limit) + News Alert */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <section
          className="m-card p-4 lg:col-span-7 flex flex-col justify-between gap-2.5"
          style={{
            borderColor:
              weeklyRisk.status === 'locked'
                ? '#ef4444'
                : weeklyRisk.status === 'caution'
                  ? '#f59e0b'
                  : 'var(--border)',
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldAlert
                className="w-4 h-4 shrink-0"
                style={{
                  color:
                    weeklyRisk.status === 'locked'
                      ? '#ef4444'
                      : weeklyRisk.status === 'caution'
                        ? '#f59e0b'
                        : 'var(--accent)',
                }}
              />
              <span className="text-xs font-semibold">
                Защита от тильта · Недельный лимит -{weeklyRisk.maxLossR}R
              </span>
            </div>
            <span className="text-xs font-mono font-semibold">
              {weeklyRisk.netR >= 0 ? `+${weeklyRisk.netR.toFixed(2)}R` : `${weeklyRisk.netR.toFixed(2)}R`}
            </span>
          </div>

          <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--surface-hover)' }}>
            <div
              className="h-full rounded-full transition-all"
              style={{
                width: `${weeklyRisk.pct}%`,
                background:
                  weeklyRisk.status === 'locked'
                    ? '#ef4444'
                    : weeklyRisk.status === 'caution'
                      ? '#f59e0b'
                      : 'var(--pos)',
              }}
            />
          </div>

          <div className="flex items-center justify-between text-[11px] text-muted font-mono">
            <span>
              {weeklyRisk.status === 'locked'
                ? 'СТОП НА НЕДЕЛЮ — лимит -5R достигнут'
                : `Использовано ${weeklyRisk.usedLossR.toFixed(2)}R / ${weeklyRisk.maxLossR}R`}
            </span>
            <span>Осталось {weeklyRisk.remainingR.toFixed(2)}R</span>
          </div>
        </section>

        <button
          onClick={onOpenNews}
          className="m-card p-4 lg:col-span-5 text-left flex items-center justify-between gap-3 hover:opacity-90 transition"
          style={{
            borderColor: upcomingAlert ? 'rgba(239, 68, 68, 0.35)' : 'var(--border)',
          }}
        >
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-[0.1em] text-muted flex items-center gap-1.5 font-medium">
              <AlertTriangle className="w-3.5 h-3.5" style={{ color: upcomingAlert ? '#ef4444' : 'var(--accent)' }} />
              {upcomingAlert ? `Важная новость · ${upcomingAlert.currency}` : 'Календарь · NAS100 / UK100 / XAU'}
            </p>
            <p className="text-xs font-semibold mt-1 truncate">
              {upcomingAlert ? upcomingAlert.title : 'Красных новостей в ближайшие 12 ч нет'}
            </p>
            {upcomingAlert && (
              <p className="text-[11px] text-muted font-mono mt-0.5">
                {new Date(upcomingAlert.time).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })} · {upcomingAlert.instruments.join(', ')}
              </p>
            )}
          </div>
          <ArrowRight className="w-4 h-4 text-muted shrink-0" />
        </button>
      </div>

      {/* Main Top Grid: Net P&L + Curve | Today Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <section className="m-card p-5 lg:col-span-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xs uppercase tracking-[0.12em] text-muted font-medium">Net P&amp;L</span>
                <span className="text-[11px] px-2 py-0.5 rounded-full text-muted" style={{ background: 'var(--surface-hover)' }}>
                  {PERIODS.find((p) => p.id === period)?.label}
                </span>
              </div>
              <button
                onClick={onToggleHide}
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/10 text-muted hover:text-[var(--text)] transition"
                title="Hide / Show amounts (H)"
              >
                {settings.hideAmounts ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              </button>
            </div>

            <div className="mt-2 flex flex-wrap items-baseline gap-3">
              <h1 className={`text-3xl sm:text-4xl font-semibold font-mono tracking-tight ${pnlColorClass(stats.netPnl, settings.pnlColorMode)}`}>
                {formatMoney(stats.netPnl, settings, { signed: true })}
              </h1>
              <span className="text-xs text-muted font-mono">
                {stats.count} trades · {stats.winRate.toFixed(1)}% WR · PF {stats.profitFactor === 99.9 ? '∞' : stats.profitFactor.toFixed(2)}
              </span>
            </div>

            {/* 3-col comparison strip */}
            <div className="grid grid-cols-3 gap-2.5 mt-4">
              <div className="rounded-2xl p-3 border" style={{ borderColor: 'var(--border)', background: 'var(--surface-hover)' }}>
                <p className="text-[11px] text-muted">Best day</p>
                <p className={`text-sm font-mono font-semibold mt-0.5 ${pnlColorClass(stats.bestDay?.pnl ?? 0, settings.pnlColorMode)}`}>
                  {stats.bestDay ? formatMoney(stats.bestDay.pnl, settings, { signed: true, compact: true }) : '—'}
                </p>
              </div>
              <div className="rounded-2xl p-3 border" style={{ borderColor: 'var(--border)', background: 'var(--surface-hover)' }}>
                <p className="text-[11px] text-muted">Expectancy</p>
                <p className={`text-sm font-mono font-semibold mt-0.5 ${pnlColorClass(stats.expectancy, settings.pnlColorMode)}`}>
                  {stats.count > 0 ? formatMoney(stats.expectancy, settings, { signed: true }) : '—'}
                </p>
              </div>
              <button
                onClick={() => onOpenJournal(true)}
                className="rounded-2xl p-3 border text-left transition hover:bg-white/10"
                style={{ borderColor: stats.toReview > 0 ? 'var(--accent)' : 'var(--border)', background: 'var(--surface-hover)' }}
              >
                <p className="text-[11px] text-muted">To review</p>
                <p className="text-sm font-mono font-semibold mt-0.5 flex items-center justify-between">
                  <span>{stats.toReview}</span>
                  <ArrowRight className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                </p>
              </button>
            </div>
          </div>

          {/* Equity Curve Chart */}
          <div className="h-[190px] sm:h-[220px] mt-5 -mx-2">
            {curveData.length <= 1 ? (
              <div className="h-full flex items-center justify-center text-xs text-muted">
                Log or import Vantage trades to plot your equity curve.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={curveData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="eqFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={chartStroke} stopOpacity={0.32} />
                      <stop offset="100%" stopColor={chartStroke} stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="label" tick={{ fill: '#8a8a92', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis
                    tick={{ fill: '#8a8a92', fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                    width={46}
                    tickFormatter={(v) => (settings.hideAmounts ? '•' : `${v}`)}
                  />
                  <Tooltip
                    contentStyle={{
                      background: 'var(--surface-solid)',
                      border: '1px solid var(--border-strong)',
                      borderRadius: 14,
                      fontSize: 12,
                    }}
                    formatter={(val: any) => [formatMoney(Number(val), settings, { signed: true }), 'Equity']}
                  />
                  <Area
                    type="monotone"
                    dataKey="equity"
                    stroke={chartStroke}
                    strokeWidth={2.2}
                    fill="url(#eqFill)"
                    dot={false}
                    activeDot={{ r: 4, fill: chartStroke }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        {/* Today Panel */}
        <section className="m-card p-5 lg:col-span-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.12em] text-muted font-medium">Today</p>
                <p className="text-sm font-medium mt-0.5">
                  {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                </p>
              </div>
              <span className={`text-sm font-mono font-semibold ${pnlColorClass(todayPnl, settings.pnlColorMode)}`}>
                {formatMoney(todayPnl, settings, { signed: true })}
              </span>
            </div>

            <div className="mt-4 flex items-center justify-between">
              <span className="text-xs text-muted">Daily checklist</span>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded-full border" style={{ borderColor: 'var(--border)' }}>
                Rules {checkedCount}/{checklist.length}
              </span>
            </div>

            <div className="mt-2.5 space-y-1.5">
              {checklist.slice(0, 4).map((item) => (
                <button
                  key={item.id}
                  onClick={() => onToggleCheck(item.id)}
                  className="w-full flex items-start gap-2.5 text-left p-2.5 rounded-xl border transition hover:bg-white/5"
                  style={{ borderColor: item.checked ? 'var(--accent)' : 'var(--border)' }}
                >
                  <span
                    className="mt-0.5 w-4 h-4 rounded-md flex items-center justify-center shrink-0 border"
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
          </div>

          <button
            onClick={onOpenSidebar}
            className="mt-4 w-full py-2.5 rounded-full text-xs font-medium border hover:bg-white/5 transition flex items-center justify-center gap-1.5"
            style={{ borderColor: 'var(--border)' }}
          >
            Edit plan &amp; checklist <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </section>
      </div>

      {/* Insights Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          onClick={() => onOpenJournal(false)}
          className="m-card p-4 text-left flex items-center justify-between hover:bg-white/5 transition"
        >
          <div>
            <p className="text-[11px] uppercase tracking-[0.12em] text-muted flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
              Your best market
            </p>
            <p className="text-base font-semibold mt-1">
              {insights.bestMarket ? (
                <>
                  {insights.bestMarket.symbol}{' '}
                  <span className={`font-mono text-sm ${pnlColorClass(insights.bestMarket.pnl, settings.pnlColorMode)}`}>
                    {formatMoney(insights.bestMarket.pnl, settings, { signed: true })}
                  </span>
                </>
              ) : (
                '—'
              )}
            </p>
          </div>
          <ArrowRight className="w-4 h-4 text-muted" />
        </button>

        <button
          onClick={onOpenAnalytics}
          className="m-card p-4 text-left flex items-center justify-between hover:bg-white/5 transition"
        >
          <div>
            <p className="text-[11px] uppercase tracking-[0.12em] text-muted flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
              Your costliest hour
            </p>
            <p className="text-base font-semibold mt-1">
              {insights.worstHour && insights.worstHour.pnl < 0 ? (
                <>
                  {String(insights.worstHour.hour).padStart(2, '0')}:00{' '}
                  <span className={`font-mono text-sm ${pnlColorClass(insights.worstHour.pnl, settings.pnlColorMode)}`}>
                    {formatMoney(insights.worstHour.pnl, settings, { signed: true })}
                  </span>
                </>
              ) : (
                'None in this period'
              )}
            </p>
          </div>
          <ArrowRight className="w-4 h-4 text-muted" />
        </button>
      </div>

      {/* Key Stats */}
      <section className="m-card p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs uppercase tracking-[0.12em] text-muted font-medium">Key stats</h2>
          <button onClick={onOpenAnalytics} className="text-xs text-muted hover:text-[var(--text)] flex items-center gap-1">
            Full analytics <ArrowRight className="w-3 h-3" />
          </button>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-2xl p-3.5 border" style={{ borderColor: 'var(--border)', background: 'var(--surface-hover)' }}>
            <p className="text-[11px] text-muted">Win rate</p>
            <p className="text-xl font-mono font-semibold mt-1">{stats.winRate.toFixed(1)}%</p>
            <p className="text-[11px] text-muted font-mono mt-0.5">{stats.wins}W · {stats.losses}L · {stats.be}BE</p>
          </div>
          <div className="rounded-2xl p-3.5 border" style={{ borderColor: 'var(--border)', background: 'var(--surface-hover)' }}>
            <p className="text-[11px] text-muted">Profit factor</p>
            <p className="text-xl font-mono font-semibold mt-1">{stats.profitFactor === 99.9 ? '∞' : stats.profitFactor.toFixed(2)}</p>
            <p className="text-[11px] text-muted font-mono mt-0.5">{formatMoney(stats.expectancy, settings, { signed: true })} / trade</p>
          </div>
          <div className="rounded-2xl p-3.5 border" style={{ borderColor: 'var(--border)', background: 'var(--surface-hover)' }}>
            <p className="text-[11px] text-muted">Avg win</p>
            <p className={`text-xl font-mono font-semibold mt-1 ${pnlColorClass(stats.avgWin, settings.pnlColorMode)}`}>
              {formatMoney(stats.avgWin, settings)}
            </p>
            <p className="text-[11px] text-muted font-mono mt-0.5">
              {stats.avgR !== null ? `Avg R: ${stats.avgR >= 0 ? '+' : ''}${stats.avgR.toFixed(2)}R` : 'Add SL for R'}
            </p>
          </div>
          <div className="rounded-2xl p-3.5 border" style={{ borderColor: 'var(--border)', background: 'var(--surface-hover)' }}>
            <p className="text-[11px] text-muted">Avg loss</p>
            <p className={`text-xl font-mono font-semibold mt-1 ${pnlColorClass(-stats.avgLoss, settings.pnlColorMode)}`}>
              {formatMoney(-stats.avgLoss, settings)}
            </p>
            <p className="text-[11px] text-muted font-mono mt-0.5">Max DD {formatMoney(-stats.maxDrawdown, settings)}</p>
          </div>
        </div>
      </section>

      {/* Bottom Grid: P&L Calendar | Recent Trades */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <section className="m-card p-5 lg:col-span-7">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-xs uppercase tracking-[0.12em] text-muted font-medium">P&amp;L Calendar</h2>
              <p className="text-base font-semibold mt-0.5">
                {calDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className={`text-sm font-mono font-semibold mr-1 ${pnlColorClass(calData.monthTotal, settings.pnlColorMode)}`}>
                {formatMoney(calData.monthTotal, settings, { signed: true })}
              </span>
              <button
                onClick={() => setCalDate(new Date(calDate.getFullYear(), calDate.getMonth() - 1, 1))}
                className="w-8 h-8 rounded-full border flex items-center justify-center hover:bg-white/10"
                style={{ borderColor: 'var(--border)' }}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setCalDate(new Date(calDate.getFullYear(), calDate.getMonth() + 1, 1))}
                className="w-8 h-8 rounded-full border flex items-center justify-center hover:bg-white/10"
                style={{ borderColor: 'var(--border)' }}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center text-[10px] uppercase tracking-wider text-muted mb-1.5">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {calData.cells.map((cell, i) => {
              if (!cell.day) return <div key={`empty-${i}`} className="h-12 sm:h-14" />;
              const hasTrades = (cell.count ?? 0) > 0;
              const isPos = (cell.pnl ?? 0) > 0;
              const isNeg = (cell.pnl ?? 0) < 0;
              const bg = !hasTrades
                ? 'var(--surface-hover)'
                : settings.pnlColorMode === 'classic'
                  ? isPos
                    ? 'rgba(74, 222, 128, 0.14)'
                    : isNeg
                      ? 'rgba(248, 113, 113, 0.14)'
                      : 'var(--surface-hover)'
                  : 'rgba(255, 255, 255, 0.12)';
              return (
                <div
                  key={cell.day}
                  className="h-12 sm:h-14 rounded-xl p-1.5 flex flex-col justify-between border"
                  style={{
                    background: bg,
                    borderColor: hasTrades ? 'var(--border-strong)' : 'var(--border)',
                  }}
                >
                  <span className="text-[10px] font-mono text-muted">{cell.day}</span>
                  {hasTrades && (
                    <span
                      className={`text-[10px] font-mono font-semibold truncate ${pnlColorClass(
                        cell.pnl ?? 0,
                        settings.pnlColorMode
                      )}`}
                    >
                      {formatMoney(cell.pnl ?? 0, settings, { signed: true, compact: true })}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <section className="m-card p-5 lg:col-span-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs uppercase tracking-[0.12em] text-muted font-medium">Recent trades</h2>
            <button
              onClick={() => onOpenJournal(false)}
              className="text-xs text-muted hover:text-[var(--text)] flex items-center gap-1"
            >
              Journal <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <div className="space-y-1.5">
            {recentTrades.length === 0 ? (
              <p className="text-xs text-muted py-6 text-center">No trades yet.</p>
            ) : (
              recentTrades.map((t) => {
                const net = calcNetPnl(t);
                return (
                  <button
                    key={t.id}
                    onClick={() => onSelectTrade(t.id)}
                    className="w-full flex items-center justify-between p-3 rounded-2xl border hover:bg-white/5 transition text-left"
                    style={{ borderColor: 'var(--border)' }}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-1.5 h-1.5 rounded-full shrink-0"
                        style={{ background: t.reviewed ? 'var(--pos)' : 'var(--accent)' }}
                        title={t.reviewed ? 'Reviewed' : 'Needs review'}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-semibold">{t.symbol}</span>
                          <span
                            className="text-[10px] font-mono px-1.5 py-0.5 rounded-full"
                            style={{ background: 'var(--surface-hover)' }}
                          >
                            {t.direction}
                          </span>
                        </div>
                        <p className="text-[11px] text-muted font-mono truncate">
                          {new Date(t.entryTime).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} · {t.size} lot
                        </p>
                      </div>
                    </div>
                    <span className={`text-sm font-mono font-semibold ${pnlColorClass(net, settings.pnlColorMode)}`}>
                      {formatMoney(net, settings, { signed: true })}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
