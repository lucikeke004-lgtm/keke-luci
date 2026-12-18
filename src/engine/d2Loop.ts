import {
  D2_FIXED_DT,
  D2_MAX_FRAME_DELTA,
  D2_MAX_TICKS_PER_FRAME,
  D2_UI_SYNC_INTERVAL,
} from '../logic/d2Clock';
import { stepWorldSimulation } from '../logic/simulationTick';
import { LogicCallbacks, SimWorld } from '../logic/types';
import {
  ActivePanel,
  DerivedStats,
  FloatingText,
  HeroState,
  MinionEntity,
  MonsterEntity,
  Particle,
  Projectile,
} from '../types/game';
import { LootHitbox, renderIsometricWorld } from './renderer';
import { computeDerivedStats } from './stats';

interface PoseSnapshot {
  valid: boolean;
  floorNumber: number;
  heroX: number;
  heroY: number;
  heroAnimTime: number;
  monsters: Map<string, { x: number; y: number; animTime: number }>;
  minions: Map<string, { x: number; y: number; animTime: number }>;
  partners: Map<string, { x: number; y: number; animTime: number }>;
  projectiles: Map<string, { x: number; y: number }>;
  particles: WeakMap<Particle, { x: number; y: number; z: number }>;
  floatingTexts: Map<string, { z: number }>;
}

function createPoseSnapshot(): PoseSnapshot {
  return {
    valid: false,
    floorNumber: -1,
    heroX: 0,
    heroY: 0,
    heroAnimTime: 0,
    monsters: new Map(),
    minions: new Map(),
    partners: new Map(),
    projectiles: new Map(),
    particles: new WeakMap(),
    floatingTexts: new Map(),
  };
}

function capturePoseSnapshot(snap: PoseSnapshot, world: SimWorld, hero: HeroState): void {
  snap.valid = true;
  snap.floorNumber = world.floor.floorNumber;
  snap.heroX = hero.x;
  snap.heroY = hero.y;
  snap.heroAnimTime = hero.animTime;

  snap.monsters.clear();
  for (const m of world.monsters) {
    snap.monsters.set(m.id, { x: m.x, y: m.y, animTime: m.animTime });
  }

  snap.minions.clear();
  for (const min of world.minions) {
    snap.minions.set(min.id, { x: min.x, y: min.y, animTime: min.animTime });
  }

  snap.partners.clear();
  if (hero.partners) {
    for (const pt of hero.partners) {
      snap.partners.set(pt.id, { x: pt.x, y: pt.y, animTime: pt.animTime });
    }
  }

  snap.projectiles.clear();
  for (const p of world.projectiles) {
    snap.projectiles.set(p.id, { x: p.x, y: p.y });
  }

  for (const pt of world.particles) {
    snap.particles.set(pt, { x: pt.x, y: pt.y, z: pt.z });
  }

  snap.floatingTexts.clear();
  for (const ft of world.floatingTexts) {
    snap.floatingTexts.set(ft.id, { z: ft.z });
  }
}

function lerp(a: number, b: number, alpha: number): number {
  return a + (b - a) * alpha;
}

