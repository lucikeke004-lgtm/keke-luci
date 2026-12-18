import { ElementType } from '../types/game';

export type NguHanhElement = Exclude<ElementType, 'physical'>;

export interface ElementMeta {
  id: ElementType;
  name: string;
  shortName: string;
  color: string;
  bgTint: string;
  borderTint: string;
  counters?: NguHanhElement;
  effectDesc: string;
}

export const NGU_HANH_LIST: ElementMeta[] = [
  {
    id: 'metal',
    name: 'Hệ Kim',
    shortName: 'Kim',
    color: '#fbbf24',
    bgTint: '#1f1a0c',
    borderTint: '#785a1c',
    counters: 'wood',
    effectDesc: 'Kim khắc Mộc (+35% ST) · Sắc bén xuyên giáp',
  },
  {
    id: 'wood',
    name: 'Hệ Mộc',
    shortName: 'Mộc',
    color: '#4ade80',
    bgTint: '#0d1d12',
    borderTint: '#1e5430',
    counters: 'earth',
    effectDesc: 'Mộc khắc Thổ (+35% ST) · Độc tố rút máu liên tục',
  },
  {
    id: 'water',
    name: 'Hệ Thủy',
    shortName: 'Thủy',
    color: '#38bdf8',
    bgTint: '#0d1929',
    borderTint: '#1e456e',
    counters: 'fire',
    effectDesc: 'Thủy khắc Hỏa (+35% ST) · Hàn thủy làm chậm 45%',
  },
  {
    id: 'fire',
    name: 'Hệ Hỏa',
    shortName: 'Hỏa',
    color: '#fb923c',
    bgTint: '#22100d',
    borderTint: '#6e2a1b',
    counters: 'metal',
    effectDesc: 'Hỏa khắc Kim (+35% ST) · Liệt hỏa bùng nổ mạnh',
  },
  {
    id: 'earth',
    name: 'Hệ Thổ',
    shortName: 'Thổ',
    color: '#d97706',
    bgTint: '#1e160d',
    borderTint: '#6b471b',
    counters: 'water',
    effectDesc: 'Thổ khắc Thủy (+35% ST) · Chấn động giảm tốc & thủ vững',
  },
];

export const ELEMENT_MAP: Record<ElementType, ElementMeta> = {
  physical: {
    id: 'physical',
    name: 'Vật Lý',
    shortName: 'Vật Lý',
    color: '#e5e7eb',
    bgTint: '#17171b',
    borderTint: '#3f3f46',
    effectDesc: 'Sát thương vũ khí thuần túy',
  },
  metal: NGU_HANH_LIST[0],
  wood: NGU_HANH_LIST[1],
  water: NGU_HANH_LIST[2],
  fire: NGU_HANH_LIST[3],
  earth: NGU_HANH_LIST[4],
};

/**
 * Ngũ Hành Tương Khắc:
 * Kim khắc Mộc, Mộc khắc Thổ, Thổ khắc Thủy, Thủy khắc Hỏa, Hỏa khắc Kim.
 */
export function getNguHanhMultiplier(
  attacker: ElementType,
  defender: ElementType
): { mult: number; relation: 'counter' | 'weak' | 'neutral' } {
  if (attacker === 'physical' || defender === 'physical') {
    return { mult: 1, relation: 'neutral' };
  }
  const atkMeta = ELEMENT_MAP[attacker];
  const defMeta = ELEMENT_MAP[defender];
  if (atkMeta.counters === defender) {
    return { mult: 1.35, relation: 'counter' };
  }
  if (defMeta.counters === attacker) {
    return { mult: 0.8, relation: 'weak' };
  }
  return { mult: 1, relation: 'neutral' };
}
