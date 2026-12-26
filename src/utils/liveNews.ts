import { SAMPLE_NEWS } from '../data/defaults';
import { NewsItem } from '../types';

const WATCH_CURRENCIES = new Set(['USD', 'GBP', 'EUR']);

function mapInstruments(currency: string): string[] {
  if (currency === 'USD') return ['NAS100', 'XAUUSD'];
  if (currency === 'GBP') return ['UK100'];
  return ['NAS100', 'UK100', 'XAUUSD'];
}

export async function fetchLiveEconomicNews(): Promise<{ items: NewsItem[]; isLive: boolean }> {
  try {
    // Try Vercel serverless proxy first (no CORS issues), then direct feed
    let res = await fetch('/api/news', { cache: 'no-store' }).catch(() => null);
    if (!res || !res.ok || !(res.headers.get('content-type') || '').includes('json')) {
      res = await fetch('https://nfs.faireconomy.media/ff_calendar_thisweek.json', { cache: 'no-store' });
    }
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const raw = (await res.json()) as Array<{
      title: string;
      country: string;
      date: string;
      impact: string;
      forecast?: string;
      previous?: string;
    }>;

    const filtered: NewsItem[] = raw
      .filter((e) => WATCH_CURRENCIES.has(e.country) && (e.impact === 'High' || e.impact === 'Medium'))
      .map((e, i) => ({
        id: `ff-${i}-${e.date}`,
        title: e.title,
        currency: (e.country === 'GBP' ? 'GBP' : e.country === 'EUR' ? 'EUR' : 'USD') as NewsItem['currency'],
        impact: e.impact === 'High' ? 'High' : 'Medium',
        time: e.date,
        forecast: e.forecast || undefined,
        previous: e.previous || undefined,
        summary:
          e.country === 'USD'
            ? 'Прямой драйвер для Nasdaq (NAS100) и золота (XAUUSD). Осторожно со спредом за 5–10 минут до выхода.'
            : e.country === 'GBP'
              ? 'Прямой драйвер для UK100. Возможны резкие импульсы на открытии Лондона.'
              : 'Косвенное влияние на USD и волатильность индексов / золота.',
        instruments: mapInstruments(e.country),
      }));

    if (filtered.length > 0) {
      return { items: filtered, isLive: true };
    }
    throw new Error('Empty feed');
  } catch {
    return { items: SAMPLE_NEWS, isLive: false };
  }
}

export function getNextHighImpactAlert(items: NewsItem[], withinHours = 12): NewsItem | null {
  const now = Date.now();
  const limit = now + withinHours * 3600 * 1000;
  const upcoming = items
    .filter((n) => {
      if (n.impact !== 'High') return false;
      if (n.currency !== 'USD' && n.currency !== 'GBP') return false;
      const t = new Date(n.time).getTime();
      return t >= now - 10 * 60 * 1000 && t <= limit;
    })
    .sort((a, b) => new Date(a.time).getTime() - new Date(b.time).getTime());
  return upcoming[0] ?? null;
}
