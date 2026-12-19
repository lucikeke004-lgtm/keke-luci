export type HeroClass = 'paladin' | 'sorceress' | 'necromancer';

export type EquipSlot =
  | 'helm'
  | 'amulet'
  | 'armor'
  | 'weapon'
  | 'offhand'
  | 'gloves'
  | 'belt'
  | 'boots'
  | 'ring1'
  | 'ring2';

export type ItemCategory = EquipSlot | 'ring' | 'potion' | 'socketable';

export type ItemRarity = 'normal' | 'magic' | 'rare' | 'set' | 'unique';

export type PotionType = 'hp' | 'mana' | 'rejuv' | 'stamina';

export type ElementType = 'physical' | 'metal' | 'wood' | 'water' | 'fire' | 'earth';

export type WeaponVisual = 'sword' | 'axe' | 'mace' | 'wand' | 'staff' | 'scythe' | 'unarmed';
export type OffhandVisual = 'shield' | 'orb' | 'head' | 'none';
export type ArmorVisual = 'tunic' | 'chain' | 'plate' | 'robe' | 'bone';
export type HelmVisual = 'none' | 'cap' | 'helm' | 'crown' | 'hood' | 'skull';

export interface ItemStats {
  minDmg?: number;
  maxDmg?: number;
  defense?: number;
  str?: number;
  dex?: number;
  vit?: number;
  ene?: number;
  hp?: number;
  mana?: number;
  metalDmg?: number;
  woodDmg?: number;
  waterDmg?: number;
  fireDmg?: number;
  earthDmg?: number;
  spellPower?: number; // % bonus skill damage
  attackSpeed?: number; // % IAS
  castRate?: number; // % FCR
  moveSpeed?: number; // % FRW
  critChance?: number; // % deadly strike
  lifeSteal?: number; // %
  manaSteal?: number; // %
  blockChance?: number; // %
  metalRes?: number;
  woodRes?: number;
  waterRes?: number;
  fireRes?: number;
  earthRes?: number;
  magicFind?: number; // %
  lightRadius?: number;
  allSkills?: number;
}

export interface SocketableItem {
  id: string;
  name: string;
  kind: 'gem' | 'rune';
  color: string;
  runeCode?: string;
  bonusText: string;
  stats: ItemStats;
}

export interface GameItem {
  uid: string;
  templateId: string;
  name: string;
  baseName: string;
  category: ItemCategory;
  rarity: ItemRarity;
  levelReq: number;
  strReq: number;
  dexReq: number;
  itemLevel: number;
  goldValue: number;
  stats: ItemStats;
  affixLines: string[];
  sockets: number;
  socketed: SocketableItem[];
  setName?: string;
  flavorText?: string;
  // Visual cues for both paperdoll & 2.5D character rendering
  weaponVisual?: WeaponVisual;
  offhandVisual?: OffhandVisual;
  armorVisual?: ArmorVisual;
  helmVisual?: HelmVisual;
  tintColor?: string;
  glowElement?: ElementType;
  // Consumable / socketable specifics
  potionType?: PotionType;
  potionAmount?: number;
  socketableData?: SocketableItem;
}

export interface BeltSlot {
  potionType: PotionType;
  count: number;
}

export interface HeroAttributes {
  str: number;
  dex: number;
  vit: number;
  ene: number;
}

export interface DerivedStats {
  maxHp: number;
  maxMana: number;
  maxStamina: number;
  minPhysDmg: number;
  maxPhysDmg: number;
  elemMinDmg: number;
  elemMaxDmg: number;
  spellPowerPct: number;
  attackRating: number;
  defense: number;
  blockChance: number;
  critChance: number;
  attackSpeedPct: number;
  castRatePct: number;
  moveSpeedMult: number;
  lifeSteal: number;
  manaSteal: number;
  metalRes: number;
  woodRes: number;
  waterRes: number;
  fireRes: number;
  earthRes: number;
  magicFind: number;
  lightRadius: number;
  allSkills: number;
  totalStr: number;
  totalDex: number;
  totalVit: number;
  totalEne: number;
}

export interface SkillDefinition {
  id: string;
  heroClass: HeroClass | 'all';
  name: string;
  branch: string;
  description: string;
  type: 'melee' | 'projectile' | 'nova' | 'summon' | 'aura' | 'movement' | 'curse';
  element: ElementType;
  manaCost: number;
  cooldown: number; // seconds
  reqLevel: number;
  maxRank: number;
  canLeftClick: boolean;
  canRightClick: boolean;
  iconKey: string;
  color: string;
}

export type Direction8 = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7; // 0=S,1=SW,2=W,3=NW,4=N,5=NE,6=E,7=SE
export type Direction4 = 'S' | 'W' | 'N' | 'E';

export type HeroActionState = 'idle' | 'move' | 'attack' | 'hit' | 'buff' | 'dead';
export type PetActionState = 'follow' | 'chase' | 'attack' | 'hit';

