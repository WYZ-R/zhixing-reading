import { CardLoopCard, CardReview } from '../types/card';
import { addDaysToDateString, getLocalDateString } from './date';

/**
 * Fixed-cadence spaced repetition schedule (in days):
 * Stage 0 -> 1d, Stage 1 -> 3d, Stage 2 -> 7d, Stage 3 -> 15d, Stage 4 -> 30d -> mastered
 */
export const STAGE_INTERVALS = [1, 3, 7, 15, 30] as const;

export type ReviewOutcome = 'steady' | 'stuck';

export function createDefaultReview(todayStr: string = getLocalDateString()): CardReview {
  return {
    stage: 0,
    status: 'learning',
    nextReviewAt: addDaysToDateString(todayStr, STAGE_INTERVALS[0]),
    lastReviewedAt: null,
    reviewCount: 0,
  };
}

export function isCardDueToday(card: CardLoopCard, todayStr: string = getLocalDateString()): boolean {
  if (card.review.status === 'mastered') return false;
  return card.review.nextReviewAt <= todayStr;
}

export function getDueCards(cards: CardLoopCard[], todayStr: string = getLocalDateString()): CardLoopCard[] {
  return cards
    .filter((card) => isCardDueToday(card, todayStr))
    .sort((a, b) => {
      // Overdue first, then lower stage, then earlier created
      if (a.review.nextReviewAt !== b.review.nextReviewAt) {
        return a.review.nextReviewAt.localeCompare(b.review.nextReviewAt);
      }
      if (a.review.stage !== b.review.stage) {
        return a.review.stage - b.review.stage;
      }
      return a.createdAt.localeCompare(b.createdAt);
    });
}

export function hasPendingMicroAction(card: CardLoopCard): boolean {
  return Boolean(card.microAction && card.microAction.task.trim().length > 0 && !card.microAction.done);
}

export function getPendingMicroActionCards(cards: CardLoopCard[]): CardLoopCard[] {
  return cards
    .filter(hasPendingMicroAction)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function applyReviewOutcome(
  card: CardLoopCard,
  outcome: ReviewOutcome,
  todayStr: string = getLocalDateString()
): CardLoopCard {
  const nowIso = new Date().toISOString();
  const currentStage = Math.max(0, Math.min(4, Math.floor(card.review.stage)));

  let nextReview: CardReview;

  if (outcome === 'steady') {
    if (currentStage < STAGE_INTERVALS.length - 1) {
      const nextStage = currentStage + 1;
      nextReview = {
        stage: nextStage,
        status: 'learning',
        nextReviewAt: addDaysToDateString(todayStr, STAGE_INTERVALS[nextStage]),
        lastReviewedAt: nowIso,
        reviewCount: card.review.reviewCount + 1,
      };
    } else {
      // Completed the 30-day check -> mastered
      nextReview = {
        stage: STAGE_INTERVALS.length - 1,
        status: 'mastered',
        nextReviewAt: todayStr,
        lastReviewedAt: nowIso,
        reviewCount: card.review.reviewCount + 1,
      };
    }
  } else {
    // 'stuck': step back one stage (min 0), retry tomorrow
    const prevStage = Math.max(0, currentStage - 1);
    nextReview = {
      stage: prevStage,
      status: 'learning',
      nextReviewAt: addDaysToDateString(todayStr, 1),
      lastReviewedAt: nowIso,
      reviewCount: card.review.reviewCount + 1,
    };
  }

  return {
    ...card,
    review: nextReview,
    updatedAt: nowIso,
  };
}

export function resetCardReview(
  card: CardLoopCard,
  dueToday: boolean = true,
  todayStr: string = getLocalDateString()
): CardLoopCard {
  const nowIso = new Date().toISOString();
  return {
    ...card,
    review: {
      stage: 0,
      status: 'learning',
      nextReviewAt: dueToday ? todayStr : addDaysToDateString(todayStr, 1),
      lastReviewedAt: card.review.lastReviewedAt,
      reviewCount: card.review.reviewCount,
    },
    updatedAt: nowIso,
  };
}

export function getSteadyNextHint(card: CardLoopCard): string {
  const currentStage = Math.max(0, Math.min(4, Math.floor(card.review.stage)));
  if (currentStage >= STAGE_INTERVALS.length - 1) {
    return '完成 30 天检验 · 标为已内化';
  }
  const nextInterval = STAGE_INTERVALS[currentStage + 1];
  return `${nextInterval} 天后复习`;
}

export function getStageLabel(review: CardReview): string {
  if (review.status === 'mastered') return '已内化';
  const clamped = Math.max(0, Math.min(4, Math.floor(review.stage)));
  return `第 ${clamped + 1}/5 阶 · ${STAGE_INTERVALS[clamped]}天节拍`;
}
