import { ELEMENT_MAP, getNguHanhMultiplier } from '../data/elements';
import {
  createPotionItem,
  createSocketableGameItem,
  generateRandomLoot,
  MAX_INVENTORY_SIZE,
  nextUid,
} from '../data/items';
import { getSkillById } from '../data/skills';
import { audioFX } from '../engine/audio';
import {
  findWalkableSpotNear,
  generateDungeonFloor,
  generateTownFloor,
  isTileWalkable,
  updateVisibility,
} from '../engine/dungeon';
import { vectorToDir8 } from '../engine/isoMath';
import { computeDerivedStats } from '../engine/stats';
import {
  GroundLoot,
  HeroState,
  MonsterEntity,
  Projectile,
  WorldProp,
} from '../types/game';
import {
  D2_BUFF_SECONDS,
  D2_FHR_SECONDS,
  computeD2ActionTiming,
} from './d2Clock';
import {
  grantPartnerXp,
  healAndReviveAllPartners,
  syncPartnerPositionsToHero,
} from './partnerLogic';
import { LogicCallbacks, SimWorld } from './types';

export function addFloatingText(
  world: SimWorld,
  x: number,
  y: number,
  text: string,
  color: string,
  isCrit = false
): void {
  world.floatingTexts.push({
    id: nextUid('ft'),
    x,
    y,
    z: 36,
    text,
    color,
    life: 0.95,
    maxLife: 0.95,
    isCrit,
  });
}

export function spawnParticles(
  world: SimWorld,
  x: number,
  y: number,
  color: string,
  count: number,
  glow = true
): void {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 1 + Math.random() * 3.2;
    world.particles.push({
      x,
      y,
      z: 10 + Math.random() * 14,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      vz: 14 + Math.random() * 26,
      color,
      size: 2 + Math.random() * 2.5,
      life: 0.35 + Math.random() * 0.35,
      maxLife: 0.65,
      glow,
    });
  }
}

export function dropLootFromSource(
  world: SimWorld,
  hero: HeroState,
  x: number,
  y: number,
  itemLevel: number,
  rank: 'normal' | 'champion' | 'unique' | 'boss' | 'chest'
): void {
  const derived = computeDerivedStats(hero);
  if (Math.random() < 0.8) {
    const goldAmt = Math.round(
      (10 + itemLevel * 9 + Math.random() * 18) *
        (rank === 'boss' ? 5 : rank === 'unique' ? 2.5 : 1)
    );
    world.loot.push({
      id: nextUid('gold'),
      x: x + (Math.random() - 0.5) * 0.8,
      y: y + (Math.random() - 0.5) * 0.8,
      dropTime: Date.now(),
      gold: goldAmt,
    });
    audioFX.playGold();
  }

  if (Math.random() < (rank === 'normal' ? 0.24 : 0.6)) {
    const isSock = Math.random() < (rank === 'boss' ? 0.65 : rank === 'unique' ? 0.45 : 0.14);
    const item = isSock
      ? createSocketableGameItem()
      : createPotionItem(Math.random() < 0.52 ? 'hp' : Math.random() < 0.85 ? 'mana' : 'rejuv');
    world.loot.push({
      id: nextUid('drop'),
      x: x + (Math.random() - 0.5) * 1.1,
      y: y + (Math.random() - 0.5) * 1.1,
      dropTime: Date.now(),
      item,
    });
  }

  const gearChance =
    rank === 'boss'
      ? 1
      : rank === 'unique'
        ? 0.95
        : rank === 'champion'
          ? 0.72
          : rank === 'chest'
            ? 0.85
            : 0.3;
  const dropCount = rank === 'boss' ? 3 : rank === 'unique' ? 2 : 1;

  for (let i = 0; i < dropCount; i++) {
    if (Math.random() < gearChance) {
      const forced =
        rank === 'boss' && i === 0
          ? Math.random() < 0.45
            ? 'unique'
            : 'rare'
          : rank === 'unique' && i === 0
            ? 'rare'
            : undefined;
      const gear = generateRandomLoot(itemLevel, derived.magicFind, forced);
      world.loot.push({
        id: nextUid('gear'),
        x: x + (Math.random() - 0.5) * 1.3,
        y: y + (Math.random() - 0.5) * 1.3,
        dropTime: Date.now(),
        item: gear,
      });
      audioFX.playLootDrop(
        gear.rarity === 'unique' || gear.rarity === 'set' || gear.rarity === 'rare'
      );
    }
  }
}

