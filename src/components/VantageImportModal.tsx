import React, { useMemo, useRef, useState } from 'react';
import { Upload, CheckCircle2, X, FileSpreadsheet } from 'lucide-react';
import { JournalSettings, Trade } from '../types';
import { parseVantageFileContent } from '../utils/vantageImport';
import { calcNetPnl, formatMoney, pnlColorClass } from '../utils/metrics';

interface Props {
  open: boolean;
  onClose: () => void;
  existingTrades: Trade[];
  settings: JournalSettings;
  onImport: (newTrades: Trade[]) => void;
}

export const VantageImportModal: React.FC<Props> = ({
  open,
  onClose,
  existingTrades,
  settings,
  onImport,
}) => {
  const [parsed, setParsed] = useState<Trade[]>([]);
  const [fileName, setFileName] = useState('');
  const [pasted, setPasted] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const existingKeys = useMemo(
    () => new Set(existingTrades.map((t) => t.externalId).filter(Boolean)),
    [existingTrades]
  );

  const uniqueTrades = useMemo(
    () => parsed.filter((t) => !t.externalId || !existingKeys.has(t.externalId)),
    [parsed, existingKeys]
  );

  if (!open) return null;

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || '');
      setParsed(parseVantageFileContent(content, file.name));
    };
    reader.readAsText(file);
  };

  const handleParseText = () => {
    if (!pasted.trim()) return;
    setFileName('Pasted rows');
    setParsed(parseVantageFileContent(pasted, 'paste.csv'));
  };

  const commit = () => {
    if (uniqueTrades.length === 0) return;
    onImport(uniqueTrades);
    setParsed([]);
    setPasted('');
    setFileName('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center animate-fade-in">
      <div className="absolute inset-0 bg-black/65 backdrop-blur-sm" onClick={onClose} />
      <div
        className="relative z-10 w-full max-w-2xl max-h-[90dvh] flex flex-col rounded-t-[28px] sm:rounded-[28px] border overflow-hidden animate-sheet-up"
        style={{ background: 'var(--surface-solid)', borderColor: 'var(--border)' }}
      >
        <div className="px-5 py-4 border-b flex items-center justify-between" style={{ borderColor: 'var(--border)' }}>
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4" style={{ color: 'var(--accent)' }} />
            <h2 className="text-base font-semibold">Import Vantage MT5 / MT4</h2>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/10">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          <div className="rounded-2xl p-3.5 border text-xs text-muted leading-relaxed" style={{ borderColor: 'var(--border)', background: 'var(--surface-hover)' }}>
            <strong className="text-[var(--text)]">How to export from Vantage:</strong>
            <br />
            In MT5 desktop/web → <strong>Toolbox → History</strong> → right-click → <strong>Report → HTML</strong> (or save as CSV/TSV).
            Duplicates are automatically skipped by ticket ID.
          </div>

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="w-full py-8 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center gap-2 hover:bg-white/5 transition"
            style={{ borderColor: 'var(--border-strong)' }}
          >
            <Upload className="w-6 h-6" style={{ color: 'var(--accent)' }} />
            <span className="text-sm font-medium">{fileName || 'Choose .HTML or .CSV report file'}</span>
            <span className="text-xs text-muted">Works on iPhone Files &amp; Windows</span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".csv,.tsv,.txt,.html,.htm"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0])}
          />

          <div className="space-y-2">
            <label className="text-[11px] uppercase tracking-[0.12em] text-muted font-medium">
              Or paste CSV / spreadsheet rows
            </label>
            <textarea
              rows={3}
              value={pasted}
              onChange={(e) => setPasted(e.target.value)}
              placeholder="Symbol,Type,Volume,Open Price,Close Price,Open Time,Close Time,Commission,Swap,Profit"
              className="m-input w-full px-3 py-2 text-xs font-mono resize-none"
            />
            {pasted.trim() && (
              <button
                type="button"
                onClick={handleParseText}
                className="px-3.5 py-1.5 rounded-full text-xs border hover:bg-white/10"
                style={{ borderColor: 'var(--border)' }}
              >
                Parse pasted rows
              </button>
            )}
          </div>

          {parsed.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  Found {parsed.length} trades ({uniqueTrades.length} new)
                </span>
              </div>
              <div className="rounded-2xl border overflow-hidden max-h-48 overflow-y-auto" style={{ borderColor: 'var(--border)' }}>
                <table className="w-full text-xs font-mono">
                  <thead style={{ background: 'var(--surface-hover)' }}>
                    <tr className="text-left text-muted">
                      <th className="p-2.5">Symbol</th>
                      <th className="p-2.5">Side</th>
                      <th className="p-2.5">Lot</th>
                      <th className="p-2.5 text-right">Net P&amp;L</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y" style={{ borderColor: 'var(--border)' }}>
                    {uniqueTrades.slice(0, 30).map((t) => {
                      const net = calcNetPnl(t);
                      return (
                        <tr key={t.id}>
                          <td className="p-2.5">{t.symbol}</td>
                          <td className="p-2.5">{t.direction}</td>
                          <td className="p-2.5">{t.size}</td>
                          <td className={`p-2.5 text-right ${pnlColorClass(net, settings.pnlColorMode)}`}>
                            {formatMoney(net, settings, { signed: true })}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <div
          className="px-5 py-3.5 border-t flex items-center justify-end gap-2"
          style={{ borderColor: 'var(--border)', paddingBottom: 'max(14px, env(safe-area-inset-bottom))' }}
        >
          <button onClick={onClose} className="px-4 py-2 rounded-full text-xs text-muted hover:bg-white/5">
            Cancel
          </button>
          <button
            disabled={uniqueTrades.length === 0}
            onClick={commit}
            className="m-btn-accent px-5 py-2 rounded-full text-xs disabled:opacity-40"
          >
            Import {uniqueTrades.length > 0 ? `${uniqueTrades.length} trades` : ''}
          </button>
        </div>
      </div>
    </div>
  );
};
