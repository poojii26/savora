import React, { useState } from 'react';
import { UtensilsCrossed } from 'lucide-react';
import { CATEGORY_DEFAULT_IMAGES } from '../data/seedData';
import { FoodItem } from '../types';

interface DishVisualProps {
  item: Pick<FoodItem, 'name' | 'image' | 'illustrationKey' | 'category'>;
  className?: string;
}

const ILLUSTRATION_PALETTES: Record<
  string,
  { bg: string; plate: string; accent: string; secondary: string }
> = {
  curry: { bg: '#F4F1EA', plate: '#FFFFFF', accent: '#C2410C', secondary: '#15803D' },
  gnocchi: { bg: '#F3F4F6', plate: '#FFFFFF', accent: '#B91C1C', secondary: '#4D7C0F' },
  katsu: { bg: '#F4F3F0', plate: '#1F2937', accent: '#D97706', secondary: '#DC2626' },
  tacos: { bg: '#EFF5F1', plate: '#FFFFFF', accent: '#15803D', secondary: '#E84A27' },
  tart: { bg: '#F5F3EE', plate: '#FFFFFF', accent: '#047857', secondary: '#B45309' },
  chai: { bg: '#F3F2EF', plate: '#FFFFFF', accent: '#9A3412', secondary: '#CA8A04' },
};

export const DishVisual: React.FC<DishVisualProps> = ({ item, className = '' }) => {
  const [imgError, setImgError] = useState(false);
  const resolvedImage = item.image || CATEGORY_DEFAULT_IMAGES[item.category];

  if (resolvedImage && !imgError) {
    return (
      <img
        src={resolvedImage}
        alt={item.name}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  const key = item.illustrationKey || 'katsu';
  const palette = ILLUSTRATION_PALETTES[key] || ILLUSTRATION_PALETTES.katsu;

  return (
    <div
      className={`w-full h-full flex items-center justify-center relative overflow-hidden bg-[#F5F5F6] dark:bg-[#1D2430] ${className}`}
      aria-label={item.name}
    >
      <svg
        viewBox="0 0 320 240"
        className="w-full h-full"
        role="img"
        aria-label={item.name}
      >
        <defs>
          <radialGradient id={`plateShadow-${key}`} cx="50%" cy="54%" r="42%">
            <stop offset="0%" stopColor="#000000" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect width="320" height="240" fill="transparent" />
        <ellipse cx="160" cy="132" rx="92" ry="80" fill={`url(#plateShadow-${key})`} />

        <circle
          cx="160"
          cy="120"
          r="76"
          fill={palette.plate}
          stroke="#E4E4E7"
          strokeWidth="2"
        />
        <circle
          cx="160"
          cy="120"
          r="62"
          fill="none"
          stroke="#E4E4E7"
          strokeWidth="1"
          strokeDasharray="3 4"
        />

        {key === 'curry' && (
          <g>
            <circle cx="160" cy="120" r="46" fill={palette.accent} opacity="0.9" />
            <circle cx="145" cy="112" r="14" fill="#9A3412" opacity="0.7" />
            <circle cx="174" cy="124" r="12" fill="#EA580C" opacity="0.85" />
            <path
              d="M138 134 Q158 118 182 130"
              stroke="#FEF3C7"
              strokeWidth="4"
              strokeLinecap="round"
              fill="none"
            />
            <ellipse cx="152" cy="106" rx="5" ry="9" transform="rotate(-25 152 106)" fill={palette.secondary} />
            <ellipse cx="166" cy="108" rx="4" ry="8" transform="rotate(30 166 108)" fill={palette.secondary} />
          </g>
        )}

        {key === 'gnocchi' && (
          <g>
            <circle cx="160" cy="120" r="48" fill="#FEF2F2" />
            <circle cx="160" cy="120" r="42" fill={palette.accent} opacity="0.85" />
            <circle cx="144" cy="108" r="10" fill="#FFFBEB" />
            <circle cx="172" cy="112" r="11" fill="#FFFBEB" />
            <circle cx="158" cy="132" r="10" fill="#FFFBEB" />
            <ellipse cx="158" cy="118" rx="6" ry="11" transform="rotate(-18 158 118)" fill={palette.secondary} />
            <ellipse cx="174" cy="129" rx="5" ry="9" transform="rotate(35 174 129)" fill={palette.secondary} />
          </g>
        )}

        {key === 'katsu' && (
          <g>
            <circle cx="160" cy="120" r="48" fill="#7C2D12" opacity="0.88" />
            <path d="M126 122 Q160 144 194 122" stroke="#FDE68A" strokeWidth="3" fill="none" />
            <path d="M130 130 Q160 150 190 130" stroke="#FDE68A" strokeWidth="2.5" fill="none" />
            <rect x="136" y="96" width="22" height="24" rx="5" fill="#FEF3C7" stroke="#D97706" strokeWidth="2" />
            <rect x="164" y="98" width="20" height="22" rx="5" fill="#FEF3C7" stroke="#D97706" strokeWidth="2" />
            <circle cx="152" cy="132" r="7" fill="#15803D" />
            <circle cx="172" cy="132" r="6" fill="#DC2626" />
          </g>
        )}

        {key === 'tacos' && (
          <g>
            <circle cx="160" cy="120" r="48" fill="#F0FDF4" />
            <circle cx="144" cy="116" r="18" fill="#16A34A" opacity="0.85" />
            <circle cx="176" cy="116" r="16" fill="#F59E0B" opacity="0.88" />
            <circle cx="160" cy="136" r="17" fill="#E84A27" opacity="0.85" />
            <circle cx="158" cy="118" r="10" fill="#FEF3C7" />
          </g>
        )}

        {key === 'tart' && (
          <g>
            <circle cx="144" cy="116" r="22" fill="#FDE68A" stroke="#B45309" strokeWidth="2.5" />
            <circle cx="144" cy="116" r="15" fill="#F59E0B" opacity="0.65" />
            <rect x="164" y="106" width="32" height="24" rx="6" fill="#374151" />
            <circle cx="180" cy="118" r="5" fill="#FDE68A" />
            <ellipse cx="162" cy="136" rx="5" ry="10" transform="rotate(42 162 136)" fill={palette.secondary} />
          </g>
        )}

        {key === 'chai' && (
          <g>
            <circle cx="160" cy="120" r="42" fill={palette.accent} opacity="0.85" />
            <circle cx="160" cy="120" r="28" fill="#FEF3C7" opacity="0.4" />
          </g>
        )}
      </svg>

      {imgError && (
        <div className="absolute bottom-2.5 right-2.5 flex items-center gap-1.5 text-[11px] font-medium text-zinc-500 dark:text-zinc-300">
          <UtensilsCrossed className="w-3.5 h-3.5" />
          <span>{item.category}</span>
        </div>
      )}
    </div>
  );
};
