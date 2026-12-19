import { getRarityColor } from '../data/items';
import { D2_CLICK_MARKER_SECONDS } from '../logic/d2Clock';
import {
  drawMinion25D,
  drawMonster25D,
  drawProjectileSprite,
} from '../sprites/entitySprites';
import { drawHero25D, drawPartner25D } from '../sprites/heroSprite';
import {
  drawDiabloAutomap,
  drawFloorTileSprite,
  drawGroundLootSprite,
  drawIsoBox,
  drawTownPortalSprite,
  drawWorldPropSprite,
  getBiomeColors,
} from '../sprites/worldSprites';
import {
  DerivedStats,
  DungeonFloor,
  FloatingText,
  GroundLoot,
  HeroState,
  MinionEntity,
  MonsterEntity,
  Particle,
  Projectile,
  TownPortalState,
} from '../types/game';
import {
  LootHitbox,
  TILE_H,
  TILE_W,
  WALL_H,
  getResponsiveIsoZoom,
  screenToWorld,
  vectorToDir8,
  worldToScreen,
} from './isoMath';

export { TILE_W, TILE_H, WALL_H, getResponsiveIsoZoom, worldToScreen, screenToWorld, vectorToDir8 };
export type { LootHitbox };

interface DrawableItem {
  depth: number;
  draw: () => void;
}

export interface RenderFrameInput {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  time: number;
  floor: DungeonFloor;
  hero: HeroState;
  derived: DerivedStats;
  monsters: MonsterEntity[];
  minions: MinionEntity[];
  loot: GroundLoot[];
  projectiles: Projectile[];
  particles: Particle[];
  floatingTexts: FloatingText[];
  townPortal: TownPortalState | null;
  hoveredMonsterId: string | null;
  hoveredPropId: string | null;
  showAllLootLabels: boolean;
  showAutomap: boolean;
  clickMarker: { x: number; y: number; timer: number } | null;
}