function buildInterpolatedScene(
  snap: PoseSnapshot,
  world: SimWorld,
  hero: HeroState,
  alpha: number
): {
  renderHero: HeroState;
  renderMonsters: MonsterEntity[];
  renderMinions: MinionEntity[];
  renderProjectiles: Projectile[];
  renderParticles: Particle[];
  renderFloatingTexts: FloatingText[];
} {
  if (!snap.valid || snap.floorNumber !== world.floor.floorNumber) {
    return {
      renderHero: hero,
      renderMonsters: world.monsters,
      renderMinions: world.minions,
      renderProjectiles: world.projectiles,
      renderParticles: world.particles,
      renderFloatingTexts: world.floatingTexts,
    };
  }

  // Snap instead of interpolating if hero teleported or warped
  const heroJump = Math.hypot(hero.x - snap.heroX, hero.y - snap.heroY);
  const interpolatedPartners = hero.partners?.map((pt) => {
    const prev = snap.partners.get(pt.id);
    if (!prev || Math.hypot(pt.x - prev.x, pt.y - prev.y) > 3.0) return pt;
    return {
      ...pt,
      x: lerp(prev.x, pt.x, alpha),
      y: lerp(prev.y, pt.y, alpha),
      animTime: lerp(prev.animTime, pt.animTime, alpha),
    };
  });

  const renderHero: HeroState =
    heroJump > 3.5
      ? { ...hero, partners: interpolatedPartners }
      : {
          ...hero,
          x: lerp(snap.heroX, hero.x, alpha),
          y: lerp(snap.heroY, hero.y, alpha),
          animTime: lerp(snap.heroAnimTime, hero.animTime, alpha),
          partners: interpolatedPartners,
        };

  const renderMonsters: MonsterEntity[] = world.monsters.map((m) => {
    const prev = snap.monsters.get(m.id);
    if (!prev || Math.hypot(m.x - prev.x, m.y - prev.y) > 3.0) return m;
    return {
      ...m,
      x: lerp(prev.x, m.x, alpha),
      y: lerp(prev.y, m.y, alpha),
      animTime: lerp(prev.animTime, m.animTime, alpha),
    };
  });

  const renderMinions: MinionEntity[] = world.minions.map((min) => {
    const prev = snap.minions.get(min.id);
    if (!prev || Math.hypot(min.x - prev.x, min.y - prev.y) > 3.0) return min;
    return {
      ...min,
      x: lerp(prev.x, min.x, alpha),
      y: lerp(prev.y, min.y, alpha),
      animTime: lerp(prev.animTime, min.animTime, alpha),
    };
  });

  const renderProjectiles: Projectile[] = world.projectiles.map((p) => {
    const prev = snap.projectiles.get(p.id);
    if (!prev || Math.hypot(p.x - prev.x, p.y - prev.y) > 3.0) return p;
    return {
      ...p,
      x: lerp(prev.x, p.x, alpha),
      y: lerp(prev.y, p.y, alpha),
    };
  });

  const renderParticles: Particle[] = world.particles.map((pt) => {
    const prev = snap.particles.get(pt);
    if (!prev) return pt;
    return {
      ...pt,
      x: lerp(prev.x, pt.x, alpha),
      y: lerp(prev.y, pt.y, alpha),
      z: lerp(prev.z, pt.z, alpha),
    };
  });

  const renderFloatingTexts: FloatingText[] = world.floatingTexts.map((ft) => {
    const prev = snap.floatingTexts.get(ft.id);
    if (!prev) return ft;
    return {
      ...ft,
      z: lerp(prev.z, ft.z, alpha),
    };
  });

  return {
    renderHero,
    renderMonsters,
    renderMinions,
    renderProjectiles,
    renderParticles,
    renderFloatingTexts,
  };
}

export interface Diablo2CanvasLoopConfig {
  canvas: HTMLCanvasElement;
  getWorld: () => SimWorld | null;
  getHero: () => HeroState;
  getActivePanel: () => ActivePanel;
  getAutoAttackEnabled: () => boolean;
  getShowAutomap: () => boolean;
  getJoystickVec: () => { x: number; y: number };
  callbacks: LogicCallbacks;
  onFrameDelta?: (dt: number) => void;
  onLootHitboxes: (hitboxes: LootHitbox[]) => void;
  onUiSync: (hoveredMonster: MonsterEntity | null) => void;
}

/**
 * Bộ điều phối Canvas Animation Loop chuẩn Diablo II:
 * - Chạy logic game & frame combat ở xung nhịp cố định 25 FPS (40ms/tick)
 * - Nội suy vị trí & pha animation (alpha) để vẽ Canvas mượt 60-144Hz
 * - Tự động giữ nhịp khi chuyển tab trình duyệt (visibilitychange)
 */
