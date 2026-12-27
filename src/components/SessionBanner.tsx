import React, { useEffect, useState } from 'react';

interface SessionInfo {
  name: string;
  sub: string;
  active: boolean;
  countdown: string;
  hotAssets: string[];
}

function getSessionInfo(now: Date): SessionInfo {
  const utcH = now.getUTCHours() + now.getUTCMinutes() / 60;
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

  if (isOverlap) {
    return {
      name: 'LDN × NY',
      sub: 'Пик ликвидности · только A+ сетапы',
      active: true,
      countdown: `до конца NY ${fmt(20)}`,
      hotAssets: ['NAS100', 'UK100', 'XAUUSD'],
    };
  }
  if (isNY) {
    return {
      name: 'NEW YORK',
      sub: 'Главная сессия для индексов и золота',
      active: true,
      countdown: `до закрытия ${fmt(20)}`,
      hotAssets: ['NAS100', 'XAUUSD'],
    };
  }
  if (isLondon) {
    return {
      name: 'LONDON',
      sub: 'Утренняя ликвидность и sweep’ы',
      active: true,
      countdown: `до открытия NY ${fmt(13.5)}`,
      hotAssets: ['UK100', 'XAUUSD'],
    };
  }
  if (isAsia) {
    return {
      name: 'ASIA',
      sub: 'Формирование диапазона · ждём Лондон',
      active: true,
      countdown: `до открытия LDN ${fmt(8)}`,
      hotAssets: ['XAUUSD'],
    };
  }
  return {
    name: 'CLOSED',
    sub: 'Тихое окно · подготовка плана',
    active: false,
    countdown: `до Asia ${fmt(0)}`,
    hotAssets: [],
  };
}

const MANTRAS = [
  'Дисциплина платит больше, чем угадывание.',
  'Нет сетапа — нет сделки. Защищай -5R.',
  'Жди подтверждение. Не гонись за свечой.',
  'Качество входа важнее количества сделок.',
];

export const SessionBanner: React.FC = () => {
  const [now, setNow] = useState(() => new Date());
  const mantra = MANTRAS[now.getDay() % MANTRAS.length];

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(id);
  }, []);

  const info = getSessionInfo(now);
  const timeStr = now.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });

  return (
    <div className="m-card relative overflow-hidden p-4 sm:p-5 space-y-3.5">
      {/* Subtle slowly rotating Kuro sunburst watermark */}
      <img
        src="./kuro-sun-192.png"
        alt=""
        aria-hidden="true"
        className="pointer-events-none select-none absolute -right-10 -top-10 w-44 h-44 opacity-[0.14] animate-[spin_42s_linear_infinite] mix-blend-screen"
      />

      <div className="relative z-10 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              {info.active && (
                <span
                  className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-65"
                  style={{ background: '#c42b3e' }}
                />
              )}
              <span
                className="relative inline-flex rounded-full h-2.5 w-2.5"
                style={{ background: info.active ? '#c42b3e' : '#5c5754' }}
              />
            </span>
            <span className="brand-word text-lg sm:text-xl font-bold tracking-[0.06em]">{info.name}</span>
          </div>
          <p className="text-xs text-muted mt-1">{info.sub}</p>
        </div>

        <div className="text-right shrink-0">
          <p className="text-xl font-mono font-semibold leading-none">{timeStr}</p>
          <p className="text-[10px] font-mono text-muted mt-1">{info.countdown}</p>
        </div>
      </div>

      {/* Assets strip */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t" style={{ borderColor: 'var(--border)' }}>
        <div className="flex items-center gap-1.5">
          {['NAS100', 'UK100', 'XAUUSD'].map((sym) => {
            const isHot = info.hotAssets.includes(sym);
            return (
              <span
                key={sym}
                className="px-2.5 py-1 rounded-full text-[11px] font-mono font-medium border flex items-center gap-1.5"
                style={{
                  borderColor: isHot ? 'rgba(232, 228, 222, 0.35)' : 'var(--border)',
                  background: isHot ? 'rgba(255, 255, 255, 0.08)' : 'transparent',
                  color: isHot ? 'var(--text)' : 'var(--text-muted)',
                }}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ background: isHot ? '#c42b3e' : '#5c5754' }}
                />
                {sym}
              </span>
            );
          })}
        </div>
        <p className="text-[11px] italic text-muted hidden sm:block">&ldquo;{mantra}&rdquo;</p>
      </div>
      <p className="relative z-10 text-[11px] italic text-muted sm:hidden">&ldquo;{mantra}&rdquo;</p>
    </div>
  );
};
