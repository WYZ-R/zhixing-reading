import React, { useState } from 'react';
import {
  BookMarked,
  Check,
  ChevronDown,
  ChevronUp,
  Plus,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { CardLoopCard } from '../types/card';
import { ReviewOutcome, getStageLabel, getSteadyNextHint } from '../lib/review';
import { CategoryBadge } from './CategoryBadge';

interface FlipReviewModalProps {
  /** Snapshot of cards for this session */
  sessionCardIds: string[];
  /** Live lookup map so inline added examples render immediately */
  allCards: CardLoopCard[];
  onReviewOutcome: (cardId: string, outcome: ReviewOutcome) => void;
  onAddExample: (cardId: string, content: string) => void;
  onClose: () => void;
}

export const FlipReviewModal: React.FC<FlipReviewModalProps> = ({
  sessionCardIds,
  allCards,
  onReviewOutcome,
  onAddExample,
  onClose,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [quoteExpanded, setQuoteExpanded] = useState(false);
  const [addingExample, setAddingExample] = useState(false);
  const [exampleDraft, setExampleDraft] = useState('');
  const [stats, setStats] = useState({ steady: 0, stuck: 0, examplesAdded: 0 });
  const [finished, setFinished] = useState(false);

  const currentId = sessionCardIds[currentIndex];
  const currentCard = allCards.find((c) => c.id === currentId);

  const resetCardUi = () => {
    setFlipped(false);
    setQuoteExpanded(false);
    setAddingExample(false);
    setExampleDraft('');
  };

  const handleSaveExample = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentCard) return;
    const trimmed = exampleDraft.trim();
    if (!trimmed) return;
    onAddExample(currentCard.id, trimmed);
    setExampleDraft('');
    setAddingExample(false);
    setStats((s) => ({ ...s, examplesAdded: s.examplesAdded + 1 }));
  };

  const handleOutcome = (outcome: ReviewOutcome) => {
    if (!currentCard) return;
    onReviewOutcome(currentCard.id, outcome);
    setStats((s) => ({
      ...s,
      steady: s.steady + (outcome === 'steady' ? 1 : 0),
      stuck: s.stuck + (outcome === 'stuck' ? 1 : 0),
    }));

    if (currentIndex + 1 < sessionCardIds.length) {
      resetCardUi();
      setCurrentIndex((i) => i + 1);
    } else {
      setFinished(true);
    }
  };

  if (finished || !currentCard) {
    return (
      <div
        className="fixed inset-0 z-50 bg-paper flex flex-col items-center justify-center px-5 safe-top safe-bottom"
        role="dialog"
        aria-modal="true"
        aria-label="复习完成"
      >
        <div className="w-full max-w-sm index-card p-6 text-center animate-paper-in">
          <div className="w-11 h-11 rounded-full bg-act-bg text-act-text border border-act-border mx-auto mb-4 flex items-center justify-center">
            <Check className="w-5 h-5" strokeWidth={2} />
          </div>
          <h2 className="font-serif text-xl font-semibold text-ink">本轮提取完成</h2>
          <p className="text-xs text-ink-secondary mt-1.5">
            每次主动回忆，都在加深这条神经通路。
          </p>

          <div className="mt-5 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-paper/80 border border-line/80 py-3 px-2">
              <div className="text-lg font-semibold text-act-text tabular-nums">{stats.steady}</div>
              <div className="text-[11px] text-ink-muted mt-0.5">稳了</div>
            </div>
            <div className="rounded-xl bg-paper/80 border border-line/80 py-3 px-2">
              <div className="text-lg font-semibold text-analyze-text tabular-nums">
                {stats.stuck}
              </div>
              <div className="text-[11px] text-ink-muted mt-0.5">卡壳重来</div>
            </div>
            <div className="rounded-xl bg-paper/80 border border-line/80 py-3 px-2">
              <div className="text-lg font-semibold text-see-text tabular-nums">
                {stats.examplesAdded}
              </div>
              <div className="text-[11px] text-ink-muted mt-0.5">新补例子</div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="mt-6 w-full min-h-[48px] rounded-xl bg-ink text-card text-sm font-medium hover:bg-ink/90 active:scale-[0.99] transition-all"
          >
            回到今日
          </button>
        </div>
      </div>
    );
  }

  const steadyHint = getSteadyNextHint(currentCard);

  return (
    <div
      className="fixed inset-0 z-50 bg-paper flex flex-col safe-top safe-bottom"
      role="dialog"
      aria-modal="true"
      aria-label="翻卡主动提取模式"
    >
      {/* Top Bar */}
      <header className="shrink-0 max-w-lg w-full mx-auto px-4 h-14 flex items-center justify-between">
        <button
          type="button"
          onClick={onClose}
          aria-label="退出复习"
          className="w-11 h-11 -ml-2 rounded-xl flex items-center justify-center text-ink-secondary hover:text-ink hover:bg-card/80 transition-colors"
        >
          <X className="w-5 h-5" strokeWidth={1.75} />
        </button>

        <div className="text-center">
          <div className="text-xs font-medium text-ink tabular-nums">
            {currentIndex + 1} / {sessionCardIds.length}
          </div>
          <div className="text-[11px] text-ink-muted">{getStageLabel(currentCard.review)}</div>
        </div>

        <div className="w-11 flex justify-end">
          {flipped && (
            <button
              type="button"
              onClick={() => setFlipped(false)}
              aria-label="翻回正面"
              title="翻回正面"
              className="w-11 h-11 -mr-2 rounded-xl flex items-center justify-center text-ink-muted hover:text-ink hover:bg-card/80 transition-colors"
            >
              <RotateCcw className="w-4 h-4" strokeWidth={1.75} />
            </button>
          )}
        </div>
      </header>

      {/* Progress Hairline */}
      <div className="shrink-0 max-w-lg w-full mx-auto px-4 pb-2">
        <div className="h-[2px] w-full bg-line rounded-full overflow-hidden">
          <div
            className="h-full bg-ink/70 transition-all duration-300 ease-out"
            style={{ width: `${((currentIndex + 1) / sessionCardIds.length) * 100}%` }}
          />
        </div>
      </div>

      {/* Center 3D Flip Card Stage */}
      <main className="flex-1 min-h-0 max-w-lg w-full mx-auto px-4 py-2 flex flex-col">
        <div
          key={currentCard.id}
          className="flip-stage flex-1 min-h-0 flex flex-col animate-paper-in"
        >
          <div className={`flip-card-inner flex-1 min-h-0 ${flipped ? 'is-flipped' : ''}`}>
            {/* FRONT FACE (Answers hidden) */}
            <div
              role="button"
              tabIndex={flipped ? -1 : 0}
              aria-hidden={flipped}
              onClick={() => !flipped && setFlipped(true)}
              onKeyDown={(e) => {
                if (!flipped && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault();
                  setFlipped(true);
                }
              }}
              className={`flip-face absolute inset-0 index-card p-6 sm:p-7 flex flex-col justify-between overflow-y-auto cursor-pointer select-none ${
                flipped ? 'pointer-events-none' : 'pointer-events-auto'
              }`}
            >
            <div className="flex items-center justify-between gap-2">
              <CategoryBadge category={currentCard.category} />
              <span className="text-[11px] uppercase tracking-[0.12em] text-ink-muted">
                FRONT · 提取面
              </span>
            </div>

            <div className="my-auto py-8 text-center">
              <h1 className="font-serif text-[26px] sm:text-[28px] font-semibold text-ink leading-snug break-words">
                {currentCard.title}
              </h1>

              {(currentCard.sourceBook || currentCard.tags.length > 0) && (
                <div className="mt-4 flex items-center justify-center flex-wrap gap-2 text-xs text-ink-secondary">
                  {currentCard.sourceBook && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-paper/80 border border-line/80">
                      <BookMarked className="w-3.5 h-3.5 text-ink-muted" strokeWidth={1.75} />
                      《{currentCard.sourceBook}》
                    </span>
                  )}
                  {currentCard.tags.map((tag) => (
                    <span key={tag} className="text-ink-muted">
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="border-t border-line pt-4 text-center">
              <p className="text-sm text-ink-secondary leading-relaxed">
                先在脑中用大白话讲一遍，或想 1 个新的生活场景
              </p>
              <p className="text-xs text-ink-muted mt-1.5">轻触卡片或点击下方按钮翻面核对</p>
            </div>
          </div>

          {/* BACK FACE (Full explanation + inline example append + collapsible quote) */}
          <div
            aria-hidden={!flipped}
            className={`flip-face flip-face-back absolute inset-0 index-card p-5 sm:p-6 overflow-y-auto ${
              flipped ? 'pointer-events-auto' : 'pointer-events-none'
            }`}
          >
            <div className="space-y-5">
              {/* Compact header on back */}
              <div className="pb-3.5 border-b border-line flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <CategoryBadge category={currentCard.category} compact />
                  <h2 className="font-serif text-lg font-semibold text-ink mt-1.5 leading-snug break-words">
                    {currentCard.title}
                  </h2>
                </div>
                {currentCard.sourceBook && (
                  <span className="text-[11px] text-ink-muted shrink-0 mt-0.5">
                    《{currentCard.sourceBook}》
                  </span>
                )}
              </div>

              {/* Plain explanation */}
              <div>
                <h3 className="text-[11px] font-medium tracking-wider uppercase text-ink-muted mb-1.5">
                  我的大白话
                </h3>
                <p className="text-[15px] text-ink leading-[1.75] whitespace-pre-wrap break-words">
                  {currentCard.plainExplanation}
                </p>
              </div>

              {/* My life examples + quick inline append */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <h3 className="text-[11px] font-medium tracking-wider uppercase text-ink-muted">
                    我的生活例子（{currentCard.examples.length}）
                  </h3>
                  {!addingExample && (
                    <button
                      type="button"
                      onClick={() => setAddingExample(true)}
                      className="min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-medium text-see-text bg-see-bg/70 hover:bg-see-bg transition-colors inline-flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" strokeWidth={2} />
                      <span>顺手补一条</span>
                    </button>
                  )}
                </div>

                {currentCard.examples.length > 0 ? (
                  <ul className="space-y-2">
                    {currentCard.examples.map((ex, i) => (
                      <li
                        key={ex.id}
                        className="rounded-xl bg-paper/75 border border-line/80 px-3.5 py-2.5 text-sm text-ink leading-relaxed break-words flex gap-2"
                      >
                        <span className="text-xs text-ink-muted font-medium tabular-nums shrink-0 mt-0.5">
                          {i + 1}.
                        </span>
                        <span className="whitespace-pre-wrap">{ex.content}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  !addingExample && (
                    <p className="text-xs text-ink-muted italic">
                      还没有生活例子，刚想到一个场景？点右上角顺手补一条。
                    </p>
                  )
                )}

                {addingExample && (
                  <form
                    onSubmit={handleSaveExample}
                    className="mt-2.5 p-3 rounded-xl bg-paper/90 border border-line space-y-2.5"
                  >
                    <textarea
                      rows={2}
                      value={exampleDraft}
                      onChange={(e) => setExampleDraft(e.target.value)}
                      placeholder="写一条刚想到的工作或生活场景..."
                      className="w-full rounded-lg bg-card border border-line px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-ink/40 resize-none leading-relaxed"
                      autoFocus
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setAddingExample(false);
                          setExampleDraft('');
                        }}
                        className="min-h-[38px] px-3 rounded-lg text-xs text-ink-secondary hover:text-ink"
                      >
                        取消
                      </button>
                      <button
                        type="submit"
                        disabled={!exampleDraft.trim()}
                        className="min-h-[38px] px-3.5 rounded-lg bg-ink text-card text-xs font-medium disabled:opacity-40"
                      >
                        存入此卡
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {/* Boundaries */}
              {currentCard.boundaries && (
                <div className="rounded-xl bg-analyze-bg/45 border border-analyze-border/80 px-3.5 py-3">
                  <h3 className="text-[11px] font-medium tracking-wider uppercase text-analyze-text mb-1">
                    失效边界
                  </h3>
                  <p className="text-sm text-ink leading-relaxed whitespace-pre-wrap break-words">
                    {currentCard.boundaries}
                  </p>
                </div>
              )}

              {/* Micro-action if exists */}
              {currentCard.microAction.task && (
                <div className="rounded-xl bg-act-bg/45 border border-act-border/80 px-3.5 py-3">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <h3 className="text-[11px] font-medium tracking-wider uppercase text-act-text flex items-center gap-1">
                      <Sparkles className="w-3 h-3" strokeWidth={2} />
                      <span>微动作实战</span>
                    </h3>
                    <span className="text-[11px] text-act-text/80">
                      {currentCard.microAction.done ? '已完成' : '待实战'}
                    </span>
                  </div>
                  <p className="text-sm text-ink leading-relaxed break-words">
                    {currentCard.microAction.task}
                  </p>
                  {currentCard.microAction.done && currentCard.microAction.feedback && (
                    <p className="mt-1.5 pt-1.5 border-t border-act-border/70 text-xs text-ink-secondary">
                      实战反馈：{currentCard.microAction.feedback}
                    </p>
                  )}
                </div>
              )}

              {/* Collapsible Original Quote (Collapsed by default!) */}
              {currentCard.originalQuote && (
                <div className="border-t border-line pt-3">
                  <button
                    type="button"
                    onClick={() => setQuoteExpanded((v) => !v)}
                    className="w-full min-h-[44px] flex items-center justify-between text-xs text-ink-secondary hover:text-ink transition-colors"
                  >
                    <span>参考原文 / 金句</span>
                    {quoteExpanded ? (
                      <ChevronUp className="w-4 h-4 text-ink-muted" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-ink-muted" />
                    )}
                  </button>
                  {quoteExpanded && (
                    <blockquote className="mt-1.5 pl-3.5 border-l-2 border-line font-serif text-sm text-ink-secondary leading-relaxed break-words">
                      “{currentCard.originalQuote}”
                    </blockquote>
                  )}
                </div>
              )}
            </div>
          </div>
          </div>
        </div>
      </main>

      {/* Bottom Fixed Thumb Controls */}
      <footer className="shrink-0 max-w-lg w-full mx-auto px-4 pt-2 pb-4">
        {!flipped ? (
          <button
            type="button"
            onClick={() => setFlipped(true)}
            className="w-full min-h-[52px] rounded-xl bg-ink text-card text-sm font-medium hover:bg-ink/90 active:scale-[0.99] transition-all shadow-card"
          >
            翻面核对答案
          </button>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => handleOutcome('stuck')}
              className="min-h-[54px] px-3 py-2 rounded-xl bg-card border border-line hover:border-analyze-text/40 active:scale-[0.985] transition-all flex flex-col items-center justify-center"
            >
              <span className="text-sm font-semibold text-analyze-text">卡壳了</span>
              <span className="text-[11px] text-ink-muted mt-0.5">明天重来</span>
            </button>

            <button
              type="button"
              onClick={() => handleOutcome('steady')}
              className="min-h-[54px] px-3 py-2 rounded-xl bg-ink text-card hover:bg-ink/90 active:scale-[0.985] transition-all flex flex-col items-center justify-center shadow-card"
            >
              <span className="text-sm font-semibold">稳了</span>
              <span className="text-[11px] text-card/75 mt-0.5">{steadyHint}</span>
            </button>
          </div>
        )}
      </footer>
    </div>
  );
};
