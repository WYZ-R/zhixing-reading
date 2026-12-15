import React, { useCallback, useMemo, useState } from 'react';
import { AlertTriangle, Download, RefreshCw } from 'lucide-react';
import { CardLoopCard } from './types/card';
import { createSeedCards } from './data/seedCards';
import {
  ReviewOutcome,
  applyReviewOutcome,
  getDueCards,
  getPendingMicroActionCards,
  resetCardReview,
} from './lib/review';
import { generateId, mergeCardsWithDedupe } from './lib/importer';
import {
  clearCardsStorage,
  downloadJsonFile,
  loadCardsFromStorage,
  saveCardsToStorage,
} from './lib/storage';
import { TopHeader } from './components/TopHeader';
import { ActiveTab, BottomNav } from './components/BottomNav';
import { TodayView } from './components/TodayView';
import { BoxView } from './components/BoxView';
import { CreateImportView } from './components/CreateImportView';
import { FlipReviewModal } from './components/FlipReviewModal';
import { CardDetailModal } from './components/CardDetailModal';
import { MicroActionModal } from './components/MicroActionModal';
import { DataSettingsModal } from './components/DataSettingsModal';

export function App() {
  const initialLoad = useMemo(() => loadCardsFromStorage(), []);

  const [cards, setCards] = useState<CardLoopCard[]>(initialLoad.cards);
  const [storageWarning, setStorageWarning] = useState<{
    message: string;
    rawCorrupted?: string;
  } | null>(
    initialLoad.corrupted
      ? {
          message: initialLoad.errorMessage || '检测到本地数据损坏，已安全降级为空状态。',
          rawCorrupted: initialLoad.rawCorrupted,
        }
      : null
  );

  const [activeTab, setActiveTab] = useState<ActiveTab>('today');
  const [reviewSessionIds, setReviewSessionIds] = useState<string[] | null>(null);
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [microActionCardId, setMicroActionCardId] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2600);
  }, []);

  const persistCards = useCallback(
    (updater: (prev: CardLoopCard[]) => CardLoopCard[]) => {
      setCards((prev) => {
        const next = updater(prev);
        const result = saveCardsToStorage(next);
        if (!result.ok && result.error) {
          showToast(result.error);
        } else {
          setStorageWarning(null);
        }
        return next;
      });
    },
    [showToast]
  );

  const dueCards = useMemo(() => getDueCards(cards), [cards]);
  const pendingActionCards = useMemo(() => getPendingMicroActionCards(cards), [cards]);

  const selectedCard = useMemo(
    () => (selectedCardId ? cards.find((c) => c.id === selectedCardId) ?? null : null),
    [cards, selectedCardId]
  );

  const microActionCard = useMemo(
    () => (microActionCardId ? cards.find((c) => c.id === microActionCardId) ?? null : null),
    [cards, microActionCardId]
  );

  // --- Handlers ---
  const handleLoadSeeds = useCallback(() => {
    const seeds = createSeedCards();
    let added = 0;
    persistCards((prev) => {
      const res = mergeCardsWithDedupe(prev, seeds);
      added = res.addedCount;
      return res.merged;
    });
    showToast(added > 0 ? `已载入 ${added} 张示例卡，可立即翻卡体验` : '3 张示例卡已在卡盒中');
  }, [persistCards, showToast]);

  const handleCreateCard = useCallback(
    (newCard: CardLoopCard) => {
      persistCards((prev) => [newCard, ...prev]);
      showToast('已存入卡盒 · 明日开始首次复习');
    },
    [persistCards, showToast]
  );

  const handleImportCards = useCallback(
    (incoming: CardLoopCard[]) => {
      let summary = { addedCount: 0, skippedCount: 0 };
      persistCards((prev) => {
        const res = mergeCardsWithDedupe(prev, incoming);
        summary = { addedCount: res.addedCount, skippedCount: res.skippedCount };
        return res.merged;
      });
      return summary;
    },
    [persistCards]
  );

  const handleRestoreCards = useCallback(
    (incoming: CardLoopCard[], mode: 'merge' | 'overwrite') => {
      if (mode === 'overwrite') {
        persistCards(() => incoming);
        return { addedCount: incoming.length, skippedCount: 0 };
      }
      return handleImportCards(incoming);
    },
    [handleImportCards, persistCards]
  );

  const handleClearAll = useCallback(() => {
    clearCardsStorage();
    setCards([]);
    setStorageWarning(null);
    setSelectedCardId(null);
    setReviewSessionIds(null);
    setMicroActionCardId(null);
    showToast('已清空本地全部数据');
  }, [showToast]);

  const handleReviewOutcome = useCallback(
    (cardId: string, outcome: ReviewOutcome) => {
      persistCards((prev) =>
        prev.map((card) => (card.id === cardId ? applyReviewOutcome(card, outcome) : card))
      );
    },
    [persistCards]
  );

  const handleAddExample = useCallback(
    (cardId: string, content: string) => {
      const nowIso = new Date().toISOString();
      persistCards((prev) =>
        prev.map((card) =>
          card.id === cardId
            ? {
                ...card,
                examples: [
                  ...card.examples,
                  { id: generateId('ex'), content, createdAt: nowIso },
                ],
                updatedAt: nowIso,
              }
            : card
        )
      );
      showToast('已顺手存入这条生活例子');
    },
    [persistCards, showToast]
  );

  const handleRemoveExample = useCallback(
    (cardId: string, exampleId: string) => {
      const nowIso = new Date().toISOString();
      persistCards((prev) =>
        prev.map((card) =>
          card.id === cardId
            ? {
                ...card,
                examples: card.examples.filter((ex) => ex.id !== exampleId),
                updatedAt: nowIso,
              }
            : card
        )
      );
    },
    [persistCards]
  );

  const handleUpdateCard = useCallback(
    (updated: CardLoopCard) => {
      persistCards((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      showToast('已保存卡片修改');
    },
    [persistCards, showToast]
  );

  const handleDeleteCard = useCallback(
    (cardId: string) => {
      persistCards((prev) => prev.filter((c) => c.id !== cardId));
      setSelectedCardId(null);
      showToast('已删除该卡片');
    },
    [persistCards, showToast]
  );

  const handleResetReview = useCallback(
    (cardId: string) => {
      persistCards((prev) =>
        prev.map((c) => (c.id === cardId ? resetCardReview(c, true) : c))
      );
      showToast('已重置并重新加入「今日」复习队列');
    },
    [persistCards, showToast]
  );

  const handleCompleteMicroAction = useCallback(
    (cardId: string, feedback: string, alsoSaveAsExample: boolean) => {
      const nowIso = new Date().toISOString();
      persistCards((prev) =>
        prev.map((card) => {
          if (card.id !== cardId) return card;
          const nextExamples =
            alsoSaveAsExample && feedback
              ? [
                  ...card.examples,
                  {
                    id: generateId('ex'),
                    content: `【实战反馈】${feedback}`,
                    createdAt: nowIso,
                  },
                ]
              : card.examples;

          return {
            ...card,
            examples: nextExamples,
            microAction: {
              ...card.microAction,
              done: true,
              feedback,
              doneAt: nowIso,
            },
            updatedAt: nowIso,
          };
        })
      );
      setMicroActionCardId(null);
      showToast(feedback ? '已完成实战，反馈已归档进卡片' : '已标记完成实战');
    },
    [persistCards, showToast]
  );

  const handleStartReview = useCallback((cardsToReview: CardLoopCard[]) => {
    if (cardsToReview.length === 0) return;
    setReviewSessionIds(cardsToReview.map((c) => c.id));
  }, []);

  const handleStartSelfTest = useCallback((card: CardLoopCard) => {
    setSelectedCardId(null);
    setReviewSessionIds([card.id]);
  }, []);

  return (
    <div className="min-h-[100dvh] flex flex-col">
      <TopHeader onOpenSettings={() => setSettingsOpen(true)} />

      {/* Main Content Container (Mobile-first single column, centered gracefully on desktop) */}
      <main className="flex-1 w-full max-w-lg mx-auto px-4 pt-4 pb-24">
        {/* Safe Degradation Banner if localStorage was corrupted */}
        {storageWarning && (
          <div
            role="alert"
            className="mb-5 index-card p-4 bg-analyze-bg/75 border-analyze-border space-y-3 animate-paper-in"
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-analyze-text shrink-0 mt-0.5" />
              <div className="text-xs leading-relaxed">
                <p className="font-semibold text-analyze-text">本地存储异常，已安全降级</p>
                <p className="text-ink-secondary mt-0.5">{storageWarning.message}</p>
              </div>
            </div>
            <div className="flex items-center flex-wrap gap-2">
              {storageWarning.rawCorrupted && (
                <button
                  type="button"
                  onClick={() =>
                    downloadJsonFile(
                      storageWarning.rawCorrupted || '',
                      'cardloop-corrupted-raw.txt'
                    )
                  }
                  className="min-h-[40px] px-3 rounded-xl bg-card border border-analyze-border text-xs font-medium text-ink inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>导出原始损坏数据</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="min-h-[40px] px-3 rounded-xl bg-card border border-line text-xs font-medium text-ink"
              >
                从备份恢复
              </button>
              <button
                type="button"
                onClick={() => {
                  clearCardsStorage();
                  setStorageWarning(null);
                  showToast('已清除损坏存储并重新初始化');
                }}
                className="min-h-[40px] px-3 rounded-xl bg-ink text-card text-xs font-medium inline-flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>重新初始化</span>
              </button>
            </div>
          </div>
        )}

        {activeTab === 'today' && (
          <TodayView
            cards={cards}
            dueCards={dueCards}
            pendingActionCards={pendingActionCards}
            onStartReview={handleStartReview}
            onOpenCard={(card) => setSelectedCardId(card.id)}
            onCheckMicroAction={(card) => setMicroActionCardId(card.id)}
            onLoadSeeds={handleLoadSeeds}
            onGoCreate={() => setActiveTab('create')}
            onGoBox={() => setActiveTab('box')}
          />
        )}

        {activeTab === 'box' && (
          <BoxView
            cards={cards}
            onOpenCard={(card) => setSelectedCardId(card.id)}
            onLoadSeeds={handleLoadSeeds}
            onGoCreate={() => setActiveTab('create')}
          />
        )}

        {activeTab === 'create' && (
          <CreateImportView
            onCreateCard={handleCreateCard}
            onImportCards={handleImportCards}
            onStartSelfTest={handleStartSelfTest}
            onGoBox={() => setActiveTab('box')}
          />
        )}
      </main>

      <BottomNav
        activeTab={activeTab}
        onChange={setActiveTab}
        dueCount={dueCards.length}
        totalCount={cards.length}
      />

      {/* Fullscreen Flip Review Modal */}
      {reviewSessionIds && (
        <FlipReviewModal
          sessionCardIds={reviewSessionIds}
          allCards={cards}
          onReviewOutcome={handleReviewOutcome}
          onAddExample={handleAddExample}
          onClose={() => setReviewSessionIds(null)}
        />
      )}

      {/* Card Detail & Edit Modal */}
      {selectedCard && (
        <CardDetailModal
          card={selectedCard}
          onClose={() => setSelectedCardId(null)}
          onUpdate={handleUpdateCard}
          onDelete={handleDeleteCard}
          onAddExample={handleAddExample}
          onRemoveExample={handleRemoveExample}
          onResetReview={handleResetReview}
          onStartSelfTest={handleStartSelfTest}
          onCheckMicroAction={(card) => setMicroActionCardId(card.id)}
        />
      )}

      {/* Micro-Action Feedback Modal */}
      {microActionCard && (
        <MicroActionModal
          card={microActionCard}
          onClose={() => setMicroActionCardId(null)}
          onConfirm={handleCompleteMicroAction}
        />
      )}

      {/* Data Backup & Restore Modal */}
      {settingsOpen && (
        <DataSettingsModal
          cards={cards}
          onClose={() => setSettingsOpen(false)}
          onRestoreCards={handleRestoreCards}
          onLoadSeeds={handleLoadSeeds}
          onClearAll={handleClearAll}
        />
      )}

      {/* Restrained Warm Paper Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 max-w-[90vw] px-4 py-2.5 rounded-xl bg-ink text-card text-xs font-medium shadow-card-lifted animate-paper-in text-center"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
