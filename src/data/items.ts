import {
  ElementType,
  EquipSlot,
  GameItem,
  HeroClass,
  ItemCategory,
  ItemRarity,
  ItemStats,
  PotionType,
  SocketableItem,
  WeaponVisual,
  OffhandVisual,
  ArmorVisual,
  HelmVisual,
} from '../types/game';

export const MAX_INVENTORY_SIZE = 200;

let uidSeq = 1;
export function nextUid(prefix = 'itm'): string {
  uidSeq += 1;
  return `${prefix}_${Date.now().toString(36)}_${uidSeq}`;
}

export interface BaseTemplate {
  id: string;
  baseName: string;
  category: ItemCategory;
  minLevel: number;
  strReq: number;
  dexReq: number;
  baseStats: ItemStats;
  maxSockets: number;
  weaponVisual?: WeaponVisual;
  offhandVisual?: OffhandVisual;
  armorVisual?: ArmorVisual;
  helmVisual?: HelmVisual;
  tintColor?: string;
}

export const BASE_ITEMS: BaseTemplate[] = [
  // Weapons
  {
    id: 'short_sword',
    baseName: 'Đoản Kiếm',
    category: 'weapon',
    minLevel: 1,
    strReq: 0,
    dexReq: 0,
    baseStats: { minDmg: 6, maxDmg: 12 },
    maxSockets: 2,
    weaponVisual: 'sword',
    tintColor: '#cbd5e1',
  },
  {
    id: 'broad_sword',
    baseName: 'Đại Kiếm',
    category: 'weapon',
    minLevel: 4,
    strReq: 25,
    dexReq: 0,
    baseStats: { minDmg: 13, maxDmg: 24 },
    maxSockets: 3,
    weaponVisual: 'sword',
    tintColor: '#e2e8f0',
  },
  {
    id: 'battle_axe',
    baseName: 'Chiến Phủ',
    category: 'weapon',
    minLevel: 5,
    strReq: 32,
    dexReq: 0,
    baseStats: { minDmg: 16, maxDmg: 30, attackSpeed: -5 },
    maxSockets: 3,
    weaponVisual: 'axe',
    tintColor: '#94a3b8',
  },
  {
    id: 'war_scepter',
    baseName: 'Quyền Trượng Chiến',
    category: 'weapon',
    minLevel: 3,
    strReq: 20,
    dexReq: 0,
    baseStats: { minDmg: 11, maxDmg: 20, spellPower: 12 },
    maxSockets: 2,
    weaponVisual: 'mace',
    tintColor: '#eab308',
  },
  {
    id: 'bone_wand',
    baseName: 'Ma Trượng Xương',
    category: 'weapon',
    minLevel: 1,
    strReq: 0,
    dexReq: 0,
    baseStats: { minDmg: 5, maxDmg: 10, spellPower: 18, mana: 15 },
    maxSockets: 2,
    weaponVisual: 'wand',
    tintColor: '#e7e5e4',
  },
  {
    id: 'grim_scythe',
    baseName: 'Lưỡi Hái Tử Thần',
    category: 'weapon',
    minLevel: 7,
    strReq: 34,
    dexReq: 22,
    baseStats: { minDmg: 20, maxDmg: 38, critChance: 6 },
    maxSockets: 3,
    weaponVisual: 'scythe',
    tintColor: '#9ca3af',
  },
  {
    id: 'archon_staff',
    baseName: 'Pháp Trượng Cổ Đại',
    category: 'weapon',
    minLevel: 2,
    strReq: 0,
    dexReq: 0,
    baseStats: { minDmg: 8, maxDmg: 15, spellPower: 26, castRate: 10, mana: 25 },
    maxSockets: 3,
    weaponVisual: 'staff',
    tintColor: '#60a5fa',
  },
  // Offhands
  {
    id: 'buckler',
    baseName: 'Khiên Nhỏ',
    category: 'offhand',
    minLevel: 1,
    strReq: 12,
    dexReq: 0,
    baseStats: { defense: 14, blockChance: 16 },
    maxSockets: 2,
    offhandVisual: 'shield',
    tintColor: '#a8a29e',
  },
  {
    id: 'heraldic_shield',
    baseName: 'Thánh Thuẫn',
    category: 'offhand',
    minLevel: 5,
    strReq: 28,
    dexReq: 0,
    baseStats: { defense: 32, blockChance: 24, metalRes: 10, waterRes: 10, fireRes: 10, earthRes: 10 },
    maxSockets: 3,
    offhandVisual: 'shield',
    tintColor: '#d4af37',
  },
  {
    id: 'eldritch_orb',
    baseName: 'Linh Cầu Huyền Bí',
    category: 'offhand',
    minLevel: 2,
    strReq: 0,
    dexReq: 0,
    baseStats: { mana: 28, spellPower: 20, castRate: 10 },
    maxSockets: 2,
    offhandVisual: 'orb',
    tintColor: '#38bdf8',
  },
  {
    id: 'preserved_head',
    baseName: 'Đầu Lâu Phù Chú',
    category: 'offhand',
    minLevel: 2,
    strReq: 0,
    dexReq: 0,
    baseStats: { defense: 10, mana: 20, woodRes: 18, spellPower: 16 },
    maxSockets: 2,
    offhandVisual: 'head',
    tintColor: '#4ade80',
  },
  // Helms
  {
    id: 'leather_cap',
    baseName: 'Mũ Vải',
    category: 'helm',
    minLevel: 1,
    strReq: 0,
    dexReq: 0,
    baseStats: { defense: 10 },
    maxSockets: 2,
    helmVisual: 'cap',
    tintColor: '#926c47',
  },
  {
    id: 'great_helm',
    baseName: 'Đại Khôi Giáp',
    category: 'helm',
    minLevel: 4,
    strReq: 24,
    dexReq: 0,
    baseStats: { defense: 26 },
    maxSockets: 2,
    helmVisual: 'helm',
    tintColor: '#94a3b8',
  },
  {
    id: 'crown',
    baseName: 'Vương Miện Chiến',
    category: 'helm',
    minLevel: 7,
    strReq: 28,
    dexReq: 0,
    baseStats: { defense: 36, allSkills: 0 },
    maxSockets: 3,
    helmVisual: 'crown',
    tintColor: '#eab308',
  },
  {
    id: 'death_mask',
    baseName: 'Mặt Nạ Tử Thần',
    category: 'helm',
    minLevel: 6,
    strReq: 20,
    dexReq: 0,
    baseStats: { defense: 30, mana: 15 },
    maxSockets: 3,
    helmVisual: 'skull',
    tintColor: '#d6d3d1',
  },
  // Armor
  {
    id: 'quilted_armor',
    baseName: 'Áo Vải Bông',
    category: 'armor',
    minLevel: 1,
    strReq: 0,
    dexReq: 0,
    baseStats: { defense: 18 },
    maxSockets: 2,
    armorVisual: 'tunic',
    tintColor: '#6b5344',
  },
  {
    id: 'ring_mail',
    baseName: 'Giáp Xích',
    category: 'armor',
    minLevel: 3,
    strReq: 22,
    dexReq: 0,
    baseStats: { defense: 38 },
    maxSockets: 3,
    armorVisual: 'chain',
    tintColor: '#9ca3af',
  },
  {
    id: 'archon_plate',
    baseName: 'Chiến Giáp Cổ Đại',
    category: 'armor',
    minLevel: 7,
    strReq: 38,
    dexReq: 0,
    baseStats: { defense: 74 },
    maxSockets: 3,
    armorVisual: 'plate',
    tintColor: '#cbd5e1',
  },
  {
    id: 'mage_robe',
    baseName: 'Pháp Bào Huyền Bí',
    category: 'armor',
    minLevel: 4,
    strReq: 10,
    dexReq: 0,
    baseStats: { defense: 34, mana: 25, castRate: 8 },
    maxSockets: 3,
    armorVisual: 'robe',
    tintColor: '#3b82f6',
  },
  // Gloves, Belt, Boots, Jewelry
  {
    id: 'leather_gloves',
    baseName: 'Găng Tay Da',
    category: 'gloves',
    minLevel: 1,
    strReq: 0,
    dexReq: 0,
    baseStats: { defense: 10, attackSpeed: 5 },
    maxSockets: 0,
  },
  {
    id: 'war_gauntlets',
    baseName: 'Hộ Uyển Chiến',
    category: 'gloves',
    minLevel: 5,
    strReq: 24,
    dexReq: 0,
    baseStats: { defense: 24, str: 3, attackSpeed: 8 },
    maxSockets: 0,
  },
  {
    id: 'plated_belt',
    baseName: 'Đai Lưng Thép',
    category: 'belt',
    minLevel: 1,
    strReq: 0,
    dexReq: 0,
    baseStats: { defense: 12, hp: 15 },
    maxSockets: 0,
  },
  {
    id: 'war_belt',
    baseName: 'Đai Lưng Tinh Thép',
    category: 'belt',
    minLevel: 5,
    strReq: 22,
    dexReq: 0,
    baseStats: { defense: 28, vit: 4, hp: 25 },
    maxSockets: 0,
  },
  {
    id: 'heavy_boots',
    baseName: 'Giày Chiến Nặng',
    category: 'boots',
    minLevel: 1,
    strReq: 0,
    dexReq: 0,
    baseStats: { defense: 10, moveSpeed: 10 },
    maxSockets: 0,
  },
  {
    id: 'war_boots',
    baseName: 'Chiến Hài',
    category: 'boots',
    minLevel: 5,
    strReq: 22,
    dexReq: 0,
    baseStats: { defense: 26, moveSpeed: 20 },
    maxSockets: 0,
  },
  {
    id: 'gold_ring',
    baseName: 'Nhẫn',
    category: 'ring',
    minLevel: 1,
    strReq: 0,
    dexReq: 0,
    baseStats: { magicFind: 6 },
    maxSockets: 0,
  },
  {
    id: 'jade_amulet',
    baseName: 'Dây Chuyền',
    category: 'amulet',
    minLevel: 2,
    strReq: 0,
    dexReq: 0,
    baseStats: { allSkills: 0, fireRes: 6, waterRes: 6, earthRes: 6 },
    maxSockets: 0,
  },
];

