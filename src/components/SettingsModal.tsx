import React, { useRef, useState } from 'react';
import {
  Cloud,
  Download,
  ExternalLink,
  FileText,
  RefreshCw,
  RotateCcw,
  Trash2,
  Upload,
  X
} from 'lucide-react';
import type {
  AiProvider,
  AppPreferences,
  GistSyncSettings,
  SyncStatus,
  ThemeMode,
  ThemeStyle
} from '../types/schema';

interface SettingsModalProps {
  prefs: AppPreferences;
  activeBookTitle?: string;
  syncStatus: SyncStatus;
  syncError: string | null;
  onUpdatePrefs: (next: AppPreferences) => void;
  onTriggerSync: (overrideSync?: GistSyncSettings) => Promise<void>;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onExportMarkdown: () => void;
  onResetDemo: () => void;
  onClearAll: () => void;
  onClose: () => void;
}

const STYLE_OPTIONS: { id: ThemeStyle; name: string; swatch: string; desc: string }[] = [
  { id: 'paper', name: '暖纸浮光', swatch: '#D95D39', desc: '奶油暖雾 · 温暖阅读感' },
  { id: 'craft', name: '清透晨光', swatch: '#2563EB', desc: '雪白极简 · Apple 效率感' },
  { id: 'jade', name: '幽兰清墨', swatch: '#0F766E', desc: '雾松青白 · 现代禅意感' }
];

const CREATE_TOKEN_URL =
  'https://github.com/settings/tokens/new?scopes=gist&description=ZhiXing-Reading-Sync';

