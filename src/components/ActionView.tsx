import React, { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Lock,
  Plus,
  Sparkles,
  Trash2
} from 'lucide-react';
import type {
  ActionCard,
  Book,
  CognitionCluster,
  CognitionSnapshot
} from '../types/schema';
import { generateId } from '../storage/db';

interface ActionViewProps {
  book: Book;
  snapshot?: CognitionSnapshot;
  actions: ActionCard[];
  activeActionId: string | null;
  onSelectAction: (id: string) => void;
  onSaveAction: (action: ActionCard) => void;
  onDeleteAction: (id: string) => void;
  onCreateForCluster: (cluster: CognitionCluster) => void;
  onTriggerAiCritique: (action: ActionCard) => void;
  onRecordFeedback: (
    action: ActionCard,
    content: string,
    metrics: string,
    revisedCognition: string
  ) => void;
  onGoCognition: () => void;
  onToast: (msg: string) => void;
}

export const ActionView: React.FC<ActionViewProps> = ({
  book,
  snapshot,
  actions,
  activeActionId,
  onSelectAction,
  onSaveAction,
  onDeleteAction,
  onCreateForCluster,
  onTriggerAiCritique,
  onRecordFeedback,
  onGoCognition,
  onToast
}) => {
  const activeAction =
    actions.find((a) => a.id === activeActionId) || actions[0] || undefined;

  const [scenario, setScenario] = useState('');
  const [plan, setPlan] = useState('');
  const [newStepText, setNewStepText] = useState('');
  const [fbContent, setFbContent] = useState('');
  const [fbMetrics, setFbMetrics] = useState('');
  const [fbRevised, setFbRevised] = useState('');

  useEffect(() => {
    if (activeAction) {
      setScenario(activeAction.userScenario);
      setPlan(activeAction.userPlan);
    } else {
      setScenario('');
      setPlan('');
    }
    setFbContent('');
    setFbMetrics('');
    setFbRevised('');
  }, [activeAction?.id]);

  const handleSavePlan = () => {
    if (!activeAction) return;
    if (!plan.trim()) {
      onToast('请先写下你自己思考的行动方案');
      return;
    }
    const updated: ActionCard = {
      ...activeAction,
      userScenario: scenario.trim(),
      userPlan: plan.trim(),
      status: activeAction.status === 'planning' ? 'practicing' : activeAction.status,
      updatedAt: new Date().toISOString()
    };
    onSaveAction(updated);
    onToast('已保存你的独立行动方案');
  };

  const handleAddStep = () => {
    if (!activeAction || !newStepText.trim()) return;
    const updated: ActionCard = {
      ...activeAction,
      userScenario: scenario.trim(),
      userPlan: plan.trim(),
      steps: [
        ...activeAction.steps,
        { id: generateId('step'), text: newStepText.trim(), done: false }
      ],
      updatedAt: new Date().toISOString()
    };
    onSaveAction(updated);
    setNewStepText('');
  };

  const handleToggleStep = (stepId: string) => {
    if (!activeAction) return;
    const updated: ActionCard = {
      ...activeAction,
      steps: activeAction.steps.map((s) => (s.id === stepId ? { ...s, done: !s.done } : s)),
      updatedAt: new Date().toISOString()
    };
    onSaveAction(updated);
  };

  const handleRemoveStep = (stepId: string) => {
    if (!activeAction) return;
    const updated: ActionCard = {
      ...activeAction,
      steps: activeAction.steps.filter((s) => s.id !== stepId),
      updatedAt: new Date().toISOString()
    };
    onSaveAction(updated);
  };

  const handleCritiqueClick = () => {
    if (!activeAction) return;
    if (!plan.trim()) {
      onToast('先自己写出行动方案，才能解锁 AI 补盲哦');
      return;
    }
    const synced: ActionCard = {
      ...activeAction,
      userScenario: scenario.trim(),
      userPlan: plan.trim(),
      updatedAt: new Date().toISOString()
    };
    onSaveAction(synced);
    onTriggerAiCritique(synced);
  };

  const handleSubmitFeedback = () => {
    if (!activeAction) return;
    if (!fbContent.trim()) {
      onToast('请记录真实实践后的反馈或体会');
      return;
    }
    onRecordFeedback(activeAction, fbContent.trim(), fbMetrics.trim(), fbRevised.trim());
    setFbContent('');
    setFbMetrics('');
    setFbRevised('');
  };

  const canUnlockAi = plan.trim().length >= 8;

  if (!activeAction) {
    return (
      <section className="view-stage narrow-column">
        <div className="surface-card stack-md" style={{ padding: '44px 28px', textAlign: 'center' }}>
          <h1 style={{ margin: 0, fontSize: 21, fontWeight: 600 }}>
            《{book.title}》还没有启动知行行动卡
          </h1>
          <p style={{ margin: 0, fontSize: 14, color: 'var(--ink-secondary)', lineHeight: 1.7 }}>
            王阳明说「知而不行，只是未知」。挑一条对你权重最高的认知，先自己想一个最小实践方案吧。
          </p>
          {snapshot && snapshot.clusters.length > 0 ? (
            <div className="stack-sm" style={{ maxWidth: 480, margin: '8px auto 0', width: '100%' }}>
              {snapshot.clusters.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className="btn btn-soft"
                  style={{ justifyContent: 'space-between', padding: '12px 16px' }}
                  onClick={() => onCreateForCluster(c)}
                >
                  <span style={{ textAlign: 'left', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {c.title}
                  </span>
                  <span className="badge badge-accent mono">{c.weight}%</span>
                </button>
              ))}
            </div>
          ) : (
            <div>
              <button type="button" className="btn btn-primary" onClick={onGoCognition}>
                先去提炼核心认知
              </button>
            </div>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="view-stage narrow-column stack-lg">
      {/* Action Switcher Strip if multiple actions or unacted cognitions */}
      <div className="row-between">
        <div className="row-wrap">
          {actions.map((act, idx) => (
            <button
              key={act.id}
              type="button"
              className={`btn btn-sm ${
                act.id === activeAction.id ? 'btn-primary' : 'btn-soft'
              }`}
              onClick={() => onSelectAction(act.id)}
            >
              行动 {idx + 1}
              {act.status === 'verified' && <CheckCircle2 size={13} />}
            </button>
          ))}
          {snapshot &&
            snapshot.clusters
              .filter((c) => !actions.some((a) => a.cognitionId === c.id))
              .slice(0, 2)
              .map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => onCreateForCluster(c)}
                  title={`为「${c.title}」新建行动卡`}
                >
                  <Plus size={13} />
                  {c.title.slice(0, 10)}…
                </button>
              ))}
        </div>

        <div className="row-wrap">
          <span
            className={`badge ${
              activeAction.status === 'verified' ? 'badge-success' : 'badge-accent'
            }`}
          >
            {activeAction.status === 'verified'
              ? `已验证 · 反哺 ${activeAction.feedbacks.length} 次`
              : activeAction.status === 'practicing'
                ? '践行中'
                : '规划中'}
          </span>
          <button
            type="button"
            className="icon-btn"
            title="删除此行动卡"
            onClick={() => {
              if (window.confirm('确定删除这张行动卡吗？')) {
                onDeleteAction(activeAction.id);
              }
            }}
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>

      {/* Linked Cognition Anchor Title */}
      <div style={{ padding: '0 4px' }}>
        <div style={{ fontSize: 12.5, color: 'var(--ink-muted)', marginBottom: 4 }}>
          绑定核心认知
        </div>
        <h1 style={{ margin: 0, fontSize: 22, fontWeight: 600, letterSpacing: '-0.02em' }}>
          {activeAction.cognitionTitle}
        </h1>
      </div>

      {/* STAGE 01: Think First */}
      <div className="surface-card stack-md" style={{ padding: 24 }}>
        <div className="row-between">
          <div className="row-wrap">
            <span
              className="stage-badge-num"
              style={{ background: 'var(--accent)', color: '#fff' }}
            >
              1
            </span>
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>我先思考 · 独立行动方案</h2>
          </div>
          <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>先独立思考，再解锁 AI 补盲</span>
        </div>

        <div>
          <label className="field-label" htmlFor="act-scenario">
            准备在什么真实场景应用这条认知？
          </label>
          <input
            id="act-scenario"
            className="text-input"
            placeholder="例如：本周发布个人项目 1.0 / 日常开会表达 / 小红书创作实验"
            value={scenario}
            onChange={(e) => setScenario(e.target.value)}
            onBlur={handleSavePlan}
          />
        </div>

        <div>
          <label className="field-label" htmlFor="act-plan">
            我自己想出来的具体行动方案（必填）
          </label>
          <textarea
            id="act-plan"
            className="text-area"
            rows={3}
            placeholder="具体做什么、做到什么程度算完成、预计用多长时间验证…"
            value={plan}
            onChange={(e) => setPlan(e.target.value)}
            onBlur={handleSavePlan}
          />
        </div>

        {/* Checklist */}
        <div className="stack-sm">
          <div className="row-between">
            <span className="field-label" style={{ marginBottom: 0 }}>
              最小行动步骤（{activeAction.steps.filter((s) => s.done).length}/
              {activeAction.steps.length}）
            </span>
            <button type="button" className="btn btn-soft btn-sm" onClick={handleSavePlan}>
              保存方案
            </button>
          </div>

          {activeAction.steps.map((step) => (
            <div key={step.id} className="step-row">
              <button
                type="button"
                className={`circle-check ${step.done ? 'done' : ''}`}
                onClick={() => handleToggleStep(step.id)}
                aria-label="切换步骤完成状态"
              >
                {step.done && <Check size={13} strokeWidth={3} />}
              </button>
              <span
                style={{
                  flex: 1,
                  fontSize: 14,
                  textDecoration: step.done ? 'line-through' : 'none',
                  opacity: step.done ? 0.58 : 1
                }}
              >
                {step.text}
              </span>
              <button
                type="button"
                className="icon-btn"
                style={{ width: 26, height: 26 }}
                onClick={() => handleRemoveStep(step.id)}
                aria-label="删除步骤"
              >
                <Trash2 size={13} />
              </button>
            </div>
          ))}

          <div style={{ display: 'flex', gap: 8 }}>
            <input
              className="text-input"
              style={{ padding: '8px 12px', fontSize: 13.5 }}
              placeholder="新增一个可勾选的最小步骤，回车添加…"
              value={newStepText}
              onChange={(e) => setNewStepText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddStep();
                }
              }}
            />
            <button
              type="button"
              className="btn btn-soft btn-sm"
              onClick={handleAddStep}
              disabled={!newStepText.trim()}
            >
              <Plus size={14} />
              添加
            </button>
          </div>
        </div>
      </div>

      {/* STAGE 02: AI Blind-Spot Critique */}
      <div
        className="surface-card stack-md"
        style={{
          padding: 24,
          background: activeAction.aiCritique ? 'var(--accent-soft)' : 'var(--bg-surface)',
          borderColor: activeAction.aiCritique ? 'var(--accent-border)' : 'var(--border-hairline)'
        }}
      >
        <div className="row-between">
          <div className="row-wrap">
            <span
              className="stage-badge-num"
              style={{
                background: activeAction.aiCritique ? 'var(--bg-surface)' : 'var(--bg-surface-soft)',
                color: 'var(--accent)'
              }}
            >
              2
            </span>
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>AI 补盲 · 思考盲区校准</h2>
          </div>

          <button
            type="button"
            className={`btn btn-sm ${canUnlockAi ? 'btn-primary' : 'btn-soft'}`}
            disabled={!canUnlockAi}
            onClick={handleCritiqueClick}
          >
            {canUnlockAi ? <Sparkles size={14} /> : <Lock size={14} />}
            {activeAction.aiCritique ? '重新请 AI 补盲' : '请 AI 点评盲区'}
          </button>
        </div>

        {!activeAction.aiCritique ? (
          <p style={{ margin: 0, fontSize: 13.5, color: 'var(--ink-secondary)', lineHeight: 1.7 }}>
            {canUnlockAi
              ? '你已经写出了自己的行动方案！点击右上角，让 AI（API 直连或零 Key 桥接）帮你挑出潜在盲区和更快的 48 小时最小验证切口。'
              : '请先在步骤 1 写下至少 8 个字的独立行动方案，再解锁 AI 补盲——先独立思考，才不会被 AI 牵着走。'}
          </p>
        ) : (
          <div className="stack-sm" style={{ fontSize: 14, lineHeight: 1.72 }}>
            <div>
              <strong style={{ color: 'var(--accent)' }}>盲区提醒：</strong>
              <ul style={{ margin: '6px 0 0 18px', padding: 0 }}>
                {activeAction.aiCritique.blindSpots.map((b, idx) => (
                  <li key={idx} style={{ marginBottom: 4 }}>
                    {b}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <strong style={{ color: 'var(--ink-primary)' }}>最小验证切口：</strong>
              <span>{activeAction.aiCritique.sharpener}</span>
            </div>
            <div>
              <strong style={{ color: 'var(--ink-primary)' }}>建议观察指标：</strong>
              <span style={{ color: 'var(--ink-secondary)' }}>
                {activeAction.aiCritique.metricsHint}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* STAGE 03: Reality Feedback -> Upgrade Cognition */}
      <div className="surface-card stack-md" style={{ padding: 24 }}>
        <div className="row-between">
          <div className="row-wrap">
            <span
              className="stage-badge-num"
              style={{ background: 'var(--success-soft)', color: 'var(--success)' }}
            >
              3
            </span>
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>现实反馈 · 反哺升级认知</h2>
          </div>
          <span className="mono" style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
            闭环终点
          </span>
        </div>

        {activeAction.feedbacks.length > 0 && (
          <div className="stack-sm">
            {activeAction.feedbacks.map((fb) => (
              <div
                key={fb.id}
                style={{
                  padding: '14px 16px',
                  borderRadius: 14,
                  background: 'var(--success-soft)',
                  fontSize: 13.5,
                  lineHeight: 1.65
                }}
              >
                <div className="row-between" style={{ marginBottom: 4 }}>
                  <strong style={{ color: 'var(--success)' }}>实践反馈记录</strong>
                  <span className="mono" style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
                    {new Date(fb.createdAt).toLocaleDateString('zh-CN')}
                  </span>
                </div>
                <div>{fb.content}</div>
                {fb.metrics && (
                  <div style={{ marginTop: 4, fontSize: 12.5, color: 'var(--ink-secondary)' }}>
                    量化数据：{fb.metrics}
                  </div>
                )}
                {fb.revisedCognition && (
                  <div style={{ marginTop: 6, fontWeight: 600, color: 'var(--ink-primary)' }}>
                    反哺升级认知：{fb.revisedCognition}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        <div className="stack-sm">
          <textarea
            className="text-area"
            rows={3}
            placeholder="行动后真实发生了什么？（如发了小红书后的真实评论、实操卡点、别人最买单的点…）"
            value={fbContent}
            onChange={(e) => setFbContent(e.target.value)}
          />
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
            <input
              className="text-input"
              placeholder="量化指标（选填，如 浏览 1800 / 收藏 65）"
              value={fbMetrics}
              onChange={(e) => setFbMetrics(e.target.value)}
            />
            <input
              className="text-input"
              placeholder="反哺修正后的新认知（选填）"
              value={fbRevised}
              onChange={(e) => setFbRevised(e.target.value)}
            />
          </div>
        </div>

        <div className="row-between">
          <span style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
            提交后将点亮原认知的「实践已验证」并升级演化版本
          </span>
          <button
            type="button"
            className="btn btn-success"
            disabled={!fbContent.trim()}
            onClick={handleSubmitFeedback}
          >
            <CheckCircle2 size={15} />
            记录反馈并升级认知
          </button>
        </div>
      </div>
    </section>
  );
};