interface AffixDef {
  name: string;
  isPrefix: boolean;
  allowed: ItemCategory[];
  stats: (tier: number) => ItemStats;
  label: (tier: number) => string;
  glow?: ElementType;
}

const AFFIX_POOL: AffixDef[] = [
  {
    name: 'Tàn Bạo',
    isPrefix: true,
    allowed: ['weapon'],
    stats: (t) => ({ minDmg: 4 * t, maxDmg: 9 * t }),
    label: (t) => `+${4 * t}-${9 * t} Sát thương Vật lý`,
  },
  {
    name: 'Hoàng Kim',
    isPrefix: true,
    allowed: ['weapon', 'ring', 'amulet'],
    stats: (t) => ({ metalDmg: 8 * t }),
    label: (t) => `+${8 * t} Sát thương Hệ Kim`,
    glow: 'metal',
  },
  {
    name: 'Thanh Mộc',
    isPrefix: true,
    allowed: ['weapon', 'gloves', 'ring'],
    stats: (t) => ({ woodDmg: 6 * t }),
    label: (t) => `+${6 * t} Sát thương Hệ Mộc`,
    glow: 'wood',
  },
  {
    name: 'Hàn Thủy',
    isPrefix: true,
    allowed: ['weapon', 'ring', 'amulet', 'offhand'],
    stats: (t) => ({ waterDmg: 6 * t }),
    label: (t) => `+${6 * t} Sát thương Hệ Thủy`,
    glow: 'water',
  },
  {
    name: 'Liệt Hỏa',
    isPrefix: true,
    allowed: ['weapon', 'ring', 'amulet', 'gloves'],
    stats: (t) => ({ fireDmg: 7 * t }),
    label: (t) => `+${7 * t} Sát thương Hệ Hỏa`,
    glow: 'fire',
  },
  {
    name: 'Hậu Thổ',
    isPrefix: true,
    allowed: ['weapon', 'belt', 'offhand', 'boots'],
    stats: (t) => ({ earthDmg: 7 * t, defense: 6 * t }),
    label: (t) => `+${7 * t} Sát thương Hệ Thổ, +${6 * t} Giáp`,
    glow: 'earth',
  },
  {
    name: 'Huyền Thuật',
    isPrefix: true,
    allowed: ['weapon', 'offhand', 'helm', 'amulet'],
    stats: (t) => ({ spellPower: 10 * t, mana: 12 * t }),
    label: (t) => `+${10 * t}% Sức mạnh Phép, +${12 * t} Năng lượng`,
  },
  {
    name: 'Thần Thánh',
    isPrefix: true,
    allowed: ['helm', 'armor', 'offhand', 'belt', 'boots', 'gloves'],
    stats: (t) => ({ defense: 14 * t }),
    label: (t) => `+${14 * t} Giáp Phòng Thủ`,
  },
  {
    name: 'Ngũ Hành',
    isPrefix: true,
    allowed: ['armor', 'helm', 'offhand', 'amulet', 'ring'],
    stats: (t) => ({ metalRes: 8 * t, woodRes: 8 * t, waterRes: 8 * t, fireRes: 8 * t, earthRes: 8 * t }),
    label: (t) => `+${8 * t}% Tất cả Kháng Ngũ Hành`,
  },
  {
    name: 'Cự Lực',
    isPrefix: false,
    allowed: ['weapon', 'armor', 'helm', 'gloves', 'belt', 'ring', 'amulet'],
    stats: (t) => ({ str: 3 * t }),
    label: (t) => `+${3 * t} Sức Mạnh`,
  },
  {
    name: 'Linh Xảo',
    isPrefix: false,
    allowed: ['weapon', 'gloves', 'boots', 'ring', 'amulet'],
    stats: (t) => ({ dex: 3 * t, critChance: 2 * t }),
    label: (t) => `+${3 * t} Nhanh Nhẹn, +${2 * t}% Chí Mạng`,
  },
  {
    name: 'Trường Thọ',
    isPrefix: false,
    allowed: ['armor', 'helm', 'belt', 'offhand', 'amulet', 'ring'],
    stats: (t) => ({ hp: 22 * t, vit: 2 * t }),
    label: (t) => `+${22 * t} Máu Tối Đa, +${2 * t} Thể Lực`,
  },
  {
    name: 'Thần Tốc',
    isPrefix: false,
    allowed: ['weapon', 'gloves'],
    stats: (t) => ({ attackSpeed: 8 * t }),
    label: (t) => `+${8 * t}% Tốc Độ Đánh`,
  },
  {
    name: 'Pháp Sư',
    isPrefix: false,
    allowed: ['weapon', 'offhand', 'amulet', 'ring', 'helm'],
    stats: (t) => ({ castRate: 8 * t, ene: 3 * t }),
    label: (t) => `+${8 * t}% Tốc Độ Thi Triển, +${3 * t} Trí Lực`,
  },
  {
    name: 'Hút Huyết',
    isPrefix: false,
    allowed: ['weapon', 'ring', 'gloves'],
    stats: (t) => ({ lifeSteal: 2 * t }),
    label: (t) => `${2 * t}% Hút Máu`,
  },
  {
    name: 'Hút Hồn',
    isPrefix: false,
    allowed: ['weapon', 'ring', 'amulet', 'offhand'],
    stats: (t) => ({ manaSteal: 2 * t }),
    label: (t) => `${2 * t}% Hút Năng Lượng`,
  },
  {
    name: 'May Mắn',
    isPrefix: false,
    allowed: ['helm', 'boots', 'gloves', 'ring', 'amulet'],
    stats: (t) => ({ magicFind: 12 * t }),
    label: (t) => `+${12 * t}% May Mắn Tìm Đồ`,
  },
  {
    name: 'Phi Hành',
    isPrefix: false,
    allowed: ['boots'],
    stats: (t) => ({ moveSpeed: 10 * t }),
    label: (t) => `+${10 * t}% Tốc Độ Chạy`,
  },
  {
    name: 'Quang Minh',
    isPrefix: false,
    allowed: ['helm', 'amulet', 'ring', 'offhand'],
    stats: (t) => ({ lightRadius: t }),
    label: (t) => `+${t} Bán Kính Ánh Sáng`,
  },
];

