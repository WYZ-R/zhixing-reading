import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  ImagePlus,
  Pencil,
  Share2,
  Sparkles,
  Trash2,
  X
} from 'lucide-react';
import type { Book, NoteImage, ReadingNote } from '../types/schema';
import { compressImageFile, generateId } from '../storage/db';

interface NotesViewProps {
  book: Book;
  notes: ReadingNote[];
  hasSnapshot: boolean;
  onSaveNote: (note: ReadingNote) => void;
  onDeleteNote: (noteId: string) => void;
  onGoCognition: () => void;
  onTriggerAiExtract: () => void;
  onShareNote: (note: ReadingNote) => void;
  onToast: (msg: string) => void;
}

/** Lightweight safe Markdown renderer for reflections (**bold**, `code`, bullet lines). */
function renderInlineMarkdown(text: string): React.ReactNode {
  const lines = text.split('\n');
  return lines.map((line, lineIdx) => {
    const tokens = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
    const rendered = tokens.map((tok, i) => {
      if (tok.startsWith('**') && tok.endsWith('**') && tok.length > 4) {
        return <strong key={i}>{tok.slice(2, -2)}</strong>;
      }
      if (tok.startsWith('`') && tok.endsWith('`') && tok.length > 2) {
        return <code key={i}>{tok.slice(1, -1)}</code>;
      }
      return <React.Fragment key={i}>{tok}</React.Fragment>;
    });
    return (
      <React.Fragment key={lineIdx}>
        {rendered}
        {lineIdx < lines.length - 1 && <br />}
      </React.Fragment>
    );
  });
}

function formatTime(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const diffMin = Math.floor((now.getTime() - d.getTime()) / 60000);
  if (diffMin < 1) return '刚刚';
  if (diffMin < 60) return `${diffMin} 分钟前`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} 小时前`;
  return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(
    d.getMinutes()
  ).padStart(2, '0')}`;
}

