import React, { useState } from 'react';
import {
  BookMarked,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Edit3,
  Layers,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { CardCategory, CardLoopCard } from '../types/card';
import { formatDisplayDate, formatRelativeReviewDate, getLocalDateString } from '../lib/date';
import { getStageLabel } from '../lib/review';
import { CategoryBadge, CategorySelector } from './CategoryBadge';

interface CardDetailModalProps {
  card: CardLoopCard;
  onClose: () => void;
  onUpdate: (updated: CardLoopCard) => void;
  onDelete: (cardId: string) => void;
  onAddExample: (cardId: string, content: string) => void;
  onRemoveExample: (cardId: string, exampleId: string) => void;
  onResetReview: (cardId: string) => void;
  onStartSelfTest: (card: CardLoopCard) => void;
  onCheckMicroAction: (card: CardLoopCard) => void;
}

export const CardDetailModal: React.FC<CardDetailModalProps> = ({
  card,
  onClose,
  onUpdate,
  onDelete,
  onAddExample,
  onRemoveExample,
  onResetReview,
  onStartSelfTest,
  onCheckMicroAction,
}) => {
  const [editing, setEditing] = useState(false);
  const [quoteExpanded, setQuoteExpanded] = useState(false);
  const [addingExample, setAddingExample] = useState(false);
  const [exampleDraft, setExampleDraft] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Edit form fields
  const [title, setTitle] = useState(card.title);
  const [category, setCategory] = useState<CardCategory>(card.category);
  const [plainExplanation, setPlainExplanation] = useState(card.plainExplanation);
  const [sourceBook, setSourceBook] = useState(card.sourceBook);
  const [tagsText, setTagsText] = useState(card.tags.join('，'));
  const [boundaries, setBoundaries] = useState(card.boundaries);
  const [originalQuote, setOriginalQuote] = useState(card.originalQuote);
  const [microActionTask, setMicroActionTask] = useState(card.microAction.task);
  const [editError, setEditError] = useState('');

  const startEdit = () => {
    setTitle(card.title);
    setCategory(card.category);
    setPlainExplanation(card.plainExplanation);
    setSourceBook(card.sourceBook);
    setTagsText(card.tags.join('，'));
    setBoundaries(card.boundaries);
    setOriginalQuote(card.originalQuote);
    setMicroActionTask(card.microAction.task);
    setEditError('');
    setEditing(true);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanPlain = plainExplanation.trim();
    if (!cleanTitle || !cleanPlain) {
      setEditError('概念名称和大白话解释不能为空。');
      return;
    }

    const parsedTags = Array.from(
      new Set(
        tagsText
          .split(/[,，、\s]+/)
          .map((t) => t.trim().replace(/^#/, ''))
          .filter(Boolean)
      )
    );

    const trimmedTask = microActionTask.trim();
    const taskChanged = trimmedTask !== card.microAction.task.trim();

    onUpdate({
      ...card,
      title: cleanTitle,
      category,
      plainExplanation: cleanPlain,
      sourceBook: sourceBook.trim().replace(/^《+|》+$/g, '').trim(),
      tags: parsedTags,
      boundaries: boundaries.trim(),
      originalQuote: originalQuote.trim(),
      microAction: taskChanged
        ? { task: trimmedTask, done: false, feedback: '', doneAt: null }
        : card.microAction,
      updatedAt: new Date().toISOString(),
    });
    setEditing(false);
  };

  const handleAddExampleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = exampleDraft.trim();
    if (!trimmed) return;
    onAddExample(card.id, trimmed);
    setExampleDraft('');
    setAddingExample(false);
  };

  const todayStr = getLocalDateString();
  const isMastered = card.review.status === 'mastered';

  return (
    <div
      className="fixed inset-0 z-40 bg-ink/30 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="索引卡详情"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-lg max-h-[92dvh] bg-card border-t sm:border border-line rounded-t-2xl sm:rounded-2xl shadow-card-lifted flex flex-col overflow-hidden animate-paper-in safe-bottom">
        {/* Sticky Header */}
        <div className="shrink-0 px-5 h-14 border-b border-line flex items-center justify-between gap-2 bg-card">
          <div className="flex items-center gap-2 min-w-0">
            <CategoryBadge category={card.category} compact />
            <span className="text-[11px] text-ink-muted truncate">
              {getStageLabel(card.review)}
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {!editing && (
              <button
                type="button"
                onClick={startEdit}
                aria-label="编辑卡片"
                className="w-10 h-10 rounded-xl flex items-center justify-center text-ink-secondary hover:text-ink hover:bg-paper transition-colors"
              >
                <Edit3 className="w-4 h-4" strokeWidth={1.75} />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="关闭详情"
              className="w-10 h-10 -mr-1.5 rounded-xl flex items-center justify-center text-ink-secondary hover:text-ink hover:bg-paper transition-colors"
            >
              <X className="w-5 h-5" strokeWidth={1.75} />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {editing ? (
            <form id="edit-card-form" onSubmit={handleSaveEdit} className="space-y-4">
              {editError && (
                <div className="px-3.5 py-2.5 rounded-xl bg-analyze-bg text-analyze-text border border-analyze-border text-xs">
                  {editError}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-ink-secondary mb-1.5">
                  概念名称 *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl bg-paper/60 border border-line px-3.5 py-2 text-sm text-ink focus:outline-none focus:border-ink/40 focus:bg-card"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ink-secondary mb-1.5">
                  用途分类 *
                </label>
                <CategorySelector value={category} onChange={setCategory} compact />
              </div>

              <div>
                <label className="block text-xs font-medium text-ink-secondary mb-1.5">
                  我的大白话解释 *
                </label>
                <textarea
                  rows={4}
                  value={plainExplanation}
                  onChange={(e) => setPlainExplanation(e.target.value)}
                  className="w-full rounded-xl bg-paper/60 border border-line px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:border-ink/40 focus:bg-card leading-relaxed"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-ink-secondary mb-1.5">
                    来源书名 / 视频
                  </label>
                  <input
                    type="text"
                    value={sourceBook}
                    onChange={(e) => setSourceBook(e.target.value)}
                    placeholder="如：金字塔原理"
                    className="w-full min-h-[44px] rounded-xl bg-paper/60 border border-line px-3.5 py-2 text-sm text-ink focus:outline-none focus:border-ink/40 focus:bg-card"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink-secondary mb-1.5">
                    场景标签（空格或逗号分隔）
                  </label>
                  <input
                    type="text"
                    value={tagsText}
                    onChange={(e) => setTagsText(e.target.value)}
                    placeholder="沟通 汇报 写作"
                    className="w-full min-h-[44px] rounded-xl bg-paper/60 border border-line px-3.5 py-2 text-sm text-ink focus:outline-none focus:border-ink/40 focus:bg-card"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-ink-secondary mb-1.5">
                  失效边界
                </label>
                <textarea
                  rows={2}
                  value={boundaries}
                  onChange={(e) => setBoundaries(e.target.value)}
                  placeholder="什么场景下不能用、为什么？"
                  className="w-full rounded-xl bg-paper/60 border border-line px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:border-ink/40 focus:bg-card leading-relaxed"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ink-secondary mb-1.5">
                  待实战微动作
                </label>
                <textarea
                  rows={2}
                  value={microActionTask}
                  onChange={(e) => setMicroActionTask(e.target.value)}
                  placeholder="未来 3 天内可立刻试一次的最小动作（留空则不设）"
                  className="w-full rounded-xl bg-paper/60 border border-line px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:border-ink/40 focus:bg-card leading-relaxed"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ink-secondary mb-1.5">
                  参考原文 / 金句
                </label>
                <textarea
                  rows={2}
                  value={originalQuote}
                  onChange={(e) => setOriginalQuote(e.target.value)}
                  placeholder="原书精准金句或定义（选填）"
                  className="w-full rounded-xl bg-paper/60 border border-line px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:border-ink/40 focus:bg-card leading-relaxed"
                />
              </div>
            </form>
          ) : (
            <div className="space-y-5">
              {/* Title & Meta */}
              <div>
                <h2 className="font-serif text-[22px] font-semibold text-ink leading-snug break-words">
                  {card.title}
                </h2>
                <div className="mt-2.5 flex items-center flex-wrap gap-2 text-xs text-ink-secondary">
                  {card.sourceBook && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-paper border border-line/80">
                      <BookMarked className="w-3 h-3 text-ink-muted" strokeWidth={1.75} />
                      《{card.sourceBook}》
                    </span>
                  )}
                  {card.tags.map((tag) => (
                    <span key={tag} className="text-ink-muted">
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>

              {/* Plain Explanation */}
              <div>
                <h3 className="text-[11px] font-medium tracking-wider uppercase text-ink-muted mb-1.5">
                  我的大白话
                </h3>
                <p className="text-[15px] text-ink leading-[1.75] whitespace-pre-wrap break-words">
                  {card.plainExplanation}
                </p>
              </div>

              {/* Examples */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <h3 className="text-[11px] font-medium tracking-wider uppercase text-ink-muted">
                    我的生活例子（{card.examples.length}）
                  </h3>
                  {!addingExample && (
                    <button
                      type="button"
                      onClick={() => setAddingExample(true)}
                      className="min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-medium text-see-text bg-see-bg/70 hover:bg-see-bg transition-colors inline-flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>补一条例子</span>
                    </button>
                  )}
                </div>

                {card.examples.length > 0 ? (
                  <ul className="space-y-2">
                    {card.examples.map((ex, i) => (
                      <li
                        key={ex.id}
                        className="rounded-xl bg-paper/75 border border-line/80 px-3.5 py-2.5 text-sm text-ink leading-relaxed flex items-start justify-between gap-2 group"
                      >
                        <div className="min-w-0 flex gap-2">
                          <span className="text-xs text-ink-muted font-medium tabular-nums shrink-0 mt-0.5">
                            {i + 1}.
                          </span>
                          <span className="whitespace-pre-wrap break-words">{ex.content}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveExample(card.id, ex.id)}
                          aria-label="删除此条例子"
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-ink-muted/60 hover:text-analyze-text hover:bg-card shrink-0 transition-colors"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  !addingExample && (
                    <p className="text-xs text-ink-muted">暂未补充生活例子。</p>
                  )
                )}

                {addingExample && (
                  <form
                    onSubmit={handleAddExampleSubmit}
                    className="mt-2.5 p-3 rounded-xl bg-paper/90 border border-line space-y-2.5"
                  >
                    <textarea
                      rows={2}
                      value={exampleDraft}
                      onChange={(e) => setExampleDraft(e.target.value)}
                      placeholder="写一条贴近工作或日常的具体场景..."
                      className="w-full rounded-lg bg-card border border-line px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-ink/40 resize-none leading-relaxed"
                      autoFocus
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setAddingExample(false);
                          setExampleDraft('');
                        }}
                        className="min-h-[38px] px-3 text-xs text-ink-secondary"
                      >
                        取消
                      </button>
                      <button
                        type="submit"
                        disabled={!exampleDraft.trim()}
                        className="min-h-[38px] px-3.5 rounded-lg bg-ink text-card text-xs font-medium disabled:opacity-40"
                      >
                        保存例子
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {/* Boundaries */}
              {card.boundaries && (
                <div className="rounded-xl bg-analyze-bg/45 border border-analyze-border/80 px-4 py-3">
                  <h3 className="text-[11px] font-medium tracking-wider uppercase text-analyze-text mb-1">
                    失效边界
                  </h3>
                  <p className="text-sm text-ink leading-relaxed whitespace-pre-wrap break-words">
                    {card.boundaries}
                  </p>
                </div>
              )}

              {/* Micro-action & Execution Record */}
              {card.microAction.task && (
                <div className="rounded-xl bg-act-bg/45 border border-act-border/80 px-4 py-3.5">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <h3 className="text-[11px] font-medium tracking-wider uppercase text-act-text flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>微动作实战</span>
                    </h3>
                    {card.microAction.done ? (
                      <span className="inline-flex items-center gap-1 text-[11px] text-act-text font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        已完成{' '}
                        {card.microAction.doneAt
                          ? `· ${formatDisplayDate(card.microAction.doneAt)}`
                          : ''}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onCheckMicroAction(card)}
                        className="min-h-[32px] px-2.5 py-1 rounded-lg bg-card border border-act-border text-xs font-medium text-act-text hover:bg-act-bg transition-colors inline-flex items-center gap-1"
                      >
                        <Circle className="w-3.5 h-3.5" />
                        <span>标记完成</span>
                      </button>
                    )}
                  </div>
                  <p className="text-sm text-ink leading-relaxed break-words">
                    {card.microAction.task}
                  </p>
                  {card.microAction.done && card.microAction.feedback && (
                    <div className="mt-2.5 pt-2.5 border-t border-act-border/70 text-xs text-ink-secondary leading-relaxed">
                      <span className="font-medium text-act-text">实战反馈：</span>
                      {card.microAction.feedback}
                    </div>
                  )}
                </div>
              )}

              {/* Original Quote (Collapsed by default) */}
              {card.originalQuote && (
                <div className="border-t border-line pt-3">
                  <button
                    type="button"
                    onClick={() => setQuoteExpanded((v) => !v)}
                    className="w-full min-h-[44px] flex items-center justify-between text-xs text-ink-secondary hover:text-ink"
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
                      “{card.originalQuote}”
                    </blockquote>
                  )}
                </div>
              )}

              {/* Review Metadata Footer */}
              <div className="rounded-xl bg-paper/70 border border-line/80 px-4 py-3 text-xs text-ink-secondary space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-ink-muted">复习状态</span>
                  <span className="font-medium text-ink">
                    {isMastered
                      ? '已内化（已移出日常队列）'
                      : `${getStageLabel(card.review)} · ${formatRelativeReviewDate(
                          card.review.nextReviewAt,
                          todayStr
                        )}（${card.review.nextReviewAt}）`}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-ink-muted">累计提取</span>
                  <span>
                    {card.review.reviewCount} 次 · 创建于 {formatDisplayDate(card.createdAt)}
                  </span>
                </div>
              </div>

              {/* Inline Delete Confirmation */}
              {confirmDelete && (
                <div className="rounded-xl bg-analyze-bg/70 border border-analyze-border p-3.5 flex items-center justify-between gap-3">
                  <span className="text-xs text-analyze-text font-medium">
                    确认永久删除这张卡片吗？
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="min-h-[36px] px-3 rounded-lg bg-card border border-line text-xs text-ink-secondary"
                    >
                      取消
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(card.id)}
                      className="min-h-[36px] px-3 rounded-lg bg-analyze-text text-card text-xs font-medium"
                    >
                      确认删除
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Sticky Footer Actions */}
        <div className="shrink-0 px-5 py-3 border-t border-line bg-card">
          {editing ? (
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="min-h-[46px] rounded-xl border border-line text-sm font-medium text-ink-secondary hover:text-ink"
              >
                取消
              </button>
              <button
                type="submit"
                form="edit-card-form"
                className="min-h-[46px] rounded-xl bg-ink text-card text-sm font-medium hover:bg-ink/90 flex items-center justify-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                <span>保存修改</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setConfirmDelete((v) => !v)}
                  aria-label="删除卡片"
                  title="删除卡片"
                  className="min-h-[44px] px-3 rounded-xl border border-line text-xs text-ink-muted hover:text-analyze-text hover:border-analyze-border transition-colors inline-flex items-center gap-1"
                >
                  <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                  <span className="hidden sm:inline">删除</span>
                </button>
                <button
                  type="button"
                  onClick={() => onResetReview(card.id)}
                  className="min-h-[44px] px-3 rounded-xl border border-line text-xs text-ink-secondary hover:text-ink transition-colors inline-flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>{isMastered ? '重新加入复习' : '重置复习'}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => onStartSelfTest(card)}
                className="min-h-[44px] px-4 rounded-xl bg-ink text-card text-xs font-medium hover:bg-ink/90 transition-colors inline-flex items-center gap-1.5"
              >
                <Layers className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span>立刻翻卡自测</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
