import React, { useEffect, useRef } from 'react';

/**
 * Lightweight 60fps animated liquid-chrome & crimson-smoke canvas backdrop
 * behind the smoked-glass cards (ADL aesthetic).
 */
export const LiquidBackdrop: React.FC<{ appearance: 'dark' | 'light' }> = ({ appearance }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let t = 0;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const draw = () => {
      t += 0.0045;
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      const blobs =
        appearance === 'dark'
          ? [
              // Liquid chrome silver highlight drifting top-left
              {
                x: w * (0.25 + 0.14 * Math.sin(t * 1.1)),
                y: h * (0.16 + 0.1 * Math.cos(t * 0.85)),
                r: Math.max(w, h) * 0.42,
                color: 'rgba(226, 222, 216, 0.16)',
              },
              // Deep crimson smoke breathing bottom-right
              {
                x: w * (0.78 + 0.12 * Math.cos(t * 0.9)),
                y: h * (0.82 + 0.1 * Math.sin(t * 1.2)),
                r: Math.max(w, h) * 0.48,
                color: 'rgba(176, 28, 48, 0.24)',
              },
              // Secondary mercury mist sweeping center
              {
                x: w * (0.52 + 0.2 * Math.sin(t * 0.65 + 1.4)),
                y: h * (0.48 + 0.16 * Math.cos(t * 0.72 + 0.8)),
                r: Math.max(w, h) * 0.36,
                color: 'rgba(148, 144, 152, 0.09)',
              },
              // Faint ember-crimson pulse bottom-left
              {
                x: w * (0.18 + 0.1 * Math.cos(t * 0.75 + 2.2)),
                y: h * (0.88 + 0.08 * Math.sin(t * 0.95)),
                r: Math.max(w, h) * 0.34,
                color: 'rgba(128, 22, 38, 0.16)',
              },
            ]
          : [
              {
                x: w * (0.22 + 0.1 * Math.sin(t)),
                y: h * (0.18 + 0.08 * Math.cos(t * 0.8)),
                r: Math.max(w, h) * 0.45,
                color: 'rgba(168, 28, 46, 0.07)',
              },
              {
                x: w * (0.8 + 0.1 * Math.cos(t * 0.85)),
                y: h * (0.75 + 0.1 * Math.sin(t * 0.9)),
                r: Math.max(w, h) * 0.42,
                color: 'rgba(120, 115, 112, 0.09)',
              },
            ];

      for (const b of blobs) {
        const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
        g.addColorStop(0, b.color);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
      }

      raf = requestAnimationFrame(draw);
    };
    draw();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [appearance]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 z-[0] pointer-events-none"
      aria-hidden="true"
    />
  );
};
