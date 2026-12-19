import { getSkinById } from '../data/characterSkins';
import {
  createPotionItem,
  createSocketableGameItem,
  createStarterGear,
  generateRandomLoot,
} from '../data/items';
import { CLASS_METADATA, getClassSkills } from '../data/skills';
import { generateTownFloor, updateVisibility } from '../engine/dungeon';
import { computeDerivedStats } from '../engine/stats';
import { GameItem, HeroClass, HeroState } from '../types/game';
import { migratePartnerInventoriesToSharedBag } from './partnerLogic';
import { SAVE_KEY, SavedPayload, SavedSummary, SimWorld } from './types';

export function createInitialHero(heroClass: HeroClass, skinId: string, name: string): HeroState {
  const meta = CLASS_METADATA[heroClass];
  const skills = getClassSkills(heroClass);
  const starterLeft = skills[0].id;
  const starterRight = skills[1]?.id ?? skills[0].id;

  const skillRanks: Record<string, number> = {};
  for (const s of skills) {
    skillRanks[s.id] =
      s.id === starterLeft || s.id === starterRight || s.type === 'summon' ? 1 : 0;
  }

  const hero: HeroState = {
    name,
    heroClass,
    skinId,
    level: 1,
    xp: 0,
    xpToNext: 120,
    hp: 120,
    mana: 80,
    stamina: 100,
    gold: 250,
    statPoints: 0,
    skillPoints: 1,
    baseAttrs: { ...meta.baseAttrs },
    skillRanks,
    leftSkillId: starterLeft,
    rightSkillId: starterRight,
    activeAuraId: null,
    equipment: createStarterGear(heroClass),
    inventory: [
      createSocketableGameItem(
        heroClass === 'paladin' ? 'gem_metal' : heroClass === 'sorceress' ? 'gem_fire' : 'gem_wood'
      ),
      createPotionItem('rejuv'),
    ],
    stash: [],
    belt: [
      { potionType: 'hp', count: 4 },
      { potionType: 'mana', count: 3 },
      { potionType: 'rejuv', count: 1 },
      { potionType: 'stamina', count: 2 },
    ],
    x: 16.5,
    y: 18.0,
    vx: 0,
    vy: 0,
    dir: 0,
    actionState: 'idle',
    isRunning: true,
    path: [],
    animTime: 0,
    attackAnimTimer: 0,
    attackAnimDuration: 0.3,
    buffAnimTimer: 0,
    hurtFlash: 0,
    skillCooldowns: {},
    kills: 0,
    elitesKilled: 0,
    bossesKilled: 0,
    maxFloorReached: 1,
  };

  const derived = computeDerivedStats(hero);
  hero.hp = derived.maxHp;
  hero.mana = derived.maxMana;
  hero.stamina = derived.maxStamina;
  return hero;
}

export function buildVendorStock(heroLevel: number): GameItem[] {
  const stock: GameItem[] = [];
  for (let i = 0; i < 6; i++) {
    const rarity = i === 0 ? 'rare' : i < 4 ? 'magic' : 'normal';
    stock.push(generateRandomLoot(Math.max(1, heroLevel), 20, rarity));
  }
  return stock;
}

export function createTownSimWorld(hero: HeroState): SimWorld {
  const town = generateTownFloor();
  const derived = computeDerivedStats(hero);
  hero.x = town.spawnX;
  hero.y = town.spawnY;
  hero.path = [];
  updateVisibility(town, hero.x, hero.y, derived.lightRadius);

  return {
    floor: town,
    floorCache: { 0: { floor: town, monsters: [], loot: [] } },
    monsters: [],
    minions: [],
    loot: [],
    projectiles: [],
    particles: [],
    floatingTexts: [],
    townPortal: null,
    targetMonsterId: null,
    pendingPropId: null,
    pendingLootId: null,
    pendingStairs: null,
    hoveredMonsterId: null,
    hoveredPropId: null,
    clickMarker: null,
    mouseLeftDown: false,
    shiftDown: false,
    altDown: false,
    mouseScreenX: 0,
    mouseScreenY: 0,
    auraTick: 0,
    regenTick: 0,
  };
}

export function saveHeroToStorage(hero: HeroState): void {
  try {
    const payload: SavedPayload = { hero, savedAt: Date.now() };
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota issues
  }
}

export function loadSavedSummary(): SavedSummary | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedPayload;
    return {
      name: parsed.hero.name,
      heroClass: parsed.hero.heroClass,
      level: parsed.hero.level,
      floor: parsed.hero.maxFloorReached,
    };
  } catch {
    return null;
  }
}

export function loadSavedHero(): HeroState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedPayload;
    if (!parsed.hero.skinId) {
      parsed.hero.skinId = getSkinById(undefined, parsed.hero.heroClass).id;
    }
    if (!parsed.hero.actionState) parsed.hero.actionState = 'idle';
    if (typeof parsed.hero.buffAnimTimer !== 'number') parsed.hero.buffAnimTimer = 0;
    if (!parsed.hero.skillRanks) parsed.hero.skillRanks = {};
    if ((parsed.hero.skillRanks['skill_domination'] ?? 0) < 1) {
      parsed.hero.skillRanks['skill_domination'] = 1;
    }
    migratePartnerInventoriesToSharedBag(parsed.hero);
    return parsed.hero;
  } catch {
    return null;
  }
}