export function renderIsometricWorld(input: RenderFrameInput): LootHitbox[] {
  const {
    ctx,
    width,
    height,
    time,
    floor,
    hero,
    derived,
    monsters,
    minions,
    loot,
    projectiles,
    particles,
    floatingTexts,
    townPortal,
    hoveredMonsterId,
    hoveredPropId,
    showAllLootLabels,
    showAutomap,
    clickMarker,
  } = input;

  // Background abyss
  ctx.fillStyle = '#070609';
  ctx.fillRect(0, 0, width, height);

  const camX = hero.x;
  const camY = hero.y;
  const zoom = getResponsiveIsoZoom(width, height);
  const colors = getBiomeColors(floor.theme);

  // Determine visible tile bounds in camera frustum (expanded when zoomed out on mobile)
  const pad = Math.ceil(16 / zoom);
  const minX = Math.max(0, Math.floor(camX - pad));
  const maxX = Math.min(floor.width - 1, Math.ceil(camX + pad));
  const minY = Math.max(0, Math.floor(camY - pad));
  const maxY = Math.min(floor.height - 1, Math.ceil(camY + pad));

  // World-space zoomed pass (floors, walls, props, sprites, projectiles, particles)
  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.scale(zoom, zoom);
  ctx.translate(-width / 2, -height / 2);

  const floorExitLocked =
    floor.floorNumber > 0 && monsters.some((m) => !m.dead && m.rank === 'boss');

  // Pass 1: Floor tiles (diagonal order x+y)
  for (let sum = minX + minY; sum <= maxX + maxY; sum++) {
    for (let x = minX; x <= maxX; x++) {
      const y = sum - x;
      if (y < minY || y > maxY) continue;
      const tile = floor.tiles[y][x];
      if (tile === 'void' || tile === 'wall') continue;
      if (!floor.explored[y][x]) continue;

      const isVis = floor.visible[y][x];
      const dist = Math.hypot(x + 0.5 - hero.x, y + 0.5 - hero.y);
      let light =
        floor.theme === 'town'
          ? 0.92
          : isVis
            ? Math.max(0.32, 1 - dist / (derived.lightRadius + 2))
            : 0.24;

      for (const p of floor.props) {
        if (p.kind === 'torch' || p.kind === 'campfire') {
          const td = Math.hypot(x + 0.5 - p.x, y + 0.5 - p.y);
          if (td < 4.5 && isVis) {
            light = Math.min(1.05, light + (1 - td / 4.5) * 0.35);
          }
        }
      }

      const { sx, sy } = worldToScreen(x, y, camX, camY, width, height);
      drawFloorTileSprite(ctx, floor, x, y, sx, sy, light, isVis, time, colors, floorExitLocked);
    }
  }

  // Click destination ground ripple
  if (clickMarker && clickMarker.timer > 0) {
    const { sx, sy } = worldToScreen(clickMarker.x, clickMarker.y, camX, camY, width, height);
    const prog = 1 - Math.min(1, clickMarker.timer / D2_CLICK_MARKER_SECONDS);
    ctx.save();
    ctx.strokeStyle = `rgba(244, 207, 110, ${(1 - prog) * 0.85})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(sx, sy + TILE_H * 0.5, 8 + prog * 18, 4 + prog * 9, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Pass 2: Depth-sorted 2.5D sprites (Walls, Pillars, Props, Loot, Monsters, Minions, Hero)
  const drawables: DrawableItem[] = [];

  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const tile = floor.tiles[y][x];
      if ((tile !== 'wall' && tile !== 'pillar') || !floor.explored[y][x]) continue;
      const isVis = floor.visible[y][x];
      const dist = Math.hypot(x + 0.5 - hero.x, y + 0.5 - hero.y);
      const light =
        floor.theme === 'town'
          ? 0.92
          : isVis
            ? Math.max(0.32, 1 - dist / (derived.lightRadius + 2))
            : 0.24;
      const { sx, sy } = worldToScreen(x, y, camX, camY, width, height);
      const h = tile === 'pillar' ? WALL_H * 1.1 : WALL_H;

      const heroBehind =
        hero.x + hero.y < x + y + 0.9 &&
        Math.hypot(hero.x - (x + 0.5), hero.y - (y + 0.5)) < 2.3;

      drawables.push({
        depth: x + y + 0.95,
        draw: () => {
          ctx.save();
          if (heroBehind) ctx.globalAlpha = 0.52;
          if (tile === 'wall') {
            drawIsoBox(ctx, sx, sy, TILE_W, TILE_H, h, colors.wallTop, colors.wallLeft, colors.wallRight, light);
          } else {
            drawIsoBox(
              ctx,
              sx,
              sy + TILE_H * 0.14,
              TILE_W * 0.56,
              TILE_H * 0.56,
              h,
              colors.wallTop,
              colors.wallLeft,
              colors.wallRight,
              light
            );
          }
          ctx.restore();
        },
      });
    }
  }

  for (const prop of floor.props) {
    if (prop.destroyed) continue;
    const tx = Math.floor(prop.x);
    const ty = Math.floor(prop.y);
    if (tx < minX || tx > maxX || ty < minY || ty > maxY) continue;
    if (!floor.explored[ty]?.[tx]) continue;
    const isVis = floor.theme === 'town' || floor.visible[ty]?.[tx];
    const { sx, sy } = worldToScreen(prop.x, prop.y, camX, camY, width, height);
    const hovered = hoveredPropId === prop.id;
    drawables.push({
      depth: prop.x + prop.y,
      draw: () => drawWorldPropSprite(ctx, prop, sx, sy + TILE_H * 0.5, time, isVis, hovered),
    });
  }

  if (townPortal && townPortal.active && townPortal.floorNumber === floor.floorNumber) {
    const { sx, sy } = worldToScreen(townPortal.x, townPortal.y, camX, camY, width, height);
    drawables.push({
      depth: townPortal.x + townPortal.y,
      draw: () => drawTownPortalSprite(ctx, sx, sy + TILE_H * 0.5, time),
    });
  }

  for (const g of loot) {
    const tx = Math.floor(g.x);
    const ty = Math.floor(g.y);
    if (!floor.visible[ty]?.[tx] && floor.theme !== 'town') continue;
    const { sx, sy } = worldToScreen(g.x, g.y, camX, camY, width, height);
    drawables.push({
      depth: g.x + g.y - 0.15,
      draw: () => drawGroundLootSprite(ctx, g, sx, sy + TILE_H * 0.5, time),
    });
  }

  for (const m of monsters) {
    const tx = Math.floor(m.x);
    const ty = Math.floor(m.y);
    const isVis = floor.visible[ty]?.[tx];
    if (!isVis) continue;
    if (m.dead && (m.corpseExploded || m.corpseTimer <= 0)) continue;
    const { sx, sy } = worldToScreen(m.x, m.y, camX, camY, width, height);
    const hovered = hoveredMonsterId === m.id;
    drawables.push({
      depth: m.dead ? m.x + m.y - 0.35 : m.x + m.y,
      draw: () => drawMonster25D(ctx, m, sx, sy + TILE_H * 0.5, time, hovered),
    });
  }

  for (const min of minions) {
    const { sx, sy } = worldToScreen(min.x, min.y, camX, camY, width, height);
    drawables.push({
      depth: min.x + min.y,
      draw: () => drawMinion25D(ctx, min, sx, sy + TILE_H * 0.5),
    });
  }

  if (hero.partners) {
    for (const pt of hero.partners) {
      const { sx, sy } = worldToScreen(pt.x, pt.y, camX, camY, width, height);
      drawables.push({
        depth: pt.dead ? pt.x + pt.y - 0.3 : pt.x + pt.y,
        draw: () => drawPartner25D(ctx, pt, sx, sy + TILE_H * 0.5, time),
      });
    }
  }

  {
    const { sx, sy } = worldToScreen(hero.x, hero.y, camX, camY, width, height);
    drawables.push({
      depth: hero.x + hero.y,
      draw: () => drawHero25D(ctx, hero, sx, sy + TILE_H * 0.5, time),
    });
  }

  drawables.sort((a, b) => a.depth - b.depth);
  for (const d of drawables) d.draw();

  // Pass 3: Projectiles & Spell Particles
  for (const proj of projectiles) {
    const { sx, sy } = worldToScreen(proj.x, proj.y, camX, camY, width, height);
    drawProjectileSprite(ctx, proj, sx, sy + TILE_H * 0.5 - 18, time);
  }

  for (const pt of particles) {
    const { sx, sy } = worldToScreen(pt.x, pt.y, camX, camY, width, height);
    const alpha = Math.max(0, pt.life / pt.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    if (pt.glow) {
      ctx.shadowColor = pt.color;
      ctx.shadowBlur = 8;
    }
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(sx, sy + TILE_H * 0.5 - pt.z, pt.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();

  // Pass 4: Atmospheric flickering D2 light-radius vignette & ambient motes (full screen-space)
  {
    const { sx: hx, sy: hy } = worldToScreen(hero.x, hero.y, camX, camY, width, height, zoom);
    const moteCount = floor.theme === 'chaos' ? 14 : 9;
    ctx.save();
    for (let i = 0; i < moteCount; i++) {
      const seed = i * 1.73 + floor.floorNumber * 3.1;
      const mx = (Math.sin(seed * 12.7 + time * 0.14) * 0.5 + 0.5) * width;
      const my = (Math.cos(seed * 7.3 - time * 0.18) * 0.5 + 0.5) * height;
      const alpha = 0.22 + Math.sin(time * 2.5 + seed) * 0.14;
      ctx.fillStyle =
        floor.theme === 'chaos'
          ? `rgba(251, 146, 60, ${alpha})`
          : floor.theme === 'town'
            ? `rgba(253, 224, 71, ${alpha * 0.85})`
            : `rgba(180, 198, 220, ${alpha * 0.7})`;
      ctx.beginPath();
      ctx.arc(mx, my, floor.theme === 'chaos' ? 2.0 : 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    if (floor.theme !== 'town') {
      const torchFlicker = 1 + Math.sin(time * 9.5) * 0.032 + Math.cos(time * 17.3) * 0.018;
      const rad = derived.lightRadius * 48 * zoom * torchFlicker;
      const vig = ctx.createRadialGradient(
        hx,
        hy + 10 * zoom,
        rad * 0.26,
        hx,
        hy + 10 * zoom,
        Math.max(width * 0.68, rad * 1.48)
      );
      vig.addColorStop(0, 'rgba(255, 190, 110, 0.06)');
      vig.addColorStop(0.55, 'rgba(8, 6, 10, 0.24)');
      vig.addColorStop(1, 'rgba(4, 3, 6, 0.82)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, width, height);
    }
  }

  // Pass 5: Ground Loot Nameplates (screen-space crisp text & hitboxes)
  const lootHitboxes: LootHitbox[] = [];
  const compactScreen = width < 520;
  ctx.save();
  ctx.font = compactScreen
    ? '600 10px "Inter", system-ui, sans-serif'
    : '600 11px "Inter", system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  for (const g of loot) {
    const tx = Math.floor(g.x);
    const ty = Math.floor(g.y);
    if (!floor.visible[ty]?.[tx] && floor.theme !== 'town') continue;

    const showLabel =
      showAllLootLabels ||
      (g.item && g.item.rarity !== 'normal') ||
      Math.hypot(g.x - hero.x, g.y - hero.y) < 3.6;

    if (!showLabel) continue;

    const label = g.gold ? `${g.gold} Vàng` : g.item ? g.item.name : 'Vật phẩm';
    const color = g.gold ? '#fbbf24' : g.item ? getRarityColor(g.item.rarity) : '#e5e7eb';
    const { sx, sy } = worldToScreen(g.x, g.y, camX, camY, width, height, zoom);
    const textW = ctx.measureText(label).width;
    const bw = textW + (compactScreen ? 12 : 14);
    const bh = compactScreen ? 22 : 20;
    const bx = Math.round(sx - bw / 2);
    let by = Math.round(sy + (TILE_H * 0.5 - 32) * zoom);

    for (const prev of lootHitboxes) {
      if (Math.abs(bx - prev.x) < Math.max(bw, prev.w) && Math.abs(by - prev.y) < bh + 2) {
        by = prev.y - bh - 3;
      }
    }

    ctx.fillStyle = 'rgba(10, 9, 12, 0.88)';
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = g.item?.rarity === 'unique' ? '#d9a453' : 'rgba(160, 140, 105, 0.5)';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);

    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.fillText(label, bx + bw / 2, by + bh / 2);

    lootHitboxes.push({ lootId: g.id, x: bx, y: by, w: bw, h: bh });
  }
  ctx.restore();

  // Pass 6: Floating Combat Numbers with Diablo II gothic outline (screen-space legible)
  ctx.save();
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  for (const ft of floatingTexts) {
    const { sx, sy } = worldToScreen(ft.x, ft.y, camX, camY, width, height, zoom);
    const alpha = Math.min(1, ft.life / (ft.maxLife * 0.45));
    const popScale = ft.isCrit ? 1 + Math.max(0, (ft.life / ft.maxLife - 0.72) * 0.9) : 1;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(sx, sy - ft.z * zoom);
    ctx.scale(popScale, popScale);
    ctx.font = ft.isCrit
      ? compactScreen
        ? '800 13px "Inter", system-ui, sans-serif'
        : '800 15px "Inter", system-ui, sans-serif'
      : compactScreen
        ? '700 11px "Inter", system-ui, sans-serif'
        : '700 12px "Inter", system-ui, sans-serif';
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.9)';
    ctx.lineWidth = 3;
    ctx.strokeText(ft.text, 0, 0);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, 0, 0);
    ctx.restore();
  }
  ctx.restore();

  // Pass 7: Automap Wireframe Overlay
  if (showAutomap) {
    drawDiabloAutomap(ctx, width, height, floor, hero, monsters, townPortal);
  }

  return lootHitboxes;
}