export function grantXp(
  world: SimWorld,
  hero: HeroState,
  xpGain: number,
  callbacks: LogicCallbacks
): void {
  hero.xp += xpGain;
  while (hero.xp >= hero.xpToNext) {
    hero.xp -= hero.xpToNext;
    hero.level += 1;
    hero.xpToNext = Math.round(hero.xpToNext * 1.45 + 60);
    hero.statPoints += 5;
    hero.skillPoints += 1;
    const derived = computeDerivedStats(hero);
    hero.hp = derived.maxHp;
    hero.mana = derived.maxMana;
    hero.stamina = derived.maxStamina;
    audioFX.playLevelUp();
    spawnParticles(world, hero.x, hero.y, '#fde047', 22, true);
    addFloatingText(world, hero.x, hero.y, `THĂNG CẤP ${hero.level}!`, '#fde047', true);
    callbacks.showNotice(
      `Chúc mừng! Bạn đã đạt Cấp ${hero.level} (+5 Điểm Tiềm Năng, +1 Điểm Kỹ Năng)`
    );
    callbacks.onLevelUp?.(hero.level);
  }
}

export function grantBossPetXp(world: SimWorld, xpGain: number): void {
  const share = Math.max(1, Math.round(xpGain * 0.85));
  for (const min of world.minions) {
    if (min.kind !== 'boss_pet') continue;
    min.xp = (min.xp ?? 0) + share;
    min.xpToNext = min.xpToNext ?? Math.round(120 * Math.pow(1.38, Math.max(0, (min.level ?? 1) - 1)));
    while (min.xp >= min.xpToNext) {
      min.xp -= min.xpToNext;
      min.level = (min.level ?? 1) + 1;
      min.xpToNext = Math.round(min.xpToNext * 1.38);
      min.maxHp = Math.round(min.maxHp * 1.18 + 35);
      min.hp = min.maxHp;
      min.dmg = Math.round(min.dmg * 1.15 + 4);
      spawnParticles(world, min.x, min.y, '#fbbf24', 16, true);
      addFloatingText(world, min.x, min.y, `${min.name} CẤP ${min.level}!`, '#fde047', true);
    }
  }
}

