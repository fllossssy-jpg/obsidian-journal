import React, { useMemo } from 'react';
import { Sparkles, X, BookmarkPlus, ShieldAlert, TrendingUp } from 'lucide-react';
import { JournalSettings, Note, Trade } from '../types';
import { generateWeeklyCoachReport } from '../utils/weeklyCoach';
import { formatMoney, pnlColorClass } from './../utils/metrics';

interface Props {
  open: boolean;
  onClose: () => void;
  trades: Trade[];
  settings: JournalSettings;
  onSaveToNotes: (note: Note) => void;
}

export const WeeklyCoachModal: React.FC<Props> = ({ open, onClose, trades, settings, onSaveToNotes }) => {
  const report = useMemo(() => generateWeeklyCoachReport(trades, settings), [trades, settings]);

  if (!open) return null;

  const saveAsNote = () => {
    const now = new Date().toISOString();
    onSaveToNotes({
      id: `n-coach-${Date.now()}`,
      title: `Разбор: ${report.headline}`,
      body: [
        `Период: ${report.periodLabel} (${report.tradeCount} сделок, WR ${report.winRate.toFixed(1)}%)`,
        `Итог: ${report.netPnl >= 0 ? '+' : ''}${report.netPnl.toFixed(2)} $ (${report.netR >= 0 ? '+' : ''}${report.netR.toFixed(2)}R)`,
        '',
        ...report.insights.map((line) => `• ${line}`),
        '',
        `Задача: ${report.actionItem}`,
      ].join('\n'),
      category: 'Lesson',
      mood: 'Focused',
      pinned: false,
      createdAt: now,
      updatedAt: now,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center animate-fade-in">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div
        className="relative z-10 w-full max-w-lg max-h-[90dvh] flex flex-col rounded-t-[26px] sm:rounded-[26px] border overflow-hidden animate-sheet-up"
        style={{ background: 'var(--surface-solid)', borderColor: 'var(--border)' }}
      >
        <div className="px-5 py-4 border-b flex items-center justify-between" style={{ borderColor: 'var(--border)' }}>
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4" style={{ color: 'var(--accent)' }} />
            <h2 className="text-base font-semibold">AI-коуч · Разбор недели</h2>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-black/5">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          <div className="rounded-2xl p-4 border" style={{ borderColor: 'var(--border)', background: 'var(--surface-hover)' }}>
            <p className="text-[11px] uppercase tracking-[0.12em] text-muted font-medium">{report.periodLabel}</p>
            <h3 className="text-lg font-semibold mt-1 tracking-tight">{report.headline}</h3>
            <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t text-xs font-mono" style={{ borderColor: 'var(--border)' }}>
              <div>
                <p className="text-[10px] text-muted font-sans">Сделки / WR</p>
                <p className="font-semibold mt-0.5">{report.tradeCount} · {report.winRate.toFixed(0)}%</p>
              </div>
              <div>
                <p className="text-[10px] text-muted font-sans">Итог R</p>
                <p className={`font-semibold mt-0.5 ${pnlColorClass(report.netR, settings.pnlColorMode)}`}>
                  {report.netR >= 0 ? '+' : ''}{report.netR.toFixed(2)}R
                </p>
              </div>
              <div className="text-right">
                <p className="text-[10px] text-muted font-sans">Net P&amp;L</p>
                <p className={`font-semibold mt-0.5 ${pnlColorClass(report.netPnl, settings.pnlColorMode)}`}>
                  {formatMoney(report.netPnl, settings, { signed: true })}
                </p>
              </div>
            </div>
          </div>

          {report.offPlanPnl < 0 && (
            <div
              className="rounded-2xl p-3.5 border flex items-start gap-2.5 text-xs"
              style={{ borderColor: 'rgba(220, 38, 38, 0.25)', background: 'rgba(220, 38, 38, 0.06)' }}
            >
              <ShieldAlert className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Потенциал без нарушений плана</p>
                <p className="text-muted mt-0.5">
                  Если убрать минусовые сделки «Off plan», твой результат был бы{' '}
                  <span className="font-mono font-semibold text-[var(--text)]">
                    {formatMoney(report.counterfactualPnl, settings, { signed: true })}
                  </span>
                </p>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <p className="text-[11px] uppercase tracking-[0.12em] text-muted font-medium">Ключевые наблюдения</p>
            <ul className="space-y-2">
              {report.insights.map((line, i) => (
                <li
                  key={i}
                  className="text-xs leading-relaxed p-3 rounded-xl border flex items-start gap-2"
                  style={{ borderColor: 'var(--border)' }}
                >
                  <TrendingUp className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: 'var(--accent)' }} />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl p-3.5 border" style={{ borderColor: 'var(--accent)', background: 'var(--surface-hover)' }}>
            <p className="text-[10px] uppercase tracking-[0.12em] font-semibold" style={{ color: 'var(--accent)' }}>
              Фокус на следующую неделю
            </p>
            <p className="text-xs font-medium mt-1 leading-relaxed">{report.actionItem}</p>
          </div>
        </div>

        <div
          className="px-5 py-3.5 border-t flex items-center justify-between gap-2"
          style={{ borderColor: 'var(--border)', paddingBottom: 'max(14px, env(safe-area-inset-bottom))' }}
        >
          <button
            onClick={saveAsNote}
            className="px-3.5 py-2 rounded-full text-xs border flex items-center gap-1.5 hover:bg-black/5"
            style={{ borderColor: 'var(--border)' }}
          >
            <BookmarkPlus className="w-3.5 h-3.5" /> В заметки
          </button>
          <button onClick={onClose} className="m-btn-accent px-5 py-2 rounded-full text-xs">
            Понятно
          </button>
        </div>
      </div>
    </div>
  );
};
