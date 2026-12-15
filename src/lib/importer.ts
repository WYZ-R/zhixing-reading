import {
  CardCategory,
  CardExample,
  CardLoopCard,
  CardReview,
  MicroAction,
  isValidCategory,
} from '../types/card';
import { getLocalDateString, isValidYmd } from './date';
import { createDefaultReview } from './review';

export interface ParsedCardPreview {
  card: CardLoopCard;
  categoryNeedsFix: boolean;
  rawCategory?: string;
  warnings: string[];
}

export interface ImportParseResult {
  ok: boolean;
  items: ParsedCardPreview[];
  errors: string[];
}

export function generateId(prefix: 'card' | 'ex'): string {
  const today = getLocalDateString().replace(/-/g, '');
  const rand = Math.random().toString(36).slice(2, 7);
  return `${prefix}_${today}_${Date.now().toString(36).slice(-4)}${rand}`;
}

/**
 * Extract JSON text from raw clipboard input:
 * - Strips markdown code fences (```json ... ``` or ``` ... ```)
 * - Falls back to finding the outermost JSON array or object if wrapped in AI prose
 */
export function extractJsonCandidate(rawInput: string): string {
  const trimmed = rawInput.trim();
  if (!trimmed) return '';

  // 1. Check for fenced code block anywhere in the text
  const fenceMatch = trimmed.match(/```(?:json|JSON)?\s*\n?([\s\S]*?)```/);
  if (fenceMatch && fenceMatch[1].trim()) {
    return fenceMatch[1].trim();
  }

  // 2. If already starts with { or [, try directly
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    return trimmed;
  }

  // 3. Try locating the outermost [...] or {...}
  const firstBracket = trimmed.indexOf('[');
  const firstBrace = trimmed.indexOf('{');
  let start = -1;
  let end = -1;

  if (firstBracket !== -1 && (firstBrace === -1 || firstBracket < firstBrace)) {
    start = firstBracket;
    end = trimmed.lastIndexOf(']');
  } else if (firstBrace !== -1) {
    start = firstBrace;
    end = trimmed.lastIndexOf('}');
  }

  if (start !== -1 && end > start) {
    return trimmed.slice(start, end + 1).trim();
  }

  return trimmed;
}

function normalizeExamples(raw: unknown, fallbackIso: string): CardExample[] {
  if (!raw) return [];
  const list = Array.isArray(raw) ? raw : typeof raw === 'string' ? [raw] : [];
  const result: CardExample[] = [];

  for (const item of list) {
    if (typeof item === 'string') {
      const content = item.trim();
      if (content) {
        result.push({
          id: generateId('ex'),
          content,
          createdAt: fallbackIso,
        });
      }
    } else if (item && typeof item === 'object') {
      const obj = item as Record<string, unknown>;
      const content = typeof obj.content === 'string' ? obj.content.trim() : '';
      if (content) {
        result.push({
          id: typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim() : generateId('ex'),
          content,
          createdAt:
            typeof obj.createdAt === 'string' && obj.createdAt.trim()
              ? obj.createdAt.trim()
              : fallbackIso,
        });
      }
    }
  }

  return result;
}

function normalizeMicroAction(raw: unknown): MicroAction {
  if (!raw) {
    return { task: '', done: false, feedback: '', doneAt: null };
  }
  if (typeof raw === 'string') {
    return { task: raw.trim(), done: false, feedback: '', doneAt: null };
  }
  if (typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    return {
      task: typeof obj.task === 'string' ? obj.task.trim() : '',
      done: Boolean(obj.done),
      feedback: typeof obj.feedback === 'string' ? obj.feedback.trim() : '',
      doneAt: typeof obj.doneAt === 'string' && obj.doneAt.trim() ? obj.doneAt.trim() : null,
    };
  }
  return { task: '', done: false, feedback: '', doneAt: null };
}