export function damageMonster(
  world: SimWorld,
  hero: HeroState,
  m: MonsterEntity,
  rawDmg: number,
  element: string,
  isCrit: boolean,
  callbacks: LogicCallbacks
): void {
  if (m.dead) return;
  const cursedMult = m.cursedTimer > 0 ? 1.5 : 1;
  const stoneResist = m.affixes.some((a) => a.includes('Da Đá')) ? 0.8 : 1;
  const atkElement = (element in ELEMENT_MAP ? element : 'physical') as keyof typeof ELEMENT_MAP;
  const { mult: nguHanhMult, relation } = getNguHanhMultiplier(atkElement, m.element);
  const dmg = Math.max(1, Math.round(rawDmg * cursedMult * stoneResist * nguHanhMult));
  m.hp -= dmg;
  m.hurtFlash = D2_FHR_SECONDS;
  m.alerted = true;

  if (atkElement === 'water') m.chilledTimer = 3.0;
  if (atkElement === 'earth') m.chilledTimer = Math.max(m.chilledTimer, 1.5);
  if (atkElement === 'wood') m.poisonTimer = 4.0;

  const derived = computeDerivedStats(hero);
  if (derived.lifeSteal > 0) {
    hero.hp = Math.min(derived.maxHp, hero.hp + (dmg * derived.lifeSteal) / 100);
  }
  if (derived.manaSteal > 0) {
    hero.mana = Math.min(derived.maxMana, hero.mana + (dmg * derived.manaSteal) / 100);
  }

  const color = isCrit ? '#fde047' : ELEMENT_MAP[atkElement]?.color ?? '#ffffff';
  const label = relation === 'counter' ? `${dmg} Khắc!` : isCrit ? `${dmg}!` : `${dmg}`;
  addFloatingText(world, m.x, m.y, label, color, isCrit || relation === 'counter');
  audioFX.playHit(isCrit);

  if (m.hp <= 0) {
    m.hp = 0;
    m.dead = true;
    m.corpseTimer = m.rank === 'boss' ? 999999 : 5;
    m.respawnTimer = m.rank === 'boss' ? undefined : 120;
    hero.kills += 1;
    if (m.rank === 'champion' || m.rank === 'unique') hero.elitesKilled += 1;
    if (m.rank === 'boss') hero.bossesKilled += 1;

    spawnParticles(world, m.x, m.y, '#dc2626', 14, false);
    grantXp(world, hero, m.xpReward, callbacks);
    grantPartnerXp(world, hero, m.xpReward, callbacks);
    grantBossPetXp(world, m.xpReward);
    dropLootFromSource(
      world,
      hero,
      m.x,
      m.y,
      world.floor.floorNumber + Math.floor(hero.level / 2),
      m.rank
    );

    if (m.archetype === 'boss_diablo') {
      callbacks.showNotice('CHIẾN THẮNG! Bạn đã hạ gục Diablo — Chúa Tể Kinh Hoàng!');
      callbacks.onVictory?.();
    } else if (m.rank === 'boss') {
      const stillAlive = world.monsters.some((other) => !other.dead && other.rank === 'boss');
      if (!stillAlive && world.floor.floorNumber > 0) {
        spawnParticles(world, world.floor.stairsDownX, world.floor.stairsDownY, '#fbbf24', 24, true);
        callbacks.showNotice(
          `Đã hạ gục ${m.name}! Cổng xuống tầng ${world.floor.floorNumber + 1} đã mở khóa!`
        );
      }
    }
  }
}

