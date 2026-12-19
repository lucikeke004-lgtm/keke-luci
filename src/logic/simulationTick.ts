import { ELEMENT_MAP } from '../data/elements';
import { MAX_INVENTORY_SIZE, nextUid } from '../data/items';
import { getSkillById } from '../data/skills';
import {
  findPathAStar,
  findWalkableSpotNear,
  hasClearLineOfSight,
  isTileWalkable,
  updateVisibility,
} from '../engine/dungeon';
import { screenToWorld, vectorToDir8 } from '../engine/isoMath';
import { computeDerivedStats } from '../engine/stats';
import { ActivePanel, DerivedStats, HeroState, MinionEntity, MonsterEntity } from '../types/game';
import {
  addFloatingText,
  castSkillAt,
  damageMonster,
  enterDungeonFloor,
  interactProp,
  pickupLoot,
  spawnParticles,
} from './combatLogic';
import { resolveHeroActionState, resolvePetActionState } from './characterStateMachine';
import {
  D2_FHR_SECONDS,
  D2_MINION_ATK_SECONDS,
  D2_MINION_COOLDOWN_SECONDS,
} from './d2Clock';
import { applyPartnerDamage, tickPartners } from './partnerLogic';
import { LogicCallbacks, SimWorld } from './types';

export interface SimulationStepInput {
  world: SimWorld;
  hero: HeroState;
  dt: number;
  viewportW: number;
  viewportH: number;
  activePanel: ActivePanel;
  autoAttackEnabled: boolean;
  joystickVec: { x: number; y: number };
  callbacks: LogicCallbacks;
}

function pickWallSlideStep(
  floor: SimWorld['floor'],
  x: number,
  y: number,
  ux: number,
  uy: number,
  step: number,
  goalX?: number,
  goalY?: number
): { x: number; y: number } | null {
  const baseAng = Math.atan2(uy, ux);
  const magOffsets = [0.42, 0.8, 1.18, 1.5];
  for (const mag of magOffsets) {
    const posAng = baseAng + mag;
    const negAng = baseAng - mag;
    const posOk = isTileWalkable(floor, x + Math.cos(posAng) * step, y + Math.sin(posAng) * step);
    const negOk = isTileWalkable(floor, x + Math.cos(negAng) * step, y + Math.sin(negAng) * step);
    if (!posOk && !negOk) continue;

    let chosenAng = posOk ? posAng : negAng;
    if (posOk && negOk) {
      const lookDist = 1.1;
      const pxL = x + Math.cos(posAng) * lookDist;
      const pyL = y + Math.sin(posAng) * lookDist;
      const nxL = x + Math.cos(negAng) * lookDist;
      const nyL = y + Math.sin(negAng) * lookDist;
      const posClear = isTileWalkable(floor, pxL, pyL) ? 1 : 0;
      const negClear = isTileWalkable(floor, nxL, nyL) ? 1 : 0;
      if (posClear !== negClear) {
        chosenAng = posClear > negClear ? posAng : negAng;
      } else if (goalX !== undefined && goalY !== undefined) {
        const dp = Math.hypot(goalX - pxL, goalY - pyL);
        const dn = Math.hypot(goalX - nxL, goalY - nyL);
        chosenAng = dp <= dn ? posAng : negAng;
      }
    }
    return {
      x: x + Math.cos(chosenAng) * step,
      y: y + Math.sin(chosenAng) * step,
    };
  }
  return null;
}

