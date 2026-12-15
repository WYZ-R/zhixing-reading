import React from 'react';
import { Layers, Archive, PenLine, LucideIcon } from 'lucide-react';

export type ActiveTab = 'today' | 'box' | 'create';

interface BottomNavProps {
  activeTab: ActiveTab;
  onChange: (tab: ActiveTab) => void;
  dueCount: number;
  totalCount: number;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onChange,
  dueCount,
  totalCount,
}) => {
  const items: {
    id: ActiveTab;
    label: string;
    icon: LucideIcon;
    badge?: number;
  }[] = [
    { id: 'today', label: '今日', icon: Layers, badge: dueCount > 0 ? dueCount : undefined },
    { id: 'box', label: '卡盒', icon: Archive, badge: totalCount > 0 ? totalCount : undefined },
    { id: 'create', label: '新建 / 导入', icon: PenLine },
  ];

  return (
    <nav
      aria-label="主导航"
      className="fixed bottom-0 inset-x-0 z-30 bg-card/95 backdrop-blur-md border-t border-line safe-bottom"
    >
      <div className="max-w-lg mx-auto grid grid-cols-3 px-2 py-1">
        {items.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChange(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`min-h-[52px] rounded-xl flex flex-col items-center justify-center gap-0.5 transition-colors relative ${
                active ? 'text-ink font-semibold' : 'text-ink-muted hover:text-ink-secondary'
              }`}
            >
              <span className="relative flex items-center justify-center">
                <Icon className="w-[20px] h-[20px]" strokeWidth={active ? 2 : 1.65} />
                {item.id === 'today' && item.badge !== undefined && (
                  <span className="absolute -top-1.5 -right-3.5 min-w-[16px] h-4 px-1 rounded-full bg-analyze-bg text-analyze-text border border-analyze-border text-[10px] font-medium flex items-center justify-center leading-none">
                    {item.badge > 99 ? '99+' : item.badge}
                  </span>
                )}
              </span>
              <span className="text-[11px] tracking-wide flex items-center gap-1">
                {item.label}
                {item.id === 'box' && item.badge !== undefined && (
                  <span className="text-[10px] opacity-65 font-normal">({item.badge})</span>
                )}
              </span>
              {active && (
                <span
                  className="absolute top-0 left-1/2 -translate-x-1/2 w-7 h-[2px] rounded-full bg-ink"
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