export function castSkillAt(
  world: SimWorld,
  hero: HeroState,
  skillId: string,
  targetX: number,
  targetY: number,
  targetMonster: MonsterEntity | null | undefined,
  callbacks: LogicCallbacks
): void {
  const skill = getSkillById(skillId);
  if (!skill) return;

  const derived = computeDerivedStats(hero);
  const baseRank = hero.skillRanks[skillId] ?? 0;
  const rank = baseRank > 0 ? baseRank + derived.allSkills : 0;
  if (rank <= 0) {
    callbacks.showNotice('Bạn chưa học kỹ năng này!');
    return;
  }

  if ((hero.skillCooldowns[skillId] ?? 0) > 0) return;

  if (skill.type === 'aura') {
    hero.activeAuraId = hero.activeAuraId === skillId ? null : skillId;
    if (hero.activeAuraId) hero.buffAnimTimer = D2_BUFF_SECONDS;
    audioFX.playSpell('fire');
    callbacks.showNotice(hero.activeAuraId ? `Đã kích hoạt ${skill.name}` : `Đã tắt ${skill.name}`);
    callbacks.syncUI();
    return;
  }

  if (hero.mana < skill.manaCost) {
    addFloatingText(world, hero.x, hero.y, 'Không đủ Mana!', '#60a5fa');
    return;
  }

  const dx = targetX - hero.x;
  const dy = targetY - hero.y;
  const dist = Math.hypot(dx, dy);
  const dirAngle = Math.atan2(dy, dx);
  hero.dir = vectorToDir8(dx, dy);

  const spellMult = (1 + derived.spellPowerPct / 100) * (1 + (rank - 1) * 0.24);
  const speedBonusPct =
    skill.type === 'melee' ? derived.attackSpeedPct : derived.castRatePct;
  const timing = computeD2ActionTiming(skill.cooldown, speedBonusPct);

  hero.mana -= skill.manaCost;
  hero.skillCooldowns[skillId] = timing.cooldownSec;
  hero.attackAnimDuration = timing.animSec;
  hero.attackAnimTimer = timing.animSec;

  if (skill.type === 'melee') {
    audioFX.playSwing();
    const isCrit = Math.random() * 100 < derived.critChance;
    const critMult = isCrit ? 1.85 : 1;
    const phys = derived.minPhysDmg + Math.random() * (derived.maxPhysDmg - derived.minPhysDmg);
    const elem = derived.elemMinDmg + Math.random() * (derived.elemMaxDmg - derived.elemMinDmg);
    const total = (phys + elem) * (1 + (rank - 1) * 0.18) * critMult;

    const meleeEl = hero.equipment.weapon?.glowElement ?? 'physical';

    if (targetMonster && !targetMonster.dead && Math.hypot(targetMonster.x - hero.x, targetMonster.y - hero.y) <= 2.3) {
      damageMonster(world, hero, targetMonster, total, meleeEl, isCrit, callbacks);
      spawnParticles(
        world,
        targetMonster.x,
        targetMonster.y,
        ELEMENT_MAP[meleeEl]?.color ?? '#fbbf24',
        7
      );
    } else {
      for (const m of world.monsters) {
        if (m.dead) continue;
        if (Math.hypot(m.x - hero.x, m.y - hero.y) <= 2.2) {
          damageMonster(world, hero, m, total, meleeEl, isCrit, callbacks);
          spawnParticles(world, m.x, m.y, ELEMENT_MAP[meleeEl]?.color ?? '#fbbf24', 6);
          break;
        }
      }
    }
    return;
  }

  if (skill.type === 'movement') {
    const maxJump = Math.min(7.5, Math.max(1.5, dist));
    const destX = hero.x + Math.cos(dirAngle) * maxJump;
    const destY = hero.y + Math.sin(dirAngle) * maxJump;
    if (isTileWalkable(world.floor, destX, destY)) {
      spawnParticles(world, hero.x, hero.y, skill.color, 12);
      hero.x = destX;
      hero.y = destY;
      hero.path = [];
      updateVisibility(world.floor, hero.x, hero.y, derived.lightRadius);
      spawnParticles(world, hero.x, hero.y, skill.color, 14);
      audioFX.playSpell(skill.element);

      if (skill.id === 'pal_charge') {
        for (const m of world.monsters) {
          if (!m.dead && Math.hypot(m.x - hero.x, m.y - hero.y) <= 2.8) {
            damageMonster(
              world,
              hero,
              m,
              (derived.maxPhysDmg + 15) * (1 + rank * 0.25),
              'earth',
              true,
              callbacks
            );
          }
        }
      }
    } else {
      addFloatingText(world, hero.x, hero.y, 'Vị trí bị chặn!', '#fca5a5');
      hero.mana += skill.manaCost;
      hero.skillCooldowns[skillId] = 0;
    }
    return;
  }

  if (skill.type === 'summon') {
    if (skill.id === 'skill_domination') {
      let bestIdx = -1;
      let bestD = Infinity;
      for (let i = 0; i < world.monsters.length; i++) {
        const m = world.monsters[i];
        if (!m.dead || m.rank !== 'boss' || m.corpseExploded) continue;
        const dCursor = Math.hypot(m.x - targetX, m.y - targetY);
        const dHero = Math.hypot(m.x - hero.x, m.y - hero.y);
        const d = Math.min(dCursor, dHero);
        if (d <= 9.5 && dCursor < bestD) {
          bestD = dCursor;
          bestIdx = i;
        }
      }
      if (bestIdx === -1) {
        addFloatingText(world, hero.x, hero.y, 'Cần xác Boss!', '#fca5a5');
        callbacks.showNotice('Kỹ năng Khống Chế chỉ sử dụng được lên xác Boss!');
        hero.mana += skill.manaCost;
        hero.skillCooldowns[skillId] = 0;
        return;
      }

      const [corpse] = world.monsters.splice(bestIdx, 1);
      const maxPets = 1 + Math.floor(rank / 3);
      const existingPets = world.minions.filter((min) => min.kind === 'boss_pet');
      if (existingPets.length >= maxPets) {
        const oldestId = existingPets[0].id;
        const rmIdx = world.minions.findIndex((min) => min.id === oldestId);
        if (rmIdx !== -1) world.minions.splice(rmIdx, 1);
      }

      const spawnSpot = isTileWalkable(world.floor, corpse.x, corpse.y)
        ? { x: corpse.x, y: corpse.y }
        : findWalkableSpotNear(world.floor, hero.x, hero.y, 0.7, 1.8);
      const petLevel = Math.max(1, corpse.level);
      const petMaxHp = Math.round(corpse.maxHp * (0.9 + rank * 0.12));
      const petDmg = Math.round((corpse.maxDmg * 0.85 + rank * 8) * (1 + derived.spellPowerPct / 200));

      world.minions.push({
        id: nextUid('bpet'),
        kind: 'boss_pet',
        archetype: corpse.archetype,
        name: corpse.name,
        level: petLevel,
        xp: 0,
        xpToNext: Math.round(120 * Math.pow(1.38, Math.max(0, petLevel - 1))),
        element: corpse.element,
        x: spawnSpot.x,
        y: spawnSpot.y,
        dir: hero.dir,
        state: 'follow',
        hp: petMaxHp,
        maxHp: petMaxHp,
        dmg: petDmg,
        attackTimer: 0,
        animTime: 0,
        attackAnim: 0,
        hurtFlash: 0,
        path: [],
        repathTimer: 0,
        stuckTimer: 0,
        lastX: spawnSpot.x,
        lastY: spawnSpot.y,
      });

      hero.buffAnimTimer = D2_BUFF_SECONDS;
      audioFX.playSpell('fire');
      spawnParticles(world, spawnSpot.x, spawnSpot.y, '#f97316', 28, true);
      spawnParticles(world, spawnSpot.x, spawnSpot.y, '#fde047', 16, true);
      addFloatingText(world, spawnSpot.x, spawnSpot.y, 'KHỐNG CHẾ!', '#fde047', true);
      callbacks.showNotice(`Đã thu phục ${corpse.name} thành Thú Triệu Hồi (Cấp ${petLevel})!`);
      callbacks.syncUI();
      return;
    }

    const maxSkels = 2 + Math.floor(rank / 2);
    const skelCount = world.minions.filter((min) => min.kind !== 'boss_pet').length;
    if (skelCount >= maxSkels) {
      const oldestSkelIdx = world.minions.findIndex((min) => min.kind !== 'boss_pet');
      if (oldestSkelIdx !== -1) world.minions.splice(oldestSkelIdx, 1);
    }
    const spawnSpot = findWalkableSpotNear(world.floor, hero.x, hero.y, 0.55, 1.45);
    world.minions.push({
      id: nextUid('skel'),
      kind: 'skeleton',
      name: 'Xương Triệu Hồi',
      x: spawnSpot.x,
      y: spawnSpot.y,
      dir: hero.dir,
      state: 'follow',
      hp: 90 + rank * 35 + hero.level * 12,
      maxHp: 90 + rank * 35 + hero.level * 12,
      dmg: Math.round((12 + rank * 6) * (1 + derived.spellPowerPct / 200)),
      attackTimer: 0,
      animTime: 0,
      attackAnim: 0,
      hurtFlash: 0,
      path: [],
      repathTimer: 0,
      stuckTimer: 0,
      lastX: spawnSpot.x,
      lastY: spawnSpot.y,
    });
    hero.buffAnimTimer = D2_BUFF_SECONDS;
    audioFX.playSpell('wood');
    spawnParticles(world, spawnSpot.x, spawnSpot.y, '#cbd5e1', 14);
    return;
  }

  if (skill.type === 'curse') {
    audioFX.playSpell('wood');
    spawnParticles(world, targetX, targetY, '#22c55e', 18);
    for (const m of world.monsters) {
      if (!m.dead && Math.hypot(m.x - targetX, m.y - targetY) <= 3.8) {
        m.cursedTimer = 9 + rank * 1.5;
      }
    }
    return;
  }

  if (skill.type === 'nova') {
    audioFX.playSpell(skill.element);
    if (skill.id === 'nec_corpse_explosion') {
      let corpse: MonsterEntity | null = null;
      let bestD = 7.5;
      for (const m of world.monsters) {
        if (m.dead && m.rank !== 'boss' && !m.corpseExploded && m.corpseTimer > 0) {
          const d = Math.hypot(m.x - targetX, m.y - targetY);
          if (d < bestD) {
            bestD = d;
            corpse = m;
          }
        }
      }
      if (!corpse) {
        addFloatingText(world, hero.x, hero.y, 'Cần xác quái vật!', '#fca5a5');
        hero.mana += skill.manaCost;
        hero.skillCooldowns[skillId] = 0;
        return;
      }
      corpse.corpseExploded = true;
      spawnParticles(world, corpse.x, corpse.y, '#ef4444', 28);
      const boomDmg = corpse.maxHp * (0.65 + rank * 0.12);
      for (const m of world.monsters) {
        if (!m.dead && Math.hypot(m.x - corpse.x, m.y - corpse.y) <= 4.2) {
          damageMonster(world, hero, m, boomDmg, 'fire', true, callbacks);
        }
      }
      return;
    }

    spawnParticles(world, hero.x, hero.y, skill.color, 26);
    const novaDmg = (skill.id === 'sor_frost_nova' ? 18 : 26) * spellMult;
    for (const m of world.monsters) {
      if (!m.dead && Math.hypot(m.x - hero.x, m.y - hero.y) <= 4.4) {
        damageMonster(world, hero, m, novaDmg, skill.element, false, callbacks);
      }
    }
    return;
  }

  audioFX.playSpell(skill.element);
  if (skill.id === 'pal_blessed_hammer') {
    world.projectiles.push({
      id: nextUid('proj'),
      fromPlayer: true,
      x: hero.x,
      y: hero.y,
      vx: 0,
      vy: 0,
      radius: 0.65,
      minDmg: Math.round(22 * spellMult),
      maxDmg: Math.round(34 * spellMult),
      element: 'earth',
      life: 2.6,
      maxLife: 2.6,
      pierce: true,
      hitIds: [],
      visual: 'hammer',
      angle: 0,
      orbitCenter: { x: hero.x, y: hero.y },
      orbitRadius: 0.4,
      orbitAngle: dirAngle,
    });
    return;
  }

  const speed = skill.id === 'nec_bone_spear' ? 14 : skill.id === 'sor_fireball' ? 10 : 12;
  const baseDmg =
    skill.id === 'sor_fireball'
      ? 28
      : skill.id === 'nec_bone_spear'
        ? 22
        : skill.id === 'sor_ice_blast'
          ? 18
          : 16;

  if (skill.id === 'pal_holy_bolt') {
    hero.hp = Math.min(derived.maxHp, hero.hp + 5 + rank * 2);
  }

  const visual: Projectile['visual'] =
    skill.id === 'sor_fireball' || skill.id === 'sor_firebolt'
      ? 'fireball'
      : skill.id === 'sor_ice_blast'
        ? 'icebolt'
        : skill.id === 'nec_bone_spear'
          ? 'bonespear'
          : 'holybolt';

  world.projectiles.push({
    id: nextUid('proj'),
    fromPlayer: true,
    x: hero.x,
    y: hero.y,
    vx: Math.cos(dirAngle) * speed,
    vy: Math.sin(dirAngle) * speed,
    radius: skill.id === 'sor_fireball' ? 0.65 : 0.45,
    minDmg: Math.round(baseDmg * 0.85 * spellMult),
    maxDmg: Math.round(baseDmg * 1.15 * spellMult),
    element: skill.element,
    life: 1.4,
    maxLife: 1.4,
    pierce: skill.id === 'nec_bone_spear',
    hitIds: [],
    visual,
    angle: dirAngle,
  });
}

