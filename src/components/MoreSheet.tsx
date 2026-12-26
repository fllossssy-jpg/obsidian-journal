import React from 'react';
import {
  FileText,
  Upload,
  Palette,
  Settings,
  Download,
  PanelRightOpen,
  EyeOff,
  Eye,
  Sparkles,
  X,
} from 'lucide-react';
import { NavTab } from '../types';

interface Props {
  open: boolean;
  onClose: () => void;
  hideAmounts: boolean;
  onToggleHide: () => void;
  onNavigate: (tab: NavTab) => void;
  onOpenVantageImport: () => void;
  onOpenThemes: () => void;
  onOpenSidebar: () => void;
  onOpenCoach: () => void;
  onExportBackup: () => void;
}

export const MoreSheet: React.FC<Props> = ({
  open,
  onClose,
  hideAmounts,
  onToggleHide,
  onNavigate,
  onOpenVantageImport,
  onOpenThemes,
  onOpenSidebar,
  onOpenCoach,
  onExportBackup,
}) => {
  if (!open) return null;

  const tiles = [
    {
      label: 'AI-коуч',
      icon: Sparkles,
      action: () => {
        onClose();
        onOpenCoach();
      },
    },
    {
      label: 'Notes',
      icon: FileText,
      action: () => {
        onNavigate('notes');
        onClose();
      },
    },
    {
      label: 'Import Vantage',
      icon: Upload,
      action: () => {
        onClose();
        onOpenVantageImport();
      },
    },
    {
      label: 'Themes',
      icon: Palette,
      action: () => {
        onClose();
        onOpenThemes();
      },
    },
    {
      label: 'Today Plan',
      icon: PanelRightOpen,
      action: () => {
        onClose();
        onOpenSidebar();
      },
    },
    {
      label: hideAmounts ? 'Show P&L' : 'Hide P&L',
      icon: hideAmounts ? Eye : EyeOff,
      action: () => {
        onToggleHide();
        onClose();
      },
    },
    {
      label: 'Backup JSON',
      icon: Download,
      action: () => {
        onExportBackup();
        onClose();
      },
    },
    {
      label: 'Settings',
      icon: Settings,
      action: () => {
        onNavigate('settings');
        onClose();
      },
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center lg:items-center animate-fade-in">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div
        className="relative z-10 w-full max-w-md rounded-t-[28px] lg:rounded-[28px] border p-5 animate-sheet-up"
        style={{
          background: 'var(--surface-solid)',
          borderColor: 'var(--border)',
          paddingBottom: 'calc(24px + env(safe-area-inset-bottom))',
        }}
      >
        <div className="w-10 h-1 rounded-full mx-auto mb-4 opacity-25 lg:hidden" style={{ background: 'var(--text)' }} />
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold">More pages</h3>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/10"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          {tiles.map((tile) => {
            const Icon = tile.icon;
            return (
              <button
                key={tile.label}
                onClick={tile.action}
                className="flex flex-col items-center justify-center gap-2 py-4 px-2 rounded-2xl border transition hover:bg-white/5 active:scale-95"
                style={{ borderColor: 'var(--border)', background: 'var(--surface-hover)' }}
              >
                <Icon className="w-5 h-5" style={{ color: 'var(--accent)' }} />
                <span className="text-[11px] font-medium text-center leading-tight">{tile.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