export const SettingsModal: React.FC<SettingsModalProps> = ({
  prefs,
  activeBookTitle,
  syncStatus,
  syncError,
  onUpdatePrefs,
  onTriggerSync,
  onExportJson,
  onImportJson,
  onExportMarkdown,
  onResetDemo,
  onClearAll,
  onClose
}) => {
  // Sync local form state
  const [gistToken, setGistToken] = useState(prefs.sync.token);
  const [gistId, setGistId] = useState(prefs.sync.gistId);
  const [autoSync, setAutoSync] = useState(prefs.sync.autoSync);

  // AI local form state
  const [provider, setProvider] = useState<AiProvider>(prefs.ai.provider);
  const [apiKey, setApiKey] = useState(prefs.ai.apiKey);
  const [baseUrl, setBaseUrl] = useState(prefs.ai.baseUrl);
  const [model, setModel] = useState(prefs.ai.model);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleSaveAndSync = async () => {
    const nextSync: GistSyncSettings = {
      ...prefs.sync,
      token: gistToken.trim(),
      gistId: gistId.trim(),
      autoSync
    };
    onUpdatePrefs({ ...prefs, sync: nextSync });
    if (nextSync.token) {
      await onTriggerSync(nextSync);
    }
  };

  const handleSaveAi = () => {
    onUpdatePrefs({
      ...prefs,
      ai: { provider, apiKey: apiKey.trim(), baseUrl: baseUrl.trim(), model: model.trim() }
    });
  };

  const handleProviderSwitch = (nextProvider: AiProvider) => {
    setProvider(nextProvider);
    if (nextProvider === 'gemini') {
      if (!model || model.includes('deepseek') || model.includes('gpt')) {
        setModel('gemini-2.5-flash');
      }
    } else {
      if (!model || model.includes('gemini')) {
        setModel('deepseek-chat');
      }
      if (!baseUrl) {
        setBaseUrl('https://api.deepseek.com/v1');
      }
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel stack-lg" onClick={(e) => e.stopPropagation()}>
        <div className="row-between">
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>
            设置 · 多端同步 / 皮肤 / AI / 备份
          </h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="关闭">
            <X size={18} />
          </button>
        </div>

        {/* 1. GitHub Private Gist Sync */}
        <div
          className="stack-sm"
          style={{
            padding: 16,
            borderRadius: 16,
            background: 'var(--bg-surface-soft)',
            border: '1px solid var(--border-hairline)'
          }}
        >
          <div className="row-between">
            <div className="row-wrap">
              <Cloud size={16} style={{ color: 'var(--accent)' }} />
              <strong style={{ fontSize: 14.5 }}>GitHub 私有 Gist 多端同步（手机 ↔ 电脑）</strong>
            </div>
            <a
              href={CREATE_TOKEN_URL}
              target="_blank"
              rel="noreferrer"
              style={{
                fontSize: 12,
                color: 'var(--accent)',
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                fontWeight: 500
              }}
            >
              一键生成 Token
              <ExternalLink size={12} />
            </a>
          </div>

          <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.6, color: 'var(--ink-secondary)' }}>
            只需勾选 <code>gist</code> 权限。首次同步会自动创建<strong>仅你自己可见的私有 Gist</strong>；
            在手机上粘贴<strong>同一个 Token</strong> 留空 Gist ID 即可自动发现并拉取全部书籍与笔记。
          </p>

          <div>
            <label className="field-label" htmlFor="gist-token">
              GitHub Personal Access Token（仅存本地浏览器）
            </label>
            <input
              id="gist-token"
              type="password"
              className="text-input mono"
              style={{ background: 'var(--bg-surface)' }}
              placeholder="ghp_... 或 github_pat_..."
              value={gistToken}
              onChange={(e) => setGistToken(e.target.value)}
            />
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: 10,
              alignItems: 'end'
            }}
          >
            <div>
              <label className="field-label" htmlFor="gist-id">
                私有 Gist ID（留空自动查找或创建）
              </label>
              <input
                id="gist-id"
                className="text-input mono"
                style={{ background: 'var(--bg-surface)' }}
                placeholder="自动填入，无需手填"
                value={gistId || prefs.sync.gistId}
                onChange={(e) => setGistId(e.target.value)}
              />
            </div>

            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                fontSize: 13,
                padding: '10px 4px',
                cursor: 'pointer'
              }}
            >
              <input
                type="checkbox"
                checked={autoSync}
                onChange={(e) => setAutoSync(e.target.checked)}
              />
              改动后自动后台双向同步
            </label>
          </div>

          {syncError && (
            <div
              style={{
                padding: '8px 12px',
                borderRadius: 10,
                background: 'var(--danger-soft)',
                color: 'var(--danger)',
                fontSize: 12.5
              }}
            >
              {syncError}
            </div>
          )}

          <div className="row-between" style={{ marginTop: 4 }}>
            <span className="mono" style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
              {prefs.sync.lastSyncedAt
                ? `上次同步：${new Date(prefs.sync.lastSyncedAt).toLocaleString('zh-CN')}`
                : '尚未同步'}
            </span>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={syncStatus === 'syncing' || !gistToken.trim()}
              onClick={handleSaveAndSync}
            >
              <RefreshCw size={14} className={syncStatus === 'syncing' ? 'spin' : undefined} />
              {syncStatus === 'syncing' ? '同步中…' : '保存并立即同步'}
            </button>
          </div>
        </div>

        {/* 2. Theme Skin & Light/Dark */}
        <div
          className="stack-sm"
          style={{ paddingTop: 14, borderTop: '1px solid var(--border-hairline)' }}
        >
          <div className="row-between">
            <span className="field-label" style={{ marginBottom: 0 }}>
              界面主题（逻辑与皮肤解耦，随时可换）
            </span>
            <div className="segmented-nav">
              {(['light', 'dark'] as ThemeMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  className={`segmented-btn ${prefs.themeMode === m ? 'active' : ''}`}
                  style={{ padding: '4px 10px', fontSize: 12 }}
                  onClick={() => onUpdatePrefs({ ...prefs, themeMode: m })}
                >
                  {m === 'light' ? '浅色' : '深色'}
                </button>
              ))}
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
              gap: 10
            }}
          >
            {STYLE_OPTIONS.map((opt) => {
              const active = prefs.themeStyle === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdatePrefs({ ...prefs, themeStyle: opt.id })}
                  style={{
                    padding: '12px 14px',
                    borderRadius: 14,
                    textAlign: 'left',
                    cursor: 'pointer',
                    background: active ? 'var(--accent-soft)' : 'var(--bg-surface-soft)',
                    border: `1.5px solid ${active ? 'var(--accent)' : 'var(--border-hairline)'}`
                  }}
                >
                  <div className="row-wrap" style={{ marginBottom: 4 }}>
                    <span
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: 999,
                        background: opt.swatch
                      }}
                    />
                    <strong style={{ fontSize: 13.5 }}>{opt.name}</strong>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>{opt.desc}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. AI Direct API Config */}
        <div
          className="stack-sm"
          style={{ paddingTop: 14, borderTop: '1px solid var(--border-hairline)' }}
        >
          <span className="field-label" style={{ marginBottom: 0 }}>
            AI 直连引擎配置（可选，密钥仅存在本地浏览器；不填也可直接用零 Key 模式）
          </span>

          <div className="segmented-nav" style={{ alignSelf: 'flex-start' }}>
            <button
              type="button"
              className={`segmented-btn ${provider === 'openai_compatible' ? 'active' : ''}`}
              onClick={() => handleProviderSwitch('openai_compatible')}
            >
              OpenAI / DeepSeek 兼容
            </button>
            <button
              type="button"
              className={`segmented-btn ${provider === 'gemini' ? 'active' : ''}`}
              onClick={() => handleProviderSwitch('gemini')}
            >
              Google Gemini API
            </button>
          </div>

          {provider === 'openai_compatible' && (
            <div>
              <label className="field-label" htmlFor="ai-base-url">
                API Base URL
              </label>
              <input
                id="ai-base-url"
                className="text-input mono"
                value={baseUrl}
                onChange={(e) => setBaseUrl(e.target.value)}
                placeholder="https://api.deepseek.com/v1"
              />
            </div>
          )}

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
              gap: 10
            }}
          >
            <div>
              <label className="field-label" htmlFor="ai-model">
                模型名称
              </label>
              <input
                id="ai-model"
                className="text-input mono"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder={provider === 'gemini' ? 'gemini-2.5-flash' : 'deepseek-chat'}
              />
            </div>
            <div>
              <label className="field-label" htmlFor="ai-key">
                API Key
              </label>
              <input
                id="ai-key"
                type="password"
                className="text-input mono"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="sk-... 或 AIza..."
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-primary btn-sm" onClick={handleSaveAi}>
              保存 AI 配置
            </button>
          </div>
        </div>

        {/* 4. Local Backup & Export */}
        <div
          className="stack-sm"
          style={{ paddingTop: 14, borderTop: '1px solid var(--border-hairline)' }}
        >
          <span className="field-label" style={{ marginBottom: 0 }}>
            本地文件导出与恢复
          </span>
          <div className="row-wrap">
            <button type="button" className="btn btn-soft btn-sm" onClick={onExportJson}>
              <Download size={14} />
              导出整库 JSON 备份
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onImportJson(f);
                if (fileRef.current) fileRef.current.value = '';
              }}
            />
            <button
              type="button"
              className="btn btn-soft btn-sm"
              onClick={() => fileRef.current?.click()}
            >
              <Upload size={14} />
              导入恢复备份
            </button>
            {activeBookTitle && (
              <button type="button" className="btn btn-soft btn-sm" onClick={onExportMarkdown}>
                <FileText size={14} />
                导出《{activeBookTitle}》Markdown
              </button>
            )}
          </div>

          <div className="row-wrap" style={{ marginTop: 6 }}>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                if (window.confirm('恢复为初始《作品与反馈》示范书会覆盖当前本地数据，确认吗？')) {
                  onResetDemo();
                  onClose();
                }
              }}
            >
              <RotateCcw size={13} />
              恢复示范数据
            </button>
            <button
              type="button"
              className="btn btn-danger-soft btn-sm"
              onClick={() => {
                if (window.confirm('确定清空本地全部书籍与笔记吗？建议先导出 JSON 备份。')) {
                  onClearAll();
                  onClose();
                }
              }}
            >
              <Trash2 size={13} />
              清空全部数据
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