function normalizeTags(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return Array.from(
      new Set(
        raw
          .filter((t): t is string => typeof t === 'string')
          .map((t) => t.trim().replace(/^#/, ''))
          .filter(Boolean)
      )
    );
  }
  if (typeof raw === 'string') {
    return Array.from(
      new Set(
        raw
          .split(/[,，、\s]+/)
          .map((t) => t.trim().replace(/^#/, ''))
          .filter(Boolean)
      )
    );
  }
  return [];
}

function normalizeReview(raw: unknown, todayStr: string): CardReview {
  const fallback = createDefaultReview(todayStr);
  if (!raw || typeof raw !== 'object') return fallback;

  const obj = raw as Record<string, unknown>;
  const stageNum =
    typeof obj.stage === 'number' && Number.isFinite(obj.stage)
      ? Math.max(0, Math.min(4, Math.floor(obj.stage)))
      : fallback.stage;

  const status =
    obj.status === 'mastered' || obj.status === 'learning' ? obj.status : fallback.status;

  const nextReviewAt = isValidYmd(obj.nextReviewAt) ? obj.nextReviewAt : fallback.nextReviewAt;

  const lastReviewedAt =
    typeof obj.lastReviewedAt === 'string' && obj.lastReviewedAt.trim()
      ? obj.lastReviewedAt.trim()
      : null;

  const reviewCount =
    typeof obj.reviewCount === 'number' && Number.isFinite(obj.reviewCount) && obj.reviewCount >= 0
      ? Math.floor(obj.reviewCount)
      : 0;

  return {
    stage: stageNum,
    status,
    nextReviewAt,
    lastReviewedAt,
    reviewCount,
  };
}

function normalizeCategory(raw: unknown): {
  category: CardCategory;
  needsFix: boolean;
  rawCategory?: string;
} {
  if (isValidCategory(raw)) {
    return { category: raw, needsFix: false };
  }
  if (typeof raw === 'string') {
    const cleaned = raw.trim().toLowerCase();
    if (isValidCategory(cleaned)) {
      return { category: cleaned, needsFix: false };
    }
    // Helpful fuzzy matching for Chinese labels if an external AI outputs them
    if (cleaned.includes('看见') || cleaned.includes('解释') || cleaned.includes('概念')) {
      return { category: 'see', needsFix: true, rawCategory: raw.trim() };
    }
    if (cleaned.includes('分析') || cleaned.includes('取舍') || cleaned.includes('模型')) {
      return { category: 'analyze', needsFix: true, rawCategory: raw.trim() };
    }
    if (cleaned.includes('上手') || cleaned.includes('方法') || cleaned.includes('行动')) {
      return { category: 'act', needsFix: true, rawCategory: raw.trim() };
    }
    return { category: 'see', needsFix: true, rawCategory: raw.trim() || '(空)' };
  }
  return { category: 'see', needsFix: true, rawCategory: '(缺失)' };
}

/**
 * Parse raw JSON text (AI output or full backup) into validated preview items.
 */
export function parseImportPayload(rawInput: string): ImportParseResult {
  const candidate = extractJsonCandidate(rawInput);
  if (!candidate) {
    return {
      ok: false,
      items: [],
      errors: ['请先粘贴外挂 AI 生成的 JSON 内容或备份 JSON。'],
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(candidate);
  } catch (err) {
    const detail = err instanceof Error ? err.message : '语法错误';
    return {
      ok: false,
      items: [],
      errors: [
        `JSON 格式无法解析（${detail}）。请确认粘贴的是完整的 JSON 代码块，没有缺失引号或括号。`,
      ],
    };
  }

  // Extract raw card list from array, { cards: [...] }, or single card object
  let rawList: unknown[];
  if (Array.isArray(parsed)) {
    rawList = parsed;
  } else if (parsed && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>;
    if (Array.isArray(obj.cards)) {
      rawList = obj.cards;
    } else {
      rawList = [obj];
    }
  } else {
    return {
      ok: false,
      items: [],
      errors: ['JSON 顶层结构应为卡片对象、卡片数组 [...] 或包含 cards 数组的对象。'],
    };
  }

  if (rawList.length === 0) {
    return {
      ok: false,
      items: [],
      errors: ['解析出的卡片列表为空，没有可导入的内容。'],
    };
  }

  const nowIso = new Date().toISOString();
  const todayStr = getLocalDateString();
  const items: ParsedCardPreview[] = [];
  const errors: string[] = [];

  rawList.forEach((rawItem, idx) => {
    const label = rawList.length === 1 ? '该卡片' : `第 ${idx + 1} 张卡片`;
    if (!rawItem || typeof rawItem !== 'object' || Array.isArray(rawItem)) {
      errors.push(`${label}不是合法的对象结构，已跳过。`);
      return;
    }

    const obj = rawItem as Record<string, unknown>;
    const title = typeof obj.title === 'string' ? obj.title.trim() : '';
    const plainExplanation =
      typeof obj.plainExplanation === 'string' ? obj.plainExplanation.trim() : '';

    if (!title && !plainExplanation) {
      errors.push(`${label}缺少必填项「概念名称 (title)」和「大白话解释 (plainExplanation)」。`);
      return;
    }
    if (!title) {
      errors.push(`${label}缺少必填项「概念名称 (title)」。`);
      return;
    }
    if (!plainExplanation) {
      errors.push(`${label}（${title}）缺少必填项「大白话解释 (plainExplanation)」。`);
      return;
    }

    const warnings: string[] = [];
    const catInfo = normalizeCategory(obj.category);
    if (catInfo.needsFix) {
      warnings.push(
        `分类字段「${catInfo.rawCategory}」不在 see / analyze / act 中，已暂归为默认分类，请在下方点选修正。`
      );
    }

    const createdAt =
      typeof obj.createdAt === 'string' && obj.createdAt.trim() ? obj.createdAt.trim() : nowIso;
    const updatedAt =
      typeof obj.updatedAt === 'string' && obj.updatedAt.trim() ? obj.updatedAt.trim() : createdAt;

    const card: CardLoopCard = {
      id: typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim() : generateId('card'),
      title,
      category: catInfo.category,
      plainExplanation,
      sourceBook:
        typeof obj.sourceBook === 'string'
          ? obj.sourceBook.trim().replace(/^《+|》+$/g, '').trim()
          : '',
      tags: normalizeTags(obj.tags),
      examples: normalizeExamples(obj.examples, createdAt),
      boundaries: typeof obj.boundaries === 'string' ? obj.boundaries.trim() : '',
      originalQuote: typeof obj.originalQuote === 'string' ? obj.originalQuote.trim() : '',
      microAction: normalizeMicroAction(obj.microAction),
      review: normalizeReview(obj.review, todayStr),
      createdAt,
      updatedAt,
    };

    items.push({
      card,
      categoryNeedsFix: catInfo.needsFix,
      rawCategory: catInfo.rawCategory,
      warnings,
    });
  });

  if (items.length === 0) {
    return {
      ok: false,
      items: [],
      errors: errors.length > 0 ? errors : ['未识别到任何有效卡片，请检查必填字段。'],
    };
  }

  return {
    ok: true,
    items,
    errors,
  };
}

export function mergeCardsWithDedupe(
  existing: CardLoopCard[],
  incoming: CardLoopCard[]
): { merged: CardLoopCard[]; addedCount: number; skippedCount: number } {
  const existingIds = new Set(existing.map((c) => c.id));
  const existingSignatures = new Set(
    existing.map((c) => `${c.title.trim().toLowerCase()}::${c.sourceBook.trim().toLowerCase()}`)
  );

  const toAdd: CardLoopCard[] = [];
  let skippedCount = 0;

  for (const card of incoming) {
    const sig = `${card.title.trim().toLowerCase()}::${card.sourceBook.trim().toLowerCase()}`;
    if (existingIds.has(card.id) || existingSignatures.has(sig)) {
      skippedCount += 1;
      continue;
    }
    existingIds.add(card.id);
    existingSignatures.add(sig);
    toAdd.push(card);
  }

  return {
    merged: [...toAdd, ...existing],
    addedCount: toAdd.length,
    skippedCount,
  };
}
