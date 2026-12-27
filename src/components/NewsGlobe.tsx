import React, { useEffect, useRef } from 'react';
import { feature } from 'topojson-client';
import landAtlas from 'world-atlas/land-110m.json';

interface Hub {
  id: 'USD' | 'GBP' | 'EUR';
  label: string;
  city: string;
  lat: number;
  lon: number;
  assets: string;
}

export const NEWS_HUBS: Hub[] = [
  { id: 'USD', label: 'USD', city: 'NEW YORK', lat: 40.7, lon: -74.0, assets: 'NAS100 · XAUUSD' },
  { id: 'GBP', label: 'GBP', city: 'LONDON', lat: 51.5, lon: -0.1, assets: 'UK100' },
  { id: 'EUR', label: 'EUR', city: 'FRANKFURT', lat: 50.1, lon: 8.7, assets: 'MACRO' },
];

interface Props {
  activeRegion: 'all' | 'USD' | 'GBP' | 'EUR';
  onSelectRegion: (r: 'all' | 'USD' | 'GBP' | 'EUR') => void;
  highCount: number;
}

function latLonToVec(latDeg: number, lonDeg: number): [number, number, number] {
  const lat = (latDeg * Math.PI) / 180;
  const lon = (lonDeg * Math.PI) / 180;
  return [
    Math.cos(lat) * Math.sin(lon),
    -Math.sin(lat),
    Math.cos(lat) * Math.cos(lon),
  ];
}

// Precompute 3D unit-sphere coastline rings from real Natural Earth 110m data
const LAND_RINGS: Array<Array<[number, number, number]>> = (() => {
  const geo: any = feature(landAtlas as any, (landAtlas as any).objects.land);
  const rings: Array<Array<[number, number, number]>> = [];
  for (const feat of geo.features || []) {
    const geom = feat.geometry;
    if (!geom) continue;
    const polys =
      geom.type === 'Polygon' ? [geom.coordinates] : geom.type === 'MultiPolygon' ? geom.coordinates : [];
    for (const poly of polys) {
      for (const ring of poly) {
        if (!Array.isArray(ring) || ring.length < 3) continue;
        rings.push(ring.map(([lon, lat]: [number, number]) => latLonToVec(lat, lon)));
      }
    }
  }
  return rings;
})();

