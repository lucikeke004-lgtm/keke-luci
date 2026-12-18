import React from 'react';
import { EquipSlot, GameItem, PotionType } from '../types/game';

/**
 * Custom empty slot silhouettes matching the dark-navy etched paperdoll style
 */
export const EmptySlotSilhouette: React.FC<{
  kind: EquipSlot | 'pouch';
  className?: string;
}> = ({ kind, className = 'w-7 h-7' }) => {
  const stroke = '#566784';
  const fill = '#33425c';

  switch (kind) {
    case 'helm':
      return (
        <svg viewBox="0 0 36 36" className={className} fill="none">
          <path
            d="M18 4C11 4 7 9.5 7 16v11l5.5 3.5V21l3-1.5v7l2.5 2 2.5-2v-7l3 1.5v9.5L29 27V16c0-6.5-4-12-11-12z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M11 16h14" stroke={stroke} strokeWidth="1.2" />
        </svg>
      );
    case 'amulet':
      return (
        <svg viewBox="0 0 36 36" className={className} fill="none">
          <path
            d="M10 6h16v16l-8 8-8-8V6z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M14 13l4-3 4 3-4 6-4-6z" fill="#465978" stroke={stroke} strokeWidth="1.1" />
          <path d="M8 6h20" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'gloves':
      return (
        <svg viewBox="0 0 36 36" className={className} fill="none">
          <path
            d="M7 13c2-4 7-6 11-5 4-1 9 1 11 5l-3 10-5-2-3 4-3-4-5 2-3-10z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M12 10l6 4 6-4" stroke={stroke} strokeWidth="1.2" />
        </svg>
      );
    case 'ring1':
    case 'ring2':
      return (
        <svg viewBox="0 0 36 36" className={className} fill="none">
          <ellipse
            cx="18"
            cy="20"
            rx="9"
            ry="7.5"
            stroke={stroke}
            strokeWidth="3.2"
          />
          <path
            d="M18 7l5 4.5-5 4.5-5-4.5L18 7z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.5"
          />
        </svg>
      );
    case 'armor':
      return (
        <svg viewBox="0 0 36 36" className={className} fill="none">
          <path
            d="M9 8l5-3 4 3 4-3 5 3 3 7-4 2v13H10V17l-4-2 3-7z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M18 11v19M13 15l5 3 5-3" stroke={stroke} strokeWidth="1.2" />
        </svg>
      );
    case 'weapon':
      return (
        <svg viewBox="0 0 36 36" className={className} fill="none">
          <path
            d="M18 4l2.5 5v15h-5V9L18 4z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M11 24h14" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M18 24v7" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="18" cy="31.5" r="2" fill={fill} stroke={stroke} strokeWidth="1.3" />
        </svg>
      );
    case 'belt':
      return (
        <svg viewBox="0 0 36 36" className={className} fill="none">
          <path
            d="M5 17c7-4 19-4 26 0l-2 7c-7-4-15-4-22 0l-2-7z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <rect x="14" y="13" width="8" height="8" rx="1.5" fill="#233046" stroke={stroke} strokeWidth="1.5" />
          <circle cx="18" cy="17" r="1.5" fill={stroke} />
        </svg>
      );
    case 'offhand':
      return (
        <svg viewBox="0 0 36 36" className={className} fill="none">
          <path
            d="M9 7h18v11c0 7-4 11.5-9 14-5-2.5-9-7-9-14V7z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M18 11v15M12 15h12"
            stroke={stroke}
            strokeWidth="1.2"
          />
        </svg>
      );
    case 'boots':
      return (
        <svg viewBox="0 0 36 36" className={className} fill="none">
          <path
            d="M8 7h7v14l4 3v5H7v-4l1-18zM19 9h7v14l4 3v4H19V9z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'pouch':
    default:
      return (
        <svg viewBox="0 0 36 36" className={className} fill="none">
          <path
            d="M14 7h8l-1.5 4h-5L14 7z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.3"
          />
          <path
            d="M15 11h6c4.5 2.5 7 7 6 12.5-.8 4.2-4.5 6-9 6s-8.2-1.8-9-6C8 18 10.5 13.5 15 11z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M13 11.5h10" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
  }
};

/**
 * Crisp painted vector illustration for equipped/backpack items
 */
export const GameItemIcon: React.FC<{ item: GameItem; className?: string }> = ({
  item,
  className = 'w-8 h-8',
}) => {
  const tint = item.tintColor || '#cbd5e1';

  if (item.category === 'potion') {
    const potColors: Record<PotionType, { liquid: string; rim: string }> = {
      hp: { liquid: '#dc2626', rim: '#fca5a5' },
      mana: { liquid: '#2563eb', rim: '#93c5fd' },
      rejuv: { liquid: '#9333ea', rim: '#e9d5ff' },
      stamina: { liquid: '#ca8a04', rim: '#fef08a' },
    };
    const c = potColors[item.potionType ?? 'hp'];
    return (
      <svg viewBox="0 0 36 36" className={className} fill="none">
        <rect x="14" y="4" width="8" height="4" rx="1" fill="#8b6943" stroke="#e6d2a2" strokeWidth="1.1" />
        <path d="M15 8h6v4l6 6.5a8.5 8.5 0 0 1-9 13.5 8.5 8.5 0 0 1-9-13.5L15 12V8z" fill="#172338" stroke="#9db2d1" strokeWidth="1.3" />
        <path d="M11 20.5a7 7 0 0 0 14 0c0-1.5-.8-2.8-2-3.8H13c-1.2 1-2 2.3-2 3.8z" fill={c.liquid} />
        <ellipse cx="18" cy="17" rx="4.5" ry="1.2" fill={c.rim} opacity="0.7" />
      </svg>
    );
  }

  if (item.category === 'socketable') {
    const isRune = item.socketableData?.kind === 'rune';
    if (isRune) {
      return (
        <svg viewBox="0 0 36 36" className={className} fill="none">
          <path d="M10 7l8-3 8 3 3 11-3 11-8 3-8-3-3-11 3-11z" fill="#2c241d" stroke="#d9a453" strokeWidth="1.5" />
          <path d="M18 9v18M13 13l5-4 5 4M13 22l10-6" stroke={tint} strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 36 36" className={className} fill="none">
        <polygon points="18,4 28,12 24,28 12,28 8,12" fill={tint} stroke="#f8fafc" strokeWidth="1.4" />
        <polygon points="18,9 23,14 21,23 15,23 13,14" fill="#ffffff" opacity="0.32" />
      </svg>
    );
  }

  if (item.category === 'weapon') {
    if (item.weaponVisual === 'staff' || item.weaponVisual === 'wand') {
      return (
        <svg viewBox="0 0 36 36" className={className} fill="none">
          <path d="M9 30L24 12" stroke="#855e3c" strokeWidth="3" strokeLinecap="round" />
          <circle cx="25.5" cy="10.5" r="5" fill={tint} stroke="#fde68a" strokeWidth="1.4" />
          <circle cx="25.5" cy="10.5" r="2.2" fill="#ffffff" opacity="0.7" />
        </svg>
      );
    }
    if (item.weaponVisual === 'axe' || item.weaponVisual === 'scythe') {
      return (
        <svg viewBox="0 0 36 36" className={className} fill="none">
          <path d="M10 31L25 8" stroke="#7c5a3c" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M19 6c6 0 11 4 11 10-4-2-7-2-10 0l-1-10z" fill={tint} stroke="#e2e8f0" strokeWidth="1.3" />
        </svg>
      );
    }
    if (item.weaponVisual === 'mace') {
      return (
        <svg viewBox="0 0 36 36" className={className} fill="none">
          <path d="M9 29L22 15" stroke="#78563a" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="24" cy="12" r="5.5" fill={tint} stroke="#fef08a" strokeWidth="1.4" />
          <path d="M24 5v14M17 12h14" stroke="#fef08a" strokeWidth="1.3" />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 36 36" className={className} fill="none">
        <path d="M29 6l-3 7-10 11-4-4L23 9l6-3z" fill={tint} stroke="#f1f5f9" strokeWidth="1.3" strokeLinejoin="round" />
        <path d="M10 18l8 8" stroke="#d4af37" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M13 23l-5 5" stroke="#7c5338" strokeWidth="2.8" strokeLinecap="round" />
        <circle cx="7.5" cy="28.5" r="1.8" fill="#d4af37" />
      </svg>
    );
  }

  if (item.category === 'offhand') {
    if (item.offhandVisual === 'orb') {
      return (
        <svg viewBox="0 0 36 36" className={className} fill="none">
          <circle cx="18" cy="18" r="9.5" fill={tint} stroke="#bae6fd" strokeWidth="1.6" />
          <path d="M13 15c2-3 7-3 9 0" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" opacity="0.7" />
        </svg>
      );
    }
    if (item.offhandVisual === 'head') {
      return (
        <svg viewBox="0 0 36 36" className={className} fill="none">
          <path d="M11 15a7 7 0 1 1 14 0v6l-3 4h-8l-3-4v-6z" fill="#cbd5e1" stroke={tint} strokeWidth="1.5" />
          <circle cx="15" cy="17" r="1.6" fill="#111827" />
          <circle cx="21" cy="17" r="1.6" fill="#111827" />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 36 36" className={className} fill="none">
        <path d="M9 7h18v11c0 6.5-4 10.5-9 13-5-2.5-9-6.5-9-13V7z" fill={tint} stroke="#fde68a" strokeWidth="1.5" />
        <path d="M18 10v16M12 15h12" stroke="#1e293b" strokeWidth="1.8" opacity="0.55" />
      </svg>
    );
  }

  if (item.category === 'helm') {
    return (
      <svg viewBox="0 0 36 36" className={className} fill="none">
        <path
          d="M18 5c-6.5 0-10 4.5-10 11v10l5 3v-7l3-1.5v6l2 1.5 2-1.5v-6l3 1.5v7l5-3V16c0-6.5-3.5-11-10-11z"
          fill={tint}
          stroke="#f8fafc"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (item.category === 'armor') {
    return (
      <svg viewBox="0 0 36 36" className={className} fill="none">
        <path
          d="M9 8l5-3 4 3 4-3 5 3 3 7-4 2v13H10V17l-4-2 3-7z"
          fill={tint}
          stroke="#f1f5f9"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        <path d="M18 10v19" stroke="#1e293b" strokeWidth="1.5" opacity="0.45" />
      </svg>
    );
  }

  if (item.category === 'gloves') {
    return (
      <svg viewBox="0 0 36 36" className={className} fill="none">
        <path
          d="M8 14c2-4 6-5 10-4 4-1 8 0 10 4l-3 9-4-1-3 3-3-3-4 1-3-9z"
          fill={tint}
          stroke="#f1f5f9"
          strokeWidth="1.3"
        />
      </svg>
    );
  }

  if (item.category === 'belt') {
    return (
      <svg viewBox="0 0 36 36" className={className} fill="none">
        <path d="M5 17c7-3.5 19-3.5 26 0l-2 6c-7-3.5-15-3.5-22 0l-2-6z" fill={tint} stroke="#f1f5f9" strokeWidth="1.2" />
        <rect x="14.5" y="13.5" width="7" height="7" rx="1" fill="#eab308" stroke="#fef08a" strokeWidth="1.2" />
      </svg>
    );
  }

  if (item.category === 'boots') {
    return (
      <svg viewBox="0 0 36 36" className={className} fill="none">
        <path d="M8 8h6v13l4 3v4H7v-4l1-16zM19 10h6v13l4 3v3H19V10z" fill={tint} stroke="#f1f5f9" strokeWidth="1.2" />
      </svg>
    );
  }

  if (item.category === 'amulet') {
    return (
      <svg viewBox="0 0 36 36" className={className} fill="none">
        <path d="M11 8c0 5 3.5 9 7 9s7-4 7-9" stroke="#eab308" strokeWidth="1.8" />
        <polygon points="18,15 24,22 18,30 12,22" fill={tint} stroke="#fef08a" strokeWidth="1.4" />
      </svg>
    );
  }

  // Ring
  return (
    <svg viewBox="0 0 36 36" className={className} fill="none">
      <ellipse cx="18" cy="21" rx="8.5" ry="6.5" stroke="#eab308" strokeWidth="3.2" />
      <polygon points="18,8 22.5,12.5 18,17 13.5,12.5" fill={tint} stroke="#fef08a" strokeWidth="1.2" />
    </svg>
  );
};

/**
 * Full-height Hero Silhouette + Sunburst rays background behind the paperdoll
 */
export const PaperdollSilhouetteBackdrop: React.FC = () => (
  <svg
    viewBox="0 0 280 340"
    className="pointer-events-none absolute inset-0 h-full w-full select-none"
    preserveAspectRatio="xMidYMid slice"
    aria-hidden="true"
  >
    <defs>
      <radialGradient id="dollGlow" cx="50%" cy="32%" r="60%">
        <stop offset="0%" stopColor="#355280" stopOpacity="0.34" />
        <stop offset="70%" stopColor="#122139" stopOpacity="0.08" />
        <stop offset="100%" stopColor="#0a1324" stopOpacity="0" />
      </radialGradient>
    </defs>

    <rect width="280" height="340" fill="url(#dollGlow)" />

    {/* Subtle radial sunburst rays behind head/chest */}
    <g stroke="#293d5e" strokeWidth="1" opacity="0.55">
      <line x1="140" y1="86" x2="10" y2="10" />
      <line x1="140" y1="86" x2="70" y2="0" />
      <line x1="140" y1="86" x2="140" y2="0" />
      <line x1="140" y1="86" x2="210" y2="0" />
      <line x1="140" y1="86" x2="270" y2="10" />
      <line x1="140" y1="86" x2="280" y2="75" />
      <line x1="140" y1="86" x2="280" y2="145" />
      <line x1="140" y1="86" x2="270" y2="230" />
      <line x1="140" y1="86" x2="10" y2="230" />
      <line x1="140" y1="86" x2="0" y2="145" />
      <line x1="140" y1="86" x2="0" y2="75" />
    </g>

    {/* Hero body outline silhouette */}
    <path
      d="M140 36
         C124 36 116 48 117 66
         L109 78
         L76 92
         L62 146
         L56 196
         L75 204
         L84 156
         L93 132
         L94 188
         L82 260
         L89 318
         L112 318
         L123 240
         L140 228
         L157 240
         L168 318
         L191 318
         L198 260
         L186 188
         L187 132
         L196 156
         L205 204
         L224 196
         L218 146
         L204 92
         L171 78
         L163 66
         C164 48 156 36 140 36 Z"
      fill="#091222"
      fillOpacity="0.88"
      stroke="#587096"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
  </svg>
);