const RARE_FIRST_WORDS = ['Huyết', 'Diệt', 'Hồn', 'U Minh', 'Ảnh', 'Lôi', 'Cốt', 'Độc', 'Cổ', 'Xà', 'Ma', 'Oan'];
const RARE_SECOND_WORDS = ['Kiếm', 'Ca', 'Hộ', 'Ấn', 'Tâm', 'Gai', 'Thuẫn', 'Bào', 'Trảo', 'Bộ', 'Hoàn', 'Giới'];

export const SOCKETABLES: SocketableItem[] = [
  {
    id: 'gem_metal',
    name: 'Kim Tinh Ngọc',
    kind: 'gem',
    color: '#fbbf24',
    bonusText: '+14 ST Hệ Kim · +15% Kháng Kim · +20% May Mắn',
    stats: { magicFind: 20, metalDmg: 14, metalRes: 15 },
  },
  {
    id: 'gem_wood',
    name: 'Mộc Linh Ngọc',
    kind: 'gem',
    color: '#22c55e',
    bonusText: '+12 ST Hệ Mộc · +15% Kháng Mộc · +6 Nhanh Nhẹn',
    stats: { dex: 6, woodDmg: 12, woodRes: 15 },
  },
  {
    id: 'gem_water',
    name: 'Thủy Lam Ngọc',
    kind: 'gem',
    color: '#38bdf8',
    bonusText: '+12 ST Hệ Thủy · +15% Kháng Thủy · +30 Năng Lượng',
    stats: { mana: 30, waterDmg: 12, waterRes: 15 },
  },
  {
    id: 'gem_fire',
    name: 'Hỏa Diệm Ngọc',
    kind: 'gem',
    color: '#ef4444',
    bonusText: '+14 ST Hệ Hỏa · +15% Kháng Hỏa · +35 Máu',
    stats: { hp: 35, fireDmg: 14, fireRes: 15 },
  },
  {
    id: 'gem_earth',
    name: 'Thổ Hoàng Ngọc',
    kind: 'gem',
    color: '#d97706',
    bonusText: '+14 ST Hệ Thổ · +15% Kháng Thổ · +28 Giáp',
    stats: { defense: 28, earthDmg: 14, earthRes: 15 },
  },
  {
    id: 'gem_skull',
    name: 'Đầu Lâu Hoàn Mỹ',
    kind: 'gem',
    color: '#e5e7eb',
    bonusText: '+3% Hút Máu · +3% Hút Năng Lượng',
    stats: { lifeSteal: 3, manaSteal: 3 },
  },
  {
    id: 'rune_tir',
    name: 'Cổ Ngữ Tir',
    kind: 'rune',
    runeCode: 'TIR',
    color: '#f59e0b',
    bonusText: '+18% Sức mạnh Phép · +20 Năng Lượng',
    stats: { spellPower: 18, mana: 20 },
  },
  {
    id: 'rune_shael',
    name: 'Cổ Ngữ Shael',
    kind: 'rune',
    runeCode: 'SHAEL',
    color: '#f59e0b',
    bonusText: '+15% Tốc Đánh · +15% Tốc Chạy',
    stats: { attackSpeed: 15, moveSpeed: 15 },
  },
  {
    id: 'rune_ber',
    name: 'Cổ Ngữ Ber',
    kind: 'rune',
    runeCode: 'BER',
    color: '#fb923c',
    bonusText: '+1 Kỹ Năng · +10% Chí Mạng · +25 Giáp',
    stats: { allSkills: 1, critChance: 10, defense: 25 },
  },
];

