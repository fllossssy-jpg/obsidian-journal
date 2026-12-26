import { resolveInstrumentSpec } from '../data/defaults';
import { Direction, Trade } from '../types';

/**
 * Parses Vantage Markets / MetaTrader 5 / MetaTrader 4 exported history files:
 * - CSV / TSV exports (standard or tab-delimited)
 * - HTML Statement / ReportHistory exports from MT4/MT5
 */
export function parseVantageFileContent(raw: string, filename = ''): Trade[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];
  if (filename.toLowerCase().endsWith('.html') || filename.toLowerCase().endsWith('.htm') || trimmed.startsWith('<')) {
    return parseMtHtmlReport(trimmed);
  }
  return parseCsvOrTsv(trimmed);
}

function parseNum(v: string | undefined): number {
  if (!v) return 0;
  const cleaned = v.replace(/[\s,$€£]/g, '').replace(/\u00a0/g, '').trim();
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}

function parseDateIso(v: string | undefined): string {
  if (!v) return new Date().toISOString();
  // MT5 format: "2026.12.24 14:35:12"
  const normalized = v.trim().replace(/\./g, '-').replace(' ', 'T');
  const d = new Date(normalized);
  if (!Number.isNaN(d.getTime())) return d.toISOString();
  const fallback = new Date(v);
  return Number.isNaN(fallback.getTime()) ? new Date().toISOString() : fallback.toISOString();
}

function parseMtHtmlReport(html: string): Trade[] {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  const rows = Array.from(doc.querySelectorAll('tr'));
  const trades: Trade[] = [];
  let inPositions = false;

  for (const row of rows) {
    const text = (row.textContent || '').trim().toLowerCase();
    if (text === 'positions' || text.includes('closed positions')) {
      inPositions = true;
      continue;
    }
    if (text === 'orders' || text === 'deals' || text.startsWith('balance')) {
      if (inPositions && trades.length > 0) break;
    }

    const cells = Array.from(row.querySelectorAll('td')).map((c) => (c.textContent || '').trim());
    // Standard MT5 Positions row: Time | Position | Symbol | Type | Volume | Price | S/L | T/P | Time | Price | Commission | Swap | Profit
    if (cells.length >= 13) {
      const sideRaw = cells[3].toLowerCase();
      if (sideRaw !== 'buy' && sideRaw !== 'sell') continue;
      const ticket = cells[1];
      const symbol = cells[2].toUpperCase();
      const direction: Direction = sideRaw === 'buy' ? 'Long' : 'Short';
      const size = parseNum(cells[4]);
      const entryPrice = parseNum(cells[5]);
      const stopLoss = parseNum(cells[6]) || null;
      const target = parseNum(cells[7]) || null;
      const exitTime = parseDateIso(cells[8]);
      const exitPrice = parseNum(cells[9]);
      const commissions = Math.abs(parseNum(cells[10]));
      const swap = parseNum(cells[11]);
      const profit = parseNum(cells[12]);
      const spec = resolveInstrumentSpec(symbol);

      trades.push({
        id: `vantage-${ticket}-${Date.now()}`,
        externalId: `mt5-${ticket}`,
        symbol,
        direction,
        size: size || 1,
        entryPrice,
        exitPrice,
        entryTime: parseDateIso(cells[0]),
        exitTime,
        commissions,
        swap,
        pointValue: spec.pointValue,
        stopLoss,
        target,
        grossPnlOverride: profit,
        source: 'Vantage MT5',
        reviewed: false,
        plan: null,
        grade: null,
        tags: {},
        notes: `Imported from Vantage MT5 report (#${ticket})`,
      });
    }
  }
  return trades;
}

function splitRow(line: string, delim: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === delim && !inQuotes) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

function parseCsvOrTsv(text: string): Trade[] {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length < 2) return [];

  const first = lines[0];
  const delim = first.includes('\t') ? '\t' : first.includes(';') ? ';' : ',';
  const headers = splitRow(first, delim).map((h) => h.toLowerCase());

  const findIdx = (keys: string[]) => headers.findIndex((h) => keys.some((k) => h.includes(k)));
  const symbolIdx = findIdx(['symbol', 'instrument', 'pair', 'asset']);
  const typeIdx = findIdx(['type', 'side', 'direction']);
  const sizeIdx = findIdx(['volume', 'lots', 'lot', 'qty', 'size']);
  const entryIdx = findIdx(['open price', 'entry price', 'entry', 'price']);
  const exitIdx = findIdx(['close price', 'exit price', 'exit']);
  const openTimeIdx = findIdx(['open time', 'entry time', 'time']);
  const closeTimeIdx = findIdx(['close time', 'exit time']);
  const slIdx = findIdx(['s/l', 'sl', 'stop']);
  const tpIdx = findIdx(['t/p', 'tp', 'target']);
  const commIdx = findIdx(['commission', 'fee']);
  const swapIdx = findIdx(['swap']);
  const profitIdx = findIdx(['profit', 'pnl', 'net']);
  const idIdx = findIdx(['position', 'ticket', 'order', 'id']);

  const trades: Trade[] = [];
  for (let r = 1; r < lines.length; r++) {
    const cols = splitRow(lines[r], delim);
    if (cols.length < 4) continue;
    const symbol = (symbolIdx >= 0 ? cols[symbolIdx] : cols[1] || '').toUpperCase().replace(/[^A-Z0-9._-]/g, '');
    if (!symbol) continue;
    const sideRaw = (typeIdx >= 0 ? cols[typeIdx] : '').toLowerCase();
    const direction: Direction = sideRaw.includes('sell') || sideRaw.includes('short') ? 'Short' : 'Long';
    const size = parseNum(sizeIdx >= 0 ? cols[sizeIdx] : '1') || 1;
    const entryPrice = parseNum(entryIdx >= 0 ? cols[entryIdx] : '0');
    const exitPrice = parseNum(exitIdx >= 0 ? cols[exitIdx] : String(entryPrice));
    const entryTime = parseDateIso(openTimeIdx >= 0 ? cols[openTimeIdx] : undefined);
    const exitTime = parseDateIso(closeTimeIdx >= 0 ? cols[closeTimeIdx] : cols[openTimeIdx]);
    const commissions = Math.abs(parseNum(commIdx >= 0 ? cols[commIdx] : '0'));
    const swap = parseNum(swapIdx >= 0 ? cols[swapIdx] : '0');
    const profitRaw = profitIdx >= 0 ? cols[profitIdx] : '';
    const grossPnlOverride = profitRaw !== '' ? parseNum(profitRaw) : null;
    const externalId = idIdx >= 0 && cols[idIdx] ? `mt5-${cols[idIdx]}` : `csv-${symbol}-${entryTime}-${entryPrice}`;
    const spec = resolveInstrumentSpec(symbol);

    trades.push({
      id: `vantage-${Date.now()}-${r}`,
      externalId,
      symbol,
      direction,
      size,
      entryPrice,
      exitPrice,
      entryTime,
      exitTime,
      commissions,
      swap,
      pointValue: spec.pointValue,
      stopLoss: slIdx >= 0 ? parseNum(cols[slIdx]) || null : null,
      target: tpIdx >= 0 ? parseNum(cols[tpIdx]) || null : null,
      grossPnlOverride,
      source: 'Vantage MT5',
      reviewed: false,
      plan: null,
      grade: null,
      tags: {},
      notes: `Imported from Vantage CSV`,
    });
  }

  return trades;
}
