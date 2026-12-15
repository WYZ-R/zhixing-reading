import React, { useState } from 'react';
import { Check, X } from 'lucide-react';
import { CardLoopCard } from '../types/card';
import { CategoryBadge } from './CategoryBadge';

interface MicroActionModalProps {
  card: CardLoopCard;
  onClose: () => void;
  onConfirm: (cardId: string, feedback: string, alsoSaveAsExample: boolean) => void;
}

export const MicroActionModal: React.FC<MicroActionModalProps> = ({
  card,
  onClose,
  onConfirm,
}) => {
  const [feedback, setFeedback] = useState('');
  const [alsoSaveAsExample, setAlsoSaveAsExample] = useState(true);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirm(card.id, feedback.trim(), alsoSaveAsExample && feedback.trim().length > 0);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-ink/30 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="micro-action-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-md bg-card border-t sm:border border-line rounded-t-2xl sm:rounded-2xl shadow-card-lifted p-5 sm:p-6 safe-bottom animate-paper-in">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <CategoryBadge category={card.category} compact />
              <span className="text-xs text-ink-muted truncate">{card.title}</span>
            </div>
            <h2
              id="micro-action-title"
              className="font-serif text-lg font-semibold text-ink leading-snug"
            >
              完成这项实战微动作
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="w-11 h-11 -mr-2 -mt-2 rounded-xl flex items-center justify-center text-ink-muted hover:text-ink hover:bg-paper transition-colors shrink-0"
          >
            <X className="w-5 h-5" strokeWidth={1.75} />
          </button>
        </div>

        <div className="px-3.5 py-3 rounded-xl bg-paper/80 border border-line/80 text-sm text-ink leading-relaxed mb-4">
          {card.microAction.task}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="micro-action-feedback"
              className="block text-xs font-medium text-ink-secondary mb-1.5"
            >
              真实实战反馈（选填）
            </label>
            <textarea
              id="micro-action-feedback"
              rows={3}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder="做完后发生了什么？顺手还是遇到了什么卡点？记一句最真实的体感..."
              className="w-full rounded-xl bg-paper/50 border border-line px-3.5 py-3 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-ink/40 focus:bg-card transition-colors resize-none leading-relaxed"
              autoFocus
            />
          </div>

          {feedback.trim().length > 0 && (
            <label className="flex items-center gap-2.5 text-xs text-ink-secondary cursor-pointer select-none min-h-[36px]">
              <input
                type="checkbox"
                checked={alsoSaveAsExample}
                onChange={(e) => setAlsoSaveAsExample(e.target.checked)}
                className="w-4 h-4 rounded border-line accent-ink"
              />
              <span>同时归档为这张卡的一条新生活例子</span>
            </label>
          )}

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[46px] rounded-xl border border-line bg-card text-sm font-medium text-ink-secondary hover:text-ink hover:border-[#D5CCBE] transition-colors"
            >
              先等等
            </button>
            <button
              type="submit"
              className="min-h-[46px] rounded-xl bg-act-text text-card text-sm font-medium hover:opacity-95 active:scale-[0.99] transition-all flex items-center justify-center gap-1.5"
            >
              <Check className="w-4 h-4" strokeWidth={2} />
              <span>确认已完成</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