interface UniqueBlueprint {
  id: string;
  name: string;
  baseTemplateId: string;
  rarity: 'unique' | 'set';
  setName?: string;
  flavorText: string;
  stats: ItemStats;
  affixLines: string[];
  sockets: number;
  tintColor: string;
  glowElement?: ElementType;
}

export const UNIQUE_BLUEPRINTS: UniqueBlueprint[] = [
  {
    id: 'shako_crest',
    name: 'Mũ Harlequin Huyền Thoại',
    baseTemplateId: 'leather_cap',
    rarity: 'unique',
    flavorText: 'Chiếc mũ vải xanh huyền thoại của Thánh Địa.',
    stats: { allSkills: 2, hp: 65, mana: 65, magicFind: 45, defense: 62, str: 4, dex: 4, vit: 4, ene: 4 },
    affixLines: ['+2 Tất cả Kỹ Năng', '+65 Máu & +65 Năng Lượng', '+45% May Mắn Tìm Đồ', '+4 Tất cả Chỉ Số'],
    sockets: 1,
    tintColor: '#22c55e',
    glowElement: 'wood',
  },
  {
    id: 'the_oculus',
    name: 'Nhãn Cầu Huyền Bí',
    baseTemplateId: 'eldritch_orb',
    rarity: 'unique',
    flavorText: 'Ngọc cầu xoáy tụ dòng chảy Ngũ Hành.',
    stats: {
      allSkills: 2,
      spellPower: 45,
      castRate: 25,
      vit: 8,
      ene: 10,
      metalRes: 18,
      woodRes: 18,
      waterRes: 18,
      fireRes: 18,
      earthRes: 18,
      magicFind: 35,
    },
    affixLines: ['+2 Tất cả Kỹ Năng', '+45% Sức mạnh Phép', '+25% Tốc Độ Thi Triển', '+18% Kháng Ngũ Hành', '+35% May Mắn Tìm Đồ'],
    sockets: 1,
    tintColor: '#38bdf8',
    glowElement: 'water',
  },
  {
    id: 'arm_king_leoric',
    name: 'Quyền Trượng Vua Leoric',
    baseTemplateId: 'bone_wand',
    rarity: 'unique',
    flavorText: 'Quyền trượng xương hệ Mộc của vị vua Tristram.',
    stats: { allSkills: 2, spellPower: 42, castRate: 20, mana: 50, woodDmg: 24 },
    affixLines: ['+2 Tất cả Kỹ Năng', '+42% Sức mạnh Phép & Triệu Hồi', '+20% Tốc Độ Thi Triển', '+50 Năng Lượng', '+24 Sát thương Hệ Mộc'],
    sockets: 1,
    tintColor: '#cbd5e1',
    glowElement: 'wood',
  },
  {
    id: 'vampire_gaze',
    name: 'Ánh Nhìn Huyết Quỷ',
    baseTemplateId: 'death_mask',
    rarity: 'unique',
    flavorText: 'Hút sinh khí kẻ thù bằng hàn thủy trong hầm ngục.',
    stats: { defense: 58, lifeSteal: 7, manaSteal: 6, waterDmg: 18, hp: 35 },
    affixLines: ['7% Hút Máu', '6% Hút Năng Lượng', '+18 Sát thương Hệ Thủy', '+35 Máu Tối Đa'],
    sockets: 1,
    tintColor: '#6ee7b7',
    glowElement: 'water',
  },
  {
    id: 'tyraels_enigma',
    name: 'Chiến Giáp Bí Ẩn Enigma',
    baseTemplateId: 'archon_plate',
    rarity: 'unique',
    flavorText: 'Áo giáp cổ ngữ huyền thoại vang danh thiên hạ.',
    stats: { allSkills: 2, defense: 135, str: 14, moveSpeed: 30, magicFind: 40, hp: 60 },
    affixLines: ['+2 Tất cả Kỹ Năng', '+14 Sức Mạnh', '+30% Tốc Độ Chạy', '+40% May Mắn Tìm Đồ', '+60 Máu'],
    sockets: 2,
    tintColor: '#f59e0b',
    glowElement: 'fire',
  },
  {
    id: 'stone_of_jordan',
    name: 'Nhẫn Đá Jordan',
    baseTemplateId: 'gold_ring',
    rarity: 'unique',
    flavorText: 'Chiếc nhẫn hệ Kim quý giá nhất thế giới Thánh Địa.',
    stats: { allSkills: 1, mana: 55, spellPower: 22, metalDmg: 18 },
    affixLines: ['+1 Tất cả Kỹ Năng', '+55 Năng Lượng Tối Đa', '+22% Sức mạnh Phép', '+18 Sát thương Hệ Kim'],
    sockets: 0,
    tintColor: '#facc15',
  },
  {
    id: 'herald_of_zakarum',
    name: 'Thánh Thuẫn Zakarum',
    baseTemplateId: 'heraldic_shield',
    rarity: 'unique',
    flavorText: 'Thánh thuẫn bảo hộ hệ Thổ của dòng hiệp sĩ ánh sáng.',
    stats: {
      allSkills: 2,
      defense: 78,
      blockChance: 32,
      str: 10,
      vit: 10,
      metalRes: 28,
      woodRes: 28,
      waterRes: 28,
      fireRes: 28,
      earthRes: 28,
    },
    affixLines: ['+2 Tất cả Kỹ Năng', '+32% Tỉ Lệ Đỡ Đòn', '+10 Sức Mạnh & +10 Thể Lực', '+28% Tất cả Kháng Ngũ Hành'],
    sockets: 1,
    tintColor: '#fbbf24',
    glowElement: 'earth',
  },
  {
    id: 'doombringer_blade',
    name: 'Đại Kiếm Diệt Thế',
    baseTemplateId: 'broad_sword',
    rarity: 'unique',
    flavorText: 'Thanh đại kiếm nhuốm hỏa ngục.',
    stats: { minDmg: 28, maxDmg: 52, lifeSteal: 7, critChance: 14, hp: 50, attackSpeed: 18 },
    affixLines: ['+28-52 Sát thương Vật lý', '7% Hút Máu', '+14% Chí Mạng', '+18% Tốc Đánh', '+50 Máu'],
    sockets: 2,
    tintColor: '#f87171',
    glowElement: 'fire',
  },
  // Set Items (Di Sản Bất Tử)
  {
    id: 'set_immortal_helm',
    name: 'Ý Chí Vua Bất Tử',
    baseTemplateId: 'great_helm',
    rarity: 'set',
    setName: 'Di Sản Bất Tử',
    flavorText: 'Bộ giáp chiến binh cổ đại.',
    stats: { defense: 48, magicFind: 32, str: 8, lightRadius: 2 },
    affixLines: ['+8 Sức Mạnh', '+32% May Mắn Tìm Đồ', '+2 Bán Kính Ánh Sáng'],
    sockets: 2,
    tintColor: '#22c55e',
    glowElement: 'metal',
  },
  {
    id: 'set_immortal_armor',
    name: 'Linh Giáp Vua Bất Tử',
    baseTemplateId: 'ring_mail',
    rarity: 'set',
    setName: 'Di Sản Bất Tử',
    flavorText: 'Giáp sắt bất hoại trước ngọn lửa địa ngục.',
    stats: { defense: 82, hp: 55, fireRes: 25, waterRes: 25, earthRes: 25 },
    affixLines: ['+55 Máu Tối Đa', '+25% Kháng Hỏa, Thủy & Thổ'],
    sockets: 2,
    tintColor: '#22c55e',
  },
  {
    id: 'set_immortal_boots',
    name: 'Chiến Hài Vua Bất Tử',
    baseTemplateId: 'war_boots',
    rarity: 'set',
    setName: 'Di Sản Bất Tử',
    flavorText: 'Bước chân vững chãi xuyên qua địa ngục.',
    stats: { defense: 38, moveSpeed: 28, hp: 40, dex: 6 },
    affixLines: ['+28% Tốc Độ Chạy', '+40 Máu', '+6 Nhanh Nhẹn'],
    sockets: 0,
    tintColor: '#22c55e',
  },
];

