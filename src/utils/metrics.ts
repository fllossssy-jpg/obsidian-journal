import { JournalSettings, Outcome, PeriodFilter, Trade } from '../types';

export function calcPoints(trade: Trade): number {
  const diff = trade.exitPrice - trade.entryPrice;
  return trade.direction === 'Long' ? diff : -diff;
}

export function calcGrossPnl(trade: Trade): number {
  if (typeof trade.grossPnlOverride === 'number' && !Number.isNaN(trade.grossPnlOverride)) {
    return trade.grossPnlOverride;
  }
  return calcPoints(trade) * trade.size * (trade.pointValue || 1);
}

export function calcNetPnl(trade: Trade): number {
  const gross = calcGrossPnl(trade);
  return gross - (trade.commissions || 0) + (trade.swap || 0);
}

export function calcRisk(trade: Trade): number | null {
  if (trade.riskOverride && trade.riskOverride > 0) return trade.riskOverride;
  if (trade.stopLoss && trade.stopLoss > 0) {
    const dist = Math.abs(trade.entryPrice - trade.stopLoss);
    if (dist === 0) return null;
    return dist * trade.size * (trade.pointValue || 1);
  }
  return null;
}

export function calcRealizedR(trade: Trade): number | null {
  const risk = calcRisk(trade);
  if (!risk || risk <= 0) return null;
  return calcNetPnl(trade) / risk;
}

export function calcPlannedR(trade: Trade): number | null {
  if (!trade.stopLoss || !trade.target) return null;
  const riskDist = Math.abs(trade.entryPrice - trade.stopLoss);
  const rewardDist = Math.abs(trade.target - trade.entryPrice);
  if (riskDist === 0) return null;
  return rewardDist / riskDist;
}

export function calcHoldMinutes(trade: Trade): number {
  const start = new Date(trade.entryTime).getTime();
  const end = new Date(trade.exitTime).getTime();
  return Math.max(0, Math.round((end - start) / 60000));
}

