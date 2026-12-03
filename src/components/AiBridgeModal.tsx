import React, { useState } from 'react';
import { Check, Copy, KeyRound, Loader2, Sparkles, X } from 'lucide-react';
import type { AiSettings } from '../types/schema';
import { callAiDirect } from '../ai/client';

interface AiBridgeModalProps {
  title: string;
  subtitle: string;
  prompt: string;
  aiSettings: AiSettings;
  onApplyRawResponse: (rawText: string) => void;
  onOpenSettings: () => void;
  onClose: () => void;
}

export const AiBridgeModal: React.FC<AiBridgeModalProps> = ({
  title,
  subtitle,
  prompt,
  aiSettings,
  onApplyRawResponse,
  onOpenSettings,
  onClose
}) => {
  const hasKey = Boolean(aiSettings.apiKey.trim());
  const [mode, setMode] = useState<'bridge' | 'direct'>(hasKey ? 'direct' : 'bridge');
  const [copied, setCopied] = useState(false);
  const [pasted, setPasted] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('剪贴板写入失败，请手动全选下方提示词复制');
    }
  };

  const handleParsePasted = () => {
    setError(null);
    try {
      onApplyRawResponse(pasted);
      onClose();
    } catch (e) {
      setError((e as Error).message || '解析失败');
    }
  };

  const handleRunDirect = async () => {
    setError(null);
    setLoading(true);
    try {
      const raw = await callAiDirect(aiSettings, prompt);
      onApplyRawResponse(raw);
      onClose();
    } catch (e) {
      setError((e as Error).message || 'API 调用失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel stack-md" onClick={(e) => e.stopPropagation()}>
        <div className="row-between">
          <div>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>{title}</h2>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--ink-secondary)' }}>
              {subtitle}
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="关闭">
            <X size={18} />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="segmented-nav" style={{ alignSelf: 'flex-start' }}>
          <button
            type="button"
            className={`segmented-btn ${mode === 'bridge' ? 'active' : ''}`}
            onClick={() => {
              setMode('bridge');
              setError(null);
            }}
          >
            零 Key 桥接模式（推荐免费）
          </button>
          <button
            type="button"
            className={`segmented-btn ${mode === 'direct' ? 'active' : ''}`}
            onClick={() => {
              setMode('direct');
              setError(null);
            }}
          >
            API 直连模式
          </button>
        </div>

        {error && (
          <div
            style={{
              padding: '10px 14px',
              borderRadius: 12,
              background: 'var(--danger-soft)',
              color: 'var(--danger)',
              fontSize: 13,
              lineHeight: 1.5
            }}
          >
            {error}
          </div>
        )}

        {mode === 'bridge' ? (
          <div className="stack-md">
            <div className="stack-sm">
              <div className="row-between">
                <span className="field-label" style={{ marginBottom: 0 }}>
                  第 1 步：复制结构化提示词，发给网页版 Gemini / DeepSeek / ChatGPT
                </span>
                <button type="button" className="btn btn-primary btn-sm" onClick={handleCopyPrompt}>
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  {copied ? '已复制提示词' : '一键复制提示词'}
                </button>
              </div>
              <textarea
                className="text-area mono"
                rows={5}
                readOnly
                value={prompt}
                style={{ fontSize: 12, color: 'var(--ink-secondary)' }}
              />
            </div>

            <div className="stack-sm">
              <label className="field-label" htmlFor="ai-paste-json">
                第 2 步：把 AI 回复的整段内容粘贴到下方（自动容错提取 JSON）
              </label>
              <textarea
                id="ai-paste-json"
                className="text-area mono"
                rows={5}
                placeholder='直接粘贴即可，即使前后带有 ```json 或解释文字也能自动识别…'
                value={pasted}
                onChange={(e) => setPasted(e.target.value)}
                style={{ fontSize: 12.5 }}
              />
            </div>

            <div className="row-between" style={{ justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-soft" onClick={onClose}>
                取消
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={!pasted.trim()}
                onClick={handleParsePasted}
              >
                <Sparkles size={15} />
                解析并渲染结果
              </button>
            </div>
          </div>
        ) : (
          <div className="stack-md">
            <div
              style={{
                padding: 16,
                borderRadius: 14,
                background: 'var(--bg-surface-soft)',
                fontSize: 13.5,
                lineHeight: 1.65
              }}
            >
              <div className="row-between" style={{ marginBottom: 6 }}>
                <strong>
                  当前引擎：
                  {aiSettings.provider === 'gemini' ? 'Google Gemini API' : 'OpenAI 兼容接口'}
                </strong>
                <span className="mono" style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                  {aiSettings.model}
                </span>
              </div>
              <div style={{ color: 'var(--ink-secondary)' }}>
                {hasKey
                  ? '已检测到本地 API Key（仅保存在当前浏览器，直连模型接口）。'
                  : '尚未填写 API Key。你可以点击下方去设置填写，或切回「零 Key 桥接模式」免费使用。'}
              </div>
            </div>

            <div className="row-between">
              <button
                type="button"
                className="btn btn-soft btn-sm"
                onClick={() => {
                  onClose();
                  onOpenSettings();
                }}
              >
                <KeyRound size={14} />
                配置 API Key
              </button>
              <div className="row-wrap">
                <button type="button" className="btn btn-soft" onClick={onClose}>
                  取消
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={!hasKey || loading}
                  onClick={handleRunDirect}
                >
                  {loading ? <Loader2 size={15} className="spin" /> : <Sparkles size={15} />}
                  {loading ? 'AI 分析中…' : '一键运行 AI 分析'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