function mergeStats(base: ItemStats, add: ItemStats): ItemStats {
  const out: ItemStats = { ...base };
  (Object.keys(add) as (keyof ItemStats)[]).forEach((k) => {
    const val = add[k];
    if (typeof val === 'number') {
      out[k] = (out[k] ?? 0) + val;
    }
  });
  return out;
}

export function createStarterGear(heroClass: HeroClass): Partial<Record<EquipSlot, GameItem>> {
  const makeSimple = (templateId: string, nameOverride?: string, bonus?: ItemStats): GameItem => {
    const tpl = BASE_ITEMS.find((b) => b.id === templateId)!;
    return {
      uid: nextUid('start'),
      templateId: tpl.id,
      name: nameOverride ?? tpl.baseName,
      baseName: tpl.baseName,
      category: tpl.category,
      rarity: 'normal',
      levelReq: 1,
      strReq: 0,
      dexReq: 0,
      itemLevel: 1,
      goldValue: 25,
      stats: bonus ? mergeStats(tpl.baseStats, bonus) : { ...tpl.baseStats },
      affixLines: [],
      sockets: tpl.maxSockets > 0 ? 1 : 0,
      socketed: [],
      weaponVisual: tpl.weaponVisual,
      offhandVisual: tpl.offhandVisual,
      armorVisual: tpl.armorVisual,
      helmVisual: tpl.helmVisual,
      tintColor: tpl.tintColor,
    };
  };

  if (heroClass === 'paladin') {
    return {
      weapon: makeSimple('short_sword', 'Đoản Kiếm Hiệp Sĩ', { minDmg: 2, maxDmg: 4 }),
      offhand: makeSimple('buckler', 'Khiên Thập Tự'),
      armor: makeSimple('quilted_armor', 'Giáp Tân Binh'),
      boots: makeSimple('heavy_boots'),
    };
  }
  if (heroClass === 'sorceress') {
    return {
      weapon: makeSimple('archon_staff', 'Pháp Trượng Học Đồ', { mana: 15 }),
      armor: makeSimple('mage_robe', 'Áo Choàng Học Đồ'),
      boots: makeSimple('heavy_boots'),
    };
  }
  return {
    weapon: makeSimple('bone_wand', 'Ma Trượng Xương Học Đồ'),
    offhand: makeSimple('preserved_head', 'Đầu Lâu Thu Nhỏ'),
    armor: makeSimple('quilted_armor', 'Áo Vải Vong Linh'),
    boots: makeSimple('heavy_boots'),
  };
}

