import React from 'react';
import { X, Sun, Moon } from 'lucide-react';
import { ACCENT_SWATCHES, THEME_PRESETS } from '../data/defaults';
import { JournalSettings } from '../types';

interface Props {
  open: boolean;
  onClose: () => void;
  settings: JournalSettings;
  onChange: (patch: Partial<JournalSettings>) => void;
}

export const ThemesModal: React.FC<Props> = ({ open, onClose, settings, onChange }) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center animate-fade-in">
      <div className="absolute inset-0 bg-black/65 backdrop-blur-sm" onClick={onClose} />
      <div
        className="relative z-10 w-full max-w-lg max-h-[88dvh] flex flex-col rounded-t-[28px] sm:rounded-[28px] border overflow-hidden animate-sheet-up"
        style={{ background: 'var(--surface-solid)', borderColor: 'var(--border)' }}
      >
        <div className="px-5 py-4 border-b flex items-center justify-between" style={{ borderColor: 'var(--border)' }}>
          <h2 className="text-base font-semibold">Themes &amp; Appearance</h2>
          <button onClick={onClose} className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/10">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          {/* Appearance */}
          <section>
            <p className="text-[11px] uppercase tracking-[0.12em] text-muted font-medium mb-2">Appearance</p>
            <div className="grid grid-cols-2 gap-2">
              {(['dark', 'light'] as const).map((mode) => (
                <button
                  key={mode}
                  onClick={() => onChange({ appearance: mode })}
                  className="py-2.5 rounded-2xl border text-xs font-medium flex items-center justify-center gap-2 transition"
                  style={{
                    background: settings.appearance === mode ? 'var(--accent)' : 'var(--surface-hover)',
                    color: settings.appearance === mode ? 'var(--accent-ink)' : 'var(--text)',
                    borderColor: settings.appearance === mode ? 'var(--accent)' : 'var(--border)',
                  }}
                >
                  {mode === 'dark' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
                  {mode === 'dark' ? 'Dark' : 'Light'}
                </button>
              ))}
            </div>
          </section>

          {/* Colour themes */}
          <section>
            <p className="text-[11px] uppercase tracking-[0.12em] text-muted font-medium mb-2">Colour themes</p>
            <div className="grid grid-cols-2 gap-2">
              {THEME_PRESETS.map((preset) => {
                const active = settings.themeId === preset.id;
                return (
                  <button
                    key={preset.id}
                    onClick={() =>
                      onChange({
                        themeId: preset.id,
                        accentColor: preset.accent,
                        ...(preset.defaultPnlMode ? { pnlColorMode: preset.defaultPnlMode } : {}),
                      })
                    }
                    className="p-3 rounded-2xl border text-left transition flex items-center gap-3"
                    style={{
                      borderColor: active ? 'var(--accent)' : 'var(--border)',
                      background: 'var(--surface-hover)',
                    }}
                  >
                    <span
                      className="w-8 h-8 rounded-full shrink-0 border border-white/15"
                      style={{
                        background: `radial-gradient(circle at 30% 30%, ${preset.accent}, ${preset.bg})`,
                      }}
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate">{preset.name}</p>
                      <p className="text-[10px] text-muted truncate">{preset.description}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Accent Swatches */}
          <section>
            <p className="text-[11px] uppercase tracking-[0.12em] text-muted font-medium mb-2">Accent colour</p>
            <div className="flex flex-wrap gap-2">
              {ACCENT_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  onClick={() => onChange({ accentColor: hex })}
                  className="w-8 h-8 rounded-full border-2 transition hover:scale-105"
                  style={{
                    background: hex,
                    borderColor: settings.accentColor.toLowerCase() === hex.toLowerCase() ? '#fff' : 'transparent',
                  }}
                  aria-label={`Accent ${hex}`}
                />
              ))}
            </div>
          </section>

          {/* P&L Colors */}
          <section>
            <p className="text-[11px] uppercase tracking-[0.12em] text-muted font-medium mb-2">P&amp;L colours</p>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'classic', label: 'Green / Red', desc: 'Classic contrast' },
                { id: 'monochrome', label: 'Monochrome', desc: 'Calm, no colour' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => onChange({ pnlColorMode: opt.id as any })}
                  className="p-3 rounded-2xl border text-left transition"
                  style={{
                    borderColor: settings.pnlColorMode === opt.id ? 'var(--accent)' : 'var(--border)',
                    background: 'var(--surface-hover)',
                  }}
                >
                  <p className="text-xs font-semibold">{opt.label}</p>
                  <p className="text-[10px] text-muted">{opt.desc}</p>
                </button>
              ))}
            </div>
          </section>

          {/* Roundness Slider */}
          <section>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-muted">Card roundness</span>
              <span className="font-mono">{settings.cardRoundness}px</span>
            </div>
            <input
              type="range"
              min={10}
              max={30}
              value={settings.cardRoundness}
              onChange={(e) => onChange({ cardRoundness: Number(e.target.value) })}
              className="w-full accent-[var(--accent)]"
            />
          </section>
        </div>
      </div>
    </div>
  );
};
