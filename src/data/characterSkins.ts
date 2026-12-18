import charNecromancerBoneUrl from '../assets/images/char_necromancer_bone_1797562608567.jpg';
import charNecromancerPlagueUrl from '../assets/images/char_necromancer_plague_1797562610794.jpg';
import charPaladinTemplarUrl from '../assets/images/char_paladin_templar_1797562607875.jpg';
import charPaladinZealotUrl from '../assets/images/char_paladin_zealot_1797562609507.jpg';
import charSorceressFrostUrl from '../assets/images/char_sorceress_frost_1797562609623.jpg';
import charSorceressPyroUrl from '../assets/images/char_sorceress_pyro_1797562609708.jpg';
import heroAnchorPortraitUrl from '../assets/images/hero_anchor_portrait_1797569747524.jpg';
import heroAnchorSpriteUrl from '../assets/images/hero_anchor_sprite_1797569748210.jpg';
import { HeroClass } from '../types/game';

export interface CharacterSkin {
  id: string;
  heroClass: HeroClass;
  name: string;
  title: string;
  description: string;
  portraitUrl: string;
  spriteUrl?: string;
  // 2.5D isometric visual tuning
  primaryColor: string;
  secondaryColor: string;
  trimColor: string;
  cloakColor: string;
  pauldronStyle: 'lion' | 'spiked' | 'arcane' | 'skull';
  chestEmblem: 'cross' | 'runes' | 'ribs' | 'shroud';
  defaultHelmStyle: 'chainmail' | 'crown' | 'hood' | 'circlet' | 'hair_silver' | 'death_mask';
  weaponGlow: string;
}

export const CHARACTER_SKINS: CharacterSkin[] = [
  {
    id: 'pal_dread_knight',
    heroClass: 'paladin',
    name: 'Kỵ Sĩ Hắc Ám',
    title: 'Nhân Vật Chính · Chiến Mã Hắc Ám',
    description: 'Chiến binh giáp hắc diện sừng quỷ, cầu vai gai vàng rực, cờ hiệu đỏ thẫm cưỡi Bạch Mã thiết giáp.',
    portraitUrl: heroAnchorPortraitUrl,
    spriteUrl: heroAnchorSpriteUrl,
    primaryColor: '#18181b',
    secondaryColor: '#991b1b',
    trimColor: '#eab308',
    cloakColor: '#7f1d1d',
    pauldronStyle: 'spiked',
    chestEmblem: 'cross',
    defaultHelmStyle: 'crown',
    weaponGlow: '#ef4444',
  },
  {
    id: 'pal_templar',
    heroClass: 'paladin',
    name: 'Hiệp Sĩ Templar',
    title: 'Paladin · Ánh Sáng Thánh',
    description: 'Giáp thép bạc khắc vàng, áo choàng đỏ thẫm, kiếm cổ ngữ phát sáng và khiên sư tử Zakarum.',
    portraitUrl: charPaladinTemplarUrl,
    primaryColor: '#94a3b8',
    secondaryColor: '#7f1d1d',
    trimColor: '#eab308',
    cloakColor: '#691414',
    pauldronStyle: 'lion',
    chestEmblem: 'cross',
    defaultHelmStyle: 'chainmail',
    weaponGlow: '#93c5fd',
  },
  {
    id: 'pal_zealot',
    heroClass: 'paladin',
    name: 'Phán Quan Zealot',
    title: 'Paladin · Cuồng Hỏa',
    description: 'Giáp đồng đen gai nhọn, vương miện chiến trận, chùy rực lửa và khiên đại bàng vàng.',
    portraitUrl: charPaladinZealotUrl,
    primaryColor: '#78563a',
    secondaryColor: '#7c2d12',
    trimColor: '#f59e0b',
    cloakColor: '#5c1414',
    pauldronStyle: 'spiked',
    chestEmblem: 'runes',
    defaultHelmStyle: 'crown',
    weaponGlow: '#f97316',
  },
  {
    id: 'sor_frost',
    heroClass: 'sorceress',
    name: 'Nữ Pháp Sư Băng Giá',
    title: 'Sorceress · Băng Tuyết',
    description: 'Áo choàng lụa xanh sapphire viền bạc cổ ngữ, mũ trùm tuyết và trượng pha lê băng.',
    portraitUrl: charSorceressFrostUrl,
    primaryColor: '#1d4ed8',
    secondaryColor: '#cbd5e1',
    trimColor: '#7dd3fc',
    cloakColor: '#172554',
    pauldronStyle: 'arcane',
    chestEmblem: 'runes',
    defaultHelmStyle: 'hood',
    weaponGlow: '#38bdf8',
  },
  {
    id: 'sor_pyro',
    heroClass: 'sorceress',
    name: 'Hỏa Đế Phù Thủy',
    title: 'Sorceress · Thiên Hỏa',
    description: 'Hoàng bào đỏ thẫm thêu chỉ vàng, vương miện hồng ngọc và trượng dung nham.',
    portraitUrl: charSorceressPyroUrl,
    primaryColor: '#991b1b',
    secondaryColor: '#d97706',
    trimColor: '#fbbf24',
    cloakColor: '#450a0a',
    pauldronStyle: 'arcane',
    chestEmblem: 'runes',
    defaultHelmStyle: 'circlet',
    weaponGlow: '#ef4444',
  },
  {
    id: 'nec_bone',
    heroClass: 'necromancer',
    name: 'Lãnh Chúa Cốt Linh',
    title: 'Necromancer · Xương Trắng',
    description: 'Tóc bạc kinh điển, giáp lồng xương ngà voi với giáp vai đầu lâu và trượng xương cổ.',
    portraitUrl: charNecromancerBoneUrl,
    primaryColor: '#3f3f46',
    secondaryColor: '#d6d3d1',
    trimColor: '#a8a29e',
    cloakColor: '#18181b',
    pauldronStyle: 'skull',
    chestEmblem: 'ribs',
    defaultHelmStyle: 'hair_silver',
    weaponGlow: '#34d399',
  },
  {
    id: 'nec_plague',
    heroClass: 'necromancer',
    name: 'Tử Thần Dịch Bệnh',
    title: 'Necromancer · Lưỡi Hái Độc',
    description: 'Mặt nạ Tử Thần chạm khắc, áo choàng đen rách sương mù và lưỡi hái cổ ngữ lục bảo.',
    portraitUrl: charNecromancerPlagueUrl,
    primaryColor: '#1e293b',
    secondaryColor: '#14532d',
    trimColor: '#4ade80',
    cloakColor: '#09090b',
    pauldronStyle: 'skull',
    chestEmblem: 'shroud',
    defaultHelmStyle: 'death_mask',
    weaponGlow: '#22c55e',
  },
];

export function getSkinById(skinId: string | undefined, heroClass: HeroClass): CharacterSkin {
  if (skinId) {
    const found = CHARACTER_SKINS.find((s) => s.id === skinId);
    if (found) return found;
  }
  return CHARACTER_SKINS.find((s) => s.heroClass === heroClass) ?? CHARACTER_SKINS[0];
}

export function getSkinsForClass(heroClass: HeroClass): CharacterSkin[] {
  return CHARACTER_SKINS.filter((s) => s.heroClass === heroClass);
}