export function pickupLoot(
  world: SimWorld,
  hero: HeroState,
  lootItem: GroundLoot,
  callbacks: LogicCallbacks
): void {
  if (lootItem.gold) {
    hero.gold += lootItem.gold;
    audioFX.playGold();
    addFloatingText(world, lootItem.x, lootItem.y, `+${lootItem.gold} Vàng`, '#facc15');
    world.loot = world.loot.filter((l) => l.id !== lootItem.id);
    callbacks.syncUI();
    return;
  }

  if (lootItem.item) {
    if (lootItem.item.category === 'potion' && lootItem.item.potionType) {
      const pType = lootItem.item.potionType;
      const matchIdx = hero.belt.findIndex((b) => b && b.potionType === pType && b.count < 8);
      const emptyIdx = hero.belt.findIndex((b) => !b || b.count === 0);
      if (matchIdx !== -1 && hero.belt[matchIdx]) {
        hero.belt[matchIdx]!.count += 1;
        audioFX.playPotion();
        world.loot = world.loot.filter((l) => l.id !== lootItem.id);
        callbacks.syncUI();
        return;
      }
      if (emptyIdx !== -1) {
        hero.belt[emptyIdx] = { potionType: pType, count: 1 };
        audioFX.playPotion();
        world.loot = world.loot.filter((l) => l.id !== lootItem.id);
        callbacks.syncUI();
        return;
      }
    }

    if (hero.inventory.length >= MAX_INVENTORY_SIZE) {
      callbacks.showNotice('Túi đồ đã đầy!');
      return;
    }
    hero.inventory.push(lootItem.item);
    audioFX.playLootDrop(lootItem.item.rarity !== 'normal');
    addFloatingText(world, lootItem.x, lootItem.y, lootItem.item.name, '#fde68a');
    world.loot = world.loot.filter((l) => l.id !== lootItem.id);
    callbacks.syncUI();
  }
}