export interface HeroState {
  name: string;
  heroClass: HeroClass;
  skinId: string;
  customPortraitUrl?: string;
  level: number;
  xp: number;
  xpToNext: number;
  hp: number;
  mana: number;
  stamina: number;
  gold: number;
  statPoints: number;
  skillPoints: number;
  baseAttrs: HeroAttributes;
  skillRanks: Record<string, number>;
  leftSkillId: string;
  rightSkillId: string;
  activeAuraId: string | null;
  equipment: Partial<Record<EquipSlot, GameItem>>;
  inventory: GameItem[];
  stash: GameItem[];
  belt: [BeltSlot | null, BeltSlot | null, BeltSlot | null, BeltSlot | null];
  x: number;
  y: number;
  vx: number;
  vy: number;
  dir: Direction8;
  actionState: HeroActionState;
  isRunning: boolean;
  path: Array<{ x: number; y: number }>;
  animTime: number;
  attackAnimTimer: number;
  attackAnimDuration: number;
  buffAnimTimer: number;
  hurtFlash: number;
  skillCooldowns: Record<string, number>;
  kills: number;
  elitesKilled: number;
  bossesKilled: number;
  maxFloorReached: number;
  partners?: PartnerState[];
}

export type TileKind = 'void' | 'floor' | 'wall' | 'pillar' | 'water' | 'lava' | 'stairs_down' | 'stairs_up';

export type BiomeTheme = 'town' | 'crypt' | 'catacombs' | 'chaos';

export interface WorldProp {
  id: string;
  kind: 'torch' | 'barrel' | 'urn' | 'chest' | 'shrine' | 'waypoint' | 'campfire' | 'npc_akara' | 'npc_charsi' | 'npc_smuggler' | 'stash_chest' | 'portal_dungeon';
  x: number;
  y: number;
  name: string;
  interacted?: boolean;
  shrineType?: 'health' | 'mana' | 'experience' | 'fortune' | 'combat';
  destroyed?: boolean;
}

export interface DungeonFloor {
  floorNumber: number;
  name: string;
  theme: BiomeTheme;
  width: number;
  height: number;
  tiles: TileKind[][];
  tileVariant: number[][];
  explored: boolean[][];
  visible: boolean[][];
  spawnX: number;
  spawnY: number;
  stairsDownX: number;
  stairsDownY: number;
  props: WorldProp[];
  seed: number;
}

export type MonsterArchetype = 'fallen' | 'zombie' | 'skeleton' | 'archer' | 'mage' | 'brute' | 'boss_hellhound' | 'boss_andariel' | 'boss_diablo';
export type MonsterRank = 'normal' | 'champion' | 'unique' | 'boss';

export interface MonsterEntity {
  id: string;
  archetype: MonsterArchetype;
  rank: MonsterRank;
  name: string;
  affixes: string[];
  level: number;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  dir: Direction8;
  hp: number;
  maxHp: number;
  minDmg: number;
  maxDmg: number;
  speed: number;
  attackRange: number;
  attackCooldown: number;
  attackTimer: number;
  animTime: number;
  attackAnim: number;
  hurtFlash: number;
  chilledTimer: number;
  poisonTimer: number;
  cursedTimer: number;
  element: ElementType;
  xpReward: number;
  alerted: boolean;
  dead: boolean;
  corpseTimer: number;
  corpseExploded?: boolean;
  respawnTimer?: number;
}

export interface MinionEntity {
  id: string;
  kind: 'skeleton' | 'golem' | 'boss_pet';
  archetype?: MonsterArchetype;
  name: string;
  level?: number;
  xp?: number;
  xpToNext?: number;
  element?: ElementType;
  x: number;
  y: number;
  dir: Direction8;
  state: PetActionState;
  hp: number;
  maxHp: number;
  dmg: number;
  attackTimer: number;
  animTime: number;
  attackAnim: number;
  hurtFlash: number;
  lifeTimer?: number;
  path?: Array<{ x: number; y: number }>;
  repathTimer?: number;
  stuckTimer?: number;
  lastX?: number;
  lastY?: number;
  moving?: boolean;
}

export interface PartnerState {
  id: string;
  heroClass: HeroClass;
  skinId: string;
  name: string;
  title: string;
  level: number;
  xp: number;
  xpToNext: number;
  hp: number;
  maxHp: number;
  dead: boolean;
  equipment: Partial<Record<EquipSlot, GameItem>>;
  inventory: GameItem[];
  x: number;
  y: number;
  dir: Direction8;
  actionState: HeroActionState;
  isRunning: boolean;
  path: Array<{ x: number; y: number }>;
  animTime: number;
  attackAnimTimer: number;
  attackAnimDuration: number;
  buffAnimTimer: number;
  hurtFlash: number;
  attackTimer: number;
  repathTimer?: number;
  stuckTimer?: number;
  lastX?: number;
  lastY?: number;
}

export interface GroundLoot {
  id: string;
  x: number;
  y: number;
  dropTime: number;
  noAutoPickup?: boolean;
  gold?: number;
  item?: GameItem;
}

export interface Projectile {
  id: string;
  fromPlayer: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  minDmg: number;
  maxDmg: number;
  element: ElementType;
  life: number;
  maxLife: number;
  pierce: boolean;
  hitIds: string[];
  visual: 'fireball' | 'icebolt' | 'bonespear' | 'lightning' | 'hammer' | 'arrow' | 'demonbolt' | 'holybolt';
  angle: number;
  orbitCenter?: { x: number; y: number };
  orbitRadius?: number;
  orbitAngle?: number;
}

export interface Particle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
  glow?: boolean;
}

export interface FloatingText {
  id: string;
  x: number;
  y: number;
  z: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  isCrit?: boolean;
}

export interface TownPortalState {
  active: boolean;
  floorNumber: number;
  x: number;
  y: number;
}

export type ActivePanel = 'none' | 'character' | 'inventory' | 'skills' | 'vendor' | 'stash' | 'smuggler' | 'partner' | 'help';
export type GameScreen = 'title' | 'playing' | 'dead' | 'victory';
