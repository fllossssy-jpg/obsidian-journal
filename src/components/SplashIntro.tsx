import React, { useEffect, useState } from 'react';

/**
 * Synthesizes an ominous Yeat-style metallic church bell + deep sub tail
 * via Web Audio API (no external audio files required).
 */
function playYeatBell() {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    // Master lowpass + gain for dark cinematic tone
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.001, now);
    master.gain.exponentialRampToValueAtTime(0.42, now + 0.02);
    master.gain.exponentialRampToValueAtTime(0.0008, now + 3.2);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2200, now);
    filter.frequency.exponentialRampToValueAtTime(420, now + 2.8);

    master.connect(filter);
    filter.connect(ctx.destination);

    // Classic bronze bell inharmonic partials (deep C#2 root)
    const root = 138.59;
    const partials: Array<[number, number, number]> = [
      [0.5, 0.55, 3.1],  // deep sub boom
      [1.0, 0.7, 2.8],   // strike fundamental
      [1.19, 0.45, 2.2], // minor third bell partial
      [1.5, 0.35, 2.0],  // fifth shimmer
      [2.0, 0.5, 1.8],   // octave
      [2.76, 0.25, 1.3], // metallic clang
      [3.98, 0.16, 0.8], // upper ring
    ];

    for (const [ratio, amp, decay] of partials) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = ratio <= 1 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(root * ratio, now);
      // Slight pitch drop on hit for heavy weight
      osc.frequency.exponentialRampToValueAtTime(root * ratio * 0.992, now + 0.35);

      g.gain.setValueAtTime(amp, now);
      g.gain.exponentialRampToValueAtTime(0.0005, now + decay);

      osc.connect(g);
      g.connect(master);
      osc.start(now);
      osc.stop(now + decay + 0.1);
    }
  } catch {
    // Ignore autoplay errors gracefully
  }
}

export const SplashIntro: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  const [phase, setPhase] = useState<'enter' | 'exit'>('enter');

  useEffect(() => {
    // Attempt auto-bell (works if browser allows autoplay)
    playYeatBell();
    const tExit = setTimeout(() => setPhase('exit'), 2350);
    const tDone = setTimeout(() => onDone(), 2950);
    return () => {
      clearTimeout(tExit);
      clearTimeout(tDone);
    };
  }, [onDone]);

  const handleTap = () => {
    playYeatBell();
    setPhase('exit');
    setTimeout(() => onDone(), 580);
  };

  return (
    <div
      onClick={handleTap}
      role="status"
      aria-label="Loading Kuro"
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center cursor-pointer select-none overflow-hidden transition-all duration-500"
      style={{
        background: '#050405',
        opacity: phase === 'exit' ? 0 : 1,
        transform: phase === 'exit' ? 'scale(1.06)' : 'scale(1)',
        pointerEvents: phase === 'exit' ? 'none' : 'auto',
      }}
    >
      {/* Crimson & chrome pulse behind the sigil */}
      <div
        className="pointer-events-none absolute w-[420px] h-[420px] rounded-full blur-3xl animate-pulse"
        style={{
          background:
            'radial-gradient(circle, rgba(196,43,62,0.28) 0%, rgba(232,228,222,0.08) 42%, transparent 72%)',
        }}
      />

      {/* Film grain */}
      <div className="mercury-grain opacity-[0.06]" />

      {/* Emblem slam + slow ominous rotation */}
      <div className="relative z-10 flex flex-col items-center gap-6">
        <div
          className="relative flex items-center justify-center"
          style={{
            animation: 'kuroSlam 0.85s cubic-bezier(0.16, 1, 0.3, 1) forwards',
          }}
        >
          <img
            src="./kuro-sun-512.png"
            alt="Kuro sigil"
            className="w-40 h-40 sm:w-48 sm:h-48 rounded-full object-contain mix-blend-screen"
            style={{
              animation: 'spin 18s linear infinite',
              filter: 'drop-shadow(0 0 36px rgba(196, 43, 62, 0.38))',
            }}
          />
        </div>

        <div
          className="text-center space-y-1.5"
          style={{
            animation: 'kuroTitleReveal 0.9s cubic-bezier(0.16, 1, 0.3, 1) 0.2s both',
          }}
        >
          <h1 className="brand-word text-3xl sm:text-4xl font-extrabold tracking-[0.28em] text-[#f5f2ed] pl-[0.28em]">
            KURO
          </h1>
          <p className="text-[10px] font-mono uppercase tracking-[0.34em] text-[#8f8986]">
            ADL · TERMINAL
          </p>
        </div>
      </div>

      <span className="absolute bottom-10 text-[10px] font-mono uppercase tracking-[0.28em] text-white/35 animate-pulse">
        Tap for bell
      </span>
    </div>
  );
};
