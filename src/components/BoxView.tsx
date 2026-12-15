import React, { useMemo, useState } from 'react';
import {
  BookMarked,
  CheckCircle2,
  LayoutList,
  MessageSquareText,
  Rows3,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { CATEGORY_META, CardCategory, CardLoopCard } from '../types/card';
import { formatRelativeReviewDate, getLocalDateString } from '../lib/date';
import { hasPendingMicroAction } from '../lib/review';
import { CategoryBadge } from './CategoryBadge';
import { EmptyState } from './EmptyState';

type FilterType = 'all' | CardCategory | 'mastered';

interface BoxViewProps {
  cards: CardLoopCard[];
  onOpenCard: (card: CardLoopCard) => void;
  onLoadSeeds: () => void;
  onGoCreate: () => void;
}

export const BoxView: React.FC<BoxViewProps> = ({
  cards,
  onOpenCard,
  onLoadSeeds,
  onGoCreate,
}) => {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterType>('all');
  const [selectedBook, setSelectedBook] = useState<string>('all');
  const [compactMode, setCompactMode] = useState(false);

  const books = useMemo(() => {
    const set = new Set<string>();
    cards.forEach((c) => {
      if (c.sourceBook.trim()) set.add(c.sourceBook.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'zh-CN'));
  }, [cards]);

  const filteredCards = useMemo(() => {
    const q = query.trim().toLowerCase();
    return cards
      .filter((card) => {
        if (filter === 'mastered') {
          if (card.review.status !== 'mastered') return false;
        } else if (filter !== 'all') {
          if (card.category !== filter) return false;
        }

        if (selectedBook !== 'all' && card.sourceBook.trim() !== selectedBook) {
          return false;
        }

        if (!q) return true;

        const haystack = [
          card.title,
          card.plainExplanation,
          card.sourceBook,
          card.boundaries,
          card.originalQuote,
          card.microAction.task,
          ...card.tags,
          ...card.examples.map((ex) => ex.content),
        ]
          .join(' ')
          .toLowerCase();

        return haystack.includes(q);
      })
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [cards, filter, selectedBook, query]);

  if (cards.length === 0) {
    return <EmptyState onLoadSeeds={onLoadSeeds} onGoCreate={onGoCreate} />;
  }

  const todayStr = getLocalDateString();

  const filterPills: { id: FilterType; label: string; count: number }[] = [
    { id: 'all', label: '全部', count: cards.length },
    {
      id: 'see',
      label: CATEGORY_META.see.shortLabel,
      count: cards.filter((c) => c.category === 'see').length,
    },
    {
      id: 'analyze',
      label: CATEGORY_META.analyze.shortLabel,
      count: cards.filter((c) => c.category === 'analyze').length,
    },
    {
      id: 'act',
      label: CATEGORY_META.act.shortLabel,
      count: cards.filter((c) => c.category === 'act').length,
    },
    {
      id: 'mastered',
      label: '已内化',
      count: cards.filter((c) => c.review.status === 'mastered').length,
    },
  ];

  return (
    <div className="space-y-4 pb-6 animate-paper-in">
      {/* Search Bar */}
      <div className="relative">
        <Search
          className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
          strokeWidth={1.75}
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="搜索概念名、大白话、例子、书名或标签..."
          aria-label="搜索卡盒"
          className="w-full min-h-[46px] pl-10 pr-10 rounded-xl bg-card border border-line text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-ink/40 transition-colors"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="清空搜索"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-ink-muted hover:text-ink absolute right-1.5 top-1/2 -translate-y-1/2"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Quick Filter Strip */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar -mx-1 px-1 py-0.5">
        {filterPills.map((pill) => {
          const active = filter === pill.id;
          return (
            <button
              key={pill.id}
              type="button"
              onClick={() => setFilter(pill.id)}
              className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap border transition-colors shrink-0 ${
                active
                  ? 'bg-ink text-card border-ink'
                  : 'bg-card text-ink-secondary border-line hover:border-[#D5CCBE]'
              }`}
            >
              {pill.label}
              <span className={`ml-1 tabular-nums ${active ? 'opacity-75' : 'opacity-60'}`}>
                {pill.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Book Filter + Layout Switcher */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          {books.length > 0 ? (
            <div className="relative inline-flex items-center max-w-full">
              <BookMarked
                className="w-3.5 h-3.5 text-ink-muted absolute left-3 pointer-events-none"
                strokeWidth={1.75}
              />
              <select
                aria-label="按来源书名筛选"
                value={selectedBook}
                onChange={(e) => setSelectedBook(e.target.value)}
                className="min-h-[38px] max-w-[230px] pl-8 pr-7 py-1.5 rounded-xl bg-card border border-line text-xs text-ink-secondary focus:outline-none focus:border-ink/40 truncate"
              >
                <option value="all">全部来源书目（{books.length}）</option>
                {books.map((book) => (
                  <option key={book} value={book}>
                    《{book}》
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <span className="text-xs text-ink-muted">共 {filteredCards.length} 张索引卡</span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setCompactMode((v) => !v)}
          aria-label={compactMode ? '切换为标准单列视图' : '切换为紧凑列表视图'}
          className="min-h-[38px] px-3 py-1.5 rounded-xl bg-card border border-line text-xs text-ink-secondary hover:text-ink inline-flex items-center gap-1.5 shrink-0 transition-colors"
        >
          {compactMode ? (
            <>
              <LayoutList className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>标准</span>
            </>
          ) : (
            <>
              <Rows3 className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>紧凑</span>
            </>
          )}
        </button>
      </div>

      {/* Card List */}
      {filteredCards.length === 0 ? (
        <div className="index-card p-8 text-center">
          <p className="text-sm text-ink-secondary">没有找到匹配的索引卡</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setFilter('all');
              setSelectedBook('all');
            }}
            className="mt-3 min-h-[44px] px-4 py-2 rounded-xl border border-line text-xs font-medium text-ink hover:bg-paper transition-colors"
          >
            重置筛选条件
          </button>
        </div>
      ) : compactMode ? (
        <div className="index-card divide-y divide-line overflow-hidden">
          {filteredCards.map((card) => {
            const meta = CATEGORY_META[card.category];
            const isMastered = card.review.status === 'mastered';
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => onOpenCard(card)}
                className="w-full min-h-[54px] px-4 py-3 text-left hover:bg-paper/60 active:bg-paper transition-colors flex items-center justify-between gap-3"
              >
                <div className="min-w-0 flex items-center gap-2.5">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: meta.dotColor }}
                    title={meta.label}
                  />
                  <div className="min-w-0">
                    <div className="font-serif text-sm font-semibold text-ink truncate">
                      {card.title}
                    </div>
                    {card.sourceBook && (
                      <div className="text-[11px] text-ink-muted truncate">
                        《{card.sourceBook}》
                      </div>
                    )}
                  </div>
                </div>
                <span className="text-[11px] text-ink-muted shrink-0">
                  {isMastered
                    ? '已内化'
                    : formatRelativeReviewDate(card.review.nextReviewAt, todayStr)}
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredCards.map((card) => {
            const isMastered = card.review.status === 'mastered';
            const pendingAction = hasPendingMicroAction(card);
            return (
              <article
                key={card.id}
                role="button"
                tabIndex={0}
                onClick={() => onOpenCard(card)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onOpenCard(card);
                  }
                }}
                className="index-card-interactive p-5 cursor-pointer focus:outline-none focus:ring-2 focus:ring-ink/20"
              >
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <CategoryBadge category={card.category} compact />
                  <span
                    className={`text-[11px] inline-flex items-center gap-1 ${
                      isMastered ? 'text-act-text font-medium' : 'text-ink-muted'
                    }`}
                  >
                    {isMastered && <CheckCircle2 className="w-3 h-3" strokeWidth={2} />}
                    {isMastered
                      ? '已内化'
                      : formatRelativeReviewDate(card.review.nextReviewAt, todayStr)}
                  </span>
                </div>

                <h3 className="font-serif text-[17px] font-semibold text-ink leading-snug break-words">
                  {card.title}
                </h3>

                <p className="mt-2 text-sm text-ink-secondary leading-relaxed line-clamp-3 break-words">
                  {card.plainExplanation}
                </p>

                {(card.sourceBook ||
                  card.tags.length > 0 ||
                  card.examples.length > 0 ||
                  pendingAction) && (
                  <div className="mt-3.5 pt-3 border-t border-line/70 flex items-center justify-between gap-2 flex-wrap text-[11px] text-ink-muted">
                    <div className="flex items-center gap-2 min-w-0 flex-wrap">
                      {card.sourceBook && (
                        <span className="text-ink-secondary truncate max-w-[160px]">
                          《{card.sourceBook}》
                        </span>
                      )}
                      {card.tags.slice(0, 2).map((tag) => (
                        <span key={tag}>#{tag}</span>
                      ))}
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      {card.examples.length > 0 && (
                        <span className="inline-flex items-center gap-1">
                          <MessageSquareText className="w-3 h-3" strokeWidth={1.75} />
                          {card.examples.length} 例
                        </span>
                      )}
                      {pendingAction && (
                        <span className="inline-flex items-center gap-1 text-act-text">
                          <Sparkles className="w-3 h-3" strokeWidth={1.75} />
                          待实战
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
