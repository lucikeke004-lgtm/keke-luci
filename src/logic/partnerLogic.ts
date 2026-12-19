import { MAX_INVENTORY_SIZE, createStarterGear } from '../data/items';
import { audioFX } from '../engine/audio';
import {
  findPathAStar,
  findWalkableSpotNear,
  hasClearLineOfSight,
  isTileWalkable,
} from '../engine/dungeon';
import { vectorToDir8 } from '../engine/isoMath';
import { getEffectiveItemStats } from '../engine/stats';
import {
  DungeonFloor,
  ElementType,
  EquipSlot,
  HeroClass,
  HeroState,
  MonsterEntity,
  PartnerState,
} from '../types/game';
import { D2_FHR_SECONDS } from './d2Clock';
import { LogicCallbacks, SimWorld } from './types';

export const PARTNER_PRICE = 1000;
export const PARTNER_BAG_SIZE = 24;
export const PARTNER_REVIVE_COST = 200;

export interface PartnerOffer {
  heroClass: HeroClass;
  skinId: string;
  name: string;
  title: string;
  role: string;
  attackDesc: string;
  accentColor: string;
}

export const PARTNER_OFFERS: PartnerOffer[] = [
  {
    heroClass: 'paladin',
    skinId: 'pal_templar',
    name: 'Hộ Vệ Thánh Đường',
    title: 'Đồng Hành · Thánh Kỵ Sĩ',
    role: 'Đỡ đòn & Cận chiến',
    attackDesc: 'Kiếm ánh sáng Hệ Kim cận chiến, máu và phòng thủ cao.',
    accentColor: '#eab308',
  },
  {
    heroClass: 'sorceress',
    skinId: 'sor_frost',
    name: 'Pháp Sư Tuyết Lam',
    title: 'Đồng Hành · Phù Thủy',
    role: 'Sát thương tầm xa',
    attackDesc: 'Bắn đạn băng Hệ Thủy tầm xa làm chậm quái vật.',
    accentColor: '#38bdf8',
  },
  {
    heroClass: 'necromancer',
    skinId: 'nec_bone',
    name: 'Vu Sư Cốt Linh',
    title: 'Đồng Hành · Vu Sư',
    role: 'Xuyên phá tầm xa',
    attackDesc: 'Phóng Mâu Xương Hệ Kim xuyên qua nhiều quái vật.',
    accentColor: '#4ade80',
  },
];

export interface PartnerDerivedStats {
  maxHp: number;
  minDmg: number;
  maxDmg: number;
  defense: number;
  critChance: number;
  attackRange: number;
  attackCooldown: number;
  element: ElementType;
  moveSpeed: number;
  allRes: number;
}

let partnerUidSeq = 1;
function nextPartnerUid(prefix: string): string {
  partnerUidSeq += 1;
  return `${prefix}_${Date.now().toString(36)}_${partnerUidSeq}`;
}

export function getPartnerOffer(heroClass: HeroClass): PartnerOffer {
  return PARTNER_OFFERS.find((o) => o.heroClass === heroClass) ?? PARTNER_OFFERS[0];
}

