import React from 'react';
import itemsAtlasUrl from '../assets/images/items_atlas.png';
import linhCauUrl from '../assets/images/linh_cau.png';
import { EquipSlot, GameItem } from '../types/game';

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

const ATLAS_COLS = 16;
const ATLAS_ROWS = 6;

interface AtlasSlot {
  row: number;
  col: number;
  filter?: string;
}

function hashString(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

function resolveItemAtlasSlot(item: GameItem): AtlasSlot {
  const tpl = item.templateId || '';

  if (item.category === 'potion') {
    if (item.potionType === 'mana') return { row: 3, col: 1 };
    if (item.potionType === 'rejuv') return { row: 3, col: 2 };
    if (item.potionType === 'stamina') {
      return { row: 3, col: 0, filter: 'hue-rotate(48deg) saturate(1.25) brightness(1.08)' };
    }
    return { row: 3, col: 0 };
  }

  if (item.category === 'socketable') {
    const sid = item.socketableData?.id || tpl;
    if (sid === 'gem_fire') return { row: 4, col: 0 };
    if (sid === 'gem_water') return { row: 4, col: 1 };
    if (sid === 'gem_wood') return { row: 4, col: 2 };
    if (sid === 'gem_metal') return { row: 4, col: 3 };
    if (sid === 'gem_earth') return { row: 4, col: 4 };
    if (sid === 'gem_skull') return { row: 4, col: 6 };
    if (sid === 'rune_tir') return { row: 4, col: 8 };
    if (sid === 'rune_ber') return { row: 4, col: 9 };
    if (sid === 'rune_shael') return { row: 4, col: 10 };
    if (item.socketableData?.kind === 'rune') {
      return { row: 4, col: 8 + (hashString(sid || item.uid) % 8) };
    }
    return { row: 4, col: hashString(sid || item.uid) % 6 };
  }

  if (item.category === 'weapon') {
    if (tpl === 'broad_sword' || tpl === 'doombringer_blade') return { row: 0, col: 0 };
    if (tpl === 'short_sword') return { row: 0, col: 1 };
    if (tpl === 'battle_axe') return { row: 0, col: 2 };
    if (tpl === 'war_scepter') return { row: 0, col: 3 };
    if (tpl === 'archon_staff') return { row: 0, col: 5 };
    if (tpl === 'bone_wand' || tpl === 'arm_king_leoric') return { row: 0, col: 6 };
    if (tpl === 'grim_scythe') return { row: 0, col: 7 };
    if (item.weaponVisual === 'staff') return { row: 0, col: 5 };
    if (item.weaponVisual === 'wand') return { row: 0, col: 6 };
    if (item.weaponVisual === 'axe') return { row: 0, col: 2 };
    if (item.weaponVisual === 'scythe') return { row: 0, col: 7 };
    if (item.weaponVisual === 'mace') return { row: 0, col: 3 };
    return { row: 0, col: 0 };
  }

  if (item.category === 'offhand') {
    if (tpl === 'buckler') return { row: 1, col: 5 };
    if (tpl === 'heraldic_shield' || tpl === 'herald_of_zakarum') return { row: 1, col: 4 };
    if (tpl === 'eldritch_orb' || tpl === 'the_oculus' || item.offhandVisual === 'orb') {
      return { row: 5, col: 5 };
    }
    if (tpl === 'preserved_head' || item.offhandVisual === 'head') return { row: 5, col: 6 };
    return { row: 1, col: 4 };
  }

  if (item.category === 'helm') {
    if (tpl === 'great_helm' || tpl === 'set_immortal_helm' || tpl === 'crown') {
      return { row: 1, col: 1 };
    }
    if (tpl === 'death_mask' || tpl === 'vampire_gaze' || tpl === 'shako_crest') {
      return { row: 1, col: 0 };
    }
    return { row: 1, col: hashString(tpl || item.uid) % 2 };
  }

  if (item.category === 'armor') {
    if (
      tpl === 'archon_plate' ||
      tpl === 'tyraels_enigma' ||
      tpl === 'set_immortal_armor'
    ) {
      return { row: 1, col: 2 };
    }
    return { row: 1, col: 3 };
  }

  if (item.category === 'gloves') return { row: 1, col: 6 };
  if (item.category === 'boots') return { row: 1, col: 7 };
  if (item.category === 'belt') return { row: 1, col: 8 };

  if (item.category === 'amulet') {
    if (tpl === 'jade_amulet') return { row: 2, col: 4 };
    const options = [2, 3, 4, 5];
    return { row: 2, col: options[hashString(tpl || item.uid) % options.length] };
  }

  // Ring
  if (tpl === 'stone_of_jordan') return { row: 2, col: 1 };
  const ringCols = [0, 1, 6];
  return { row: 2, col: ringCols[hashString(tpl || item.uid) % ringCols.length] };
}

/**
 * Hand-painted item artwork rendered from the packed transparent sprite atlas
 */
export const GameItemIcon: React.FC<{ item: GameItem; className?: string }> = ({
  item,
  className = 'w-8 h-8',
}) => {
  const tpl = item.templateId || '';
  if (tpl === 'eldritch_orb' || tpl === 'the_oculus' || item.offhandVisual === 'orb') {
    return (
      <img
        src={linhCauUrl}
        alt={item.name}
        className={`inline-block shrink-0 object-contain ${className}`}
      />
    );
  }

  const { row, col, filter } = resolveItemAtlasSlot(item);
  const posX = (col / (ATLAS_COLS - 1)) * 100;
  const posY = (row / (ATLAS_ROWS - 1)) * 100;

  return (
    <span
      role="img"
      aria-label={item.name}
      className={`inline-block shrink-0 bg-no-repeat ${className}`}
      style={{
        backgroundImage: `url(${itemsAtlasUrl})`,
        backgroundSize: `${ATLAS_COLS * 100}% ${ATLAS_ROWS * 100}%`,
        backgroundPosition: `${posX}% ${posY}%`,
        filter,
      }}
    />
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
