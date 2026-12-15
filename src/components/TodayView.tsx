import React, { useState } from 'react';
import {
  ArrowRight,
  BookMarked,
  CheckCircle2,
  Circle,
  Clock,
  Layers,
  Sparkles,
} from 'lucide-react';
import { CardLoopCard } from '../types/card';
import { formatRelativeReviewDate, getLocalDateString } from '../lib/date';
import { getStageLabel } from '../lib/review';
import { CategoryBadge } from './CategoryBadge';
import { EmptyState } from './EmptyState';

interface TodayViewProps {
  cards: CardLoopCard[];
  dueCards: CardLoopCard[];
  pendingActionCards: CardLoopCard[];
  onStartReview: (cardsToReview: CardLoopCard[]) => void;
  onOpenCard: (card: CardLoopCard) => void;
  onCheckMicroAction: (card: CardLoopCard) => void;
  onLoadSeeds: () => void;
  onGoCreate: () => void;
  onGoBox: () => void;
}

const HOME_MAX_ACTIONS = 5;

export const TodayView: React.FC<TodayViewProps> = ({
  cards,
  dueCards,
  pendingActionCards,
  onStartReview,
  onOpenCard,
  onCheckMicroAction,
  onLoadSeeds,
  onGoCreate,
  onGoBox,
}) => {
  const [showAllActions, setShowAllActions] = useState(false);

  if (cards.length === 0) {
    return <EmptyState onLoadSeeds={onLoadSeeds} onGoCreate={onGoCreate} />;
  }

  const todayStr = getLocalDateString();
  const todayLabel = (() => {
    const now = new Date();
    const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    return `${now.getMonth() + 1}月${now.getDate()}日 · ${weekdays[now.getDay()]}`;
  })();

  // Find earliest upcoming card if today's review queue is empty
  const nextScheduledCard = cards
    .filter((c) => c.review.status === 'learning' && c.review.nextReviewAt > todayStr)
    .sort((a, b) => a.review.nextReviewAt.localeCompare(b.review.nextReviewAt))[0];

  const topDueCard = dueCards[0];
  const visibleActions = showAllActions
    ? pendingActionCards
    : pendingActionCards.slice(0, HOME_MAX_ACTIONS);
  const hiddenActionsCount = Math.max(0, pendingActionCards.length - HOME_MAX_ACTIONS);

  return (
    <div className="space-y-7 pb-6 animate-paper-in">
      {/* Subtle Top Status Bar (no anxious streaks) */}
      <section className="flex items-end justify-between gap-3 pt-1">
        <div>
          <p className="text-xs text-ink-muted tracking-wide">{todayLabel}</p>
          <h1 className="font-serif text-xl font-semibold text-ink mt-0.5">今日知行</h1>
        </div>
        <div className="flex items-center gap-3 text-xs text-ink-secondary">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-card border border-line">
            <span className="text-ink-muted">待复习</span>
            <span className="font-semibold text-ink tabular-nums">{dueCards.length}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-card border border-line">
            <span className="text-ink-muted">待实战</span>
            <span className="font-semibold text-ink tabular-nums">{pendingActionCards.length}</span>
          </span>
        </div>
      </section>

      {/* Section 1: Today's Active Recall Stack */}
      <section aria-labelledby="section-review-heading">
        <div className="flex items-center justify-between mb-3">
          <h2
            id="section-review-heading"
            className="text-xs font-medium tracking-wider uppercase text-ink-secondary flex items-center gap-1.5"
          >
            <Layers className="w-3.5 h-3.5 text-ink-muted" strokeWidth={1.75} />
            <span>今日主动提取</span>
          </h2>
          {dueCards.length > 0 && (
            <span className="text-xs text-ink-muted">
              {dueCards.length} 张到期 · 1/3/7/15/30 天节拍
            </span>
          )}
        </div>

        {dueCards.length > 0 && topDueCard ? (
          <div className="relative pt-2.5">
            {/* Layered paper card deck effect */}
            {dueCards.length >= 3 && (
              <div
                className="absolute inset-x-5 top-0 h-14 rounded-2xl bg-card/70 border border-line/80"
                aria-hidden="true"
              />
            )}
            {dueCards.length >= 2 && (
              <div
                className="absolute inset-x-2.5 top-1.5 h-14 rounded-2xl bg-card/90 border border-line"
                aria-hidden="true"
              />
            )}

            <div className="relative index-card p-5 sm:p-6">
              <div
                role="button"
                tabIndex={0}
                onClick={() => onStartReview(dueCards)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onStartReview(dueCards);
                  }
                }}
                className="cursor-pointer group focus:outline-none"
              >
                <div className="flex items-center justify-between gap-2 mb-3.5">
                  <CategoryBadge category={topDueCard.category} />
                  <span className="text-[11px] text-ink-muted">
                    {getStageLabel(topDueCard.review)}
                  </span>
                </div>

                <h3 className="font-serif text-[21px] font-semibold text-ink leading-snug group-hover:text-ink/85 transition-colors break-words">
                  {topDueCard.title}
                </h3>

                <div className="mt-2.5 flex items-center flex-wrap gap-x-3 gap-y-1 text-xs text-ink-secondary">
                  {topDueCard.sourceBook && (
                    <span className="inline-flex items-center gap-1">
                      <BookMarked className="w-3.5 h-3.5 text-ink-muted" strokeWidth={1.75} />
                      《{topDueCard.sourceBook}》
                    </span>
                  )}
                  {topDueCard.tags.slice(0, 3).map((tag) => (
                    <span key={tag} className="text-ink-muted">
                      #{tag}
                    </span>
                  ))}
                </div>

                <div className="mt-4 pt-3.5 border-t border-line/80 flex items-center justify-between gap-2 text-xs text-ink-muted">
                  <span>先在脑中用大白话讲一遍，再翻面核对</span>
                  {dueCards.length > 1 && (
                    <span className="shrink-0 font-medium text-ink-secondary">
                      +{dueCards.length - 1} 张
                    </span>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onStartReview(dueCards)}
                className="mt-4 w-full min-h-[48px] px-4 py-3 rounded-xl bg-ink text-card text-sm font-medium hover:bg-ink/90 active:scale-[0.99] transition-all flex items-center justify-center gap-2"
              >
                <span>开始翻卡提取（{dueCards.length} 张）</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.85} />
              </button>
            </div>
          </div>
        ) : (
          <div className="index-card p-6 text-center">
            <div className="w-10 h-10 rounded-full bg-act-bg text-act-text border border-act-border mx-auto mb-3 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" strokeWidth={1.75} />
            </div>
            <h3 className="font-serif text-base font-semibold text-ink">今日提取已完成</h3>
            <p className="text-xs text-ink-secondary mt-1.5 leading-relaxed">
              {nextScheduledCard ? (
                <>
                  下一张到期卡片是「{nextScheduledCard.title}」（
                  {formatRelativeReviewDate(nextScheduledCard.review.nextReviewAt, todayStr)}）。
                </>
              ) : (
                <>卡盒中的概念均已内化，随时可以新增概念卡或重置旧卡复习。</>
              )}
            </p>
            <div className="mt-4 flex items-center justify-center gap-2.5 flex-wrap">
              <button
                type="button"
                onClick={onGoBox}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-line bg-paper/60 text-xs font-medium text-ink hover:bg-paper transition-colors"
              >
                浏览卡盒（{cards.length}）
              </button>
              <button
                type="button"
                onClick={onGoCreate}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-ink text-card text-xs font-medium hover:bg-ink/90 transition-colors"
              >
                记一张新卡
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Section 2: Pending Micro-Actions */}
      <section aria-labelledby="section-actions-heading">
        <div className="flex items-center justify-between mb-3">
          <h2
            id="section-actions-heading"
            className="text-xs font-medium tracking-wider uppercase text-ink-secondary flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5 text-ink-muted" strokeWidth={1.75} />
            <span>待实战微动作</span>
          </h2>
          {pendingActionCards.length > 0 && (
            <span className="text-xs text-ink-muted">勾选即可记录实战反馈</span>
          )}
        </div>

        {visibleActions.length > 0 ? (
          <div className="space-y-2.5">
            {visibleActions.map((card) => (
              <div
                key={card.id}
                className="index-card px-4 py-3.5 flex items-start gap-2.5 transition-colors hover:border-[#D9D0C2]"
              >
                <button
                  type="button"
                  onClick={() => onCheckMicroAction(card)}
                  aria-label={`完成微动作：${card.microAction.task}`}
                  className="w-11 h-11 -ml-2 -mt-1.5 rounded-xl flex items-center justify-center text-ink-muted hover:text-act-text hover:bg-act-bg/60 transition-colors shrink-0"
                >
                  <Circle className="w-5 h-5" strokeWidth={1.65} />
                </button>

                <div className="min-w-0 flex-1 pt-0.5">
                  <p className="text-sm text-ink leading-relaxed break-words">
                    {card.microAction.task}
                  </p>
                  <div className="mt-2 flex items-center gap-2 flex-wrap">
                    <CategoryBadge category={card.category} compact />
                    <button
                      type="button"
                      onClick={() => onOpenCard(card)}
                      className="text-xs text-ink-secondary hover:text-ink underline-offset-4 hover:underline truncate max-w-[200px]"
                    >
                      {card.title}
                    </button>
                  </div>
                </div>
              </div>
            ))}

            {hiddenActionsCount > 0 && (
              <button
                type="button"
                onClick={() => setShowAllActions((v) => !v)}
                className="w-full min-h-[44px] py-2 rounded-xl border border-dashed border-line text-xs text-ink-secondary hover:text-ink hover:border-[#D5CCBE] transition-colors"
              >
                {showAllActions
                  ? '收起，仅看前 5 条'
                  : `还有 ${hiddenActionsCount} 条待实战微动作，点击展开`}
              </button>
            )}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-line bg-card/50 px-5 py-4 flex items-start gap-2.5 text-xs text-ink-secondary">
            <Clock className="w-4 h-4 text-ink-muted shrink-0 mt-0.5" strokeWidth={1.75} />
            <p className="leading-relaxed">
              当前没有待实战的微动作。遇到「直接上手」类概念时，写下一个未来 3 天内能立刻试一次的小步骤，就会出现在这里。
            </p>
          </div>
        )}
      </section>
    </div>
  );
};