export function computePartnerStats(partner: PartnerState): PartnerDerivedStats {
  const slots: EquipSlot[] = [
    'helm',
    'amulet',
    'armor',
    'weapon',
    'offhand',
    'gloves',
    'belt',
    'boots',
    'ring1',
    'ring2',
  ];

  let hpBonus = 0;
  let minWeapon = 0;
  let maxWeapon = 0;
  let elemBonus = 0;
  let defense = 6;
  let strBonus = 0;
  let vitBonus = 0;
  let eneBonus = 0;
  let ias = 0;
  let crit = 8;
  let movePct = 0;
  let resSum = 0;

  for (const slot of slots) {
    const item = partner.equipment[slot];
    if (!item) continue;
    const st = getEffectiveItemStats(item);
    hpBonus += st.hp ?? 0;
    minWeapon += st.minDmg ?? 0;
    maxWeapon += st.maxDmg ?? 0;
    elemBonus +=
      (st.metalDmg ?? 0) +
      (st.woodDmg ?? 0) +
      (st.waterDmg ?? 0) +
      (st.fireDmg ?? 0) +
      (st.earthDmg ?? 0);
    defense += st.defense ?? 0;
    strBonus += st.str ?? 0;
    vitBonus += st.vit ?? 0;
    eneBonus += st.ene ?? 0;
    ias += st.attackSpeed ?? 0;
    crit += st.critChance ?? 0;
    movePct += st.moveSpeed ?? 0;
    resSum +=
      ((st.metalRes ?? 0) +
        (st.woodRes ?? 0) +
        (st.waterRes ?? 0) +
        (st.fireRes ?? 0) +
        (st.earthRes ?? 0)) /
      5;
  }

  const lvl = partner.level;
  if (partner.heroClass === 'paladin') {
    const maxHp = Math.round(135 + lvl * 28 + vitBonus * 4 + hpBonus);
    const minDmg = Math.max(8, Math.round(11 + lvl * 4.5 + minWeapon + strBonus * 0.6 + elemBonus * 0.6));
    const maxDmg = Math.max(minDmg + 4, Math.round(18 + lvl * 6.5 + maxWeapon + strBonus * 0.9 + elemBonus));
    return {
      maxHp,
      minDmg,
      maxDmg,
      defense: Math.round(18 + lvl * 4 + defense),
      critChance: Math.min(60, Math.round(crit + 6)),
      attackRange: 1.65,
      attackCooldown: Math.max(0.45, 0.9 / (1 + ias / 100)),
      element: 'metal',
      moveSpeed: 5.4 * (1 + Math.min(0.5, movePct / 100)),
      allRes: Math.min(75, Math.round(12 + resSum)),
    };
  }

  if (partner.heroClass === 'sorceress') {
    const maxHp = Math.round(95 + lvl * 18 + vitBonus * 3 + hpBonus);
    const minDmg = Math.max(10, Math.round(12 + lvl * 5 + minWeapon * 0.5 + eneBonus * 0.8 + elemBonus * 0.7));
    const maxDmg = Math.max(minDmg + 4, Math.round(20 + lvl * 7.2 + maxWeapon * 0.7 + eneBonus * 1.1 + elemBonus));
    return {
      maxHp,
      minDmg,
      maxDmg,
      defense: Math.round(10 + lvl * 2.5 + defense),
      critChance: Math.min(55, Math.round(crit + 4)),
      attackRange: 7.2,
      attackCooldown: Math.max(0.55, 1.05 / (1 + ias / 100)),
      element: 'water',
      moveSpeed: 5.2 * (1 + Math.min(0.5, movePct / 100)),
      allRes: Math.min(75, Math.round(10 + resSum)),
    };
  }

  // Necromancer
  const maxHp = Math.round(110 + lvl * 22 + vitBonus * 3.5 + hpBonus);
  const minDmg = Math.max(9, Math.round(11 + lvl * 4.8 + minWeapon * 0.6 + eneBonus * 0.75 + elemBonus * 0.65));
  const maxDmg = Math.max(minDmg + 4, Math.round(19 + lvl * 6.8 + maxWeapon * 0.8 + eneBonus * 1.0 + elemBonus));
  return {
    maxHp,
    minDmg,
    maxDmg,
    defense: Math.round(13 + lvl * 3 + defense),
    critChance: Math.min(55, Math.round(crit + 5)),
    attackRange: 6.8,
    attackCooldown: Math.max(0.55, 1.02 / (1 + ias / 100)),
    element: 'wood',
    moveSpeed: 5.25 * (1 + Math.min(0.5, movePct / 100)),
    allRes: Math.min(75, Math.round(10 + resSum)),
  };
}