export const NotesView: React.FC<NotesViewProps> = ({
  book,
  notes,
  hasSnapshot,
  onSaveNote,
  onDeleteNote,
  onGoCognition,
  onTriggerAiExtract,
  onShareNote,
  onToast
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [chapter, setChapter] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [reflection, setReflection] = useState('');
  const [tagsRaw, setTagsRaw] = useState('');
  const [images, setImages] = useState<NoteImage[]>([]);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const resetForm = () => {
    setEditingId(null);
    setChapter('');
    setExcerpt('');
    setReflection('');
    setTagsRaw('');
    setImages([]);
  };

  const handleSave = () => {
    if (!excerpt.trim() && !reflection.trim() && images.length === 0) {
      onToast('请至少填写一段原文摘录、感悟，或上传一张书页图片');
      return;
    }
    const tags = tagsRaw
      .split(/[,，\s#]+/)
      .map((t) => t.trim())
      .filter(Boolean);
    const now = new Date().toISOString();
    const existing = editingId ? notes.find((n) => n.id === editingId) : undefined;

    const note: ReadingNote = {
      id: existing ? existing.id : generateId('note'),
      bookId: book.id,
      chapter: chapter.trim() || undefined,
      excerpt: excerpt.trim(),
      reflection: reflection.trim(),
      tags,
      images: images.length > 0 ? images : undefined,
      createdAt: existing ? existing.createdAt : now,
      updatedAt: now
    };
    onSaveNote(note);
    onToast(existing ? '已更新这条笔记' : '已记录到本书笔记流');
    resetForm();
  };

  const handleEditStart = (note: ReadingNote) => {
    setEditingId(note.id);
    setChapter(note.chapter || '');
    setExcerpt(note.excerpt);
    setReflection(note.reflection);
    setTagsRaw(note.tags.join(' '));
    setImages(note.images || []);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    try {
      const added: NoteImage[] = [];
      for (const file of Array.from(files).slice(0, 3)) {
        const dataUrl = await compressImageFile(file);
        added.push({ id: generateId('img'), dataUrl });
      }
      setImages((prev) => [...prev, ...added].slice(0, 4));
      onToast(`已添加 ${added.length} 张书页插图`);
    } catch {
      onToast('图片处理失败，请重试');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      handleSave();
    }
  };

  return (
    <section className="view-stage narrow-column stack-lg">
      {/* Low-Friction Composer */}
      <div className="surface-card composer-card stack-sm" onKeyDown={handleKeyDown}>
        <div className="row-between">
          <span style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--ink-muted)' }}>
            {editingId ? '正在编辑笔记' : `记录《${book.title}》的一则触动`}
          </span>
          <div className="row-wrap">
            {editingId && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={resetForm}>
                取消编辑
              </button>
            )}
            <span className="mono" style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
              ⌘/Ctrl + Enter 保存
            </span>
          </div>
        </div>

        <input
          className="text-input"
          style={{ padding: '8px 12px', fontSize: 13 }}
          placeholder="章节或页码（选填，如：第 4 章 · P142）"
          value={chapter}
          onChange={(e) => setChapter(e.target.value)}
        />

        <div className="quote-box-input">
          <textarea
            rows={2}
            placeholder="原文摘录 / 书页金句（支持直接粘贴）…"
            value={excerpt}
            onChange={(e) => setExcerpt(e.target.value)}
          />
        </div>

        <textarea
          className="reflection-input"
          rows={3}
          placeholder="写下此刻的真实感悟，或它撞击了你哪一个旧观念（支持 **加粗** 与 `行内代码`）…"
          value={reflection}
          onChange={(e) => setReflection(e.target.value)}
        />

        {images.length > 0 && (
          <div className="note-images-grid">
            {images.map((img) => (
              <div key={img.id} className="note-thumb" onClick={() => setLightboxUrl(img.dataUrl)}>
                <img src={img.dataUrl} alt="书页实拍" />
                <button
                  type="button"
                  className="note-thumb-remove"
                  onClick={(ev) => {
                    ev.stopPropagation();
                    setImages((prev) => prev.filter((item) => item.id !== img.id));
                  }}
                >
                  <X size={12} />
                </button>
              </div>
            ))}
          </div>
        )}

        <div
          className="row-between"
          style={{ paddingTop: 10, borderTop: '1px solid var(--border-hairline)' }}
        >
          <div className="row-wrap" style={{ flex: 1, minWidth: 180 }}>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              hidden
              onChange={handleImageUpload}
            />
            <button
              type="button"
              className="btn btn-soft btn-sm"
              onClick={() => fileInputRef.current?.click()}
            >
              <ImagePlus size={14} />
              书页插图
            </button>
            <input
              className="text-input"
              style={{ width: 'auto', flex: 1, minWidth: 130, padding: '6px 10px', fontSize: 12.5 }}
              placeholder="标签（空格分隔，如 作品思维 反馈）"
              value={tagsRaw}
              onChange={(e) => setTagsRaw(e.target.value)}
            />
          </div>

          <button type="button" className="btn btn-primary" onClick={handleSave}>
            {editingId ? '保存修改' : '记录感悟'}
          </button>
        </div>
      </div>

      {/* Bridge Strip to Cognition View */}
      <div className="row-between" style={{ padding: '0 4px' }}>
        <span style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
          共 {notes.length} 条摘录感悟 · 按时间沉淀
        </span>
        <div className="row-wrap">
          {notes.length > 0 && (
            <button
              type="button"
              className="btn btn-accent-soft btn-sm"
              onClick={onTriggerAiExtract}
            >
              <Sparkles size={14} />
              AI 提炼认知图谱
            </button>
          )}
          {hasSnapshot && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={onGoCognition}>
              查看当前认知
              <ArrowRight size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Chronological Notes Stream */}
      {notes.length === 0 ? (
        <div
          className="surface-card"
          style={{ padding: '44px 24px', textAlign: 'center', color: 'var(--ink-muted)' }}
        >
          <p style={{ margin: 0, fontSize: 15, color: 'var(--ink-secondary)' }}>
            《{book.title}》还没有记录笔记
          </p>
          <p style={{ margin: '8px 0 0', fontSize: 13 }}>
            在上方随手记下第一句触动你的原文和感悟，攒够 2～3 条就能用 AI 提炼出核心认知权重图。
          </p>
        </div>
      ) : (
        <div className="stack-md">
          {notes.map((note) => (
            <article key={note.id} className="surface-card interactive note-card stack-sm">
              <div className="row-between">
                <span style={{ fontSize: 12.5, color: 'var(--ink-muted)', fontWeight: 500 }}>
                  {note.chapter || '阅读随感'}
                </span>
                <span className="mono" style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                  {formatTime(note.createdAt)}
                </span>
              </div>

              {note.excerpt && <blockquote className="note-quote">“{note.excerpt}”</blockquote>}

              {note.reflection && (
                <div className="note-reflection">{renderInlineMarkdown(note.reflection)}</div>
              )}

              {note.images && note.images.length > 0 && (
                <div className="note-images-grid">
                  {note.images.map((img) => (
                    <div
                      key={img.id}
                      className="note-thumb"
                      onClick={() => setLightboxUrl(img.dataUrl)}
                    >
                      <img src={img.dataUrl} alt="书页划线" />
                    </div>
                  ))}
                </div>
              )}

              <div className="row-between" style={{ paddingTop: 6 }}>
                <div className="row-wrap">
                  {note.tags.map((tag) => (
                    <span key={tag} className="badge badge-neutral">
                      # {tag}
                    </span>
                  ))}
                </div>
                <div className="row-wrap">
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => onShareNote(note)}
                  >
                    <Share2 size={13} />
                    金句卡
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => handleEditStart(note)}
                  >
                    <Pencil size={13} />
                    编辑
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => {
                      if (window.confirm('确定删除这条阅读笔记吗？')) {
                        onDeleteNote(note.id);
                      }
                    }}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Image Lightbox */}
      {lightboxUrl && (
        <div className="modal-backdrop" onClick={() => setLightboxUrl(null)}>
          <div style={{ maxWidth: '90vw', maxHeight: '90vh', position: 'relative' }}>
            <img
              src={lightboxUrl}
              alt="书页大图"
              style={{
                maxWidth: '90vw',
                maxHeight: '86vh',
                borderRadius: 16,
                display: 'block',
                boxShadow: 'var(--shadow-float)'
              }}
            />
          </div>
        </div>
      )}
    </section>
  );
};
