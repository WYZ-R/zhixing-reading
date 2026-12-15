import React from 'react';
import { SlidersHorizontal } from 'lucide-react';

interface TopHeaderProps {
  onOpenSettings: () => void;
}

export const TopHeader: React.FC<TopHeaderProps> = ({ onOpenSettings }) => {
  return (
    <header className="sticky top-0 z-30 bg-paper/90 backdrop-blur-md border-b border-line/80 safe-top">
      <div className="max-w-lg mx-auto px-4 h-14 flex items-center justify-between">
        <div className="flex items-baseline gap-2 min-w-0">
          <span className="font-serif text-lg font-semibold tracking-tight text-ink">
            CardLoop
          </span>
          <span className="text-xs text-ink-muted tracking-wide">知行索引卡</span>
        </div>

        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="数据与备份设置"
          title="数据与备份"
          className="w-11 h-11 -mr-2 rounded-xl flex items-center justify-center text-ink-secondary hover:text-ink hover:bg-card/80 active:bg-line/40 transition-colors"
        >
          <SlidersHorizontal className="w-[19px] h-[19px]" strokeWidth={1.75} />
        </button>
      </div>
    </header>
  );
};