export function createPartner(heroClass: HeroClass, hero: HeroState, floor?: DungeonFloor): PartnerState {
  const offer = getPartnerOffer(heroClass);
  const level = Math.max(1, hero.level);
  const spot = floor
    ? findWalkableSpotNear(floor, hero.x, hero.y, 0.85, 1.8)
    : { x: hero.x + 1.1, y: hero.y + 0.4 };

  const starterGear = createStarterGear(heroClass);
  const partner: PartnerState = {
    id: nextPartnerUid(`pt_${heroClass}`),
    heroClass,
    skinId: offer.skinId,
    name: offer.name,
    title: offer.title,
    level,
    xp: 0,
    xpToNext: Math.round(100 * Math.pow(1.38, level - 1)),
    hp: 100,
    maxHp: 100,
    dead: false,
    equipment: starterGear,
    inventory: [],
    x: spot.x,
    y: spot.y,
    dir: hero.dir,
    actionState: 'idle',
    isRunning: true,
    path: [],
    animTime: 0,
    attackAnimTimer: 0,
    attackAnimDuration: 0.34,
    buffAnimTimer: 0,
    hurtFlash: 0,
    attackTimer: 0,
    repathTimer: 0,
    stuckTimer: 0,
    lastX: spot.x,
    lastY: spot.y,
  };
  const stats = computePartnerStats(partner);
  partner.maxHp = stats.maxHp;
  partner.hp = stats.maxHp;
  return partner;
}

export function syncPartnerPositionsToHero(hero: HeroState, floor: DungeonFloor): void {
  const partners = hero.partners;
  if (!partners || partners.length === 0) return;
  partners.forEach((pt, idx) => {
    const angle = (idx * Math.PI * 2) / Math.max(1, partners.length) + 0.8;
    const tx = hero.x + Math.cos(angle) * 1.35;
    const ty = hero.y + Math.sin(angle) * 1.35;
    const spot = findWalkableSpotNear(floor, tx, ty, 0.3, 1.8);
    pt.x = spot.x;
    pt.y = spot.y;
    pt.path = [];
    pt.stuckTimer = 0;
    pt.lastX = spot.x;
    pt.lastY = spot.y;
  });
}

export function healAndReviveAllPartners(hero: HeroState): number {
  const partners = hero.partners;
  if (!partners || partners.length === 0) return 0;
  let count = 0;
  for (const pt of partners) {
    const st = computePartnerStats(pt);
    pt.maxHp = st.maxHp;
    if (pt.dead || pt.hp < st.maxHp) {
      pt.dead = false;
      pt.hp = st.maxHp;
      count += 1;
    }
  }
  return count;
}

export function buyPartnerAction(
  world: SimWorld | null,
  hero: HeroState,
  heroClass: HeroClass,
  callbacks: LogicCallbacks
): boolean {
  if (!hero.partners) hero.partners = [];
  if (hero.partners.some((p) => p.heroClass === heroClass)) {
    callbacks.showNotice('Bạn đã thuê Đồng Hành thuộc lớp nhân vật này rồi!');
    return false;
  }
  if (hero.gold < PARTNER_PRICE) {
    callbacks.showNotice(`Cần ${PARTNER_PRICE.toLocaleString()} vàng để thuê Đồng Hành!`);
    return false;
  }

  hero.gold -= PARTNER_PRICE;
  const partner = createPartner(heroClass, hero, world?.floor);
  hero.partners.push(partner);
  audioFX.playLevelUp();
  if (world) {
    world.particles.push(
      ...Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2;
        return {
          x: partner.x,
          y: partner.y,
          z: 8,
          vx: Math.cos(a) * 1.4,
          vy: Math.sin(a) * 1.4,
          vz: 16 + Math.random() * 14,
          color: '#facc15',
          size: 3.2,
          life: 0.75,
          maxLife: 0.75,
          glow: true,
        };
      })
    );
  }
  callbacks.showNotice(`Đã thuê ${partner.name} với giá ${PARTNER_PRICE.toLocaleString()} vàng!`);
  callbacks.syncUI();
  callbacks.saveHero();
  return true;
}

