import React, { useState } from 'react';
import { X } from 'lucide-react';
import type { Book } from '../types/schema';
import { generateId } from '../storage/db';

interface BookModalProps {
  onClose: () => void;
  onCreate: (book: Book) => void;
}

export const BookModal: React.FC<BookModalProps> = ({ onClose, onCreate }) => {
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim().replace(/^《|》$/g, '');
    if (!cleanTitle) return;
    const now = new Date().toISOString();
    onCreate({
      id: generateId('book'),
      title: cleanTitle,
      author: author.trim(),
      status: 'reading',
      createdAt: now,
      updatedAt: now
    });
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" style={{ maxWidth: 440 }} onClick={(e) => e.stopPropagation()}>
        <div className="row-between" style={{ marginBottom: 18 }}>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>新建书籍档案</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="关闭">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="stack-md">
          <div>
            <label className="field-label" htmlFor="book-title-input">
              书名（必填）
            </label>
            <input
              id="book-title-input"
              className="text-input"
              autoFocus
              placeholder="例如：传习录、纳瓦尔宝典、认知觉醒"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div>
            <label className="field-label" htmlFor="book-author-input">
              作者（选填）
            </label>
            <input
              id="book-author-input"
              className="text-input"
              placeholder="例如：王阳明"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
            />
          </div>

          <div className="row-between" style={{ justifyContent: 'flex-end', marginTop: 6 }}>
            <button type="button" className="btn btn-soft" onClick={onClose}>
              取消
            </button>
            <button type="submit" className="btn btn-primary" disabled={!title.trim()}>
              开始记笔记
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
