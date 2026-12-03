import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  ChevronDown,
  Cloud,
  CloudOff,
  Moon,
  Plus,
  RefreshCw,
  Settings,
  Sun,
  Trash2
} from 'lucide-react';
import type { Book, SyncStatus, ThemeMode, ViewTab } from '../types/schema';

interface TopBarProps {
  books: Book[];
  activeBook?: Book;
  noteCountByBook: Record<string, number>;
  activeView: ViewTab;
  themeMode: ThemeMode;
  syncConfigured: boolean;
  syncStatus: SyncStatus;
  lastSyncedAt?: string;
  onSyncNow: () => void;
  onSelectBook: (bookId: string) => void;
  onOpenNewBook: () => void;
  onDeleteBook: (bookId: string) => void;
  onChangeView: (view: ViewTab) => void;
  onToggleMode: () => void;
  onOpenSettings: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  books,
  activeBook,
  noteCountByBook,
  activeView,
  themeMode,
  syncConfigured,
  syncStatus,
  lastSyncedAt,
  onSyncNow,
  onSelectBook,
  onOpenNewBook,
  onDeleteBook,
  onChangeView,
  onToggleMode,
  onOpenSettings
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const syncTitle = !syncConfigured
    ? '点击配置 GitHub 私有 Gist 多端同步'
    : syncStatus === 'syncing'
      ? '正在与私有 Gist 双向同步…'
      : syncStatus === 'error'
        ? '同步失败，点击重试或在设置中检查 Token'
        : lastSyncedAt
          ? `已同步（${new Date(lastSyncedAt).toLocaleTimeString('zh-CN')}），点击立即同步`
          : '点击立即双向同步';

  return (
    <div className="topbar-wrap">
      <header className="topbar">
        {/* Left: Brand & Book Switcher */}
        <div className="topbar-left" ref={menuRef}>
          <div className="brand-mark" title="知行书房">
            知
          </div>
          <button
            type="button"
            className="book-switcher-btn"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
          >
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <span className="book-switcher-title">
                  {activeBook ? `《${activeBook.title}》` : '新建你的第一本书'}
                </span>
                <ChevronDown size={15} style={{ color: 'var(--ink-muted)', flexShrink: 0 }} />
              </div>
              <div className="book-switcher-meta">
                {activeBook
                  ? `${activeBook.author ? `${activeBook.author} · ` : ''}${
                      noteCountByBook[activeBook.id] || 0
                    } 条笔记`
                  : '按书建档 · 知行合一'}
              </div>
            </div>
          </button>

          {menuOpen && (
            <div className="dropdown-panel" role="menu">
              <div className="dropdown-label">我的书架（{books.length}）</div>
              {books.length === 0 ? (
                <div style={{ padding: '10px', fontSize: 13, color: 'var(--ink-muted)' }}>
                  书架还没有书，点击下方添加一本吧
                </div>
              ) : (
                books.map((book) => {
                  const isActive = book.id === activeBook?.id;
                  return (
                    <div
                      key={book.id}
                      style={{ display: 'flex', alignItems: 'center', gap: 4 }}
                    >
                      <button
                        type="button"
                        className={`dropdown-item ${isActive ? 'active' : ''}`}
                        onClick={() => {
                          onSelectBook(book.id);
                          setMenuOpen(false);
                        }}
                      >
                        <span
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            minWidth: 0,
                            overflow: 'hidden'
                          }}
                        >
                          <BookOpen size={14} style={{ flexShrink: 0 }} />
                          <span
                            style={{
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap'
                            }}
                          >
                            《{book.title}》
                          </span>
                        </span>
                        <span className="mono" style={{ fontSize: 12, opacity: 0.72 }}>
                          {noteCountByBook[book.id] || 0} 条
                        </span>
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        title={`删除《${book.title}》`}
                        style={{ width: 28, height: 28, flexShrink: 0 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (
                            window.confirm(
                              `确定删除《${book.title}》及其全部笔记、认知图谱和行动卡吗？`
                            )
                          ) {
                            onDeleteBook(book.id);
                            setMenuOpen(false);
                          }
                        }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  );
                })
              )}
              <div className="dropdown-divider" />
              <button
                type="button"
                className="dropdown-item"
                style={{ color: 'var(--accent)', fontWeight: 500 }}
                onClick={() => {
                  setMenuOpen(false);
                  onOpenNewBook();
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Plus size={15} />
                  添加新书
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Center: 3-Stage Single-Screen Segmented Control */}
        <nav className="segmented-nav" aria-label="核心视图切换">
          <button
            type="button"
            className={`segmented-btn ${activeView === 'notes' ? 'active' : ''}`}
            onClick={() => onChangeView('notes')}
          >
            <span>记</span>
            <span className="tab-sub">摘录感悟</span>
          </button>
          <button
            type="button"
            className={`segmented-btn ${activeView === 'cognition' ? 'active' : ''}`}
            onClick={() => onChangeView('cognition')}
          >
            <span>聚</span>
            <span className="tab-sub">认知透视</span>
          </button>
          <button
            type="button"
            className={`segmented-btn ${activeView === 'action' ? 'active' : ''}`}
            onClick={() => onChangeView('action')}
          >
            <span>行</span>
            <span className="tab-sub">知行行动</span>
          </button>
        </nav>

        {/* Right: Sync + Mode + Settings */}
        <div className="topbar-actions">
          <button
            type="button"
            className="icon-btn"
            onClick={syncConfigured ? onSyncNow : onOpenSettings}
            title={syncTitle}
            aria-label="多端云同步"
            style={{
              position: 'relative',
              color:
                syncStatus === 'error'
                  ? 'var(--danger)'
                  : syncStatus === 'synced'
                    ? 'var(--success)'
                    : undefined
            }}
          >
            {syncStatus === 'syncing' ? (
              <RefreshCw size={16} className="spin" />
            ) : syncStatus === 'error' ? (
              <AlertCircle size={17} />
            ) : syncConfigured ? (
              <Cloud size={17} />
            ) : (
              <CloudOff size={16} style={{ opacity: 0.6 }} />
            )}
          </button>

          <button
            type="button"
            className="icon-btn"
            onClick={onToggleMode}
            title={themeMode === 'light' ? '切换到深色模式' : '切换到浅色模式'}
            aria-label="切换明暗模式"
          >
            {themeMode === 'light' ? <Moon size={17} /> : <Sun size={17} />}
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={onOpenSettings}
            title="云同步、AI 引擎、主题皮肤与本地备份"
            aria-label="打开设置"
          >
            <Settings size={17} />
          </button>
        </div>
      </header>
    </div>
  );
};