export function revivePartnerAction(
  hero: HeroState,
  partnerId: string,
  free: boolean,
  callbacks: LogicCallbacks
): void {
  const pt = hero.partners?.find((p) => p.id === partnerId);
  if (!pt) return;
  if (!free && pt.dead && hero.gold < PARTNER_REVIVE_COST) {
    callbacks.showNotice(`Cần ${PARTNER_REVIVE_COST} vàng để hồi sinh ${pt.name}!`);
    return;
  }
  if (!free && pt.dead) hero.gold -= PARTNER_REVIVE_COST;
  const st = computePartnerStats(pt);
  pt.maxHp = st.maxHp;
  pt.hp = st.maxHp;
  pt.dead = false;
  audioFX.playPotion();
  callbacks.showNotice(`Đã hồi phục đầy máu cho ${pt.name}!`);
  callbacks.syncUI();
  callbacks.saveHero();
}

export function giveItemToPartnerAction(
  hero: HeroState,
  partnerId: string,
  itemUid: string,
  callbacks: LogicCallbacks
): void {
  const pt = hero.partners?.find((p) => p.id === partnerId);
  if (!pt) return;
  if (pt.inventory.length >= PARTNER_BAG_SIZE) {
    callbacks.showNotice(`Túi đồ của ${pt.name} đã đầy (${PARTNER_BAG_SIZE} ô)!`);
    return;
  }
  const idx = hero.inventory.findIndex((x) => x.uid === itemUid);
  if (idx === -1) return;
  const [item] = hero.inventory.splice(idx, 1);
  pt.inventory.push(item);
  audioFX.playLootDrop(false);
  callbacks.showNotice(`Đã chuyển ${item.name} sang túi của ${pt.name}.`);
  callbacks.syncUI();
  callbacks.saveHero();
}

export function takeItemFromPartnerAction(
  hero: HeroState,
  partnerId: string,
  itemUid: string,
  callbacks: LogicCallbacks
): void {
  const pt = hero.partners?.find((p) => p.id === partnerId);
  if (!pt) return;
  const idx = pt.inventory.findIndex((x) => x.uid === itemUid);
  if (idx === -1) return;
  const [item] = pt.inventory.splice(idx, 1);
  hero.inventory.push(item);
  audioFX.playLootDrop(false);
  callbacks.showNotice(`Đã nhận lại ${item.name} từ túi của ${pt.name}.`);
  callbacks.syncUI();
  callbacks.saveHero();
}

export function migratePartnerInventoriesToSharedBag(hero: HeroState): void {
  if (!hero.partners || hero.partners.length === 0) return;
  for (const pt of hero.partners) {
    if (pt.inventory && pt.inventory.length > 0) {
      for (const item of pt.inventory) {
        if (hero.inventory.length < MAX_INVENTORY_SIZE) {
          hero.inventory.push(item);
        }
      }
      pt.inventory = [];
    }
  }
}

