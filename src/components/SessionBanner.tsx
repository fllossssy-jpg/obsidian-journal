import React, { useEffect, useState } from 'react';

interface SessionInfo {
  name: string;
  sub: string;
  active: boolean;
  countdown: string;
}

function getSessionInfo(now: Date): SessionInfo {
  const utcH = now.getUTCHours() + now.getUTCMinutes() / 60;
  // Market hours (UTC): Asia 00–08, London 08–16:30, NY 13:30–20
  const isOverlap = utcH >= 13.5 && utcH < 16.5;
  const isLondon = utcH >= 8 && utcH < 16.5;
  const isNY = utcH >= 13.5 && utcH < 20;
  const isAsia = utcH >= 0 && utcH < 8;

  const fmt = (targetH: number) => {
    let diff = targetH - utcH;
    if (diff < 0) diff += 24;
    const h = Math.floor(diff);
    const m = Math.floor((diff - h) * 60);
    return `${h}ч ${String(m).padStart(2, '0')}м`;
  };

  if (isOverlap) return { name: 'LDN × NY', sub: 'Overlap · пик волатильности', active: true, countdown: `до конца NY ${fmt(20)}` };
  if (isNY) return { name: 'NEW YORK', sub: 'NAS100 · XAUUSD в фокусе', active: true, countdown: `до закрытия ${fmt(20)}` };
  if (isLondon) return { name: 'LONDON', sub: 'UK100 · XAUUSD в фокусе', active: true, countdown: `до NY ${fmt(13.5)}` };
  if (isAsia) return { name: 'ASIA', sub: 'Диапазон · ждём Лондон', active: true, countdown: `до LDN ${fmt(8)}` };
  return { name: 'CLOSED', sub: 'Тихое окно', active: false, countdown: `до Asia ${fmt(0)}` };
}

export const SessionBanner: React.FC = () => {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(id);
  }, []);

  const info = getSessionInfo(now);
  const timeStr = now.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });

  return (
    <div className="m-card px-4 py-3.5 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <span className="relative flex h-2.5 w-2.5 shrink-0">
          {info.active && (
            <span
              className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-60"
              style={{ background: '#c42b3e' }}
            />
          )}
          <span
            className="relative inline-flex rounded-full h-2.5 w-2.5"
            style={{ background: info.active ? '#c42b3e' : '#5c5754' }}
          />
        </span>
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="brand-word text-sm font-bold tracking-[0.06em]">{info.name}</span>
            <span className="text-[10px] font-mono text-muted px-1.5 py-0.5 rounded border" style={{ borderColor: 'var(--border)' }}>
              {info.countdown}
            </span>
          </div>
          <p className="text-[11px] text-muted mt-0.5 truncate">{info.sub}</p>
        </div>
      </div>

      <div className="text-right shrink-0">
        <p className="text-sm font-mono font-semibold">{timeStr}</p>
        <p className="text-[10px] font-mono text-muted tracking-wider">NAS100 · UK100 · XAU</p>
      </div>
    </div>
  );
};
