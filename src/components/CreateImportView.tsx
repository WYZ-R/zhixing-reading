import React, { useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Layers,
  PenLine,
  Plus,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import { CardCategory, CardLoopCard } from '../types/card';
import { FEYNMAN_AI_PROMPT } from '../data/aiPrompt';
import { createDefaultReview } from '../lib/review';
import {
  ParsedCardPreview,
  generateId,
  parseImportPayload,
} from '../lib/importer';
import { CategoryBadge, CategorySelector } from './CategoryBadge';

interface CreateImportViewProps {
  onCreateCard: (card: CardLoopCard) => void;
  onImportCards: (cards: CardLoopCard[]) => { addedCount: number; skippedCount: number };
  onStartSelfTest: (card: CardLoopCard) => void;
  onGoBox: () => void;
}

type CreateSubTab = 'manual' | 'ai';

export const CreateImportView: React.FC<CreateImportViewProps> = ({
  onCreateCard,
  onImportCards,
  onStartSelfTest,
  onGoBox,
}) => {
  const [subTab, setSubTab] = useState<CreateSubTab>('manual');

  // --- Manual Create State ---
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<CardCategory>('see');
  const [plainExplanation, setPlainExplanation] = useState('');
  const [showOptional, setShowOptional] = useState(false);
  const [showQuoteInput, setShowQuoteInput] = useState(false);

  const [sourceBook, setSourceBook] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [exampleInputs, setExampleInputs] = useState<string[]>(['']);
  const [boundaries, setBoundaries] = useState('');
  const [microActionTask, setMicroActionTask] = useState('');
  const [originalQuote, setOriginalQuote] = useState('');
  const [manualError, setManualError] = useState('');
  const [justCreatedCard, setJustCreatedCard] = useState<CardLoopCard | null>(null);

  // --- External AI Import State ---
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [showPromptText, setShowPromptText] = useState(false);
  const [rawJson, setRawJson] = useState('');
  const [parseErrors, setParseErrors] = useState<string[]>([]);
  const [previews, setPreviews] = useState<ParsedCardPreview[]>([]);
  const [importSuccessMsg, setImportSuccessMsg] = useState('');

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanPlain = plainExplanation.trim();

    if (!cleanTitle) {
      setManualError('请先填写「概念名称」。');
      return;
    }
    if (!cleanPlain) {
      setManualError('请用自己的大白话写下核心意思。');
      return;
    }

    const nowIso = new Date().toISOString();
    const tags = Array.from(
      new Set(
        tagsText
          .split(/[,，、\s]+/)
          .map((t) => t.trim().replace(/^#/, ''))
          .filter(Boolean)
      )
    );

    const examples = exampleInputs
      .map((s) => s.trim())
      .filter(Boolean)
      .map((content) => ({
        id: generateId('ex'),
        content,
        createdAt: nowIso,
      }));

    const newCard: CardLoopCard = {
      id: generateId('card'),
      title: cleanTitle,
      category,
      plainExplanation: cleanPlain,
      sourceBook: sourceBook.trim().replace(/^《+|》+$/g, '').trim(),
      tags,
      examples,
      boundaries: boundaries.trim(),
      originalQuote: originalQuote.trim(),
      microAction: {
        task: microActionTask.trim(),
        done: false,
        feedback: '',
        doneAt: null,
      },
      review: createDefaultReview(),
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    onCreateCard(newCard);
    setJustCreatedCard(newCard);

    // Reset form smoothly for quick consecutive capture
    setTitle('');
    setPlainExplanation('');
    setSourceBook('');
    setTagsText('');
    setExampleInputs(['']);
    setBoundaries('');
    setMicroActionTask('');
    setOriginalQuote('');
    setManualError('');
    setShowOptional(false);
    setShowQuoteInput(false);
  };

  const handleCopyPrompt = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(FEYNMAN_AI_PROMPT);
      } else {
        const el = document.createElement('textarea');
        el.value = FEYNMAN_AI_PROMPT;
        el.style.position = 'fixed';
        el.style.opacity = '0';
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
      }
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2400);
    } catch {
      setShowPromptText(true);
    }
  };

  const handleParseAiJson = () => {
    setImportSuccessMsg('');
    const result = parseImportPayload(rawJson);
    setParseErrors(result.errors);
    setPreviews(result.items);
  };

  const handleUpdatePreviewCategory = (index: number, nextCategory: CardCategory) => {
    setPreviews((prev) =>
      prev.map((item, idx) =>
        idx === index
          ? {
              ...item,
              categoryNeedsFix: false,
              warnings: [],
              card: { ...item.card, category: nextCategory },
            }
          : item
      )
    );
  };

  const handleRemovePreview = (index: number) => {
    setPreviews((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleConfirmImport = () => {
    if (previews.length === 0) return;
    const { addedCount, skippedCount } = onImportCards(previews.map((p) => p.card));
    setPreviews([]);
    setRawJson('');
    setParseErrors([]);
    if (skippedCount > 0) {
      setImportSuccessMsg(`已导入 ${addedCount} 张新卡片（自动跳过 ${skippedCount} 张重复卡片）。`);
    } else {
      setImportSuccessMsg(`已成功导入 ${addedCount} 张卡片，明日开始首次提取复习。`);
    }
  };

  return (
    <div className="space-y-5 pb-8 animate-paper-in">
      {/* Segmented Switcher */}
      <div
        className="grid grid-cols-2 p-1 rounded-2xl bg-line/60 border border-line"
        role="tablist"
        aria-label="创建方式"
      >
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'manual'}
          onClick={() => setSubTab('manual')}
          className={`min-h-[44px] rounded-xl text-xs font-medium transition-all flex items-center justify-center gap-1.5 ${
            subTab === 'manual'
              ? 'bg-card text-ink shadow-card'
              : 'text-ink-secondary hover:text-ink'
          }`}
        >
          <PenLine className="w-3.5 h-3.5" strokeWidth={1.85} />
          <span>手工渐进建卡</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'ai'}
          onClick={() => setSubTab('ai')}
          className={`min-h-[44px] rounded-xl text-xs font-medium transition-all flex items-center justify-center gap-1.5 ${
            subTab === 'ai'
              ? 'bg-card text-ink shadow-card'
              : 'text-ink-secondary hover:text-ink'
          }`}
        >
          <Wand2 className="w-3.5 h-3.5" strokeWidth={1.85} />
          <span>外挂 AI 快捷导入</span>
        </button>
      </div>

      {/* SUB-TAB 1: MANUAL PROGRESSIVE FORM */}
      {subTab === 'manual' && (
        <div className="space-y-4">
          {/* Post-create immediate self-test prompt */}
          {justCreatedCard && (
            <div className="index-card p-4 bg-act-bg/50 border-act-border animate-paper-in">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-act-text flex items-center gap-1.5">
                    <Check className="w-4 h-4 shrink-0" />
                    <span className="truncate">已存入「{justCreatedCard.title}」</span>
                  </p>
                  <p className="text-xs text-ink-secondary mt-1">
                    默认安排在明天首次复习，也可以趁热打铁现在自测一遍。
                  </p>
                </div>
              </div>
              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onStartSelfTest(justCreatedCard)}
                  className="min-h-[44px] px-3.5 rounded-xl bg-ink text-card text-xs font-medium hover:bg-ink/90 inline-flex items-center gap-1.5"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>立刻自测一次</span>
                </button>
                <button
                  type="button"
                  onClick={onGoBox}
                  className="min-h-[44px] px-3.5 rounded-xl bg-card border border-line text-xs text-ink-secondary hover:text-ink"
                >
                  去卡盒查看
                </button>
              </div>
            </div>
          )}

          <form onSubmit={handleManualSubmit} className="index-card p-5 sm:p-6 space-y-5">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="font-serif text-lg font-semibold text-ink">10 秒写一张概念卡</h2>
              <span className="text-[11px] text-ink-muted">仅前两项必填</span>
            </div>

            {manualError && (
              <div className="px-3.5 py-2.5 rounded-xl bg-analyze-bg text-analyze-text border border-analyze-border text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{manualError}</span>
              </div>
            )}

            {/* Required Field 1: Title */}
            <div>
              <label
                htmlFor="card-title-input"
                className="block text-xs font-medium text-ink-secondary mb-1.5"
              >
                概念 / 招数名称 <span className="text-analyze-text">*</span>
              </label>
              <input
                id="card-title-input"
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (manualError) setManualError('');
                }}
                placeholder="例如：金字塔原理 · 结论先行"
                className="w-full min-h-[46px] rounded-xl bg-paper/60 border border-line px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-ink/40 focus:bg-card transition-colors"
              />
            </div>

            {/* Required Choice: Category */}
            <div>
              <span className="block text-xs font-medium text-ink-secondary mb-1.5">
                它在大脑里的用途（3 选 1）
              </span>
              <CategorySelector value={category} onChange={setCategory} />
            </div>

            {/* Required Field 2: Plain Explanation */}
            <div>
              <label
                htmlFor="card-plain-input"
                className="block text-xs font-medium text-ink-secondary mb-1.5"
              >
                我的大白话解释 <span className="text-analyze-text">*</span>
              </label>
              <textarea
                id="card-plain-input"
                rows={3}
                value={plainExplanation}
                onChange={(e) => {
                  setPlainExplanation(e.target.value);
                  if (manualError) setManualError('');
                }}
                placeholder="合上书，像给朋友聊天一样用一句话讲明白它是什么意思..."
                className="w-full rounded-xl bg-paper/60 border border-line px-3.5 py-3 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-ink/40 focus:bg-card transition-colors leading-relaxed"
              />
            </div>

            {/* Collapsible Optional Progressive Fields */}
            <div className="border-t border-line pt-3">
              <button
                type="button"
                onClick={() => setShowOptional((v) => !v)}
                className="w-full min-h-[44px] flex items-center justify-between text-xs font-medium text-ink-secondary hover:text-ink transition-colors"
              >
                <span>继续补充（选填：书名、例子、边界、微动作、金句）</span>
                {showOptional ? (
                  <ChevronUp className="w-4 h-4 text-ink-muted shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-ink-muted shrink-0" />
                )}
              </button>

              {showOptional && (
                <div className="mt-3 space-y-4 animate-paper-in">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-ink-secondary mb-1.5">
                        来源书名 / 视频名
                      </label>
                      <input
                        type="text"
                        value={sourceBook}
                        onChange={(e) => setSourceBook(e.target.value)}
                        placeholder="如：心流"
                        className="w-full min-h-[44px] rounded-xl bg-paper/60 border border-line px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-ink/40 focus:bg-card"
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
                        placeholder="沟通 汇报 抗拖延"
                        className="w-full min-h-[44px] rounded-xl bg-paper/60 border border-line px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-ink/40 focus:bg-card"
                      />
                    </div>
                  </div>

                  {/* Life Examples */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-medium text-ink-secondary">
                        我的生活例子
                      </label>
                      <button
                        type="button"
                        onClick={() => setExampleInputs((prev) => [...prev, ''])}
                        className="text-xs text-see-text hover:underline inline-flex items-center gap-0.5 py-1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>再加一条</span>
                      </button>
                    </div>
                    <div className="space-y-2">
                      {exampleInputs.map((val, idx) => (
                        <div key={idx} className="flex items-start gap-2">
                          <textarea
                            rows={2}
                            value={val}
                            onChange={(e) => {
                              const next = [...exampleInputs];
                              next[idx] = e.target.value;
                              setExampleInputs(next);
                            }}
                            placeholder="写一个你自己真实遇到或打算用的生活/工作例子..."
                            className="flex-1 rounded-xl bg-paper/60 border border-line px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-ink/40 focus:bg-card leading-relaxed"
                          />
                          {exampleInputs.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                setExampleInputs((prev) => prev.filter((_, i) => i !== idx))
                              }
                              aria-label="移除此例"
                              className="w-10 h-10 rounded-xl flex items-center justify-center text-ink-muted hover:text-analyze-text"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      ))}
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
                      placeholder="什么情况下不能用？硬套会出什么问题？"
                      className="w-full rounded-xl bg-paper/60 border border-line px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-ink/40 focus:bg-card leading-relaxed"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-ink-secondary mb-1.5">
                      待实战微动作（未来 3 天内试一次）
                    </label>
                    <textarea
                      rows={2}
                      value={microActionTask}
                      onChange={(e) => setMicroActionTask(e.target.value)}
                      placeholder="具体到明天能动手的最小一步（保存后会出现在「今日」待实战区）"
                      className="w-full rounded-xl bg-paper/60 border border-line px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-ink/40 focus:bg-card leading-relaxed"
                    />
                  </div>

                  {/* Reference Quote sub-collapse */}
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => setShowQuoteInput((v) => !v)}
                      className="text-xs text-ink-muted hover:text-ink-secondary inline-flex items-center gap-1 min-h-[36px]"
                    >
                      <span>{showQuoteInput ? '收起参考原文 / 金句' : '+ 附加参考原文 / 金句（可选）'}</span>
                    </button>
                    {showQuoteInput && (
                      <textarea
                        rows={2}
                        value={originalQuote}
                        onChange={(e) => setOriginalQuote(e.target.value)}
                        placeholder="原书精准金句或定义（翻卡背面默认折叠）"
                        className="mt-1.5 w-full rounded-xl bg-paper/60 border border-line px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-ink/40 focus:bg-card leading-relaxed"
                      />
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-ink text-card text-sm font-medium hover:bg-ink/90 active:scale-[0.99] transition-all shadow-card"
            >
              存入卡盒
            </button>
          </form>
        </div>
      )}

      {/* SUB-TAB 2: EXTERNAL AI QUICK IMPORT */}
      {subTab === 'ai' && (
        <div className="space-y-4">
          {/* Step 1: Copy Hardcoded Feynman Prompt */}
          <section className="index-card p-5 space-y-3.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[11px] uppercase tracking-wider text-ink-muted">
                  STEP 1 · 外挂 AI 费曼对谈
                </span>
                <h2 className="font-serif text-base font-semibold text-ink mt-0.5">
                  一键复制标准 Prompt
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowPromptText((v) => !v)}
                className="min-h-[36px] px-2.5 rounded-lg text-xs text-ink-secondary hover:text-ink hover:bg-paper transition-colors shrink-0"
              >
                {showPromptText ? '收起全文' : '查看全文'}
              </button>
            </div>

            <p className="text-xs text-ink-secondary leading-relaxed">
              复制下方提示词发给任意常用 AI（豆包 / ChatGPT / Gemini / Claude 等），聊透漏洞与生活例子后，回复「生成卡片」即可拿到标准 JSON。
            </p>

            {showPromptText && (
              <pre className="p-3.5 rounded-xl bg-paper border border-line text-[11px] text-ink-secondary whitespace-pre-wrap break-words leading-relaxed max-h-56 overflow-y-auto font-mono">
                {FEYNMAN_AI_PROMPT}
              </pre>
            )}

            <button
              type="button"
              onClick={handleCopyPrompt}
              className={`w-full min-h-[46px] px-4 rounded-xl text-sm font-medium transition-all flex items-center justify-center gap-2 border ${
                copiedPrompt
                  ? 'bg-act-bg text-act-text border-act-border'
                  : 'bg-ink text-card border-ink hover:bg-ink/90 active:scale-[0.99]'
              }`}
            >
              {copiedPrompt ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>已复制 Prompt 到剪贴板</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>一键复制费曼教练 Prompt</span>
                </>
              )}
            </button>
          </section>

          {/* Step 2: Paste AI JSON */}
          <section className="index-card p-5 space-y-3.5">
            <div>
              <span className="text-[11px] uppercase tracking-wider text-ink-muted">
                STEP 2 · 粘贴并校验预览
              </span>
              <h2 className="font-serif text-base font-semibold text-ink mt-0.5">
                粘贴 AI 输出的 JSON
              </h2>
            </div>

            <textarea
              rows={6}
              value={rawJson}
              onChange={(e) => {
                setRawJson(e.target.value);
                if (importSuccessMsg) setImportSuccessMsg('');
              }}
              placeholder={'直接粘贴整段含 ```json ... ``` 的回复即可，支持单张对象、卡片数组 [...] 或完整备份 JSON'}
              className="w-full rounded-xl bg-paper/60 border border-line px-3.5 py-3 text-xs font-mono text-ink placeholder:text-ink-muted placeholder:font-sans focus:outline-none focus:border-ink/40 focus:bg-card leading-relaxed"
            />

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleParseAiJson}
                className="flex-1 min-h-[46px] rounded-xl bg-ink text-card text-sm font-medium hover:bg-ink/90 active:scale-[0.99] transition-all"
              >
                解析并预览卡片
              </button>
              {rawJson && (
                <button
                  type="button"
                  onClick={() => {
                    setRawJson('');
                    setParseErrors([]);
                    setPreviews([]);
                    setImportSuccessMsg('');
                  }}
                  className="min-h-[46px] px-4 rounded-xl border border-line bg-card text-xs text-ink-secondary hover:text-ink"
                >
                  清空
                </button>
              )}
            </div>

            {/* Clear Chinese Error Display (never crashes or pollutes existing data) */}
            {parseErrors.length > 0 && (
              <div
                role="alert"
                className="rounded-xl bg-analyze-bg/70 border border-analyze-border p-3.5 space-y-1.5"
              >
                <div className="text-xs font-semibold text-analyze-text flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>校验发现问题（未改动现有数据）</span>
                </div>
                <ul className="space-y-1 text-xs text-ink leading-relaxed list-disc pl-5">
                  {parseErrors.map((err, i) => (
                    <li key={i} className="break-words">
                      {err}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Import Success Banner */}
            {importSuccessMsg && (
              <div className="rounded-xl bg-act-bg/60 border border-act-border p-4 space-y-2.5 animate-paper-in">
                <p className="text-xs font-medium text-act-text flex items-center gap-1.5">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>{importSuccessMsg}</span>
                </p>
                <button
                  type="button"
                  onClick={onGoBox}
                  className="min-h-[40px] px-3.5 rounded-xl bg-card border border-act-border text-xs font-medium text-ink hover:bg-paper"
                >
                  去卡盒查看刚导入的卡片
                </button>
              </div>
            )}
          </section>

          {/* Step 3: Parsed Preview List with Inline Category Correction */}
          {previews.length > 0 && (
            <section className="space-y-3 animate-paper-in">
              <div className="flex items-center justify-between px-1">
                <h3 className="text-xs font-semibold text-ink">
                  预览待入库卡片（{previews.length} 张）
                </h3>
                <span className="text-[11px] text-ink-muted">确认无误后一键入库</span>
              </div>

              {previews.map((item, idx) => (
                <div key={item.card.id + idx} className="index-card p-4 sm:p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <CategoryBadge category={item.card.category} compact />
                      <h4 className="font-serif text-base font-semibold text-ink mt-1.5 break-words">
                        {item.card.title}
                      </h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemovePreview(idx)}
                      aria-label="移除此预览卡片"
                      className="w-9 h-9 rounded-lg flex items-center justify-center text-ink-muted hover:text-analyze-text hover:bg-paper shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {item.categoryNeedsFix && (
                    <div className="rounded-xl bg-analyze-bg/60 border border-analyze-border p-3 space-y-2">
                      <p className="text-xs text-analyze-text leading-relaxed">
                        {item.warnings[0]}
                      </p>
                      <CategorySelector
                        value={item.card.category}
                        onChange={(cat) => handleUpdatePreviewCategory(idx, cat)}
                        compact
                      />
                    </div>
                  )}

                  <p className="text-sm text-ink-secondary leading-relaxed break-words">
                    {item.card.plainExplanation}
                  </p>

                  <div className="flex items-center flex-wrap gap-2 text-[11px] text-ink-muted pt-1 border-t border-line/70">
                    {item.card.sourceBook && <span>《{item.card.sourceBook}》</span>}
                    {item.card.examples.length > 0 && (
                      <span>{item.card.examples.length} 条生活例子</span>
                    )}
                    {item.card.boundaries && <span>含失效边界</span>}
                    {item.card.microAction.task && (
                      <span className="text-act-text inline-flex items-center gap-0.5">
                        <Sparkles className="w-3 h-3" />
                        含微动作
                      </span>
                    )}
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={handleConfirmImport}
                className="w-full min-h-[50px] rounded-xl bg-ink text-card text-sm font-medium hover:bg-ink/90 active:scale-[0.99] transition-all shadow-card"
              >
                确认导入 {previews.length} 张卡片
              </button>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
