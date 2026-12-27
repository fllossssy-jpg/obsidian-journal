import React, { useEffect, useState } from 'react';

export const SplashIntro: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  const [phase, setPhase] = useState<'enter' | 'exit'>('enter');

  useEffect(() => {
    const tExit = setTimeout(() => setPhase('exit'), 1450);
    const tDone = setTimeout(() => onDone(), 1950);
    return () => {
      clearTimeout(tExit);
      clearTimeout(tDone);
    };
  }, [onDone]);

  const handleSkip = () => {
    setPhase('exit');
    setTimeout(() => onDone(), 350);
  };

  return (
    <div
      onClick={handleSkip}
      role="status"
      aria-label="Loading Kuro"
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center cursor-pointer select-none overflow-hidden transition-all duration-500"
      style={{
        background: '#050405',
        opacity: phase === 'exit' ? 0 : 1,
        transform: phase === 'exit' ? 'scale(1.03)' : 'scale(1)',
        pointerEvents: phase === 'exit' ? 'none' : 'auto',
      }}
    >
      {/* Subtle crimson-chrome mist */}
      <div
        className="pointer-events-none absolute w-[360px] h-[360px] rounded-full blur-3xl opacity-80"
        style={{
          background:
            'radial-gradient(circle, rgba(196,43,62,0.18) 0%, rgba(232,228,222,0.06) 45%, transparent 72%)',
        }}
      />

      <div className="mercury-grain opacity-[0.05]" />

      {/* Clean restrained emblem + wordmark + thin progress bar */}
      <div className="relative z-10 flex flex-col items-center gap-5">
        <div
          style={{
            animation: 'kuroSlam 0.7s cubic-bezier(0.16, 1, 0.3, 1) forwards',
          }}
        >
          <img
            src="./kuro-sun-512.png"
            alt="Kuro"
            className="w-32 h-32 sm:w-36 sm:h-36 rounded-full object-contain mix-blend-screen"
            style={{
              animation: 'spin 24s linear infinite',
              filter: 'drop-shadow(0 0 24px rgba(232, 228, 222, 0.16))',
            }}
          />
        </div>

        <h1
          className="brand-word text-2xl sm:text-3xl font-bold tracking-[0.32em] text-[#f5f2ed] pl-[0.32em]"
          style={{
            animation: 'kuroTitleReveal 0.75s cubic-bezier(0.16, 1, 0.3, 1) 0.12s both',
          }}
        >
          KURO
        </h1>

        <div className="w-28 h-[1.5px] rounded-full overflow-hidden bg-white/10 mt-1">
          <div
            className="h-full rounded-full"
            style={{
              background: 'linear-gradient(90deg, rgba(196,43,62,0.9), #f5f2ed)',
              animation: 'kuroLoadBar 1.35s cubic-bezier(0.22, 1, 0.36, 1) forwards',
            }}
          />
        </div>
      </div>
    </div>
  );
};
