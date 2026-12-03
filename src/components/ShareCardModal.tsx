import React from 'react';
import { Download, X } from 'lucide-react';
import type { ThemeMode, ThemeStyle } from '../types/schema';

export interface ShareCardPayload {
  bookTitle: string;
  badgeText: string;
  quote: string;
  insight: string;
  actionSummary?: string;
}

interface ShareCardModalProps {
  payload: ShareCardPayload;
  themeStyle: ThemeStyle;
  themeMode: ThemeMode;
  onClose: () => void;
  onToast: (msg: string) => void;
}

const CANVAS_PALETTES: Record<
  ThemeStyle,
  Record<
    ThemeMode,
    {
      bgTop: string;
      bgBottom: string;
      surface: string;
      border: string;
      ink: string;
      inkSub: string;
      muted: string;
      accent: string;
      accentSoft: string;
    }
  >
> = {
  paper: {
    light: {
      bgTop: '#FFFDF9',
      bgBottom: '#F5ECE0',
      surface: '#FFFFFF',
      border: 'rgba(45,36,28,0.1)',
      ink: '#201C18',
      inkSub: '#62584D',
      muted: '#988C7E',
      accent: '#D95D39',
      accentSoft: '#FDF0EB'
    },
    dark: {
      bgTop: '#211D19',
      bgBottom: '#141210',
      surface: '#1D1A17',
      border: 'rgba(255,240,224,0.1)',
      ink: '#F5EFE6',
      inkSub: '#B2A699',
      muted: '#7C7064',
      accent: '#EE7A56',
      accentSoft: 'rgba(238,122,86,0.18)'
    }
  },
  craft: {
    light: {
      bgTop: '#FFFFFF',
      bgBottom: '#EEF4FF',
      surface: '#FFFFFF',
      border: 'rgba(17,24,39,0.1)',
      ink: '#111827',
      inkSub: '#525B6B',
      muted: '#8B95A5',
      accent: '#2563EB',
      accentSoft: '#EFF6FF'
    },
    dark: {
      bgTop: '#161B26',
      bgBottom: '#0B0D11',
      surface: '#14171F',
      border: 'rgba(255,255,255,0.1)',
      ink: '#F3F5F9',
      inkSub: '#9CA6B8',
      muted: '#677285',
      accent: '#60A5FA',
      accentSoft: 'rgba(96,165,250,0.18)'
    }
  },
  jade: {
    light: {
      bgTop: '#FFFFFF',
      bgBottom: '#E7F3F0',
      surface: '#FFFFFF',
      border: 'rgba(15,42,37,0.1)',
      ink: '#10211E',
      inkSub: '#4C635F',
      muted: '#829692',
      accent: '#0F766E',
      accentSoft: '#E6F6F4'
    },
    dark: {
      bgTop: '#142220',
      bgBottom: '#0A1110',
      surface: '#121D1B',
      border: 'rgba(210,245,238,0.1)',
      ink: '#ECF6F4',
      inkSub: '#94B0AA',
      muted: '#5F7A74',
      accent: '#2DD4BF',
      accentSoft: 'rgba(45,212,191,0.18)'
    }
  }
};

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const lines: string[] = [];
  let line = '';
  for (const ch of text) {
    if (ch === '\n') {
      lines.push(line);
      line = '';
      continue;
    }
    const test = line + ch;
    if (ctx.measureText(test).width > maxWidth && line.length > 0) {
      lines.push(line);
      line = ch;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export const ShareCardModal: React.FC<ShareCardModalProps> = ({
  payload,
  themeStyle,
  themeMode,
  onClose,
  onToast
}) => {
  const handleDownloadPng = () => {
    const W = 1080;
    const H = 1440;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const p = CANVAS_PALETTES[themeStyle][themeMode];

    // Background gradient
    const grad = ctx.createLinearGradient(0, 0, W * 0.4, H);
    grad.addColorStop(0, p.bgTop);
    grad.addColorStop(1, p.bgBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Subtle top-right ambient circle
    const glow = ctx.createRadialGradient(W - 140, 140, 20, W - 140, 140, 360);
    glow.addColorStop(0, p.accentSoft);
    glow.addColorStop(1, 'transparent');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    const padX = 92;
    const maxW = W - padX * 2;

    // Header
    ctx.fillStyle = p.muted;
    ctx.font = '600 28px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText('ZHIXING · 认知切片', padX, 120);

    // Badge pill
    ctx.font = '600 26px "SF Mono", Menlo, monospace';
    const badgeW = ctx.measureText(payload.badgeText).width + 48;
    drawRoundedRect(ctx, W - padX - badgeW, 84, badgeW, 52, 26);
    ctx.fillStyle = p.accentSoft;
    ctx.fill();
    ctx.fillStyle = p.accent;
    ctx.fillText(payload.badgeText, W - padX - badgeW + 24, 119);

    // Book label
    ctx.fillStyle = p.accent;
    ctx.font = '600 32px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText(`读《${payload.bookTitle}》`, padX, 260);

    // Main Quote
    ctx.fillStyle = p.ink;
    ctx.font = '600 58px "Songti SC", "Noto Serif SC", Georgia, serif';
    const quoteLines = wrapCanvasText(ctx, `“${payload.quote}”`, maxW).slice(0, 6);
    let y = 355;
    quoteLines.forEach((line) => {
      ctx.fillText(line, padX, y);
      y += 84;
    });

    // Divider accent bar
    y += 18;
    drawRoundedRect(ctx, padX, y, 88, 7, 4);
    ctx.fillStyle = p.accent;
    ctx.fill();

    // Insight prose
    y += 66;
    ctx.fillStyle = p.inkSub;
    ctx.font = '400 34px -apple-system, "PingFang SC", sans-serif';
    const insightLines = wrapCanvasText(ctx, payload.insight, maxW).slice(0, 5);
    insightLines.forEach((line) => {
      ctx.fillText(line, padX, y);
      y += 54;
    });

    // Bottom Action Box if present
    if (payload.actionSummary) {
      const boxY = H - 380;
      drawRoundedRect(ctx, padX, boxY, maxW, 196, 28);
      ctx.fillStyle = p.surface;
      ctx.fill();
      ctx.strokeStyle = p.border;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = p.accent;
      ctx.font = '600 28px -apple-system, "PingFang SC", sans-serif';
      ctx.fillText('我的知行行动', padX + 36, boxY + 58);

      ctx.fillStyle = p.ink;
      ctx.font = '400 30px -apple-system, "PingFang SC", sans-serif';
      const actLines = wrapCanvasText(ctx, payload.actionSummary, maxW - 72).slice(0, 2);
      actLines.forEach((line, idx) => {
        ctx.fillText(line, padX + 36, boxY + 114 + idx * 46);
      });
    }

    // Footer
    ctx.strokeStyle = p.border;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padX, H - 130);
    ctx.lineTo(W - padX, H - 130);
    ctx.stroke();

    ctx.fillStyle = p.muted;
    ctx.font = '500 26px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText('知行书房 · ZhiXing Reading', padX, H - 78);

    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '.');
    ctx.font = '500 26px "SF Mono", Menlo, monospace';
    const dw = ctx.measureText(dateStr).width;
    ctx.fillText(dateStr, W - padX - dw, H - 78);

    const link = document.createElement('a');
    link.download = `zhixing-${payload.bookTitle}-${Date.now().toString(36)}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    onToast('已导出 1080×1440 高清小红书认知卡 PNG');
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="stack-md"
        style={{ width: '100%', maxWidth: 400 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="poster-card">
          <div className="row-between">
            <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--ink-muted)', letterSpacing: '0.06em' }}>
              ZHIXING · 认知切片
            </span>
            <span className="badge badge-accent mono">{payload.badgeText}</span>
          </div>

          <div className="stack-sm" style={{ margin: '14px 0' }}>
            <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--accent)' }}>
              读《{payload.bookTitle}》
            </div>
            <div
              className="serif"
              style={{
                fontSize: 21,
                fontWeight: 600,
                lineHeight: 1.45,
                color: 'var(--ink-primary)'
              }}
            >
              “{payload.quote}”
            </div>
            <div style={{ width: 34, height: 3, borderRadius: 4, background: 'var(--accent)' }} />
            <p
              style={{
                margin: 0,
                fontSize: 13.5,
                lineHeight: 1.65,
                color: 'var(--ink-secondary)'
              }}
            >
              {payload.insight}
            </p>
          </div>

          {payload.actionSummary && (
            <div
              style={{
                padding: '12px 14px',
                borderRadius: 14,
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-hairline)',
                fontSize: 12.5,
                lineHeight: 1.55
              }}
            >
              <div style={{ fontWeight: 600, color: 'var(--accent)', marginBottom: 4 }}>
                我的知行行动
              </div>
              <div style={{ color: 'var(--ink-primary)' }}>{payload.actionSummary}</div>
            </div>
          )}

          <div
            className="row-between"
            style={{
              paddingTop: 12,
              marginTop: 10,
              borderTop: '1px solid var(--border-hairline)',
              fontSize: 11.5,
              color: 'var(--ink-muted)'
            }}
          >
            <span>知行书房 · ZhiXing</span>
            <span className="mono">{new Date().toISOString().slice(0, 10).replace(/-/g, '.')}</span>
          </div>
        </div>

        <div className="row-wrap" style={{ justifyContent: 'center' }}>
          <button type="button" className="btn btn-primary" onClick={handleDownloadPng}>
            <Download size={15} />
            下载高清 PNG（3:4）
          </button>
          <button type="button" className="btn btn-soft" onClick={onClose}>
            <X size={15} />
            关闭
          </button>
        </div>
      </div>
    </div>
  );
};
