import React from 'react';
import { BookOpen, PenLine, Sparkles } from 'lucide-react';
import { CategoryBadge } from './CategoryBadge';

interface EmptyStateProps {
  onLoadSeeds: () => void;
  onGoCreate: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ onLoadSeeds, onGoCreate }) => {
  return (
    <div className="py-6 animate-paper-in">
      {/* Stacked tactile index card motif */}
      <div className="relative mx-auto max-w-sm mb-7 pt-3">
        <div
          className="absolute inset-x-5 top-0 h-16 rounded-2xl bg-card/70 border border-line/90 -rotate-1"
          aria-hidden="true"
        />
        <div
          className="absolute inset-x-2.5 top-1.5 h-16 rounded-2xl bg-card/90 border border-line rotate-[0.8deg]"
          aria-hidden="true"
        />
        <div className="relative index-card p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <span className="text-[11px] uppercase tracking-[0.14em] text-ink-muted font-medium">
              INDEX CARD · 001
            </span>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-see-text/60" />
              <span className="w-2 h-2 rounded-full bg-analyze-text/60" />
              <span className="w-2 h-2 rounded-full bg-act-text/60" />
            </div>
          </div>

          <h1 className="font-serif text-[22px] font-semibold text-ink leading-snug mb-2.5">
            把读过的书，拆成手边能用的索引卡
          </h1>
          <p className="text-sm text-ink-secondary leading-relaxed mb-5">
            不按书目囤笔记，只存最小概念卡。用大白话讲透、补一个自己的生活例子，再按 1 / 3 / 7 / 15 / 30 天节拍提取内化。
          </p>

          <div className="border-t border-line pt-4 flex flex-wrap gap-2">
            <CategoryBadge category="see" compact />
            <CategoryBadge category="analyze" compact />
            <CategoryBadge category="act" compact />
          </div>
        </div>
      </div>

      {/* Primary actions */}
      <div className="space-y-3 max-w-sm mx-auto">
        <button
          type="button"
          onClick={onLoadSeeds}
          className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-ink text-card text-sm font-medium hover:bg-ink/90 active:scale-[0.99] transition-all flex items-center justify-center gap-2 shadow-card"
        >
          <Sparkles className="w-4 h-4 shrink-0" strokeWidth={1.75} />
          <span>一键载入 3 张示例卡体验</span>
        </button>

        <p className="text-center text-xs text-ink-muted px-2">
          含《自私的基因》《心流》《金字塔原理》，覆盖三类用途与待实战动作
        </p>

        <button
          type="button"
          onClick={onGoCreate}
          className="w-full min-h-[46px] px-5 py-3 rounded-xl bg-card border border-line text-ink text-sm font-medium hover:border-[#D5CCBE] active:scale-[0.99] transition-all flex items-center justify-center gap-2"
        >
          <PenLine className="w-4 h-4 text-ink-secondary shrink-0" strokeWidth={1.75} />
          <span>从空白开始，10 秒新建第一张卡</span>
        </button>
      </div>

      {/* Quiet local-first note */}
      <div className="mt-8 max-w-sm mx-auto px-4 py-3 rounded-xl border border-line/80 bg-card/50 flex items-start gap-2.5 text-xs text-ink-secondary">
        <BookOpen className="w-4 h-4 text-ink-muted shrink-0 mt-0.5" strokeWidth={1.75} />
        <p className="leading-relaxed">
          所有卡片仅存于当前设备本地，随时可从右上角导出完整 JSON 备份；也支持复制内置 Prompt 让外部 AI 帮你整理后粘贴入库。
        </p>
      </div>
    </div>
  );
};
