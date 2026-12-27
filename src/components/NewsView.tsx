import React, { useMemo, useState } from 'react';
import { Clock, AlertTriangle, RefreshCw } from 'lucide-react';
import { NewsItem } from '../types';
import { NewsGlobe } from './NewsGlobe';

interface Props {
  news: NewsItem[];
  isLive: boolean;
  onRefresh: () => void;
  refreshing: boolean;
}

export const NewsView: React.FC<Props> = ({ news, isLive, onRefresh, refreshing }) => {
  const [impactFilter, setImpactFilter] = useState<'all' | 'High' | 'Medium'>('all');
  const [currFilter, setCurrFilter] = useState<'all' | 'USD' | 'GBP' | 'EUR'>('all');

  const filtered = useMemo(() => {
    return [...news]
      .filter((n) => {
        if (impactFilter !== 'all' && n.impact !== impactFilter) return false;
        if (currFilter !== 'all' && n.currency !== currFilter) return false;
        return true;
      })
      .sort((a, b) => new Date(a.time).getTime() - new Date(b.time).getTime());
  }, [news, impactFilter, currFilter]);

  const highCount = useMemo(
    () => filtered.filter((n) => n.impact === 'High').length,
    [filtered]
  );

  const timeUntil = (iso: string) => {
    const diffMs = new Date(iso).getTime() - Date.now();
    const absH = Math.round(Math.abs(diffMs) / 3600000);
    if (diffMs < 0) return absH < 1 ? 'Только что' : `${absH} ч назад`;
    if (absH < 1) return `Через ${Math.max(1, Math.round(diffMs / 60000))} мин`;
    if (absH < 24) return `Через ${absH} ч`;
    const days = Math.floor(absH / 24);
    return `Через ${days} д ${absH % 24} ч`;
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">NEWS</h1>
            <span
              className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full border"
              style={{
                borderColor: isLive ? 'var(--pos)' : 'var(--border)',
                color: isLive ? 'var(--pos)' : 'var(--text-muted)',
              }}
            >
              {isLive ? '● LIVE' : 'CACHE'}
            </span>
          </div>
          <p className="text-xs text-muted mt-0.5 font-mono">
            NAS100 · UK100 · XAUUSD
          </p>
        </div>
        <button
          onClick={onRefresh}
          className="px-3.5 py-2 rounded-full text-xs border flex items-center gap-1.5 hover:bg-white/10 transition active:scale-95"
          style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          Обновить
        </button>
      </div>

      {/* Interactive 3D Rotating Macro Globe */}
      <NewsGlobe activeRegion={currFilter} onSelectRegion={setCurrFilter} highCount={highCount} />

      {/* Impact Filter */}
      <div className="m-pill inline-flex p-1 rounded-full gap-0.5">
        {(['all', 'High', 'Medium'] as const).map((i) => (
          <button
            key={i}
            onClick={() => setImpactFilter(i)}
            className="px-3.5 py-1.5 rounded-full text-xs font-medium transition"
            style={{
              background: impactFilter === i ? 'var(--accent)' : 'transparent',
              color: impactFilter === i ? '#090809' : 'var(--text-muted)',
            }}
          >
            {i === 'all' ? 'All impact' : i}
          </button>
        ))}
      </div>

      {/* Event List */}
      <div className="space-y-3">
        {filtered.map((item) => {
          const isHigh = item.impact === 'High';
          const isPast = new Date(item.time).getTime() < Date.now();
          return (
            <article key={item.id} className="m-card p-4 sm:p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full"
                      style={{
                        background: isHigh ? 'rgba(196, 43, 62, 0.2)' : 'rgba(232, 228, 222, 0.1)',
                        color: isHigh ? '#ff6b7c' : 'var(--text)',
                      }}
                    >
                      {isHigh ? 'HIGH' : 'MEDIUM'}
                    </span>
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded-full" style={{ background: 'var(--surface-hover)' }}>
                      {item.currency}
                    </span>
                    <span className="text-[11px] font-mono text-muted flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {timeUntil(item.time)}
                    </span>
                  </div>
                  <h2 className="text-base font-semibold leading-snug">{item.title}</h2>
                </div>
                {isHigh && !isPast && <AlertTriangle className="w-4 h-4 text-[#ff4d63] shrink-0 mt-1" />}
              </div>

              <p className="text-xs text-muted leading-relaxed">{item.summary}</p>

              <div className="grid grid-cols-3 gap-2 pt-2 border-t text-xs font-mono" style={{ borderColor: 'var(--border)' }}>
                <div>
                  <span className="text-[10px] text-muted block">Previous</span>
                  <span>{item.previous ?? '—'}</span>
                </div>
                <div>
                  <span className="text-[10px] text-muted block">Forecast</span>
                  <span>{item.forecast ?? '—'}</span>
                </div>
                <div>
                  <span className="text-[10px] text-muted block">Actual</span>
                  <span style={{ color: item.actual ? 'var(--accent)' : 'var(--text-muted)' }}>
                    {item.actual ?? 'Pending'}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {item.instruments.map((sym) => (
                  <span
                    key={sym}
                    className="text-[10px] font-mono px-2 py-0.5 rounded-md border"
                    style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
                  >
                    {sym}
                  </span>
                ))}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
