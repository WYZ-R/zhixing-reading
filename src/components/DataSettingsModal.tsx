import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Download,
  FileUp,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { CardLoopCard } from '../types/card';
import { parseImportPayload } from '../lib/importer';
import { STORAGE_KEY, downloadCardsBackup } from '../lib/storage';

interface DataSettingsModalProps {
  cards: CardLoopCard[];
  onClose: () => void;
  onRestoreCards: (
    incoming: CardLoopCard[],
    mode: 'merge' | 'overwrite'
  ) => { addedCount: number; skippedCount: number };
  onLoadSeeds: () => void;
  onClearAll: () => void;
}

export const DataSettingsModal: React.FC<DataSettingsModalProps> = ({
  cards,
  onClose,
  onRestoreCards,
  onLoadSeeds,
  onClearAll,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [restoreMode, setRestoreMode] = useState<'merge' | 'overwrite'>('merge');
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [statusError, setStatusError] = useState('');
  const [statusSuccess, setStatusSuccess] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  const processRestoreText = (rawText: string) => {
    setStatusError('');
    setStatusSuccess('');
    const result = parseImportPayload(rawText);
    if (!result.ok) {
      setStatusError(result.errors.join(' '));
      return;
    }

    const incoming = result.items.map((item) => item.card);
    const { addedCount, skippedCount } = onRestoreCards(incoming, restoreMode);

    if (restoreMode === 'overwrite') {
      setStatusSuccess(`已全量覆盖恢复 ${incoming.length} 张卡片（含例子与复习进度）。`);
    } else if (skippedCount > 0) {
      setStatusSuccess(`已合并导入 ${addedCount} 张新卡片，自动去重跳过 ${skippedCount} 张。`);
    } else {
      setStatusSuccess(`已合并导入 ${addedCount} 张卡片。`);
    }
    setPasteText('');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      processRestoreText(content);
    };
    reader.onerror = () => {
      setStatusError('读取备份文件失败，请重试。');
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-ink/30 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="data-settings-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-md max-h-[90dvh] bg-card border-t sm:border border-line rounded-t-2xl sm:rounded-2xl shadow-card-lifted flex flex-col overflow-hidden safe-bottom animate-paper-in">
        {/* Header */}
        <div className="shrink-0 px-5 h-14 border-b border-line flex items-center justify-between">
          <h2 id="data-settings-title" className="font-serif text-base font-semibold text-ink">
            数据与本地备份
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭设置"
            className="w-10 h-10 -mr-1.5 rounded-xl flex items-center justify-center text-ink-secondary hover:text-ink hover:bg-paper"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Status Summary */}
          <div className="rounded-xl bg-paper/80 border border-line/80 px-4 py-3 text-xs text-ink-secondary flex items-center justify-between">
            <span>纯本地存储（{STORAGE_KEY}）</span>
            <span className="font-semibold text-ink tabular-nums">共 {cards.length} 张卡</span>
          </div>

          {statusError && (
            <div
              role="alert"
              className="rounded-xl bg-analyze-bg/70 border border-analyze-border p-3.5 text-xs text-analyze-text flex items-start gap-2 leading-relaxed"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{statusError}</span>
            </div>
          )}

          {statusSuccess && (
            <div className="rounded-xl bg-act-bg/70 border border-act-border p-3.5 text-xs text-act-text flex items-start gap-2 leading-relaxed">
              <Check className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{statusSuccess}</span>
            </div>
          )}

          {/* Export Section */}
          <section className="space-y-2">
            <h3 className="text-xs font-semibold text-ink">导出全量备份</h3>
            <p className="text-xs text-ink-secondary leading-relaxed">
              导出包含全部卡片、生活例子、实战反馈和间隔复习进度的 JSON 文件，可用于换机迁移或定期留档。
            </p>
            <button
              type="button"
              disabled={cards.length === 0}
              onClick={() => {
                downloadCardsBackup(cards);
                setStatusError('');
                setStatusSuccess(`已导出 ${cards.length} 张卡片的完整 JSON 备份。`);
              }}
              className="w-full min-h-[46px] rounded-xl bg-ink text-card text-sm font-medium hover:bg-ink/90 disabled:opacity-40 transition-all flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" />
              <span>一键导出 JSON 备份</span>
            </button>
          </section>

          {/* Restore Section */}
          <section className="pt-4 border-t border-line space-y-3">
            <h3 className="text-xs font-semibold text-ink">从 JSON 备份恢复</h3>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setRestoreMode('merge')}
                className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-medium transition-colors ${
                  restoreMode === 'merge'
                    ? 'bg-see-bg text-see-text border-see-text/40'
                    : 'bg-paper/50 text-ink-secondary border-line'
                }`}
              >
                合并去重（推荐）
              </button>
              <button
                type="button"
                onClick={() => setRestoreMode('overwrite')}
                className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-medium transition-colors ${
                  restoreMode === 'overwrite'
                    ? 'bg-analyze-bg text-analyze-text border-analyze-text/40'
                    : 'bg-paper/50 text-ink-secondary border-line'
                }`}
              >
                覆盖本地全部
              </button>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="hidden"
            />

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex-1 min-h-[46px] px-4 rounded-xl bg-card border border-line text-sm font-medium text-ink hover:border-[#D5CCBE] flex items-center justify-center gap-2 transition-colors"
              >
                <FileUp className="w-4 h-4 text-ink-secondary" />
                <span>选择 JSON 文件恢复</span>
              </button>
              <button
                type="button"
                onClick={() => setShowPasteBox((v) => !v)}
                className="min-h-[46px] px-3.5 rounded-xl border border-line text-xs text-ink-secondary hover:text-ink"
              >
                {showPasteBox ? '收起' : '粘贴文本'}
              </button>
            </div>

            {showPasteBox && (
              <div className="space-y-2 animate-paper-in">
                <textarea
                  rows={4}
                  value={pasteText}
                  onChange={(e) => setPasteText(e.target.value)}
                  placeholder="粘贴备份 JSON 内容..."
                  className="w-full rounded-xl bg-paper/60 border border-line px-3 py-2.5 text-xs font-mono text-ink placeholder:text-ink-muted focus:outline-none focus:border-ink/40"
                />
                <button
                  type="button"
                  onClick={() => processRestoreText(pasteText)}
                  className="w-full min-h-[44px] rounded-xl bg-ink text-card text-xs font-medium"
                >
                  执行{restoreMode === 'merge' ? '合并去重' : '覆盖'}恢复
                </button>
              </div>
            )}
          </section>

          {/* Seed Cards & Clear Data */}
          <section className="pt-4 border-t border-line space-y-2.5">
            <h3 className="text-xs font-semibold text-ink">示例卡与重置</h3>

            <button
              type="button"
              onClick={() => {
                onLoadSeeds();
                setStatusError('');
                setStatusSuccess('已载入 3 张预置示例卡（若已存在则自动去重）。');
              }}
              className="w-full min-h-[44px] px-4 rounded-xl bg-paper/70 border border-line text-xs font-medium text-ink hover:bg-paper flex items-center justify-center gap-1.5 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5 text-ink-secondary" />
              <span>一键载入 3 张预置示例卡</span>
            </button>

            {!confirmClear ? (
              <button
                type="button"
                disabled={cards.length === 0}
                onClick={() => setConfirmClear(true)}
                className="w-full min-h-[44px] px-4 rounded-xl border border-line text-xs text-ink-muted hover:text-analyze-text hover:border-analyze-border disabled:opacity-40 flex items-center justify-center gap-1.5 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>清空本地全部卡片</span>
              </button>
            ) : (
              <div className="rounded-xl bg-analyze-bg/70 border border-analyze-border p-3.5 space-y-2.5">
                <p className="text-xs text-analyze-text font-medium">
                  确认清空本地全部 {cards.length} 张卡片吗？清空前建议先导出 JSON 备份。
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="min-h-[40px] rounded-lg bg-card border border-line text-xs text-ink-secondary"
                  >
                    取消
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClearAll();
                      setConfirmClear(false);
                      setStatusError('');
                      setStatusSuccess('已清空本地数据，现处于空白状态。');
                    }}
                    className="min-h-[40px] rounded-lg bg-analyze-text text-card text-xs font-medium"
                  >
                    确认清空
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