export function createPotionItem(potionType: PotionType): GameItem {
  const map: Record<PotionType, { name: string; amount: number; val: number; color: string }> = {
    hp: { name: 'Bình Hồi Máu Lớn', amount: 75, val: 25, color: '#dc2626' },
    mana: { name: 'Bình Hồi Mana Lớn', amount: 65, val: 25, color: '#2563eb' },
    rejuv: { name: 'Bình Tái Tạo Hoàn Toàn', amount: 100, val: 65, color: '#a855f7' },
    stamina: { name: 'Bình Thể Lực', amount: 100, val: 15, color: '#eab308' },
  };
  const info = map[potionType];
  return {
    uid: nextUid('pot'),
    templateId: `potion_${potionType}`,
    name: info.name,
    baseName: info.name,
    category: 'potion',
    rarity: 'normal',
    levelReq: 1,
    strReq: 0,
    dexReq: 0,
    itemLevel: 1,
    goldValue: info.val,
    stats: {},
    affixLines: [
      potionType === 'hp'
        ? `Hồi ngay ${info.amount} Máu`
        : potionType === 'mana'
          ? `Hồi ngay ${info.amount} Mana`
          : potionType === 'rejuv'
            ? 'Hồi 100% Máu & Mana tức thì'
            : 'Hồi đầy Thể lực chạy',
    ],
    sockets: 0,
    socketed: [],
    potionType,
    potionAmount: info.amount,
    tintColor: info.color,
  };
}

