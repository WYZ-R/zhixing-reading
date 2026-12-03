import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookPlus } from 'lucide-react';
import type {
  ActionCard,
  AppPreferences,
  Book,
  CognitionCluster,
  CognitionSnapshot,
  GistSyncSettings,
  ReadingNote,
  SyncStatus,
  ViewTab
} from './types/schema';
import {
  createBackupBundle,
  dbApi,
  exportBookToMarkdown,
  generateId,
  loadPreferences,
  loadTombstones,
  loadWorkspace,
  recordDeletions,
  replaceAllData,
  savePreferences,
  saveTombstones,
  validateBackupBundle,
  type WorkspaceState
} from './storage/db';
import { syncWithPrivateGist } from './sync/gistSync';
import { buildCritiqueActionPrompt, buildExtractCognitionPrompt } from './ai/prompts';
import { parseCognitionResponse, parseCritiqueResponse } from './ai/parser';
import { TopBar } from './components/TopBar';
import { BookModal } from './components/BookModal';
import { NotesView } from './components/NotesView';
import { CognitionView } from './components/CognitionView';
import { ActionView } from './components/ActionView';
import { AiBridgeModal } from './components/AiBridgeModal';
import { SettingsModal } from './components/SettingsModal';
import { ShareCardModal, type ShareCardPayload } from './components/ShareCardModal';

type AiModalState =
  | { type: 'extract'; prompt: string }
  | { type: 'critique'; prompt: string; action: ActionCard }
  | null;