export function startDiablo2CanvasLoop(config: Diablo2CanvasLoopConfig): () => void {
  const {
    canvas,
    getWorld,
    getHero,
    getActivePanel,
    getAutoAttackEnabled,
    getShowAutomap,
    getJoystickVec,
    callbacks,
    onFrameDelta,
    onLootHitboxes,
    onUiSync,
  } = config;

  let rafId = 0;
  let disposed = false;
  let lastNow = performance.now();
  let accumulator = 0;
  let uiSyncAccum = 0;
  let d2TickCount = 0;
  let lastDerived: DerivedStats | null = null;
  const snapshot = createPoseSnapshot();

  const onVisibilityChange = () => {
    if (!document.hidden) {
      lastNow = performance.now();
      accumulator = 0;
    }
  };
  document.addEventListener('visibilitychange', onVisibilityChange);

  const frame = (now: number) => {
    if (disposed) return;

    const rawDt = (now - lastNow) / 1000;
    lastNow = now;
    const frameDt = Math.max(0, Math.min(D2_MAX_FRAME_DELTA, rawDt));

    onFrameDelta?.(frameDt);

    const world = getWorld();
    const hero = getHero();

    if (world) {
      const dpr = window.devicePixelRatio || 1;
      const rectW = Math.max(1, canvas.clientWidth || window.innerWidth);
      const rectH = Math.max(1, canvas.clientHeight || window.innerHeight);
      const targetW = Math.floor(rectW * dpr);
      const targetH = Math.floor(rectH * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const activePanel = getActivePanel();
      const autoAttackEnabled = getAutoAttackEnabled();
      const joystickVec = getJoystickVec();

      // Fixed 25Hz Diablo II simulation ticks
      accumulator += frameDt;
      let steps = 0;
      while (accumulator >= D2_FIXED_DT && steps < D2_MAX_TICKS_PER_FRAME) {
        capturePoseSnapshot(snapshot, world, hero);
        lastDerived = stepWorldSimulation({
          world,
          hero,
          dt: D2_FIXED_DT,
          viewportW: rectW,
          viewportH: rectH,
          activePanel,
          autoAttackEnabled,
          joystickVec,
          callbacks,
        });
        accumulator -= D2_FIXED_DT;
        d2TickCount += 1;
        steps += 1;
      }
      if (steps === D2_MAX_TICKS_PER_FRAME && accumulator > D2_FIXED_DT) {
        accumulator = D2_FIXED_DT * 0.5;
      }

      const derived = lastDerived ?? computeDerivedStats(hero);
      const alpha = Math.max(0, Math.min(1, accumulator / D2_FIXED_DT));
      const d2Time = (d2TickCount + alpha) * D2_FIXED_DT;

      const scene = buildInterpolatedScene(snapshot, world, hero, alpha);

      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.save();
        ctx.scale(dpr, dpr);
        const hitboxes = renderIsometricWorld({
          ctx,
          width: rectW,
          height: rectH,
          time: d2Time,
          floor: world.floor,
          hero: scene.renderHero,
          derived,
          monsters: scene.renderMonsters,
          minions: scene.renderMinions,
          loot: world.loot,
          projectiles: scene.renderProjectiles,
          particles: scene.renderParticles,
          floatingTexts: scene.renderFloatingTexts,
          townPortal: world.townPortal,
          hoveredMonsterId: world.hoveredMonsterId,
          hoveredPropId: world.hoveredPropId,
          showAllLootLabels: world.altDown,
          showAutomap: getShowAutomap(),
          clickMarker: world.clickMarker,
        });
        ctx.restore();
        onLootHitboxes(hitboxes);
      }

      uiSyncAccum += frameDt;
      if (uiSyncAccum >= D2_UI_SYNC_INTERVAL) {
        uiSyncAccum = 0;
        const hm = world.hoveredMonsterId
          ? world.monsters.find((m) => m.id === world.hoveredMonsterId) ?? null
          : null;
        onUiSync(hm);
      }
    }

    rafId = requestAnimationFrame(frame);
  };

  rafId = requestAnimationFrame(frame);

  return () => {
    disposed = true;
    cancelAnimationFrame(rafId);
    document.removeEventListener('visibilitychange', onVisibilityChange);
  };
}