export function createSocketableGameItem(forceId?: string): GameItem {
  const chosen = forceId
    ? SOCKETABLES.find((s) => s.id === forceId) ?? SOCKETABLES[0]
    : SOCKETABLES[Math.floor(Math.random() * SOCKETABLES.length)];
  return {
    uid: nextUid('sock'),
    templateId: chosen.id,
    name: chosen.name,
    baseName: chosen.kind === 'rune' ? 'Cổ Ngữ' : 'Ngọc Khảm',
    category: 'socketable',
    rarity: chosen.kind === 'rune' ? 'unique' : 'magic',
    levelReq: 1,
    strReq: 0,
    dexReq: 0,
    itemLevel: 1,
    goldValue: chosen.kind === 'rune' ? 180 : 95,
    stats: { ...chosen.stats },
    affixLines: [chosen.bonusText, 'Nhấn để khảm vào trang bị có lỗ'],
    sockets: 0,
    socketed: [],
    socketableData: chosen,
    tintColor: chosen.color,
  };
}

export function generateRandomLoot(
  itemLevel: number,
  magicFindPct: number,
  forcedRarity?: ItemRarity
): GameItem {
  const mfFactor = 1 + magicFindPct / 100;
  let rarity: ItemRarity = forcedRarity ?? 'normal';
  if (!forcedRarity) {
    const roll = Math.random();
    if (roll < Math.min(0.14, 0.03 * mfFactor)) rarity = 'unique';
    else if (roll < Math.min(0.22, 0.06 * mfFactor)) rarity = 'set';
    else if (roll < Math.min(0.45, 0.22 * mfFactor)) rarity = 'rare';
    else if (roll < Math.min(0.84, 0.62 * mfFactor)) rarity = 'magic';
    else rarity = 'normal';
  }

  // Unique or Set blueprint drop
  if (rarity === 'unique' || rarity === 'set') {
    const pool = UNIQUE_BLUEPRINTS.filter((u) => u.rarity === rarity);
    const bp = pool[Math.floor(Math.random() * pool.length)];
    const base = BASE_ITEMS.find((b) => b.id === bp.baseTemplateId) ?? BASE_ITEMS[0];
    return {
      uid: nextUid('uniq'),
      templateId: bp.id,
      name: bp.name,
      baseName: base.baseName,
      category: base.category,
      rarity: bp.rarity,
      setName: bp.setName,
      flavorText: bp.flavorText,
      levelReq: Math.max(1, Math.min(itemLevel, base.minLevel)),
      strReq: base.strReq,
      dexReq: base.dexReq,
      itemLevel,
      goldValue: 350 + itemLevel * 55,
      stats: mergeStats(base.baseStats, bp.stats),
      affixLines: [...bp.affixLines],
      sockets: bp.sockets,
      socketed: [],
      weaponVisual: base.weaponVisual,
      offhandVisual: base.offhandVisual,
      armorVisual: base.armorVisual,
      helmVisual: base.helmVisual,
      tintColor: bp.tintColor,
      glowElement: bp.glowElement,
    };
  }

  // Base item appropriate for itemLevel
  const eligibleBases = BASE_ITEMS.filter((b) => b.minLevel <= itemLevel + 2);
  const base = eligibleBases[Math.floor(Math.random() * eligibleBases.length)] ?? BASE_ITEMS[0];

  const tier = Math.max(1, Math.min(4, Math.ceil(itemLevel / 3)));
  let stats: ItemStats = { ...base.baseStats };
  // Scale base defense/dmg gently with itemLevel
  if (stats.minDmg && stats.maxDmg) {
    const bonus = Math.floor(itemLevel * 1.1);
    stats.minDmg += bonus;
    stats.maxDmg += Math.floor(bonus * 1.6);
  }
  if (stats.defense) {
    stats.defense += Math.floor(itemLevel * 2.2);
  }

  const eligibleAffixes = AFFIX_POOL.filter((a) => a.allowed.includes(base.category));
  const chosenAffixes: AffixDef[] = [];
  const targetCount = rarity === 'normal' ? 0 : rarity === 'magic' ? (Math.random() < 0.55 ? 2 : 1) : 3 + Math.floor(Math.random() * 2);

  const shuffled = [...eligibleAffixes].sort(() => Math.random() - 0.5);
  for (const af of shuffled) {
    if (chosenAffixes.length >= targetCount) break;
    if (!chosenAffixes.some((c) => c.name === af.name)) {
      chosenAffixes.push(af);
    }
  }

  const affixLines: string[] = [];
  let glowElement: ElementType | undefined;
  let prefixName = '';
  let suffixName = '';

  for (const af of chosenAffixes) {
    const afTier = Math.max(1, Math.min(4, tier - (Math.random() < 0.3 ? 1 : 0)));
    stats = mergeStats(stats, af.stats(afTier));
    affixLines.push(af.label(afTier));
    if (af.glow && !glowElement) glowElement = af.glow;
    if (af.isPrefix && !prefixName) prefixName = af.name;
    if (!af.isPrefix && !suffixName) suffixName = af.name;
  }

  let finalName = base.baseName;
  if (rarity === 'magic') {
    finalName = [prefixName, base.baseName, suffixName].filter(Boolean).join(' ');
  } else if (rarity === 'rare') {
    const w1 = RARE_FIRST_WORDS[Math.floor(Math.random() * RARE_FIRST_WORDS.length)];
    const w2 = RARE_SECOND_WORDS[Math.floor(Math.random() * RARE_SECOND_WORDS.length)];
    finalName = `${w1} ${w2}`;
  }

  const sockets =
    base.maxSockets > 0 && (rarity === 'normal' || Math.random() < 0.35)
      ? Math.min(base.maxSockets, 1 + Math.floor(Math.random() * base.maxSockets))
      : 0;

  return {
    uid: nextUid('loot'),
    templateId: base.id,
    name: finalName,
    baseName: base.baseName,
    category: base.category,
    rarity,
    levelReq: Math.max(1, base.minLevel),
    strReq: base.strReq,
    dexReq: base.dexReq,
    itemLevel,
    goldValue: (rarity === 'normal' ? 20 : rarity === 'magic' ? 65 : 155) + itemLevel * 18 + sockets * 25,
    stats,
    affixLines,
    sockets,
    socketed: [],
    weaponVisual: base.weaponVisual,
    offhandVisual: base.offhandVisual,
    armorVisual: base.armorVisual,
    helmVisual: base.helmVisual,
    tintColor:
      rarity === 'rare'
        ? '#eab308'
        : rarity === 'magic'
          ? '#60a5fa'
          : base.tintColor,
    glowElement,
  };
}

export function getRarityColor(rarity: ItemRarity): string {
  switch (rarity) {
    case 'unique':
      return '#d9a453'; // Classic Diablo 2 Unique Gold-Tan
    case 'set':
      return '#34d399'; // Set Green
    case 'rare':
      return '#facc15'; // Rare Yellow
    case 'magic':
      return '#60a5fa'; // Magic Blue
    default:
      return '#e5e7eb'; // Normal White
  }
}

export function getRarityLabel(rarity: ItemRarity): string {
  switch (rarity) {
    case 'unique':
      return 'Huyền Thoại';
    case 'set':
      return 'Trang Bị Bộ';
    case 'rare':
      return 'Hiếm';
    case 'magic':
      return 'Ma Thuật';
    default:
      return 'Thường';
  }
}