export const NewsGlobe: React.FC<Props> = ({ activeRegion, onSelectRegion, highCount }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rotRef = useRef({ lon: 0.35, lat: -0.45, targetLon: 0.35, dragging: false, lastX: 0 });

  useEffect(() => {
    if (activeRegion === 'USD') rotRef.current.targetLon = (74 * Math.PI) / 180;
    else if (activeRegion === 'GBP') rotRef.current.targetLon = 0.02;
    else if (activeRegion === 'EUR') rotRef.current.targetLon = (-8.7 * Math.PI) / 180;
  }, [activeRegion]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let pulse = 0;

    const draw = () => {
      pulse += 0.05;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const size = Math.min(canvas.parentElement?.clientWidth || 320, 340);
      const h = 248;
      if (canvas.width !== Math.floor(size * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(size * dpr);
        canvas.height = Math.floor(h * dpr);
        canvas.style.width = `${size}px`;
        canvas.style.height = `${h}px`;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, h);

      const cx = size / 2;
      const cy = h / 2 + 2;
      const r = 98;

      const st = rotRef.current;
      if (!st.dragging) {
        if (activeRegion === 'all') {
          st.lon += 0.0038;
        } else {
          st.lon += (st.targetLon - st.lon) * 0.07;
        }
      }

      const cosY = Math.cos(st.lon);
      const sinY = Math.sin(st.lon);
      const cosX = Math.cos(st.lat);
      const sinX = Math.sin(st.lat);

      const project = (v: [number, number, number]) => {
        const x1 = v[0] * cosY + v[2] * sinY;
        const z1 = -v[0] * sinY + v[2] * cosY;
        const y2 = v[1] * cosX - z1 * sinX;
        const z2 = v[1] * sinX + z1 * cosX;
        return { x: cx + x1 * r, y: cy + y2 * r, z: z2 };
      };

      // Atmospheric chrome-crimson halo
      const halo = ctx.createRadialGradient(cx, cy, r * 0.52, cx, cy, r * 1.46);
      halo.addColorStop(0, 'rgba(196, 43, 62, 0.16)');
      halo.addColorStop(0.58, 'rgba(232, 228, 222, 0.07)');
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.46, 0, Math.PI * 2);
      ctx.fill();

      // Clip inside sphere
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      const sphere = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.35, r * 0.1, cx, cy, r);
      sphere.addColorStop(0, 'rgba(46, 43, 50, 0.92)');
      sphere.addColorStop(0.62, 'rgba(11, 10, 13, 0.96)');
      sphere.addColorStop(1, 'rgba(4, 3, 5, 0.99)');
      ctx.fillStyle = sphere;
      ctx.fill();
      ctx.clip();

      // Subtle latitude / longitude graticule
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.055)';
      ctx.lineWidth = 0.65;
      for (const lat of [-60, -30, 0, 30, 60]) {
        ctx.beginPath();
        let started = false;
        for (let lon = -180; lon <= 180; lon += 6) {
          const p = project(latLonToVec(lat, lon));
          if (p.z > 0) {
            if (!started) { ctx.moveTo(p.x, p.y); started = true; }
            else ctx.lineTo(p.x, p.y);
          } else started = false;
        }
        ctx.stroke();
      }
      for (let lon = -180; lon < 180; lon += 30) {
        ctx.beginPath();
        let started = false;
        for (let lat = -85; lat <= 85; lat += 6) {
          const p = project(latLonToVec(lat, lon));
          if (p.z > 0) {
            if (!started) { ctx.moveTo(p.x, p.y); started = true; }
            else ctx.lineTo(p.x, p.y);
          } else started = false;
        }
        ctx.stroke();
      }

      // Faint back-side coastlines for holographic depth
      ctx.strokeStyle = 'rgba(232, 228, 222, 0.08)';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      for (const ring of LAND_RINGS) {
        let drawing = false;
        for (let i = 0; i < ring.length; i++) {
          const p = project(ring[i]);
          if (p.z <= 0) {
            if (!drawing) {
              ctx.moveTo(p.x, p.y);
              drawing = true;
            } else {
              ctx.lineTo(p.x, p.y);
            }
          } else {
            drawing = false;
          }
        }
      }
      ctx.stroke();

      // Front-side crisp chrome coastlines (stroke-only: mathematically zero streaking/bleeding!)
      ctx.strokeStyle = 'rgba(242, 238, 232, 0.9)';
      ctx.lineWidth = 1.25;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (const ring of LAND_RINGS) {
        let drawing = false;
        for (let i = 0; i < ring.length; i++) {
          const p = project(ring[i]);
          if (p.z > 0) {
            if (!drawing) {
              ctx.moveTo(p.x, p.y);
              drawing = true;
            } else {
              ctx.lineTo(p.x, p.y);
            }
          } else {
            drawing = false;
          }
        }
      }
      ctx.stroke();

      // Soft inner glow under the chrome rim
      const innerGloss = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.35, r * 0.05, cx, cy, r);
      innerGloss.addColorStop(0, 'rgba(255, 255, 255, 0.08)');
      innerGloss.addColorStop(0.55, 'rgba(0, 0, 0, 0)');
      innerGloss.addColorStop(1, 'rgba(196, 43, 62, 0.14)');
      ctx.fillStyle = innerGloss;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

      ctx.restore();

      // Specular chrome outer rim
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(232, 228, 222, 0.3)';
      ctx.lineWidth = 1.15;
      ctx.stroke();

      // Pulsing hub beacons (New York / London / Frankfurt)
      for (const hub of NEWS_HUBS) {
        const p = project(latLonToVec(hub.lat, hub.lon));
        if (p.z < -0.02) continue;
        const isSelected = activeRegion === hub.id || activeRegion === 'all';
        const rad = 1 + 0.35 * Math.sin(pulse + (hub.id === 'USD' ? 0 : 1.8));

        if (isSelected) {
          ctx.fillStyle = 'rgba(196, 43, 62, 0.3)';
          ctx.beginPath();
          ctx.arc(p.x, p.y, 10 * rad, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = activeRegion === hub.id ? '#ff4d63' : '#c42b3e';
        ctx.beginPath();
        ctx.arc(p.x, p.y, activeRegion === hub.id ? 4.4 : 3.3, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#f5f2ed';
        ctx.font = '600 9px "JetBrains Mono", monospace';
        ctx.fillText(hub.label, p.x + 7, p.y + 3);
      }

      raf = requestAnimationFrame(draw);
    };
    draw();

    return () => cancelAnimationFrame(raf);
  }, [activeRegion]);

  return (
    <div className="m-card relative overflow-hidden p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted">Global Macro Radar</p>
          <p className="brand-word text-sm font-bold tracking-[0.04em] mt-0.5">
            {activeRegion === 'all'
              ? 'WORLD FEED'
              : NEWS_HUBS.find((h) => h.id === activeRegion)?.city}
          </p>
        </div>
        <span
          className="px-2.5 py-1 rounded-full text-[10px] font-mono font-semibold border"
          style={{
            borderColor: highCount > 0 ? 'rgba(196, 43, 62, 0.5)' : 'var(--border)',
            background: highCount > 0 ? 'rgba(196, 43, 62, 0.14)' : 'var(--surface-hover)',
            color: highCount > 0 ? '#ff6b7c' : 'var(--text-muted)',
          }}
        >
          ● {highCount} HIGH
        </span>
      </div>

      {/* Interactive 3D Real Earth Globe */}
      <div className="flex justify-center touch-pan-y select-none">
        <canvas
          ref={canvasRef}
          className="cursor-grab active:cursor-grabbing"
          onPointerDown={(e) => {
            rotRef.current.dragging = true;
            rotRef.current.lastX = e.clientX;
          }}
          onPointerMove={(e) => {
            if (!rotRef.current.dragging) return;
            const dx = e.clientX - rotRef.current.lastX;
            rotRef.current.lastX = e.clientX;
            rotRef.current.lon += dx * 0.012;
          }}
          onPointerUp={() => {
            rotRef.current.dragging = false;
          }}
          onPointerLeave={() => {
            rotRef.current.dragging = false;
          }}
        />
      </div>

      {/* Region Hub Selector */}
      <div className="grid grid-cols-4 gap-1.5">
        {(['all', 'USD', 'GBP', 'EUR'] as const).map((r) => {
          const active = activeRegion === r;
          return (
            <button
              key={r}
              type="button"
              onClick={() => onSelectRegion(r)}
              className="py-1.5 rounded-full text-[11px] font-mono font-medium border transition active:scale-95"
              style={{
                background: active ? 'var(--accent)' : 'rgba(255,255,255,0.03)',
                color: active ? '#090809' : 'var(--text-muted)',
                borderColor: active ? 'var(--accent)' : 'var(--border)',
              }}
            >
              {r === 'all' ? 'ALL' : r}
            </button>
          );
        })}
      </div>
    </div>
  );
};