export function interactProp(
  world: SimWorld,
  hero: HeroState,
  prop: WorldProp,
  callbacks: LogicCallbacks
): void {
  const derived = computeDerivedStats(hero);

  if (prop.kind === 'npc_akara') {
    hero.hp = derived.maxHp;
    hero.mana = derived.maxMana;
    hero.stamina = derived.maxStamina;
    const healedPts = healAndReviveAllPartners(hero);
    audioFX.playPotion();
    callbacks.onOpenVendor?.('merchant');
    callbacks.showNotice(
      healedPts > 0
        ? 'Akara đã hồi phục toàn bộ Máu & Mana cho bạn và các Đồng Hành!'
        : 'Akara đã hồi phục toàn bộ Máu & Mana cho bạn!'
    );
    callbacks.syncUI();
    return;
  }
  if (prop.kind === 'npc_charsi') {
    callbacks.onOpenVendor?.('merchant');
    return;
  }
  if (prop.kind === 'npc_smuggler') {
    const healedPts = healAndReviveAllPartners(hero);
    if (healedPts > 0) callbacks.syncUI();
    callbacks.onOpenSmuggler?.();
    return;
  }
  if (prop.kind === 'stash_chest') {
    callbacks.onOpenVendor?.('stash');
    return;
  }
  if (prop.kind === 'waypoint') {
    callbacks.onOpenVendor?.('waypoint');
    return;
  }
  if (prop.kind === 'barrel' || prop.kind === 'urn') {
    prop.destroyed = true;
    audioFX.playHit(false);
    spawnParticles(world, prop.x, prop.y, '#92400e', 10, false);
    if (Math.random() < 0.55) {
      dropLootFromSource(world, hero, prop.x, prop.y, Math.max(1, world.floor.floorNumber), 'normal');
    }
    return;
  }
  if (prop.kind === 'chest' && !prop.interacted) {
    prop.interacted = true;
    audioFX.playLootDrop(true);
    spawnParticles(world, prop.x, prop.y, '#facc15', 14);
    dropLootFromSource(
      world,
      hero,
      prop.x,
      prop.y,
      Math.max(1, world.floor.floorNumber + 1),
      'chest'
    );
    return;
  }
  if (prop.kind === 'shrine' && !prop.interacted) {
    prop.interacted = true;
    audioFX.playLevelUp();
    spawnParticles(world, prop.x, prop.y, '#38bdf8', 18);
    if (prop.shrineType === 'health') {
      hero.hp = derived.maxHp;
      callbacks.showNotice('Đền Thờ Sinh Lực: Hồi đầy 100% Máu!');
    } else if (prop.shrineType === 'mana') {
      hero.mana = derived.maxMana;
      callbacks.showNotice('Đền Thờ Ma Lực: Hồi đầy 100% Mana!');
    } else if (prop.shrineType === 'experience') {
      grantXp(world, hero, Math.round(hero.xpToNext * 0.45), callbacks);
      callbacks.showNotice('Đền Thờ Tri Thức: Nhận lượng lớn Kinh Nghiệm!');
    } else if (prop.shrineType === 'fortune') {
      dropLootFromSource(world, hero, prop.x, prop.y, world.floor.floorNumber + 2, 'unique');
      callbacks.showNotice('Đền Thờ May Mắn: Rơi trang bị quý hiếm!');
    } else {
      hero.hp = derived.maxHp;
      hero.mana = derived.maxMana;
      hero.stamina = derived.maxStamina;
      callbacks.showNotice('Đền Thờ Chiến Tranh: Phục hồi toàn diện!');
    }
    callbacks.syncUI();
  }
}