export function equipPartnerItemAction(
  hero: HeroState,
  partnerId: string,
  itemUid: string,
  callbacks: LogicCallbacks
): void {
  const pt = hero.partners?.find((p) => p.id === partnerId);
  if (!pt) return;
  const idx = hero.inventory.findIndex((x) => x.uid === itemUid);
  if (idx === -1) return;
  const item = hero.inventory[idx];
  if (item.category === 'potion' || item.category === 'socketable') {
    if (item.category === 'potion' && item.potionType === 'hp' && !pt.dead) {
      const st = computePartnerStats(pt);
      pt.hp = Math.min(st.maxHp, pt.hp + (item.potionAmount ?? 55));
      hero.inventory.splice(idx, 1);
      audioFX.playPotion();
      callbacks.showNotice(`${pt.name} đã uống ${item.name}.`);
      callbacks.syncUI();
      callbacks.saveHero();
      return;
    }
    callbacks.showNotice('Không thể trang bị vật phẩm này cho Đồng Hành.');
    return;
  }

  let targetSlot: EquipSlot;
  if (item.category === 'ring') {
    targetSlot = !pt.equipment.ring1 ? 'ring1' : !pt.equipment.ring2 ? 'ring2' : 'ring1';
  } else {
    targetSlot = item.category;
  }

  const prev = pt.equipment[targetSlot];
  pt.equipment[targetSlot] = item;
  hero.inventory.splice(idx, 1);
  if (prev) hero.inventory.push(prev);

  const st = computePartnerStats(pt);
  pt.maxHp = st.maxHp;
  if (pt.hp > st.maxHp) pt.hp = st.maxHp;

  audioFX.playLootDrop(false);
  callbacks.showNotice(`${pt.name} đã trang bị ${item.name}!`);
  callbacks.syncUI();
  callbacks.saveHero();
}

export function unequipPartnerSlotAction(
  hero: HeroState,
  partnerId: string,
  slot: EquipSlot,
  callbacks: LogicCallbacks
): void {
  const pt = hero.partners?.find((p) => p.id === partnerId);
  if (!pt) return;
  const eq = pt.equipment[slot];
  if (!eq) return;
  if (hero.inventory.length >= MAX_INVENTORY_SIZE) {
    callbacks.showNotice(`Túi đồ chung đã đầy (${MAX_INVENTORY_SIZE} ô)!`);
    return;
  }
  delete pt.equipment[slot];
  hero.inventory.push(eq);

  const st = computePartnerStats(pt);
  pt.maxHp = st.maxHp;
  if (pt.hp > st.maxHp) pt.hp = st.maxHp;

  audioFX.playLootDrop(false);
  callbacks.syncUI();
  callbacks.saveHero();
}

export function grantPartnerXp(
  world: SimWorld,
  hero: HeroState,
  monsterXp: number,
  callbacks: LogicCallbacks
): void {
  const partners = hero.partners;
  if (!partners || partners.length === 0) return;
  const share = Math.max(1, Math.round(monsterXp * 0.85));

  for (const pt of partners) {
    if (pt.dead) continue;
    pt.xp += share;
    while (pt.xp >= pt.xpToNext) {
      pt.xp -= pt.xpToNext;
      pt.level += 1;
      pt.xpToNext = Math.round(pt.xpToNext * 1.38);
      const st = computePartnerStats(pt);
      pt.maxHp = st.maxHp;
      pt.hp = st.maxHp;
      world.floatingTexts.push({
        id: nextPartnerUid('ptlvl'),
        x: pt.x,
        y: pt.y,
        z: 36,
        text: `CẤP ${pt.level}!`,
        color: '#fde047',
        life: 1.5,
        maxLife: 1.5,
        isCrit: true,
      });
      callbacks.showNotice(`${pt.name} đã thăng Cấp ${pt.level}!`);
    }
  }
}