export const App: React.FC = () => {
  const [prefs, setPrefs] = useState<AppPreferences>(() => loadPreferences());
  const [workspace, setWorkspace] = useState<WorkspaceState>({
    books: [],
    notes: [],
    snapshots: [],
    actions: []
  });
  const [loaded, setLoaded] = useState(false);
  const [activeView, setActiveView] = useState<ViewTab>('notes');
  const [activeBookId, setActiveBookId] = useState<string | null>(prefs.activeBookId || null);
  const [activeActionId, setActiveActionId] = useState<string | null>(null);

  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [mutationTick, setMutationTick] = useState(0);

  const [showBookModal, setShowBookModal] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [aiModal, setAiModal] = useState<AiModalState>(null);
  const [sharePayload, setSharePayload] = useState<ShareCardPayload | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const workspaceRef = useRef(workspace);
  workspaceRef.current = workspace;
  const prefsRef = useRef(prefs);
  prefsRef.current = prefs;
  const syncInFlightRef = useRef(false);
  const initialSyncDoneRef = useRef(false);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  const updatePrefs = useCallback((next: AppPreferences) => {
    setPrefs(next);
    savePreferences(next);
  }, []);

  const markMutated = useCallback(() => {
    setMutationTick((t) => t + 1);
  }, []);

  // Core Private Gist bidirectional sync
  const runSync = useCallback(
    async (overrideSync?: GistSyncSettings, silent = false) => {
      const currentPrefs = prefsRef.current;
      const syncConfig = overrideSync || currentPrefs.sync;
      if (!syncConfig.token.trim()) return;
      if (syncInFlightRef.current) return;

      syncInFlightRef.current = true;
      setSyncStatus('syncing');
      setSyncError(null);

      try {
        const result = await syncWithPrivateGist(
          syncConfig,
          workspaceRef.current,
          loadTombstones()
        );
        await replaceAllData(result.mergedState);
        saveTombstones(result.mergedTombstones);
        setWorkspace(result.mergedState);
        setActiveBookId((prev) => {
          if (prev && result.mergedState.books.some((b) => b.id === prev)) return prev;
          return result.mergedState.books[0]?.id || null;
        });

        const nextPrefs: AppPreferences = {
          ...prefsRef.current,
          sync: {
            ...syncConfig,
            gistId: result.gistId,
            lastSyncedAt: result.syncedAt
          }
        };
        updatePrefs(nextPrefs);
        setSyncStatus('synced');

        if (!silent) {
          showToast(
            result.createdNewGist
              ? '已创建私有 Gist 并完成首次云同步'
              : `云同步完成（${result.mergedState.books.length} 本书 · ${result.mergedState.notes.length} 条笔记）`
          );
        }
      } catch (e) {
        const msg = (e as Error).message || '同步失败';
        setSyncStatus('error');
        setSyncError(msg);
        if (!silent) {
          showToast(`同步失败：${msg}`);
        }
      } finally {
        syncInFlightRef.current = false;
      }
    },
    [showToast, updatePrefs]
  );

  // Initial load from IndexedDB
  useEffect(() => {
    loadWorkspace()
      .then((ws) => {
        setWorkspace(ws);
        setActiveBookId((prev) => {
          if (prev && ws.books.some((b) => b.id === prev)) return prev;
          return ws.books[0]?.id || null;
        });
      })
      .finally(() => setLoaded(true));
  }, []);

  // Auto-sync once on launch if configured
  useEffect(() => {
    if (!loaded || initialSyncDoneRef.current) return;
    initialSyncDoneRef.current = true;
    if (prefs.sync.token.trim() && prefs.sync.autoSync) {
      void runSync(undefined, true);
    }
  }, [loaded, prefs.sync.token, prefs.sync.autoSync, runSync]);

  // Debounced auto-sync 2.5s after local edits
  useEffect(() => {
    if (mutationTick === 0) return;
    if (!prefs.sync.token.trim() || !prefs.sync.autoSync) return;
    const timer = setTimeout(() => {
      void runSync(undefined, true);
    }, 2500);
    return () => clearTimeout(timer);
  }, [mutationTick, prefs.sync.token, prefs.sync.autoSync, runSync]);

  const activeBook = useMemo(
    () => workspace.books.find((b) => b.id === activeBookId) || workspace.books[0],
    [workspace.books, activeBookId]
  );

  const noteCountByBook = useMemo(() => {
    const map: Record<string, number> = {};
    workspace.notes.forEach((n) => {
      map[n.bookId] = (map[n.bookId] || 0) + 1;
    });
    return map;
  }, [workspace.notes]);

  const bookNotes = useMemo(
    () =>
      activeBook
        ? workspace.notes
            .filter((n) => n.bookId === activeBook.id)
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        : [],
    [workspace.notes, activeBook]
  );

  const latestSnapshot = useMemo(() => {
    if (!activeBook) return undefined;
    return workspace.snapshots
      .filter((s) => s.bookId === activeBook.id)
      .sort((a, b) => b.version - a.version)[0];
  }, [workspace.snapshots, activeBook]);

  const bookActions = useMemo(
    () =>
      activeBook
        ? workspace.actions
            .filter((a) => a.bookId === activeBook.id)
            .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        : [],
    [workspace.actions, activeBook]
  );

  // ---------------- Handlers ----------------
  const handleSelectBook = (bookId: string) => {
    setActiveBookId(bookId);
    setActiveActionId(null);
    updatePrefs({ ...prefs, activeBookId: bookId });
  };

  const handleCreateBook = async (book: Book) => {
    await dbApi.saveBook(book);
    setWorkspace((prev) => ({ ...prev, books: [book, ...prev.books] }));
    handleSelectBook(book.id);
    setActiveView('notes');
    markMutated();
    showToast(`已新建《${book.title}》`);
  };

  const handleDeleteBook = async (bookId: string) => {
    const relatedIds = [
      bookId,
      ...workspace.notes.filter((n) => n.bookId === bookId).map((n) => n.id),
      ...workspace.snapshots.filter((s) => s.bookId === bookId).map((s) => s.id),
      ...workspace.actions.filter((a) => a.bookId === bookId).map((a) => a.id)
    ];
    recordDeletions(relatedIds);
    await dbApi.deleteBookCascade(bookId, workspace);
    setWorkspace((prev) => {
      const nextBooks = prev.books.filter((b) => b.id !== bookId);
      if (activeBook?.id === bookId) {
        const fallback = nextBooks[0]?.id || null;
        setActiveBookId(fallback);
        updatePrefs({ ...prefs, activeBookId: fallback || undefined });
      }
      return {
        books: nextBooks,
        notes: prev.notes.filter((n) => n.bookId !== bookId),
        snapshots: prev.snapshots.filter((s) => s.bookId !== bookId),
        actions: prev.actions.filter((a) => a.bookId !== bookId)
      };
    });
    markMutated();
    showToast('已删除书籍及其关联记录');
  };

  const handleSaveNote = async (note: ReadingNote) => {
    await dbApi.saveNote(note);
    setWorkspace((prev) => {
      const exists = prev.notes.some((n) => n.id === note.id);
      const nextNotes = exists
        ? prev.notes.map((n) => (n.id === note.id ? note : n))
        : [note, ...prev.notes];
      return { ...prev, notes: nextNotes };
    });
    markMutated();
  };

  const handleDeleteNote = async (noteId: string) => {
    recordDeletions([noteId]);
    await dbApi.deleteNote(noteId);
    setWorkspace((prev) => ({
      ...prev,
      notes: prev.notes.filter((n) => n.id !== noteId)
    }));
    markMutated();
    showToast('已删除该条笔记');
  };

  const handleOpenExtractAi = () => {
    if (!activeBook) return;
    if (bookNotes.length === 0) {
      showToast('请先为这本书记录至少 1 条摘录或感悟');
      return;
    }
    const prompt = buildExtractCognitionPrompt(activeBook, bookNotes);
    setAiModal({ type: 'extract', prompt });
  };

  const handleApplyExtractResult = (rawText: string) => {
    if (!activeBook) return;
    const parsed = parseCognitionResponse(
      rawText,
      bookNotes.map((n) => n.id)
    );
    const nextVersion = (latestSnapshot?.version || 0) + 1;
    const snapshot: CognitionSnapshot = {
      id: generateId('snap'),
      bookId: activeBook.id,
      version: nextVersion,
      sourceNoteIds: bookNotes.map((n) => n.id),
      summary: parsed.summary,
      clusters: parsed.clusters,
      keywords: parsed.keywords,
      createdAt: new Date().toISOString()
    };
    void dbApi.saveSnapshot(snapshot);
    setWorkspace((prev) => ({
      ...prev,
      snapshots: [snapshot, ...prev.snapshots]
    }));
    setActiveView('cognition');
    markMutated();
    showToast(`已生成 v${nextVersion} 认知图谱与高频词云`);
  };

  const handleTurnIntoAction = async (cluster: CognitionCluster) => {
    if (!activeBook) return;
    const existing = bookActions.find((a) => a.cognitionId === cluster.id);
    if (existing) {
      setActiveActionId(existing.id);
      setActiveView('action');
      return;
    }

    const now = new Date().toISOString();
    const newAction: ActionCard = {
      id: generateId('act'),
      bookId: activeBook.id,
      cognitionId: cluster.id,
      cognitionTitle: cluster.title,
      userScenario: '',
      userPlan: '',
      steps: [],
      feedbacks: [],
      status: 'planning',
      createdAt: now,
      updatedAt: now
    };

    await dbApi.saveAction(newAction);

    let updatedSnapshots = workspace.snapshots;
    if (latestSnapshot && cluster.stage === 'unacted') {
      const updatedSnap: CognitionSnapshot = {
        ...latestSnapshot,
        clusters: latestSnapshot.clusters.map((c) =>
          c.id === cluster.id ? { ...c, stage: 'practicing' } : c
        )
      };
      await dbApi.saveSnapshot(updatedSnap);
      updatedSnapshots = workspace.snapshots.map((s) =>
        s.id === updatedSnap.id ? updatedSnap : s
      );
    }

    setWorkspace((prev) => ({
      ...prev,
      snapshots: updatedSnapshots,
      actions: [newAction, ...prev.actions]
    }));
    setActiveActionId(newAction.id);
    setActiveView('action');
    markMutated();
    showToast('已创建知行行动卡，先写下你自己的方案吧');
  };

  const handleSaveAction = async (action: ActionCard) => {
    await dbApi.saveAction(action);
    setWorkspace((prev) => ({
      ...prev,
      actions: prev.actions.map((a) => (a.id === action.id ? action : a))
    }));
    markMutated();
  };

  const handleDeleteAction = async (id: string) => {
    recordDeletions([id]);
    await dbApi.deleteAction(id);
    setWorkspace((prev) => ({
      ...prev,
      actions: prev.actions.filter((a) => a.id !== id)
    }));
    setActiveActionId(null);
    markMutated();
    showToast('已删除行动卡');
  };

  const handleOpenCritiqueAi = (action: ActionCard) => {
    if (!activeBook) return;
    const cluster = latestSnapshot?.clusters.find((c) => c.id === action.cognitionId) || {
      title: action.cognitionTitle,
      insight: '',
      weight: 40
    };
    const prompt = buildCritiqueActionPrompt(
      activeBook,
      cluster,
      action.userScenario,
      action.userPlan,
      action.steps.map((s) => s.text)
    );
    setAiModal({ type: 'critique', prompt, action });
  };

  const handleApplyCritiqueResult = (action: ActionCard, rawText: string) => {
    const critique = parseCritiqueResponse(rawText);
    const updated: ActionCard = {
      ...action,
      aiCritique: critique,
      updatedAt: new Date().toISOString()
    };
    void handleSaveAction(updated);
    showToast('AI 补盲建议已写入行动卡');
  };

  const handleRecordFeedback = async (
    action: ActionCard,
    content: string,
    metrics: string,
    revisedCognition: string
  ) => {
    const now = new Date().toISOString();
    const updatedAction: ActionCard = {
      ...action,
      status: 'verified',
      feedbacks: [
        {
          id: generateId('fb'),
          content,
          metrics: metrics || undefined,
          revisedCognition: revisedCognition || undefined,
          createdAt: now
        },
        ...action.feedbacks
      ],
      updatedAt: now
    };
    await dbApi.saveAction(updatedAction);

    let nextSnapshots = workspace.snapshots;
    if (latestSnapshot) {
      const targetExists = latestSnapshot.clusters.some((c) => c.id === action.cognitionId);
      if (targetExists) {
        const upgradedSnap: CognitionSnapshot = {
          ...latestSnapshot,
          clusters: latestSnapshot.clusters.map((c) =>
            c.id === action.cognitionId
              ? {
                  ...c,
                  stage: 'verified',
                  evolutionLevel: c.evolutionLevel + 1,
                  title: revisedCognition || c.title
                }
              : c
          )
        };
        await dbApi.saveSnapshot(upgradedSnap);
        nextSnapshots = workspace.snapshots.map((s) =>
          s.id === upgradedSnap.id ? upgradedSnap : s
        );
      }
    }

    setWorkspace((prev) => ({
      ...prev,
      actions: prev.actions.map((a) => (a.id === updatedAction.id ? updatedAction : a)),
      snapshots: nextSnapshots
    }));
    markMutated();
    showToast('已记录实践反馈，原认知已升级为「实践已验证」');
  };

  // ---------------- Backup & Export ----------------
  const downloadFile = (filename: string, content: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJson = () => {
    const bundle = {
      ...createBackupBundle(workspace),
      deletedIds: loadTombstones()
    };
    const date = new Date().toISOString().slice(0, 10);
    downloadFile(
      `zhixing-reading-backup-${date}.json`,
      JSON.stringify(bundle, null, 2),
      'application/json'
    );
    showToast('已导出整库 JSON 备份文件');
  };

  const handleImportJson = async (file: File) => {
    try {
      const text = await file.text();
      const bundle = validateBackupBundle(JSON.parse(text));
      const nextState: WorkspaceState = {
        books: bundle.books,
        notes: bundle.notes,
        snapshots: bundle.snapshots,
        actions: bundle.actions
      };
      await replaceAllData(nextState);
      if (bundle.deletedIds) saveTombstones(bundle.deletedIds);
      setWorkspace(nextState);
      const firstId = nextState.books[0]?.id || null;
      setActiveBookId(firstId);
      updatePrefs({ ...prefs, activeBookId: firstId || undefined });
      markMutated();
      showToast(`成功恢复 ${bundle.books.length} 本书、${bundle.notes.length} 条笔记`);
      setShowSettings(false);
    } catch (e) {
      showToast(`导入失败：${(e as Error).message}`);
    }
  };

  const handleExportMarkdown = () => {
    if (!activeBook) return;
    const md = exportBookToMarkdown(activeBook, bookNotes, latestSnapshot, bookActions);
    downloadFile(`${activeBook.title}-知行复盘.md`, md, 'text/markdown;charset=utf-8');
    showToast(`已导出《${activeBook.title}》Markdown 复盘`);
  };

  const handleResetDemo = async () => {
    saveTombstones({});
    const ws = await dbApi.resetToDemo();
    setWorkspace(ws);
    const firstId = ws.books[0]?.id || null;
    setActiveBookId(firstId);
    updatePrefs({ ...prefs, activeBookId: firstId || undefined });
    showToast('已恢复《作品与反馈》示范数据');
  };

  const handleClearAll = async () => {
    const allIds = [
      ...workspace.books.map((b) => b.id),
      ...workspace.notes.map((n) => n.id),
      ...workspace.snapshots.map((s) => s.id),
      ...workspace.actions.map((a) => a.id)
    ];
    recordDeletions(allIds);
    const ws = await dbApi.clearAll();
    setWorkspace(ws);
    setActiveBookId(null);
    updatePrefs({ ...prefs, activeBookId: undefined });
    markMutated();
    showToast('已清空本地全部数据');
  };

  // ---------------- Share Cards ----------------
  const handleShareNote = (note: ReadingNote) => {
    if (!activeBook) return;
    setSharePayload({
      bookTitle: activeBook.title,
      badgeText: note.chapter || '书摘切片',
      quote: note.excerpt || note.reflection.slice(0, 60),
      insight: note.excerpt ? note.reflection : '记录于知行书房，等待进一步聚类与实践验证。'
    });
  };

  const handleShareCluster = (cluster: CognitionCluster) => {
    if (!activeBook) return;
    const linkedNote = bookNotes.find((n) => cluster.sourceNoteIds.includes(n.id));
    const linkedAction = bookActions.find((a) => a.cognitionId === cluster.id);
    setSharePayload({
      bookTitle: activeBook.title,
      badgeText: `权重 ${cluster.weight}%`,
      quote: linkedNote?.excerpt || cluster.title,
      insight: `核心认知：${cluster.title}。${cluster.insight}`,
      actionSummary: linkedAction?.userPlan || undefined
    });
  };

  return (
    <div className="app-shell" data-style={prefs.themeStyle} data-mode={prefs.themeMode}>
      <div className="ambient-backdrop" />

      <div className="app-container">
        <TopBar
          books={workspace.books}
          activeBook={activeBook}
          noteCountByBook={noteCountByBook}
          activeView={activeView}
          themeMode={prefs.themeMode}
          syncConfigured={Boolean(prefs.sync.token.trim())}
          syncStatus={syncStatus}
          lastSyncedAt={prefs.sync.lastSyncedAt}
          onSyncNow={() => void runSync(undefined, false)}
          onSelectBook={handleSelectBook}
          onOpenNewBook={() => setShowBookModal(true)}
          onDeleteBook={handleDeleteBook}
          onChangeView={setActiveView}
          onToggleMode={() =>
            updatePrefs({
              ...prefs,
              themeMode: prefs.themeMode === 'light' ? 'dark' : 'light'
            })
          }
          onOpenSettings={() => setShowSettings(true)}
        />

        {!loaded ? (
          <div style={{ padding: '64px 0', textAlign: 'center', color: 'var(--ink-muted)' }}>
            正在载入本地书房数据…
          </div>
        ) : !activeBook ? (
          <section className="view-stage narrow-column">
            <div className="surface-card stack-md" style={{ padding: '52px 28px', textAlign: 'center' }}>
              <h1 style={{ margin: 0, fontSize: 22, fontWeight: 600 }}>欢迎来到知行书房</h1>
              <p style={{ margin: 0, fontSize: 14, color: 'var(--ink-secondary)', lineHeight: 1.7 }}>
                不止记录读过什么，更帮你把零散感悟聚合成高权重认知，再落到真实行动与反馈闭环。
              </p>
              <div className="row-wrap" style={{ justifyContent: 'center' }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setShowBookModal(true)}
                >
                  <BookPlus size={16} />
                  新建第一本书
                </button>
                <button type="button" className="btn btn-soft" onClick={handleResetDemo}>
                  载入《作品与反馈》示范书
                </button>
              </div>
            </div>
          </section>
        ) : (
          <main>
            {activeView === 'notes' && (
              <NotesView
                book={activeBook}
                notes={bookNotes}
                hasSnapshot={Boolean(latestSnapshot)}
                onSaveNote={handleSaveNote}
                onDeleteNote={handleDeleteNote}
                onGoCognition={() => setActiveView('cognition')}
                onTriggerAiExtract={handleOpenExtractAi}
                onShareNote={handleShareNote}
                onToast={showToast}
              />
            )}

            {activeView === 'cognition' && (
              <CognitionView
                book={activeBook}
                notes={bookNotes}
                snapshot={latestSnapshot}
                onTriggerAiExtract={handleOpenExtractAi}
                onTurnIntoAction={handleTurnIntoAction}
                onOpenShareCard={handleShareCluster}
                onGoNotes={() => setActiveView('notes')}
              />
            )}

            {activeView === 'action' && (
              <ActionView
                book={activeBook}
                snapshot={latestSnapshot}
                actions={bookActions}
                activeActionId={activeActionId}
                onSelectAction={setActiveActionId}
                onSaveAction={handleSaveAction}
                onDeleteAction={handleDeleteAction}
                onCreateForCluster={handleTurnIntoAction}
                onTriggerAiCritique={handleOpenCritiqueAi}
                onRecordFeedback={handleRecordFeedback}
                onGoCognition={() => setActiveView('cognition')}
                onToast={showToast}
              />
            )}
          </main>
        )}
      </div>

      {/* Modals */}
      {showBookModal && (
        <BookModal onClose={() => setShowBookModal(false)} onCreate={handleCreateBook} />
      )}

      {showSettings && (
        <SettingsModal
          prefs={prefs}
          activeBookTitle={activeBook?.title}
          syncStatus={syncStatus}
          syncError={syncError}
          onUpdatePrefs={(next) => {
            updatePrefs(next);
            showToast('设置已保存');
          }}
          onTriggerSync={(overrideSync) => runSync(overrideSync, false)}
          onExportJson={handleExportJson}
          onImportJson={handleImportJson}
          onExportMarkdown={handleExportMarkdown}
          onResetDemo={handleResetDemo}
          onClearAll={handleClearAll}
          onClose={() => setShowSettings(false)}
        />
      )}

      {aiModal && (
        <AiBridgeModal
          title={aiModal.type === 'extract' ? 'AI 认知提炼与高频词云' : 'AI 补盲 · 行动方案校准'}
          subtitle={
            aiModal.type === 'extract'
              ? `基于《${activeBook?.title}》的 ${bookNotes.length} 条笔记提炼高权重认知`
              : '针对你独立写下的行动方案，挑出盲区并给出更快的最小验证切口'
          }
          prompt={aiModal.prompt}
          aiSettings={prefs.ai}
          onApplyRawResponse={(raw) => {
            if (aiModal.type === 'extract') {
              handleApplyExtractResult(raw);
            } else {
              handleApplyCritiqueResult(aiModal.action, raw);
            }
          }}
          onOpenSettings={() => setShowSettings(true)}
          onClose={() => setAiModal(null)}
        />
      )}

      {sharePayload && (
        <ShareCardModal
          payload={sharePayload}
          themeStyle={prefs.themeStyle}
          themeMode={prefs.themeMode}
          onClose={() => setSharePayload(null)}
          onToast={showToast}
        />
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
};