export function stepWorldSimulation(input: SimulationStepInput): DerivedStats {
  const {
    world,
    hero,
    dt,
    viewportW,
    viewportH,
    activePanel,
    autoAttackEnabled,
    joystickVec,
    callbacks,
  } = input;

  const derived = computeDerivedStats(hero);

  // Timers & passive regen
  hero.animTime += dt;
  if (hero.attackAnimTimer > 0) hero.attackAnimTimer = Math.max(0, hero.attackAnimTimer - dt);
  if (hero.buffAnimTimer > 0) hero.buffAnimTimer = Math.max(0, hero.buffAnimTimer - dt);
  if (hero.hurtFlash > 0) hero.hurtFlash = Math.max(0, hero.hurtFlash - dt);
  if (world.clickMarker) {
    world.clickMarker.timer -= dt;
    if (world.clickMarker.timer <= 0) world.clickMarker = null;
  }
  for (const k of Object.keys(hero.skillCooldowns)) {
    if (hero.skillCooldowns[k] > 0) {
      hero.skillCooldowns[k] = Math.max(0, hero.skillCooldowns[k] - dt);
    }
  }
  hero.mana = Math.min(derived.maxMana, hero.mana + (2.4 + derived.totalEne * 0.08) * dt);
  if (world.floor.theme === 'town') {
    hero.hp = Math.min(derived.maxHp, hero.hp + 8 * dt);
  }

  // Every 10s: Hero, Partners, Skeletons, and Summoned Boss Pets regenerate 1% max HP (and Hero 1% max Mana)
  world.regenTick = (world.regenTick ?? 0) + dt;
  if (world.regenTick >= 10) {
    world.regenTick -= 10;
    const hpGain = derived.maxHp * 0.01;
    const manaGain = derived.maxMana * 0.01;
    const healedHero = hero.hp < derived.maxHp || hero.mana < derived.maxMana;
    hero.hp = Math.min(derived.maxHp, hero.hp + hpGain);
    hero.mana = Math.min(derived.maxMana, hero.mana + manaGain);
    if (healedHero) {
      addFloatingText(world, hero.x, hero.y, '+1% HP/MP', '#4ade80');
    }
    if (hero.partners) {
      for (const pt of hero.partners) {
        if (!pt.dead && pt.hp > 0 && pt.hp < pt.maxHp) {
          pt.hp = Math.min(pt.maxHp, pt.hp + pt.maxHp * 0.01);
        }
      }
    }
    for (const min of world.minions) {
      if (min.hp > 0 && min.hp < min.maxHp) {
        min.hp = Math.min(min.maxHp, min.hp + min.maxHp * 0.01);
      }
    }
  }

  // Hold Left Mouse to steer smoothly toward cursor (with A* wall avoidance)
  if (world.mouseLeftDown && !world.shiftDown && !world.targetMonsterId && activePanel === 'none') {
    const { wx, wy } = screenToWorld(
      world.mouseScreenX,
      world.mouseScreenY,
      hero.x,
      hero.y,
      viewportW,
      viewportH
    );
    if (Math.hypot(wx - hero.x, wy - hero.y) > 0.35) {
      const target = isTileWalkable(world.floor, wx, wy)
        ? { x: wx, y: wy }
        : findWalkableSpotNear(world.floor, wx, wy, 0.2, 2.2);
      if (hasClearLineOfSight(world.floor, hero.x, hero.y, target.x, target.y, 0.2)) {
        hero.path = [target];
      } else {
        const lastWp = hero.path[hero.path.length - 1];
        if (!lastWp || Math.hypot(lastWp.x - target.x, lastWp.y - target.y) > 0.75) {
          const path = findPathAStar(world.floor, hero.x, hero.y, target.x, target.y);
          if (path.length > 0) hero.path = path;
        }
      }
    }
  }

  // Paladin Holy Fire Aura pulse
  if (hero.activeAuraId === 'pal_holy_fire' && world.floor.theme !== 'town') {
    world.auraTick += dt;
    if (world.auraTick >= 1.0) {
      world.auraTick = 0;
      const rank = (hero.skillRanks['pal_holy_fire'] ?? 0) + derived.allSkills;
      for (const m of world.monsters) {
        if (!m.dead && Math.hypot(m.x - hero.x, m.y - hero.y) <= 4.0) {
          damageMonster(world, hero, m, 7 + rank * 5, 'fire', false, callbacks);
        }
      }
    }
  }

  // Target Monster Chase & Auto-Attack on Range Entry
  if (world.targetMonsterId) {
    const tm = world.monsters.find((m) => m.id === world.targetMonsterId);
    if (!tm || tm.dead) {
      world.targetMonsterId = null;
    } else {
      const skill = getSkillById(hero.leftSkillId);
      const desiredRange = skill?.type === 'melee' ? 1.75 : 6.2;
      const d = Math.hypot(tm.x - hero.x, tm.y - hero.y);
      if (d <= desiredRange) {
        hero.path = [];
        castSkillAt(world, hero, hero.leftSkillId, tm.x, tm.y, tm, callbacks);
      } else {
        const lastWp = hero.path[hero.path.length - 1];
        if (!lastWp || Math.hypot(lastWp.x - tm.x, lastWp.y - tm.y) > 0.75) {
          hero.path = findPathAStar(world.floor, hero.x, hero.y, tm.x, tm.y);
        }
      }
    }
  } else if (
    autoAttackEnabled &&
    world.floor.theme !== 'town' &&
    activePanel === 'none' &&
    !world.mouseLeftDown &&
    !world.pendingLootId &&
    !world.pendingPropId &&
    !world.pendingStairs
  ) {
    const autoSkill = getSkillById(hero.leftSkillId);
    const hasRank = autoSkill && (hero.skillRanks[autoSkill.id] ?? 0) > 0;
    const ready =
      hasRank &&
      (hero.skillCooldowns[autoSkill.id] ?? 0) <= 0 &&
      hero.mana >= autoSkill.manaCost;
    if (ready && autoSkill) {
      const autoRange = autoSkill.type === 'melee' ? 2.15 : 6.4;
      let nearest: MonsterEntity | null = null;
      let bestDist = autoRange;
      for (const m of world.monsters) {
        if (m.dead) continue;
        const d = Math.hypot(m.x - hero.x, m.y - hero.y);
        if (d <= bestDist) {
          const steps = Math.max(1, Math.ceil(d * 3));
          let los = true;
          for (let s = 1; s < steps; s++) {
            const t = s / steps;
            if (!isTileWalkable(world.floor, hero.x + (m.x - hero.x) * t, hero.y + (m.y - hero.y) * t)) {
              los = false;
              break;
            }
          }
          if (los) {
            bestDist = d;
            nearest = m;
          }
        }
      }
      if (nearest) {
        castSkillAt(world, hero, autoSkill.id, nearest.x, nearest.y, nearest, callbacks);
      }
    }
  }

  // Safety: keep hero out of unwalkable tiles if ever clipped
  if (!isTileWalkable(world.floor, hero.x, hero.y)) {
    const safe = findWalkableSpotNear(world.floor, hero.x, hero.y, 0.2, 1.8);
    hero.x = safe.x;
    hero.y = safe.y;
  }

  // Hero Movement: Virtual Joystick OR A* Pathfinding with smooth wall-avoidance
  const jx = joystickVec.x;
  const jy = joystickVec.y;
  const jMag = Math.hypot(jx, jy);
  if (jMag > 0.05 && activePanel === 'none') {
    world.targetMonsterId = null;
    world.pendingLootId = null;
    world.pendingPropId = null;
    world.pendingStairs = null;
    hero.path = [];

    const canRun = hero.isRunning && hero.stamina > 2;
    if (canRun && world.floor.theme !== 'town') {
      hero.stamina = Math.max(0, hero.stamina - 8.5 * dt);
    } else {
      hero.stamina = Math.min(derived.maxStamina, hero.stamina + 14 * dt);
    }
    const baseSpeed = canRun ? 5.6 : 3.3;
    const step = baseSpeed * derived.moveSpeedMult * dt;
    const ux = jx / jMag;
    const uy = jy / jMag;
    hero.dir = vectorToDir8(ux, uy);

    const nx = hero.x + jx * step;
    const ny = hero.y + jy * step;
    if (isTileWalkable(world.floor, nx, ny)) {
      hero.x = nx;
      hero.y = ny;
    } else if (isTileWalkable(world.floor, nx, hero.y) && Math.abs(ux) > 0.14) {
      hero.x = nx;
    } else if (isTileWalkable(world.floor, hero.x, ny) && Math.abs(uy) > 0.14) {
      hero.y = ny;
    } else {
      const slid = pickWallSlideStep(world.floor, hero.x, hero.y, ux, uy, step * Math.min(1, jMag));
      if (slid) {
        hero.x = slid.x;
        hero.y = slid.y;
      }
    }
    hero.vx = jx;
    hero.vy = jy;
    updateVisibility(world.floor, hero.x, hero.y, derived.lightRadius);
  } else if (hero.path.length > 0) {
    const canRun = hero.isRunning && hero.stamina > 2;
    if (canRun && world.floor.theme !== 'town') {
      hero.stamina = Math.max(0, hero.stamina - 8.5 * dt);
    } else {
      hero.stamina = Math.min(derived.maxStamina, hero.stamina + 14 * dt);
    }

    const baseSpeed = canRun ? 5.6 : 3.3;
    const moveSpeed = baseSpeed * derived.moveSpeedMult;
    const step = moveSpeed * dt;

    while (
      hero.path.length > 1 &&
      Math.hypot(hero.path[0].x - hero.x, hero.path[0].y - hero.y) <= Math.max(0.28, step * 1.1)
    ) {
      hero.path.shift();
    }

    const nextPt = hero.path[0];
    const finalPt = hero.path[hero.path.length - 1];
    const dx = nextPt.x - hero.x;
    const dy = nextPt.y - hero.y;
    const dist = Math.hypot(dx, dy);

    hero.dir = vectorToDir8(dx, dy);

    if (dist <= step) {
      if (isTileWalkable(world.floor, nextPt.x, nextPt.y)) {
        hero.x = nextPt.x;
        hero.y = nextPt.y;
      }
      hero.path.shift();
    } else {
      const ux = dx / dist;
      const uy = dy / dist;
      const nx = hero.x + ux * step;
      const ny = hero.y + uy * step;
      if (isTileWalkable(world.floor, nx, ny)) {
        hero.x = nx;
        hero.y = ny;
      } else if (isTileWalkable(world.floor, nx, hero.y) && Math.abs(ux) > 0.14) {
        hero.x = nx;
      } else if (isTileWalkable(world.floor, hero.x, ny) && Math.abs(uy) > 0.14) {
        hero.y = ny;
      } else {
        const slid = pickWallSlideStep(
          world.floor,
          hero.x,
          hero.y,
          ux,
          uy,
          step,
          finalPt.x,
          finalPt.y
        );
        if (slid) {
          hero.x = slid.x;
          hero.y = slid.y;
        } else {
          // Recompute A* around wall/pillar instead of stopping dead
          const reroute = findPathAStar(world.floor, hero.x, hero.y, finalPt.x, finalPt.y);
          hero.path = reroute.length > 0 ? reroute : [];
        }
      }
    }
    hero.vx = dx;
    hero.vy = dy;
    updateVisibility(world.floor, hero.x, hero.y, derived.lightRadius);
  } else {
    hero.vx = 0;
    hero.vy = 0;
    hero.stamina = Math.min(derived.maxStamina, hero.stamina + 20 * dt);
  }

  // Auto-Pickup Dropped Loot after 3 seconds (3000ms)
  const nowMs = Date.now();
  for (let i = world.loot.length - 1; i >= 0; i--) {
    const g = world.loot[i];
    if (g.noAutoPickup) continue;
    if (nowMs - g.dropTime < 3000) continue;

    const isBagFull =
      !g.gold &&
      !(
        g.item?.category === 'potion' &&
        g.item.potionType &&
        hero.belt.some(
          (b) => !b || b.count === 0 || (b.potionType === g.item!.potionType && b.count < 8)
        )
      ) &&
      hero.inventory.length >= MAX_INVENTORY_SIZE;
    if (isBagFull) continue;

    const dx = hero.x - g.x;
    const dy = hero.y - g.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= 0.85) {
      pickupLoot(world, hero, g, callbacks);
    } else if (dist <= 18) {
      const pull = Math.min(dist, 14 * dt);
      g.x += (dx / dist) * pull;
      g.y += (dy / dist) * pull;
    }
  }

  // Pending Interactions on arrival
  if (world.pendingLootId) {
    const targetLoot = world.loot.find((l) => l.id === world.pendingLootId);
    if (!targetLoot) {
      world.pendingLootId = null;
    } else if (Math.hypot(targetLoot.x - hero.x, targetLoot.y - hero.y) <= 1.55) {
      world.pendingLootId = null;
      hero.path = [];
      pickupLoot(world, hero, targetLoot, callbacks);
    }
  }
  if (world.pendingPropId) {
    const targetProp = world.floor.props.find((p) => p.id === world.pendingPropId);
    if (!targetProp || targetProp.destroyed) {
      world.pendingPropId = null;
    } else if (Math.hypot(targetProp.x - hero.x, targetProp.y - hero.y) <= 1.85) {
      world.pendingPropId = null;
      hero.path = [];
      interactProp(world, hero, targetProp, callbacks);
    }
  }
  if (world.pendingStairs === 'down') {
    if (Math.hypot(world.floor.stairsDownX - hero.x, world.floor.stairsDownY - hero.y) <= 1.65) {
      world.pendingStairs = null;
      const aliveBoss =
        world.floor.floorNumber > 0
          ? world.monsters.find((m) => !m.dead && m.rank === 'boss')
          : undefined;
      if (aliveBoss) {
        world.targetMonsterId = aliveBoss.id;
        callbacks.showNotice(
          `Chưa thể xuống tầng! Hãy hạ gục ${aliveBoss.name} đang trấn giữ cổng!`
        );
      } else {
        enterDungeonFloor(world, hero, world.floor.floorNumber + 1, true, callbacks);
      }
    }
  } else if (world.pendingStairs === 'up') {
    if (Math.hypot(world.floor.spawnX - hero.x, world.floor.spawnY - hero.y) <= 1.65) {
      world.pendingStairs = null;
      enterDungeonFloor(world, hero, Math.max(0, world.floor.floorNumber - 1), false, callbacks);
    }
  }

  // Minion AI (Xương Triệu Hồi): HP-based survival + aggressive hunting around hero + A* pathing + wall-sliding
  for (let i = world.minions.length - 1; i >= 0; i--) {
    const min = world.minions[i];
    min.animTime += dt;
    if (min.attackTimer > 0) min.attackTimer -= dt;
    if (min.attackAnim > 0) min.attackAnim = Math.max(0, min.attackAnim - dt);
    if (min.hurtFlash > 0) min.hurtFlash = Math.max(0, min.hurtFlash - dt);
    if ((min.repathTimer ?? 0) > 0) min.repathTimer = Math.max(0, (min.repathTimer ?? 0) - dt);
    if (min.hp <= 0) {
      spawnParticles(world, min.x, min.y, '#e2e8f0', 14);
      world.minions.splice(i, 1);
      continue;
    }

    // 1. Safety: if minion ever ended up on a non-walkable tile, snap out cleanly
    if (!isTileWalkable(world.floor, min.x, min.y)) {
      const safe = findWalkableSpotNear(world.floor, hero.x, hero.y, 0.5, 1.5);
      min.x = safe.x;
      min.y = safe.y;
      min.path = [];
      min.stuckTimer = 0;
    }

    // 2. Hero Leash / Catch-up Teleport when hero moves away (tight radius)
    const heroDx = hero.x - min.x;
    const heroDy = hero.y - min.y;
    const distHero = Math.hypot(heroDx, heroDy);
    if (distHero > 7.5) {
      const spot = findWalkableSpotNear(world.floor, hero.x, hero.y, 0.5, 1.35);
      min.x = spot.x;
      min.y = spot.y;
      min.path = [];
      min.stuckTimer = 0;
      min.lastX = spot.x;
      min.lastY = spot.y;
      spawnParticles(world, spot.x, spot.y, '#cbd5e1', 6);
      min.state = resolvePetActionState(min, false, false);
      continue;
    }

    // 3. Proactive target acquisition (tight radius around hero)
    let nearest: MonsterEntity | null = null;
    let bestScore = Infinity;
    let bestDist = 0;
    for (const m of world.monsters) {
      if (m.dead) continue;
      const d = Math.hypot(m.x - min.x, m.y - min.y);
      const mHeroDist = Math.hypot(m.x - hero.x, m.y - hero.y);
      if (mHeroDist > 5.8 || d > 5.2) continue;

      const los = hasClearLineOfSight(world.floor, min.x, min.y, m.x, m.y, 0.16);
      // Allow pathing around pillars/corners for nearby targets around hero
      if (!los && d > 4.2) continue;
      const score = d + mHeroDist * 0.35 + (los ? 0 : 2.2);
      if (score < bestScore) {
        bestScore = score;
        bestDist = d;
        nearest = m;
      }
    }

    let goalX = hero.x;
    let goalY = hero.y;
    let moveSpeed = 4.9;
    let shouldMove = false;
    let hasTarget = false;
    let inMeleeRange = false;

    if (nearest) {
      hasTarget = true;
      nearest.alerted = true;
      const dx = nearest.x - min.x;
      const dy = nearest.y - min.y;
      min.dir = vectorToDir8(dx, dy);
      const isBossPet = min.kind === 'boss_pet';
      const atkRange = isBossPet
        ? min.archetype === 'boss_diablo'
          ? 4.8
          : 2.1
        : 1.45;
      if (bestDist <= atkRange) {
        inMeleeRange = true;
        min.path = [];
        min.stuckTimer = 0;
        if (min.attackTimer <= 0) {
          min.attackTimer = isBossPet ? 0.95 : D2_MINION_COOLDOWN_SECONDS;
          min.attackAnim = D2_MINION_ATK_SECONDS;
          if (isBossPet && min.archetype === 'boss_diablo' && bestDist > 2.2) {
            const ang = Math.atan2(dy, dx);
            world.projectiles.push({
              id: nextUid('bp'),
              fromPlayer: true,
              x: min.x,
              y: min.y,
              vx: Math.cos(ang) * 10.5,
              vy: Math.sin(ang) * 10.5,
              radius: 0.55,
              minDmg: Math.round(min.dmg * 0.9),
              maxDmg: Math.round(min.dmg * 1.15),
              element: min.element ?? 'fire',
              life: 1.2,
              maxLife: 1.2,
              pierce: true,
              hitIds: [],
              visual: 'fireball',
              angle: ang,
            });
          } else {
            damageMonster(
              world,
              hero,
              nearest,
              min.dmg,
              min.element ?? 'physical',
              false,
              callbacks
            );
          }
        }
      } else {
        goalX = nearest.x;
        goalY = nearest.y;
        moveSpeed = isBossPet ? 5.1 : 5.35;
        shouldMove = true;
      }
    } else {
      // Continuously patrol/orbit around the hero even when the hero stands still
      const count = Math.max(1, world.minions.length);
      const orbitDir = i % 2 === 0 ? 1 : -1;
      const orbitAngle = min.animTime * 0.92 * orbitDir + (i * Math.PI * 2) / count;
      const orbitR = 1.15 + 0.28 * Math.sin(min.animTime * 0.78 + i * 1.7);
      let px = hero.x + Math.cos(orbitAngle) * orbitR;
      let py = hero.y + Math.sin(orbitAngle) * orbitR;
      if (!isTileWalkable(world.floor, px, py)) {
        const safe = findWalkableSpotNear(world.floor, hero.x, hero.y, 0.6, 1.6);
        px = safe.x;
        py = safe.y;
      }
      goalX = px;
      goalY = py;
      moveSpeed = distHero > 4.5 ? 5.6 : distHero > 2.6 ? 4.4 : 2.95;
      shouldMove = Math.hypot(goalX - min.x, goalY - min.y) > 0.16;
      if (shouldMove) {
        min.dir = vectorToDir8(goalX - min.x, goalY - min.y);
      }
    }

    if (shouldMove) {
      const step = moveSpeed * dt;
      let moveTargetX = goalX;
      let moveTargetY = goalY;

      // Clear line of sight -> direct steering without corner snag
      if (hasClearLineOfSight(world.floor, min.x, min.y, goalX, goalY, 0.22)) {
        min.path = [];
      } else {
        // Recompute A* path cleanly when blocked by a wall, pillar, or corner
        const needsPath = !min.path || min.path.length === 0 || (min.repathTimer ?? 0) <= 0;
        if (needsPath) {
          min.path = findPathAStar(world.floor, min.x, min.y, goalX, goalY);
          min.repathTimer = 0.28 + (i % 3) * 0.06;
        }
        if (min.path && min.path.length > 0) {
          // Consume close waypoints
          while (
            min.path.length > 1 &&
            Math.hypot(min.path[0].x - min.x, min.path[0].y - min.y) <= Math.max(0.28, step * 1.1)
          ) {
            min.path.shift();
          }
          moveTargetX = min.path[0].x;
          moveTargetY = min.path[0].y;
        }
      }

      const mdx = moveTargetX - min.x;
      const mdy = moveTargetY - min.y;
      const mDist = Math.hypot(mdx, mdy);

      if (mDist > 0.01) {
        min.dir = vectorToDir8(mdx, mdy);
        const ux = mdx / mDist;
        const uy = mdy / mDist;
        const moveStep = Math.min(step, mDist);
        const nx = min.x + ux * moveStep;
        const ny = min.y + uy * moveStep;

        if (isTileWalkable(world.floor, nx, ny)) {
          min.x = nx;
          min.y = ny;
        } else if (isTileWalkable(world.floor, nx, min.y) && Math.abs(ux) > 0.15) {
          min.x = nx;
        } else if (isTileWalkable(world.floor, min.x, ny) && Math.abs(uy) > 0.15) {
          min.y = ny;
        } else {
          // Slight angular slide (±38°) to clear tile corners smoothly
          const baseAng = Math.atan2(uy, ux);
          let slid = false;
          for (const offset of [0.66, -0.66, 1.15, -1.15]) {
            const sx = min.x + Math.cos(baseAng + offset) * moveStep;
            const sy = min.y + Math.sin(baseAng + offset) * moveStep;
            if (isTileWalkable(world.floor, sx, sy)) {
              min.x = sx;
              min.y = sy;
              slid = true;
              break;
            }
          }
          if (!slid) {
            min.path = findPathAStar(world.floor, min.x, min.y, goalX, goalY);
            min.repathTimer = 0.25;
          }
        }
      }

      // Stuck detector: if intending to move but progress stalls, repath then warp near hero
      const prevX = min.lastX ?? min.x;
      const prevY = min.lastY ?? min.y;
      const progressed = Math.hypot(min.x - prevX, min.y - prevY);
      if (progressed < step * 0.18) {
        min.stuckTimer = (min.stuckTimer ?? 0) + dt;
        if (min.stuckTimer > 0.32 && (min.repathTimer ?? 0) <= 0.1) {
          min.path = findPathAStar(world.floor, min.x, min.y, goalX, goalY);
          min.repathTimer = 0.22;
        }
        if (min.stuckTimer > 0.9) {
          const spot = findWalkableSpotNear(world.floor, hero.x, hero.y, 0.55, 1.45);
          min.x = spot.x;
          min.y = spot.y;
          min.path = [];
          min.stuckTimer = 0;
          spawnParticles(world, spot.x, spot.y, '#cbd5e1', 5);
        }
      } else {
        min.stuckTimer = 0;
      }
      min.lastX = min.x;
      min.lastY = min.y;
    }

    // Gentle walkable squad separation so multiple skeletons don't stack on 1 pixel
    for (let j = i - 1; j >= 0; j--) {
      const other = world.minions[j];
      const sdx = min.x - other.x;
      const sdy = min.y - other.y;
      const sDist = Math.hypot(sdx, sdy);
      if (sDist > 0.001 && sDist < 0.55) {
        const push = (0.55 - sDist) * 0.35;
        const px = min.x + (sdx / sDist) * push;
        const py = min.y + (sdy / sDist) * push;
        if (isTileWalkable(world.floor, px, py)) {
          min.x = px;
          min.y = py;
        }
      }
    }

    min.moving = shouldMove;
    min.state = resolvePetActionState(min, hasTarget, inMeleeRange);
  }

  // Partner AI (Paladin / Sorceress / Necromancer hired from Trùm Buôn Lậu)
  tickPartners(world, hero, dt, callbacks, damageMonster);

  // Keep dead corpses for 5s (boss corpses stay until summoned via Khống Chế); respawn non-boss monsters 120s after death
  for (const m of world.monsters) {
    if (!m.dead) continue;
    if (m.rank === 'boss') {
      m.corpseTimer = Math.max(1, m.corpseTimer - dt);
      continue;
    }
    if (m.corpseTimer > 0) {
      m.corpseTimer = Math.max(0, m.corpseTimer - dt);
    }
    if (typeof m.respawnTimer === 'number' && m.respawnTimer > 0) {
      m.respawnTimer = Math.max(0, m.respawnTimer - dt);
      if (m.respawnTimer <= 0) {
        const spot = isTileWalkable(world.floor, m.homeX, m.homeY)
          ? { x: m.homeX, y: m.homeY }
          : findWalkableSpotNear(world.floor, m.homeX, m.homeY, 0, 2.0);
        m.x = spot.x;
        m.y = spot.y;
        m.hp = m.maxHp;
        m.dead = false;
        m.alerted = false;
        m.corpseTimer = 0;
        m.corpseExploded = false;
        m.respawnTimer = undefined;
        m.hurtFlash = 0;
        m.attackAnim = 0;
        m.attackTimer = 0;
        m.chilledTimer = 0;
        m.poisonTimer = 0;
        m.cursedTimer = 0;
        const tx = Math.floor(m.x);
        const ty = Math.floor(m.y);
        if (world.floor.visible[ty]?.[tx]) {
          spawnParticles(world, m.x, m.y, '#94a3b8', 10);
        }
      }
    }
  }

  // Monster AI
  for (const m of world.monsters) {
    if (m.dead) continue;
    m.animTime += dt;
    if (m.hurtFlash > 0) m.hurtFlash = Math.max(0, m.hurtFlash - dt);
    if (m.attackAnim > 0) m.attackAnim = Math.max(0, m.attackAnim - dt);
    if (m.chilledTimer > 0) m.chilledTimer = Math.max(0, m.chilledTimer - dt);
    if (m.cursedTimer > 0) m.cursedTimer = Math.max(0, m.cursedTimer - dt);
    if (m.poisonTimer > 0) {
      m.poisonTimer = Math.max(0, m.poisonTimer - dt);
      m.hp -= 5 * dt;
      if (m.hp <= 0) {
        damageMonster(world, hero, m, 5, 'wood', false, callbacks);
        continue;
      }
    }
    if (m.attackTimer > 0) m.attackTimer -= dt;

    const distHero = Math.hypot(hero.x - m.x, hero.y - m.y);
    if (distHero < 8.5) m.alerted = true;
    if (!m.alerted) continue;

    let targetX = hero.x;
    let targetY = hero.y;
    let targetMinion: MinionEntity | null = null;
    let targetPartnerIndex = -1;
    let targetDist = distHero;

    for (const min of world.minions) {
      const md = Math.hypot(min.x - m.x, min.y - m.y);
      if (md < targetDist * 1.1) {
        targetDist = md;
        targetX = min.x;
        targetY = min.y;
        targetMinion = min;
        targetPartnerIndex = -1;
      }
    }

    if (hero.partners) {
      for (let pi = 0; pi < hero.partners.length; pi++) {
        const pt = hero.partners[pi];
        if (pt.dead) continue;
        const pd = Math.hypot(pt.x - m.x, pt.y - m.y);
        if (pd < targetDist * 1.08) {
          targetDist = pd;
          targetX = pt.x;
          targetY = pt.y;
          targetMinion = null;
          targetPartnerIndex = pi;
        }
      }
    }

    const dx = targetX - m.x;
    const dy = targetY - m.y;
    m.dir = vectorToDir8(dx, dy);

    const slowMult = m.chilledTimer > 0 ? 0.55 : 1;

    if (targetDist <= m.attackRange) {
      if (m.attackTimer <= 0) {
        m.attackTimer = m.attackCooldown / slowMult;
        m.attackAnim = D2_MINION_ATK_SECONDS;
        const rawDmg = m.minDmg + Math.random() * (m.maxDmg - m.minDmg);

        if (m.attackRange > 2.8) {
          const ang = Math.atan2(dy, dx);
          world.projectiles.push({
            id: nextUid('ep'),
            fromPlayer: false,
            x: m.x,
            y: m.y,
            vx: Math.cos(ang) * 8.2,
            vy: Math.sin(ang) * 8.2,
            radius: 0.4,
            minDmg: m.minDmg,
            maxDmg: m.maxDmg,
            element: m.element,
            life: 1.6,
            maxLife: 1.6,
            pierce: false,
            hitIds: [],
            visual: m.archetype === 'archer' ? 'arrow' : 'demonbolt',
            angle: ang,
          });
        } else if (targetMinion) {
          const dmg = Math.max(1, Math.round(rawDmg));
          targetMinion.hp -= dmg;
          targetMinion.hurtFlash = D2_FHR_SECONDS;
          addFloatingText(world, targetMinion.x, targetMinion.y, `-${dmg}`, '#fca5a5');
        } else if (targetPartnerIndex >= 0 && hero.partners?.[targetPartnerIndex]) {
          applyPartnerDamage(world, hero.partners[targetPartnerIndex], rawDmg, callbacks);
        } else {
          const blocked = Math.random() * 100 < derived.blockChance;
          if (blocked) {
            addFloatingText(world, hero.x, hero.y, 'Đỡ đòn!', '#cbd5e1');
          } else {
            const defMit = 100 / (100 + derived.defense * 0.8);
            const dmg = Math.max(1, Math.round(rawDmg * defMit));
            hero.hp -= dmg;
            hero.hurtFlash = D2_FHR_SECONDS;
            addFloatingText(world, hero.x, hero.y, `-${dmg}`, '#ef4444');
            if (hero.hp <= 0) {
              hero.hp = 0;
              callbacks.onHeroDeath?.();
            }
          }
        }
      }
    } else if (targetDist < 12) {
      const spd = m.speed * slowMult * dt;
      const nx = m.x + (dx / targetDist) * spd;
      const ny = m.y + (dy / targetDist) * spd;
      if (isTileWalkable(world.floor, nx, ny)) {
        m.x = nx;
        m.y = ny;
      } else if (isTileWalkable(world.floor, nx, m.y)) {
        m.x = nx;
      } else if (isTileWalkable(world.floor, m.x, ny)) {
        m.y = ny;
      }
    }
  }

  // Update Projectiles
  for (let i = world.projectiles.length - 1; i >= 0; i--) {
    const p = world.projectiles[i];
    p.life -= dt;
    if (p.life <= 0) {
      world.projectiles.splice(i, 1);
      continue;
    }

    if (p.visual === 'hammer' && p.orbitCenter) {
      p.orbitRadius = (p.orbitRadius ?? 0.5) + dt * 1.45;
      p.orbitAngle = (p.orbitAngle ?? 0) + dt * 6.4;
      p.x = hero.x + Math.cos(p.orbitAngle) * p.orbitRadius;
      p.y = hero.y + Math.sin(p.orbitAngle) * p.orbitRadius;
    } else {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (!isTileWalkable(world.floor, p.x, p.y)) {
        spawnParticles(world, p.x, p.y, '#fb923c', 6);
        world.projectiles.splice(i, 1);
        continue;
      }
    }

    if (p.fromPlayer) {
      let consumed = false;
      for (const m of world.monsters) {
        if (m.dead || p.hitIds.includes(m.id)) continue;
        if (Math.hypot(m.x - p.x, m.y - p.y) <= p.radius + 0.45) {
          p.hitIds.push(m.id);
          const isCrit = Math.random() * 100 < derived.critChance;
          const dmg = (p.minDmg + Math.random() * (p.maxDmg - p.minDmg)) * (isCrit ? 1.65 : 1);
          damageMonster(world, hero, m, dmg, p.element, isCrit, callbacks);
          spawnParticles(world, p.x, p.y, ELEMENT_MAP[p.element]?.color ?? '#fb923c', 8);

          if (p.visual === 'fireball') {
            for (const splashM of world.monsters) {
              if (
                !splashM.dead &&
                splashM.id !== m.id &&
                Math.hypot(splashM.x - p.x, splashM.y - p.y) <= 2.3
              ) {
                damageMonster(world, hero, splashM, dmg * 0.75, 'fire', false, callbacks);
              }
            }
          }

          if (!p.pierce) {
            consumed = true;
            break;
          }
        }
      }
      if (consumed) {
        world.projectiles.splice(i, 1);
      }
    } else {
      let hitMinion = false;
      for (const min of world.minions) {
        if (min.hp <= 0) continue;
        if (Math.hypot(min.x - p.x, min.y - p.y) <= p.radius + 0.35) {
          const raw = p.minDmg + Math.random() * (p.maxDmg - p.minDmg);
          const dmg = Math.max(1, Math.round(raw));
          min.hp -= dmg;
          min.hurtFlash = D2_FHR_SECONDS;
          addFloatingText(world, min.x, min.y, `-${dmg}`, '#fca5a5');
          spawnParticles(world, min.x, min.y, '#e2e8f0', 5);
          world.projectiles.splice(i, 1);
          hitMinion = true;
          break;
        }
      }
      if (hitMinion) continue;

      if (hero.partners) {
        let hitPartner = false;
        for (const pt of hero.partners) {
          if (pt.dead) continue;
          if (Math.hypot(pt.x - p.x, pt.y - p.y) <= p.radius + 0.38) {
            const raw = p.minDmg + Math.random() * (p.maxDmg - p.minDmg);
            applyPartnerDamage(world, pt, raw, callbacks);
            world.projectiles.splice(i, 1);
            hitPartner = true;
            break;
          }
        }
        if (hitPartner) continue;
      }

      if (Math.hypot(hero.x - p.x, hero.y - p.y) <= p.radius + 0.35) {
        const raw = p.minDmg + Math.random() * (p.maxDmg - p.minDmg);
        const resPct =
          p.element === 'metal'
            ? derived.metalRes
            : p.element === 'wood'
              ? derived.woodRes
              : p.element === 'water'
                ? derived.waterRes
                : p.element === 'fire'
                  ? derived.fireRes
                  : p.element === 'earth'
                    ? derived.earthRes
                    : 0;
        const dmg = Math.max(1, Math.round(raw * (1 - resPct / 100)));
        hero.hp -= dmg;
        hero.hurtFlash = D2_FHR_SECONDS;
        addFloatingText(world, hero.x, hero.y, `-${dmg}`, '#ef4444');
        world.projectiles.splice(i, 1);
        if (hero.hp <= 0) {
          hero.hp = 0;
          callbacks.onHeroDeath?.();
        }
      }
    }
  }

  // Particles & Floating combat numbers physics
  for (let i = world.particles.length - 1; i >= 0; i--) {
    const pt = world.particles[i];
    pt.life -= dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.z += pt.vz * dt;
    pt.vz -= 48 * dt;
    if (pt.z < 0) pt.z = 0;
    if (pt.life <= 0) world.particles.splice(i, 1);
  }
  for (let i = world.floatingTexts.length - 1; i >= 0; i--) {
    const ft = world.floatingTexts[i];
    ft.life -= dt;
    ft.z += 22 * dt;
    if (ft.life <= 0) world.floatingTexts.splice(i, 1);
  }

  // Lock final resolved action state for Sprite & Animation layer
  hero.actionState = resolveHeroActionState(hero);

  return derived;
}