export function tickPartners(
  world: SimWorld,
  hero: HeroState,
  dt: number,
  callbacks: LogicCallbacks,
  damageMonsterFn: (
    world: SimWorld,
    hero: HeroState,
    m: MonsterEntity,
    rawDmg: number,
    element: string,
    isCrit: boolean,
    callbacks: LogicCallbacks
  ) => void
): void {
  const partners = hero.partners;
  if (!partners || partners.length === 0) return;

  for (let i = 0; i < partners.length; i++) {
    const pt = partners[i];
    const stats = computePartnerStats(pt);
    pt.maxHp = stats.maxHp;
    if (pt.hp > stats.maxHp) pt.hp = stats.maxHp;

    pt.animTime += dt;
    if (pt.attackTimer > 0) pt.attackTimer -= dt;
    if (pt.attackAnimTimer > 0) pt.attackAnimTimer = Math.max(0, pt.attackAnimTimer - dt);
    if (pt.buffAnimTimer > 0) pt.buffAnimTimer = Math.max(0, pt.buffAnimTimer - dt);
    if (pt.hurtFlash > 0) pt.hurtFlash = Math.max(0, pt.hurtFlash - dt);
    if ((pt.repathTimer ?? 0) > 0) pt.repathTimer = Math.max(0, (pt.repathTimer ?? 0) - dt);

    if (pt.dead) {
      pt.actionState = 'dead';
      continue;
    }

    if (pt.hp <= 0) {
      pt.hp = 0;
      pt.dead = true;
      pt.actionState = 'dead';
      callbacks.showNotice(`${pt.name} đã gục ngã! Hãy hồi sinh tại Trại Rogue hoặc bảng Đồng Hành.`);
      continue;
    }

    // Regenerate slowly in Rogue Encampment (safe zone)
    if (world.floor.theme === 'town' && pt.hp < pt.maxHp) {
      pt.hp = Math.min(pt.maxHp, pt.hp + pt.maxHp * 0.25 * dt);
    }

    // Safety snap out of walls
    if (!isTileWalkable(world.floor, pt.x, pt.y)) {
      const safe = findWalkableSpotNear(world.floor, hero.x, hero.y, 0.7, 1.8);
      pt.x = safe.x;
      pt.y = safe.y;
      pt.path = [];
      pt.stuckTimer = 0;
    }

    const heroDx = hero.x - pt.x;
    const heroDy = hero.y - pt.y;
    const distHero = Math.hypot(heroDx, heroDy);

    // Catch-up teleport if too far from hero (normal radius)
    if (distHero > 16.5) {
      const spot = findWalkableSpotNear(world.floor, hero.x, hero.y, 0.75, 1.65);
      pt.x = spot.x;
      pt.y = spot.y;
      pt.path = [];
      pt.stuckTimer = 0;
      pt.lastX = spot.x;
      pt.lastY = spot.y;
      pt.actionState = 'idle';
      continue;
    }

    // Target acquisition: actively search monsters around hero (normal radius)
    let nearest: MonsterEntity | null = null;
    let bestScore = Infinity;
    let bestDist = 0;
    if (world.floor.theme !== 'town') {
      for (const m of world.monsters) {
        if (m.dead) continue;
        const d = Math.hypot(m.x - pt.x, m.y - pt.y);
        const mHeroDist = Math.hypot(m.x - hero.x, m.y - hero.y);
        if (mHeroDist > 13.5 && d > 11.5) continue;

        const los = hasClearLineOfSight(world.floor, pt.x, pt.y, m.x, m.y, 0.16);
        if (!los && d > 10.5) continue;
        const score = d + mHeroDist * 0.35 + (los ? 0 : 2.2);
        if (score < bestScore) {
          bestScore = score;
          bestDist = d;
          nearest = m;
        }
      }
    }

    let goalX = hero.x;
    let goalY = hero.y;
    let shouldMove = false;
    let moveSpeed = stats.moveSpeed;

    if (nearest) {
      nearest.alerted = true;
      const dx = nearest.x - pt.x;
      const dy = nearest.y - pt.y;
      pt.dir = vectorToDir8(dx, dy);

      const hasLosToTarget =
        stats.attackRange <= 2.4 || hasClearLineOfSight(world.floor, pt.x, pt.y, nearest.x, nearest.y, 0.14);

      if (bestDist <= stats.attackRange && hasLosToTarget) {
        pt.path = [];
        pt.stuckTimer = 0;
        if (pt.attackTimer <= 0) {
          pt.attackTimer = stats.attackCooldown;
          pt.attackAnimDuration = Math.min(0.45, stats.attackCooldown * 0.65);
          pt.attackAnimTimer = pt.attackAnimDuration;
          const isCrit = Math.random() * 100 < stats.critChance;
          const dmg =
            (stats.minDmg + Math.random() * (stats.maxDmg - stats.minDmg)) * (isCrit ? 1.65 : 1);

          if (pt.heroClass === 'paladin') {
            damageMonsterFn(world, hero, nearest, dmg, stats.element, isCrit, callbacks);
          } else {
            const ang = Math.atan2(dy, dx);
            const speed = pt.heroClass === 'sorceress' ? 11.5 : 12.2;
            world.projectiles.push({
              id: nextPartnerUid('pp'),
              fromPlayer: true,
              x: pt.x,
              y: pt.y,
              vx: Math.cos(ang) * speed,
              vy: Math.sin(ang) * speed,
              radius: 0.42,
              minDmg: stats.minDmg,
              maxDmg: stats.maxDmg,
              element: stats.element,
              life: 1.35,
              maxLife: 1.35,
              pierce: pt.heroClass === 'necromancer',
              hitIds: [],
              visual: pt.heroClass === 'sorceress' ? 'icebolt' : 'bonespear',
              angle: ang,
            });
          }
        }
      } else {
        goalX = nearest.x;
        goalY = nearest.y;
        shouldMove = true;
      }
    } else {
      // Continuously patrol/orbit around the hero even when the hero stands still
      const count = Math.max(1, partners.length);
      const orbitDir = i % 2 === 0 ? -1 : 1;
      const orbitAngle = pt.animTime * 0.78 * orbitDir + (i * Math.PI * 2) / count + 1.05;
      const orbitR = 1.85 + 0.45 * Math.sin(pt.animTime * 0.65 + i * 2.1);
      let px = hero.x + Math.cos(orbitAngle) * orbitR;
      let py = hero.y + Math.sin(orbitAngle) * orbitR;
      if (!isTileWalkable(world.floor, px, py)) {
        const safe = findWalkableSpotNear(world.floor, hero.x, hero.y, 0.75, 2.1);
        px = safe.x;
        py = safe.y;
      }
      goalX = px;
      goalY = py;
      moveSpeed =
        distHero > 4.6
          ? stats.moveSpeed * 1.15
          : distHero > 2.8
            ? stats.moveSpeed * 0.92
            : stats.moveSpeed * 0.62;
      shouldMove = Math.hypot(goalX - pt.x, goalY - pt.y) > 0.16;
      if (shouldMove) {
        pt.dir = vectorToDir8(goalX - pt.x, goalY - pt.y);
      }
    }

    if (shouldMove) {
      const step = moveSpeed * dt;
      let moveTargetX = goalX;
      let moveTargetY = goalY;

      if (hasClearLineOfSight(world.floor, pt.x, pt.y, goalX, goalY, 0.2)) {
        pt.path = [];
      } else {
        const needsPath = !pt.path || pt.path.length === 0 || (pt.repathTimer ?? 0) <= 0;
        if (needsPath) {
          pt.path = findPathAStar(world.floor, pt.x, pt.y, goalX, goalY);
          pt.repathTimer = 0.28 + (i % 3) * 0.06;
        }
        if (pt.path && pt.path.length > 0) {
          while (
            pt.path.length > 1 &&
            Math.hypot(pt.path[0].x - pt.x, pt.path[0].y - pt.y) <= Math.max(0.28, step * 1.1)
          ) {
            pt.path.shift();
          }
          moveTargetX = pt.path[0].x;
          moveTargetY = pt.path[0].y;
        }
      }

      const mdx = moveTargetX - pt.x;
      const mdy = moveTargetY - pt.y;
      const mDist = Math.hypot(mdx, mdy);

      if (mDist > 0.01) {
        pt.dir = vectorToDir8(mdx, mdy);
        const ux = mdx / mDist;
        const uy = mdy / mDist;
        const moveStep = Math.min(step, mDist);
        const nx = pt.x + ux * moveStep;
        const ny = pt.y + uy * moveStep;

        if (isTileWalkable(world.floor, nx, ny)) {
          pt.x = nx;
          pt.y = ny;
        } else if (isTileWalkable(world.floor, nx, pt.y) && Math.abs(ux) > 0.15) {
          pt.x = nx;
        } else if (isTileWalkable(world.floor, pt.x, ny) && Math.abs(uy) > 0.15) {
          pt.y = ny;
        } else {
          const baseAng = Math.atan2(uy, ux);
          let slid = false;
          for (const offset of [0.66, -0.66, 1.15, -1.15]) {
            const sx = pt.x + Math.cos(baseAng + offset) * moveStep;
            const sy = pt.y + Math.sin(baseAng + offset) * moveStep;
            if (isTileWalkable(world.floor, sx, sy)) {
              pt.x = sx;
              pt.y = sy;
              slid = true;
              break;
            }
          }
          if (!slid) {
            pt.path = findPathAStar(world.floor, pt.x, pt.y, goalX, goalY);
            pt.repathTimer = 0.24;
          }
        }
      }

      const prevX = pt.lastX ?? pt.x;
      const prevY = pt.lastY ?? pt.y;
      if (Math.hypot(pt.x - prevX, pt.y - prevY) < step * 0.18) {
        pt.stuckTimer = (pt.stuckTimer ?? 0) + dt;
        if (pt.stuckTimer > 0.35 && (pt.repathTimer ?? 0) <= 0.1) {
          pt.path = findPathAStar(world.floor, pt.x, pt.y, goalX, goalY);
          pt.repathTimer = 0.22;
        }
        if (pt.stuckTimer > 1.0) {
          const spot = findWalkableSpotNear(world.floor, hero.x, hero.y, 0.85, 1.8);
          pt.x = spot.x;
          pt.y = spot.y;
          pt.path = [];
          pt.stuckTimer = 0;
        }
      } else {
        pt.stuckTimer = 0;
      }
      pt.lastX = pt.x;
      pt.lastY = pt.y;
    }

    // Gentle separation between partners so they never overlap
    for (let j = i - 1; j >= 0; j--) {
      const other = partners[j];
      if (other.dead) continue;
      const sdx = pt.x - other.x;
      const sdy = pt.y - other.y;
      const sDist = Math.hypot(sdx, sdy);
      if (sDist > 0.001 && sDist < 0.72) {
        const push = (0.72 - sDist) * 0.35;
        const px = pt.x + (sdx / sDist) * push;
        const py = pt.y + (sdy / sDist) * push;
        if (isTileWalkable(world.floor, px, py)) {
          pt.x = px;
          pt.y = py;
        }
      }
    }

    pt.actionState =
      pt.hurtFlash > 0
        ? 'hit'
        : pt.attackAnimTimer > 0
          ? 'attack'
          : shouldMove
            ? 'move'
            : 'idle';
  }
}

export function applyPartnerDamage(
  world: SimWorld,
  pt: PartnerState,
  rawDmg: number,
  callbacks: LogicCallbacks
): void {
  if (pt.dead) return;
  const st = computePartnerStats(pt);
  const defMit = 100 / (100 + st.defense * 0.85);
  const dmg = Math.max(1, Math.round(rawDmg * defMit));
  pt.hp -= dmg;
  pt.hurtFlash = D2_FHR_SECONDS;
  world.floatingTexts.push({
    id: nextPartnerUid('ptdmg'),
    x: pt.x,
    y: pt.y,
    z: 24,
    text: `-${dmg}`,
    color: '#fca5a5',
    life: 0.7,
    maxLife: 0.7,
  });
  if (pt.hp <= 0) {
    pt.hp = 0;
    pt.dead = true;
    pt.actionState = 'dead';
    callbacks.showNotice(`${pt.name} đã gục ngã! Hãy hồi sinh tại Trại Rogue hoặc bảng Đồng Hành.`);
  }
}
