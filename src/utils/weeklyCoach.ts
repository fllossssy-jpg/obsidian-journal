import { JournalSettings, Trade } from '../types';
import { calcNetPnl, calcRealizedR, filterTradesByPeriod, getOutcome } from './metrics';

export interface WeeklyRiskState {
  usedLossR: number;
  netR: number;
  maxLossR: number;
  remainingR: number;
  pct: number;
  status: 'safe' | 'caution' | 'locked';
  weekTradeCount: number;
}

export function getEffectiveR(trade: Trade, settings: JournalSettings): number {
  const exact = calcRealizedR(trade);
  if (exact !== null && Number.isFinite(exact)) return exact;
  const fallbackRisk = settings.defaultRiskUsd > 0 ? settings.defaultRiskUsd : 50;
  return calcNetPnl(trade) / fallbackRisk;
}

export function computeWeeklyRisk(trades: Trade[], settings: JournalSettings): WeeklyRiskState {
  const weekTrades = filterTradesByPeriod(trades, 'week');
  const maxLossR = settings.weeklyMaxLossR > 0 ? settings.weeklyMaxLossR : 5;
  let netR = 0;
  for (const t of weekTrades) {
    netR += getEffectiveR(t, settings);
  }
  const usedLossR = netR < 0 ? Math.abs(netR) : 0;
  const remainingR = Math.max(0, maxLossR - usedLossR);
  const pct = Math.min(100, (usedLossR / maxLossR) * 100);
  const status: WeeklyRiskState['status'] =
    usedLossR >= maxLossR ? 'locked' : usedLossR >= maxLossR * 0.65 ? 'caution' : 'safe';

  return {
    usedLossR,
    netR,
    maxLossR,
    remainingR,
    pct,
    status,
    weekTradeCount: weekTrades.length,
  };
}

export interface CoachReport {
  periodLabel: string;
  tradeCount: number;
  winRate: number;
  netPnl: number;
  netR: number;
  followedCount: number;
  offPlanCount: number;
  offPlanPnl: number;
  counterfactualPnl: number;
  bestSymbol: { symbol: string; pnl: number } | null;
  worstSymbol: { symbol: string; pnl: number } | null;
  topMistake: { name: string; pnl: number; count: number } | null;
  headline: string;
  insights: string[];
  actionItem: string;
}

export function generateWeeklyCoachReport(trades: Trade[], settings: JournalSettings): CoachReport {
  // Use current week if >= 2 trades, otherwise fallback to all recent trades so report is always useful
  const weekTrades = filterTradesByPeriod(trades, 'week');
  const sample = weekTrades.length >= 2 ? weekTrades : trades;
  const periodLabel = weekTrades.length >= 2 ? 'Эта неделя' : 'Последние сделки';

  let netPnl = 0;
  let netR = 0;
  let wins = 0;
  let losses = 0;
  let followedCount = 0;
  let offPlanCount = 0;
  let offPlanPnl = 0;

  const bySymbol = new Map<string, number>();
  const byMistake = new Map<string, { pnl: number; count: number }>();

  for (const t of sample) {
    const net = calcNetPnl(t);
    netPnl += net;
    netR += getEffectiveR(t, settings);
    const out = getOutcome(t, settings);
    if (out === 'Win') wins++;
    if (out === 'Loss') losses++;
    if (t.plan === 'Followed') followedCount++;
    if (t.plan === 'Off plan') {
      offPlanCount++;
      offPlanPnl += net;
    }
    bySymbol.set(t.symbol, (bySymbol.get(t.symbol) ?? 0) + net);
    for (const m of t.tags?.mistakes ?? []) {
      const cur = byMistake.get(m) ?? { pnl: 0, count: 0 };
      cur.pnl += net;
      cur.count++;
      byMistake.set(m, cur);
    }
  }

  const decided = wins + losses;
  const winRate = decided > 0 ? (wins / decided) * 100 : 0;
  const counterfactualPnl = netPnl - (offPlanPnl < 0 ? offPlanPnl : 0);

  const symArr = Array.from(bySymbol.entries()).map(([symbol, pnl]) => ({ symbol, pnl })).sort((a, b) => b.pnl - a.pnl);
  const bestSymbol = symArr[0] ?? null;
  const worstSymbol = symArr.length > 1 ? symArr[symArr.length - 1] : null;

  const mistakeArr = Array.from(byMistake.entries())
    .map(([name, d]) => ({ name, ...d }))
    .sort((a, b) => a.pnl - b.pnl);
  const topMistake = mistakeArr[0] ?? null;

  const insights: string[] = [];
  if (sample.length === 0) {
    return {
      periodLabel,
      tradeCount: 0,
      winRate: 0,
      netPnl: 0,
      netR: 0,
      followedCount: 0,
      offPlanCount: 0,
      offPlanPnl: 0,
      counterfactualPnl: 0,
      bestSymbol: null,
      worstSymbol: null,
      topMistake: null,
      headline: 'Пока нет сделок для разбора',
      insights: ['Добавь хотя бы 1–2 сделки через «+ Add trade», чтобы AI-коуч проанализировал твою неделю.'],
      actionItem: 'Начни с записи первого сетапа по NAS100, UK100 или XAUUSD.',
    };
  }

  if (bestSymbol && bestSymbol.pnl > 0) {
    insights.push(`Лучший инструмент: ${bestSymbol.symbol} приносит основной плюс (${bestSymbol.pnl >= 0 ? '+' : ''}${bestSymbol.pnl.toFixed(0)} $).`);
  }
  if (worstSymbol && worstSymbol.pnl < 0) {
    insights.push(`Слабое место: ${worstSymbol.symbol} тянет результат вниз (${worstSymbol.pnl.toFixed(0)} $). Пересмотри входы по нему.`);
  }
  if (offPlanCount > 0) {
    insights.push(
      `Сделки вне плана (${offPlanCount} шт.) дали ${offPlanPnl >= 0 ? '+' : ''}${offPlanPnl.toFixed(0)} $. Без минусовых нарушений итог был бы ${counterfactualPnl >= 0 ? '+' : ''}${counterfactualPnl.toFixed(0)} $.`
    );
  } else {
    insights.push('Все размеченные сделки выполнены по плану — отличная дисциплина.');
  }
  if (topMistake) {
    insights.push(`Главная ошибка: «${topMistake.name}» (${topMistake.count}x, влияние ${topMistake.pnl >= 0 ? '+' : ''}${topMistake.pnl.toFixed(0)} $).`);
  }

  const headline =
    netR <= -settings.weeklyMaxLossR
      ? `Достигнут недельный стоп -${settings.weeklyMaxLossR}R`
      : netPnl > 0 && offPlanCount === 0
        ? 'Чистая плюсовая неделя по плану'
        : netPnl > 0
          ? 'В плюсе, но есть утечки на дисциплине'
          : 'Неделя в минусе — бережём лимит 5R';

  const actionItem = topMistake
    ? `Фокус на следующую неделю: полностью убрать ошибку «${topMistake.name}».`
    : offPlanCount > 0
      ? 'Фокус: не входить ни в одну сделку без галочки в чеклисте.'
      : 'Фокус: продолжать работать только A+ сетапы на NAS100, UK100 и XAUUSD.';

  return {
    periodLabel,
    tradeCount: sample.length,
    winRate,
    netPnl,
    netR,
    followedCount,
    offPlanCount,
    offPlanPnl,
    counterfactualPnl,
    bestSymbol,
    worstSymbol,
    topMistake,
    headline,
    insights,
    actionItem,
  };
}