export function formatHold(minutes: number): string {
  if (minutes < 1) return '<1m';
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export function getOutcome(trade: Trade, settings?: JournalSettings): Outcome {
  if (trade.resultOverride) return trade.resultOverride;
  const net = calcNetPnl(trade);
  const winThresh = settings?.breakevenWinThreshold ?? 5;
  const lossThresh = settings?.breakevenLossThreshold ?? 5;
  if (net > winThresh) return 'Win';
  if (net < -lossThresh) return 'Loss';
  return 'Breakeven';
}

export function calcMercuryScale(trade: Trade, settings?: JournalSettings): { score: number; label: string } {
  let score = 50;
  const outcome = getOutcome(trade, settings);
  if (outcome === 'Win') score += 18;
  if (outcome === 'Loss') score -= 12;
  if (trade.plan === 'Followed') score += 18;
  if (trade.plan === 'Off plan') score -= 18;
  const mistakes = trade.tags?.mistakes?.length ?? 0;
  score -= mistakes * 8;
  if (trade.grade === 'A+') score += 14;
  else if (trade.grade === 'A') score += 10;
  else if (trade.grade === 'B') score += 4;
  else if (trade.grade === 'C') score -= 4;
  else if (trade.grade === 'D') score -= 10;
  else if (trade.grade === 'F') score -= 16;
  if (trade.notes && trade.notes.trim().length > 10) score += 5;
  if (trade.stopLoss) score += 5;
  score = Math.max(0, Math.min(100, Math.round(score)));
  const label =
    score >= 85 ? 'Dialed' : score >= 70 ? 'Solid' : score >= 55 ? 'Steady' : score >= 40 ? 'Shaky' : 'Off rail';
  return { score, label };
}

export function filterTradesByPeriod(trades: Trade[], period: PeriodFilter): Trade[] {
  if (period === 'all') return trades;
  const now = new Date();
  const start = new Date(now);
  if (period === 'today') {
    start.setHours(0, 0, 0, 0);
  } else if (period === 'week') {
    const day = now.getDay();
    const diff = day === 0 ? 6 : day - 1;
    start.setDate(now.getDate() - diff);
    start.setHours(0, 0, 0, 0);
  } else if (period === 'month') {
    start.setDate(1);
    start.setHours(0, 0, 0, 0);
  } else if (period === 'year') {
    start.setMonth(0, 1);
    start.setHours(0, 0, 0, 0);
  }
  return trades.filter((t) => new Date(t.entryTime).getTime() >= start.getTime());
}

export interface SummaryStats {
  count: number;
  wins: number;
  losses: number;
  be: number;
  netPnl: number;
  grossPnl: number;
  commissions: number;
  winRate: number;
  profitFactor: number;
  avgWin: number;
  avgLoss: number;
  expectancy: number;
  avgR: number | null;
  avgHoldMin: number;
  maxDrawdown: number;
  bestDay: { date: string; pnl: number } | null;
  worstDay: { date: string; pnl: number } | null;
  greenDays: number;
  redDays: number;
  longestWinStreak: number;
  longestLossStreak: number;
  toReview: number;
}

export function computeSummaryStats(trades: Trade[], settings?: JournalSettings): SummaryStats {
  const sorted = [...trades].sort((a, b) => new Date(a.entryTime).getTime() - new Date(b.entryTime).getTime());
  let netPnl = 0;
  let grossPnl = 0;
  let commissions = 0;
  let winSum = 0;
  let lossSum = 0;
  let wins = 0;
  let losses = 0;
  let be = 0;
  let holdSum = 0;
  let toReview = 0;
  const rValues: number[] = [];

  let peak = 0;
  let running = 0;
  let maxDrawdown = 0;
  let curWinStreak = 0;
  let curLossStreak = 0;
  let longestWinStreak = 0;
  let longestLossStreak = 0;

  const dailyMap = new Map<string, number>();

  for (const t of sorted) {
    const net = calcNetPnl(t);
    const gross = calcGrossPnl(t);
    netPnl += net;
    grossPnl += gross;
    commissions += (t.commissions || 0) - (t.swap || 0);
    holdSum += calcHoldMinutes(t);
    if (!t.reviewed) toReview++;

    const r = calcRealizedR(t);
    if (r !== null && Number.isFinite(r)) rValues.push(r);

    const outcome = getOutcome(t, settings);
    if (outcome === 'Win') {
      wins++;
      winSum += net;
      curWinStreak++;
      curLossStreak = 0;
      if (curWinStreak > longestWinStreak) longestWinStreak = curWinStreak;
    } else if (outcome === 'Loss') {
      losses++;
      lossSum += Math.abs(net);
      curLossStreak++;
      curWinStreak = 0;
      if (curLossStreak > longestLossStreak) longestLossStreak = curLossStreak;
    } else {
      be++;
    }

    running += net;
    if (running > peak) peak = running;
    const dd = peak - running;
    if (dd > maxDrawdown) maxDrawdown = dd;

    const dateKey = t.entryTime.slice(0, 10);
    dailyMap.set(dateKey, (dailyMap.get(dateKey) ?? 0) + net);
  }

  const count = sorted.length;
  const decided = wins + losses;
  const winRate = decided > 0 ? (wins / decided) * 100 : 0;
  const profitFactor = lossSum > 0 ? winSum / lossSum : winSum > 0 ? 99.9 : 0;
  const avgWin = wins > 0 ? winSum / wins : 0;
  const avgLoss = losses > 0 ? lossSum / losses : 0;
  const expectancy = count > 0 ? netPnl / count : 0;
  const avgR = rValues.length > 0 ? rValues.reduce((a, b) => a + b, 0) / rValues.length : null;
  const avgHoldMin = count > 0 ? Math.round(holdSum / count) : 0;

  let bestDay: { date: string; pnl: number } | null = null;
  let worstDay: { date: string; pnl: number } | null = null;
  let greenDays = 0;
  let redDays = 0;

  dailyMap.forEach((pnl, date) => {
    if (pnl > 0) greenDays++;
    if (pnl < 0) redDays++;
    if (!bestDay || pnl > bestDay.pnl) bestDay = { date, pnl };
    if (!worstDay || pnl < worstDay.pnl) worstDay = { date, pnl };
  });

  return {
    count,
    wins,
    losses,
    be,
    netPnl,
    grossPnl,
    commissions,
    winRate,
    profitFactor,
    avgWin,
    avgLoss,
    expectancy,
    avgR,
    avgHoldMin,
    maxDrawdown,
    bestDay,
    worstDay,
    greenDays,
    redDays,
    longestWinStreak,
    longestLossStreak,
    toReview,
  };
}

export function currencySymbol(curr: 'USD' | 'EUR' | 'AUD'): string {
  return curr === 'EUR' ? '€' : curr === 'AUD' ? 'A$' : '$';
}

export function formatMoney(
  amount: number,
  settings: JournalSettings,
  options?: { signed?: boolean; compact?: boolean }
): string {
  if (settings.hideAmounts) return '••••';
  const sym = currencySymbol(settings.baseCurrency);
  const abs = Math.abs(amount);
  const formatted = options?.compact && abs >= 1000
    ? `${(abs / 1000).toFixed(1)}k`
    : abs.toLocaleString('en-US', { minimumFractionDigits: abs % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 });
  const sign = amount < 0 ? '-' : options?.signed && amount > 0 ? '+' : '';
  return `${sign}${sym}${formatted}`;
}

export function pnlColorClass(amount: number, mode: 'monochrome' | 'classic'): string {
  if (Math.abs(amount) < 0.01) return 'text-muted';
  if (mode === 'monochrome') {
    return amount > 0 ? 'pnl-pos-mono' : 'pnl-neg-mono';
  }
  return amount > 0 ? 'pnl-pos' : 'pnl-neg';
}
