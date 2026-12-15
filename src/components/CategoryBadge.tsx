import React from 'react';
import { CARD_CATEGORIES, CATEGORY_META, CardCategory } from '../types/card';

interface CategoryBadgeProps {
  category: CardCategory;
  compact?: boolean;
  className?: string;
}

export const CategoryBadge: React.FC<CategoryBadgeProps> = ({
  category,
  compact = false,
  className = '',
}) => {
  const meta = CATEGORY_META[category];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md font-medium whitespace-nowrap ${
        meta.badgeClass
      } ${compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'} ${className}`}
    >
      <span
        className="w-1.5 h-1.5 rounded-full shrink-0"
        style={{ backgroundColor: meta.dotColor }}
        aria-hidden="true"
      />
      <span>{compact ? meta.shortLabel : meta.label}</span>
    </span>
  );
};

interface CategorySelectorProps {
  value: CardCategory;
  onChange: (category: CardCategory) => void;
  compact?: boolean;
}

export const CategorySelector: React.FC<CategorySelectorProps> = ({
  value,
  onChange,
  compact = false,
}) => {
  if (compact) {
    return (
      <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="用途分类">
        {CARD_CATEGORIES.map((cat) => {
          const meta = CATEGORY_META[cat];
          const selected = value === cat;
          return (
            <button
              key={cat}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(cat)}
              className={`min-h-[44px] px-2 py-2 rounded-xl border text-xs font-medium transition-all flex items-center justify-center gap-1.5 ${
                selected
                  ? meta.activeButtonClass
                  : 'bg-card border-line text-ink-secondary hover:border-[#D7CEC0]'
              }`}
            >
              <span
                className="w-1.5 h-1.5 rounded-full shrink-0"
                style={{ backgroundColor: meta.dotColor }}
              />
              <span>{meta.shortLabel}</span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="space-y-2" role="radiogroup" aria-label="按大脑用途分类">
      {CARD_CATEGORIES.map((cat) => {
        const meta = CATEGORY_META[cat];
        const selected = value === cat;
        return (
          <button
            key={cat}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(cat)}
            className={`w-full min-h-[52px] px-4 py-3 rounded-xl border text-left transition-all flex items-start gap-3 ${
              selected
                ? meta.activeButtonClass
                : 'bg-card border-line text-ink hover:border-[#D7CEC0]'
            }`}
          >
            <span
              className="w-2.5 h-2.5 rounded-full mt-1.5 shrink-0"
              style={{ backgroundColor: meta.dotColor }}
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-sm font-semibold">{meta.label}</span>
                <span className="text-[11px] opacity-75">{meta.abstractMapping}</span>
              </div>
              <p className="text-xs opacity-80 mt-0.5 leading-relaxed">{meta.hint}</p>
            </div>
          </button>
        );
      })}
    </div>
  );
};
