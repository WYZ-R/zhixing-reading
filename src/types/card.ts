export type CardCategory = 'see' | 'analyze' | 'act';

export type ReviewStatus = 'learning' | 'mastered';

export interface CardExample {
  id: string;
  content: string;
  createdAt: string;
}

export interface MicroAction {
  task: string;
  done: boolean;
  feedback: string;
  doneAt: string | null;
}

export interface CardReview {
  stage: number; // 0..4 corresponding to [1, 3, 7, 15, 30] days
  status: ReviewStatus;
  nextReviewAt: string; // YYYY-MM-DD (local date)
  lastReviewedAt: string | null; // ISO timestamp
  reviewCount: number;
}

export interface CardLoopCard {
  id: string;
  title: string;
  category: CardCategory;
  plainExplanation: string;
  sourceBook: string;
  tags: string[];
  examples: CardExample[];
  boundaries: string;
  originalQuote: string;
  microAction: MicroAction;
  review: CardReview;
  createdAt: string;
  updatedAt: string;
}

export interface CardLoopPayload {
  schemaVersion: 1;
  exportedAt: string;
  cards: CardLoopCard[];
}

export interface CategoryMeta {
  value: CardCategory;
  label: string;
  shortLabel: string;
  abstractMapping: string;
  hint: string;
  badgeClass: string;
  activeButtonClass: string;
  dotColor: string;
}

export const CARD_CATEGORIES: CardCategory[] = ['see', 'analyze', 'act'];

export const CATEGORY_META: Record<CardCategory, CategoryMeta> = {
  see: {
    value: 'see',
    label: '看见 · 解释',
    shortLabel: '看见·解释',
    abstractMapping: '概念 · 规律 · 效应',
    hint: '帮你认出某个现象，或懂它为什么发生',
    badgeClass: 'bg-see-bg text-see-text border border-see-border',
    activeButtonClass: 'bg-see-bg text-see-text border-see-text/40 ring-1 ring-see-text/20',
    dotColor: '#3F627A',
  },
  analyze: {
    value: 'analyze',
    label: '分析 · 取舍',
    shortLabel: '分析·取舍',
    abstractMapping: '模型 · 理念 · 原则',
    hint: '帮你拆解乱局、定位卡点或做决策取舍',
    badgeClass: 'bg-analyze-bg text-analyze-text border border-analyze-border',
    activeButtonClass: 'bg-analyze-bg text-analyze-text border-analyze-text/40 ring-1 ring-analyze-text/20',
    dotColor: '#9B5B3B',
  },
  act: {
    value: 'act',
    label: '直接上手',
    shortLabel: '直接上手',
    abstractMapping: '方法 · 工具 · 步骤',
    hint: '告诉你下一步手具体怎么动',
    badgeClass: 'bg-act-bg text-act-text border border-act-border',
    activeButtonClass: 'bg-act-bg text-act-text border-act-text/40 ring-1 ring-act-text/20',
    dotColor: '#3E6B52',
  },
};

export function isValidCategory(value: unknown): value is CardCategory {
  return value === 'see' || value === 'analyze' || value === 'act';
}
