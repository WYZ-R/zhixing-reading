import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Share2, Sparkles } from 'lucide-react';
import type {
  Book,
  CognitionCluster,
  CognitionSnapshot,
  ReadingNote
} from '../types/schema';

interface CognitionViewProps {
  book: Book;
  notes: ReadingNote[];
  snapshot?: CognitionSnapshot;
  onTriggerAiExtract: () => void;
  onTurnIntoAction: (cluster: CognitionCluster) => void;
  onOpenShareCard: (cluster: CognitionCluster) => void;
  onGoNotes: () => void;
}

type VizTab = 'gravity' | 'ranking' | 'cloud';

export const CognitionView: React.FC<CognitionViewProps> = ({
  book,
  notes,
  snapshot,
  onTriggerAiExtract,
  onTurnIntoAction,
  onOpenShareCard,
  onGoNotes
}) => {
  const [vizTab, setVizTab] = useState<VizTab>('gravity');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedWord, setSelectedWord] = useState<string | null>(null);

  useEffect(() => {
    if (snapshot && snapshot.clusters.length > 0) {
      setSelectedId((prev) =>
        prev && snapshot.clusters.some((c) => c.id === prev) ? prev : snapshot.clusters[0].id
      );
    } else {
      setSelectedId(null);
    }
    setSelectedWord(null);
  }, [snapshot]);

  const selectedCluster = useMemo(() => {
    if (!snapshot) return undefined;
    return snapshot.clusters.find((c) => c.id === selectedId) || snapshot.clusters[0];
  }, [snapshot, selectedId]);

  const linkedNotes = useMemo(() => {
    if (!selectedCluster) return [];
    const idSet = new Set(selectedCluster.sourceNoteIds);
    return notes.filter((n) => idSet.has(n.id));
  }, [notes, selectedCluster]);

  const keywordMatchedNotes = useMemo(() => {
    if (!selectedWord) return [];
    const q = selectedWord.toLowerCase();
    return notes.filter(
      (n) =>
        n.excerpt.toLowerCase().includes(q) ||
        n.reflection.toLowerCase().includes(q) ||
        n.tags.some((t) => t.toLowerCase().includes(q))
    );
  }, [notes, selectedWord]);

  if (!snapshot) {
    return (
      <section className="view-stage narrow-column">
        <div className="surface-card" style={{ padding: '48px 28px', textAlign: 'center' }}>
          <h1 style={{ margin: '0 0 10px', fontSize: 22, fontWeight: 600 }}>
            还没有为《{book.title}》提炼认知图谱
          </h1>
          <p
            style={{
              margin: '0 auto 24px',
              maxWidth: 460,
              fontSize: 14,
              lineHeight: 1.7,
              color: 'var(--ink-secondary)'
            }}
          >
            当前已有 <strong className="mono">{notes.length}</strong> 条阅读笔记。你可以一键用
            API 直连或「零 Key 复制给网页版 Gemini / DeepSeek」，把零散感悟聚合成权重清晰的认知星图与高频词云。
          </p>
          <div className="row-wrap" style={{ justifyContent: 'center' }}>
            {notes.length > 0 ? (
              <button type="button" className="btn btn-primary" onClick={onTriggerAiExtract}>
                <Sparkles size={15} />
                开始 AI 认知提炼
              </button>
            ) : (
              <button type="button" className="btn btn-primary" onClick={onGoNotes}>
                先去记 2 条笔记
              </button>
            )}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="view-stage stack-lg">
      {/* Header & Controls */}
      <div className="row-between">
        <div style={{ maxWidth: 520 }}>
          <div className="row-wrap" style={{ marginBottom: 6 }}>
            <span className="badge badge-accent mono">v{snapshot.version} 认知快照</span>
            <span style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
              基于 {snapshot.sourceNoteIds.length} 条笔记聚类
            </span>
          </div>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 600, letterSpacing: '-0.02em' }}>
            {snapshot.summary}
          </h1>
        </div>

        <div className="row-wrap">
          <button type="button" className="btn btn-soft btn-sm" onClick={onTriggerAiExtract}>
            <Sparkles size={14} />
            重新提炼
          </button>
          {selectedCluster && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => onOpenShareCard(selectedCluster)}
            >
              <Share2 size={14} />
              导出 3:4 小红书卡
            </button>
          )}
        </div>
      </div>

      {/* Visualization Mode Switcher + Stage */}
      <div className="surface-card viz-stage">
        <div className="row-between" style={{ marginBottom: 18 }}>
          <div className="segmented-nav">
            <button
              type="button"
              className={`segmented-btn ${vizTab === 'gravity' ? 'active' : ''}`}
              onClick={() => setVizTab('gravity')}
            >
              引力气泡图
            </button>
            <button
              type="button"
              className={`segmented-btn ${vizTab === 'ranking' ? 'active' : ''}`}
              onClick={() => setVizTab('ranking')}
            >
              权重排行
            </button>
            <button
              type="button"
              className={`segmented-btn ${vizTab === 'cloud' ? 'active' : ''}`}
              onClick={() => setVizTab('cloud')}
            >
              高频词云
            </button>
          </div>
          <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
            {vizTab === 'cloud'
              ? '点击任意关键词，筛查原文共振'
              : '点击认知节点，查看来源笔记并转化为行动'}
          </span>
        </div>

        {/* Mode 1: Gravity Orbs */}
        {vizTab === 'gravity' && (
          <div className="orbs-canvas">
            {snapshot.clusters.map((cluster, idx) => {
              const isSelected = cluster.id === selectedCluster?.id;
              const rankClass = `orb-rank-${Math.min(idx, 4)}`;
              return (
                <button
                  key={cluster.id}
                  type="button"
                  className={`orb-node ${rankClass} ${isSelected ? 'selected' : ''}`}
                  onClick={() => setSelectedId(cluster.id)}
                >
                  <span
                    className="mono"
                    style={{
                      fontSize: 12,
                      padding: '3px 10px',
                      borderRadius: 999,
                      marginBottom: 8,
                      background:
                        idx === 0 ? 'rgba(255,255,255,0.2)' : 'rgba(128,128,128,0.12)'
                    }}
                  >
                    {cluster.weight}% · {cluster.triggerCount} 次共振
                  </span>
                  <span
                    style={{
                      fontSize: idx === 0 ? 17 : 14,
                      fontWeight: 600,
                      lineHeight: 1.4
                    }}
                  >
                    {cluster.title}
                  </span>
                  {cluster.stage === 'verified' && (
                    <span
                      style={{
                        marginTop: 8,
                        fontSize: 11.5,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        opacity: 0.9
                      }}
                    >
                      <CheckCircle2 size={13} /> 已验证 v{cluster.evolutionLevel}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Mode 2: Proportional Weight Bars */}
        {vizTab === 'ranking' && (
          <div className="stack-md" style={{ padding: '8px 4px' }}>
            {snapshot.clusters.map((cluster, idx) => {
              const isSelected = cluster.id === selectedCluster?.id;
              return (
                <div
                  key={cluster.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedId(cluster.id)}
                  onKeyDown={(e) => e.key === 'Enter' && setSelectedId(cluster.id)}
                  style={{
                    padding: '16px 18px',
                    borderRadius: 16,
                    cursor: 'pointer',
                    background: isSelected ? 'var(--accent-soft)' : 'var(--bg-surface-soft)',
                    border: `1px solid ${
                      isSelected ? 'var(--accent-border)' : 'var(--border-hairline)'
                    }`,
                    transition: 'all 0.2s ease'
                  }}
                >
                  <div className="row-between" style={{ marginBottom: 10 }}>
                    <div className="row-wrap">
                      <span className="mono" style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                        0{idx + 1}
                      </span>
                      <span style={{ fontSize: 15, fontWeight: 600 }}>{cluster.title}</span>
                      {cluster.stage === 'verified' && (
                        <span className="badge badge-success">
                          已验证 v{cluster.evolutionLevel}
                        </span>
                      )}
                      {cluster.stage === 'practicing' && (
                        <span className="badge badge-accent">践行中</span>
                      )}
                    </div>
                    <span
                      className="mono"
                      style={{ fontSize: 14, fontWeight: 600, color: 'var(--accent)' }}
                    >
                      {cluster.weight}% · {cluster.triggerCount} 次
                    </span>
                  </div>
                  <div className="weight-bar-track">
                    <div className="weight-bar-fill" style={{ width: `${cluster.weight}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Mode 3: Editorial Typographic Word Cloud */}
        {vizTab === 'cloud' && (
          <div>
            <div className="wordcloud-stage">
              {snapshot.keywords.map((kw, idx) => {
                const fontSize = Math.round(14 + (kw.weight / 100) * 26);
                const isPrimary = idx < 3 || kw.weight >= 85;
                const isActive = selectedWord === kw.word;
                return (
                  <button
                    key={kw.word}
                    type="button"
                    className={`word-item ${isActive ? 'active-word' : ''} ${
                      kw.category === 'mindset' ? 'serif' : ''
                    }`}
                    style={{
                      fontSize,
                      fontWeight: kw.weight >= 75 ? 600 : 500,
                      color: isPrimary
                        ? 'var(--accent)'
                        : kw.weight >= 65
                          ? 'var(--ink-primary)'
                          : 'var(--ink-secondary)',
                      opacity: kw.weight < 55 ? 0.78 : 1
                    }}
                    onClick={() => setSelectedWord(isActive ? null : kw.word)}
                    title={`权重 ${kw.weight} · 共现 ${kw.count} 次`}
                  >
                    {kw.word}
                  </button>
                );
              })}
            </div>

            {selectedWord && (
              <div
                style={{
                  marginTop: 16,
                  paddingTop: 16,
                  borderTop: '1px solid var(--border-hairline)'
                }}
              >
                <div className="row-between" style={{ marginBottom: 10 }}>
                  <span style={{ fontSize: 13, fontWeight: 600 }}>
                    包含「{selectedWord}」的共振笔记（{keywordMatchedNotes.length}）
                  </span>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setSelectedWord(null)}
                  >
                    清除筛选
                  </button>
                </div>
                {keywordMatchedNotes.length === 0 ? (
                  <p style={{ margin: 0, fontSize: 13, color: 'var(--ink-muted)' }}>
                    该词由 AI 语义归类提炼，未在原文中以完全相同的字面出现。
                  </p>
                ) : (
                  <div className="stack-sm">
                    {keywordMatchedNotes.map((n) => (
                      <div
                        key={n.id}
                        style={{
                          padding: '12px 14px',
                          borderRadius: 12,
                          background: 'var(--bg-surface-soft)',
                          fontSize: 13.5,
                          lineHeight: 1.65
                        }}
                      >
                        {n.excerpt && (
                          <div className="serif" style={{ marginBottom: 4 }}>
                            “{n.excerpt}”
                          </div>
                        )}
                        <div style={{ color: 'var(--ink-secondary)' }}>{n.reflection}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Selected Cognition Focus Drawer + Supporting Notes */}
      {selectedCluster && (
        <div className="surface-card" style={{ padding: 24 }}>
          <div className="row-between" style={{ alignItems: 'flex-start', marginBottom: 16 }}>
            <div className="stack-sm" style={{ maxWidth: 580 }}>
              <div className="row-wrap">
                <span className="badge badge-accent mono">
                  权重 {selectedCluster.weight}% · 共振 {selectedCluster.triggerCount} 次
                </span>
                {selectedCluster.stage === 'verified' ? (
                  <span className="badge badge-success">
                    实践已验证 · 认知 v{selectedCluster.evolutionLevel}
                  </span>
                ) : selectedCluster.stage === 'practicing' ? (
                  <span className="badge badge-neutral">正在践行中</span>
                ) : (
                  <span className="badge badge-neutral">待转化为行动</span>
                )}
              </div>
              <h2 style={{ margin: 0, fontSize: 19, fontWeight: 600 }}>{selectedCluster.title}</h2>
              <p
                style={{
                  margin: 0,
                  fontSize: 14.5,
                  lineHeight: 1.72,
                  color: 'var(--ink-secondary)'
                }}
              >
                {selectedCluster.insight}
              </p>
            </div>

            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onTurnIntoAction(selectedCluster)}
            >
              转化为知行行动卡
              <ArrowRight size={15} />
            </button>
          </div>

          {linkedNotes.length > 0 && (
            <div
              style={{
                paddingTop: 16,
                borderTop: '1px solid var(--border-hairline)'
              }}
              className="stack-sm"
            >
              <span style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--ink-muted)' }}>
                支撑该认知的原始摘录（{linkedNotes.length}）
              </span>
              {linkedNotes.map((n) => (
                <div
                  key={n.id}
                  style={{
                    padding: '12px 15px',
                    borderRadius: 14,
                    background: 'var(--bg-quote)',
                    fontSize: 13.5,
                    lineHeight: 1.65
                  }}
                >
                  <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginBottom: 4 }}>
                    {n.chapter || '阅读随感'}
                  </div>
                  {n.excerpt && (
                    <div className="serif" style={{ color: 'var(--ink-primary)', marginBottom: 4 }}>
                      “{n.excerpt}”
                    </div>
                  )}
                  <div style={{ color: 'var(--ink-secondary)' }}>{n.reflection}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