export function enterDungeonFloor(
  world: SimWorld,
  hero: HeroState,
  targetFloorNum: number,
  spawnAtStairsUp: boolean,
  callbacks: LogicCallbacks
): void {
  // Block descending to a deeper dungeon floor while the current floor's guardian boss is alive
  if (world.floor.floorNumber > 0 && targetFloorNum > world.floor.floorNumber) {
    const aliveBoss = world.monsters.find((m) => !m.dead && m.rank === 'boss');
    if (aliveBoss) {
      world.targetMonsterId = aliveBoss.id;
      callbacks.showNotice(
        `Chưa thể xuống tầng! Hãy hạ gục ${aliveBoss.name} đang trấn giữ cổng!`
      );
      return;
    }
  }

  world.floorCache[world.floor.floorNumber] = {
    floor: world.floor,
    monsters: world.monsters,
    loot: world.loot,
  };

  let nextEntry = world.floorCache[targetFloorNum];
  if (
    !nextEntry ||
    (targetFloorNum > 0 &&
      world.floor.floorNumber === 0 &&
      targetFloorNum === 1 &&
      nextEntry.monsters.every((m) => m.dead))
  ) {
    if (targetFloorNum === 0) {
      const town = generateTownFloor();
      nextEntry = { floor: town, monsters: [], loot: [] };
    } else {
      const gen = generateDungeonFloor(targetFloorNum);
      nextEntry = { floor: gen.floor, monsters: gen.monsters, loot: [] };
    }
    world.floorCache[targetFloorNum] = nextEntry;
  }

  world.floor = nextEntry.floor;
  world.monsters = nextEntry.monsters;
  world.loot = nextEntry.loot;
  world.projectiles = [];
  world.particles = [];
  world.floatingTexts = [];
  world.targetMonsterId = null;
  world.pendingLootId = null;
  world.pendingPropId = null;
  world.pendingStairs = null;

  hero.path = [];
  if (targetFloorNum === 0 || spawnAtStairsUp) {
    hero.x = world.floor.spawnX;
    hero.y = world.floor.spawnY;
  } else {
    hero.x = world.floor.stairsDownX;
    hero.y = world.floor.stairsDownY;
  }

  if (targetFloorNum > hero.maxFloorReached) {
    hero.maxFloorReached = targetFloorNum;
  }

  const derived = computeDerivedStats(hero);
  updateVisibility(world.floor, hero.x, hero.y, derived.lightRadius);

  world.minions.forEach((m) => {
    const spot = findWalkableSpotNear(world.floor, hero.x, hero.y, 0.55, 1.45);
    m.x = spot.x;
    m.y = spot.y;
    m.path = [];
    m.stuckTimer = 0;
    m.lastX = spot.x;
    m.lastY = spot.y;
  });

  syncPartnerPositionsToHero(hero, world.floor);

  callbacks.onFloorEntered?.(world.floor.name, world.floor.floorNumber);
  callbacks.showNotice(`Đã tiến vào ${world.floor.name}`);
  callbacks.syncUI();
  callbacks.saveHero();
}

export function castTownPortal(
  world: SimWorld,
  hero: HeroState,
  callbacks: LogicCallbacks
): void {
  if (world.floor.floorNumber === 0) return;
  world.townPortal = {
    active: true,
    floorNumber: world.floor.floorNumber,
    x: hero.x + 1,
    y: hero.y,
  };
  audioFX.playPortal();
  enterDungeonFloor(world, hero, 0, true, callbacks);
  callbacks.showNotice('Đã mở Cổng Về Trại Rogue!');
}
