import { getRarityColor } from '../data/items';
import { TILE_H, TILE_W } from '../engine/isoMath';
import {
  BiomeTheme,
  DungeonFloor,
  GroundLoot,
  HeroState,
  MonsterEntity,
  TownPortalState,
  WorldProp,
} from '../types/game';
import { roundRect, shadeHex } from './canvasUtils';

export interface BiomePalette {
  floorA: string;
  floorB: string;
  floorEdge: string;
  wallTop: string;
  wallLeft: string;
  wallRight: string;
  accent: string;
}

export function getBiomeColors(theme: BiomeTheme): BiomePalette {
  switch (theme) {
    case 'town':
      return {
        floorA: '#2d261e',
        floorB: '#352d24',
        floorEdge: '#1c1712',
        wallTop: '#524738',
        wallLeft: '#3a3126',
        wallRight: '#29221a',
        accent: '#596b38',
      };
    case 'catacombs':
      return {
        floorA: '#211718',
        floorB: '#281c1e',
        floorEdge: '#130c0d',
        wallTop: '#452b2d',
        wallLeft: '#301d1f',
        wallRight: '#201315',
        accent: '#7f1d1d',
      };
    case 'chaos':
      return {
        floorA: '#19141c',
        floorB: '#211a24',
        floorEdge: '#0e0b10',
        wallTop: '#3a293d',
        wallLeft: '#271b2a',
        wallRight: '#18101b',
        accent: '#ea580c',
      };
    default: // crypt
      return {
        floorA: '#1d201f',
        floorB: '#242927',
        floorEdge: '#101211',
        wallTop: '#404643',
        wallLeft: '#2c302e',
        wallRight: '#1e211f',
        accent: '#4d6b53',
      };
  }
}

export function drawIsoBox(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  tw: number,
  th: number,
  h: number,
  topHex: string,
  leftHex: string,
  rightHex: string,
  light: number
) {
  const hw = tw / 2;
  const hh = th / 2;

  // Ground ambient occlusion along base
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.beginPath();
  ctx.moveTo(sx - hw - 3, sy + hh + 2);
  ctx.lineTo(sx, sy + th + 4);
  ctx.lineTo(sx + hw + 3, sy + hh + 2);
  ctx.lineTo(sx, sy + hh);
  ctx.closePath();
  ctx.fill();

  // Top stone cap
  ctx.beginPath();
  ctx.moveTo(sx, sy - h);
  ctx.lineTo(sx + hw, sy + hh - h);
  ctx.lineTo(sx, sy + th - h);
  ctx.lineTo(sx - hw, sy + hh - h);
  ctx.closePath();
  ctx.fillStyle = shadeHex(topHex, light);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.52)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Inner beveled cap highlight (gothic carved stone)
  if (light > 0.28) {
    ctx.strokeStyle = `rgba(255, 240, 210, ${0.09 * light})`;
    ctx.beginPath();
    ctx.moveTo(sx - hw + 4, sy + hh - h);
    ctx.lineTo(sx, sy - h + 2);
    ctx.lineTo(sx + hw - 4, sy + hh - h);
    ctx.stroke();
  }

  // Left shaded masonry face
  ctx.beginPath();
  ctx.moveTo(sx - hw, sy + hh - h);
  ctx.lineTo(sx, sy + th - h);
  ctx.lineTo(sx, sy + th);
  ctx.lineTo(sx - hw, sy + hh);
  ctx.closePath();
  ctx.fillStyle = shadeHex(leftHex, light);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.stroke();

  // Right dark masonry face
  ctx.beginPath();
  ctx.moveTo(sx, sy + th - h);
  ctx.lineTo(sx + hw, sy + hh - h);
  ctx.lineTo(sx + hw, sy + hh);
  ctx.lineTo(sx, sy + th);
  ctx.closePath();
  ctx.fillStyle = shadeHex(rightHex, light);
  ctx.fill();
  ctx.stroke();

  // Stone block mortar courses across wall faces
  if (light > 0.26) {
    ctx.strokeStyle = `rgba(0, 0, 0, ${0.34 * Math.min(1, light)})`;
    ctx.lineWidth = 1;
    const rows = 3;
    for (let r = 1; r < rows; r++) {
      const yOff = (h * r) / rows;
      ctx.beginPath();
      ctx.moveTo(sx - hw, sy + hh - h + yOff);
      ctx.lineTo(sx, sy + th - h + yOff);
      ctx.lineTo(sx + hw, sy + hh - h + yOff);
      ctx.stroke();

      const stagger = r % 2 === 0 ? 0.35 : 0.65;
      const topRowY = (h * (r - 1)) / rows;
      ctx.beginPath();
      ctx.moveTo(sx - hw * (1 - stagger), sy + hh * (1 + stagger) - h + topRowY);
      ctx.lineTo(sx - hw * (1 - stagger), sy + hh * (1 + stagger) - h + yOff);
      ctx.moveTo(sx + hw * stagger, sy + th - hh * stagger - h + topRowY);
      ctx.lineTo(sx + hw * stagger, sy + th - hh * stagger - h + yOff);
      ctx.stroke();
    }

    // Top cornice edge trim
    ctx.strokeStyle = `rgba(215, 195, 160, ${0.12 * light})`;
    ctx.beginPath();
    ctx.moveTo(sx - hw, sy + hh - h + 2);
    ctx.lineTo(sx, sy + th - h + 2);
    ctx.lineTo(sx + hw, sy + hh - h + 2);
    ctx.stroke();
  }
}

export function drawFloorTileSprite(
  ctx: CanvasRenderingContext2D,
  floor: DungeonFloor,
  x: number,
  y: number,
  sx: number,
  sy: number,
  light: number,
  isVis: boolean,
  time: number,
  colors: BiomePalette,
  exitLocked = false
) {
  const tile = floor.tiles[y][x];
  const variant = floor.tileVariant[y][x];
  const baseHex = variant % 2 === 0 ? colors.floorA : colors.floorB;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(sx + TILE_W / 2, sy + TILE_H / 2);
  ctx.lineTo(sx, sy + TILE_H);
  ctx.lineTo(sx - TILE_W / 2, sy + TILE_H / 2);
  ctx.closePath();

  if (tile === 'water') {
    const wave = Math.sin(time * 2.8 + x * 0.9 + y * 0.6) * 0.1;
    ctx.fillStyle = `rgb(${Math.round(20 * light)}, ${Math.round((56 + wave * 90) * light)}, ${Math.round((96 + wave * 45) * light)})`;
    ctx.fill();
    ctx.strokeStyle = shadeHex(colors.floorEdge, light * 0.85);
    ctx.lineWidth = 1;
    ctx.stroke();

    if (light > 0.3) {
      const shimmerX = sx + Math.sin(time * 2.1 + x + y) * 8;
      ctx.strokeStyle = `rgba(147, 197, 253, ${0.28 * light})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(shimmerX - 9, sy + TILE_H * 0.45);
      ctx.quadraticCurveTo(shimmerX, sy + TILE_H * 0.4, shimmerX + 9, sy + TILE_H * 0.47);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (tile === 'lava') {
    const pulse = 0.84 + Math.sin(time * 3.6 + x * 0.8 + y * 0.7) * 0.16;
    const effLight = Math.max(0.48, light);
    ctx.fillStyle = `rgb(${Math.round(215 * pulse * effLight)}, ${Math.round(64 * pulse * effLight)}, 12)`;
    ctx.fill();
    ctx.strokeStyle = `rgba(254, 215, 170, ${0.25 * pulse})`;
    ctx.lineWidth = 1;
    ctx.stroke();

    // Dark cooled magma crust & glowing cracks
    ctx.fillStyle = 'rgba(28, 12, 8, 0.55)';
    ctx.beginPath();
    ctx.ellipse(sx + ((variant % 3) - 1) * 7, sy + TILE_H * 0.52, 9, 4.2, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(253, 224, 71, ${0.42 * pulse})`;
    ctx.beginPath();
    ctx.arc(sx - 6 + Math.sin(time * 4 + x) * 3, sy + TILE_H * 0.42, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  ctx.fillStyle = shadeHex(baseHex, light);
  ctx.fill();
  ctx.strokeStyle = shadeHex(colors.floorEdge, light * 0.9);
  ctx.lineWidth = 1;
  ctx.stroke();

  // Isometric flagstone subdivisions & gothic floor details
  if (tile === 'floor' && light > 0.28) {
    if (floor.theme === 'town') {
      // Cobblestones & grass tufts in Rogue Encampment
      if (variant === 1 || variant === 4) {
        ctx.fillStyle = `rgba(74, 96, 48, ${0.26 * light})`;
        ctx.beginPath();
        ctx.ellipse(sx - 8, sy + TILE_H * 0.54, 9, 4, -0.2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = `rgba(0, 0, 0, ${0.2 * light})`;
        ctx.beginPath();
        ctx.moveTo(sx - TILE_W * 0.22, sy + TILE_H * 0.28);
        ctx.lineTo(sx + TILE_W * 0.22, sy + TILE_H * 0.72);
        ctx.stroke();
      }
    } else {
      // Dungeon cracked stone slabs
      ctx.strokeStyle = `rgba(0,0,0,${0.26 * light})`;
      ctx.beginPath();
      ctx.moveTo(sx - TILE_W * 0.24, sy + TILE_H * 0.26);
      ctx.lineTo(sx + TILE_W * 0.24, sy + TILE_H * 0.74);
      ctx.stroke();

      if (variant === 3) {
        ctx.strokeStyle = `rgba(0,0,0,${0.36 * light})`;
        ctx.beginPath();
        ctx.moveTo(sx - 12, sy + TILE_H * 0.5);
        ctx.lineTo(sx - 2, sy + TILE_H * 0.6);
        ctx.lineTo(sx + 8, sy + TILE_H * 0.53);
        ctx.stroke();
      } else if (variant === 5 && floor.theme === 'catacombs') {
        ctx.fillStyle = `rgba(127, 29, 29, ${0.28 * light})`;
        ctx.beginPath();
        ctx.ellipse(sx + 4, sy + TILE_H * 0.52, 8, 3.8, 0.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (variant === 2 && floor.theme === 'chaos') {
        const ember = 0.65 + Math.sin(time * 4 + x + y) * 0.25;
        ctx.strokeStyle = `rgba(234, 88, 12, ${0.25 * light * ember})`;
        ctx.beginPath();
        ctx.moveTo(sx - 8, sy + TILE_H * 0.45);
        ctx.lineTo(sx + 9, sy + TILE_H * 0.58);
        ctx.stroke();
      }
    }
  }

  if (tile === 'stairs_down' || tile === 'stairs_up') {
    const isDown = tile === 'stairs_down';
    for (let s = 0; s < 5; s++) {
      const inset = s * 5.2;
      ctx.fillStyle = isDown
        ? `rgba(${34 - s * 6}, ${20 - s * 3}, ${20 - s * 3}, 0.96)`
        : `rgba(${98 + s * 14}, ${84 + s * 11}, ${66 + s * 9}, 0.96)`;
      ctx.beginPath();
      ctx.moveTo(sx, sy + 5 + inset * 0.5);
      ctx.lineTo(sx + TILE_W * 0.34 - inset, sy + TILE_H * 0.5);
      ctx.lineTo(sx, sy + TILE_H - 5 - inset * 0.5);
      ctx.lineTo(sx - TILE_W * 0.34 + inset, sy + TILE_H * 0.5);
      ctx.closePath();
      ctx.fill();
    }
    const locked = isDown && exitLocked && floor.floorNumber > 0;
    ctx.strokeStyle = locked ? '#ef4444' : isDown ? '#f97316' : '#cbd5e1';
    ctx.lineWidth = locked ? 2.2 : 1.6;
    ctx.stroke();

    // Glowing portal threshold indicator
    const pulse = 0.55 + Math.sin(time * (locked ? 6 : 4)) * 0.25;
    ctx.fillStyle = locked
      ? `rgba(220, 38, 38, ${0.32 * pulse})`
      : isDown
        ? `rgba(249, 115, 22, ${0.18 * pulse})`
        : `rgba(148, 163, 184, ${0.16 * pulse})`;
    ctx.fill();

    if (locked) {
      ctx.save();
      ctx.strokeStyle = `rgba(252, 165, 165, ${0.85 * pulse})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx - 12, sy + TILE_H * 0.5 - 6);
      ctx.lineTo(sx + 12, sy + TILE_H * 0.5 + 6);
      ctx.moveTo(sx + 12, sy + TILE_H * 0.5 - 6);
      ctx.lineTo(sx - 12, sy + TILE_H * 0.5 + 6);
      ctx.stroke();
      ctx.restore();
    }

    if (isVis || floor.theme === 'town') {
      ctx.font = '700 10px "Inter", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(0,0,0,0.85)';
      const label = isDown
        ? floor.floorNumber === 0
          ? 'Cổng Hầm Ngục (Tầng 1)'
          : locked
            ? `Khóa — Diệt Boss Để Xuống Tầng ${floor.floorNumber + 1}`
            : `Xuống Tầng ${floor.floorNumber + 1}`
        : floor.floorNumber === 1
          ? 'Về Trại Rogue'
          : `Lên Tầng ${floor.floorNumber - 1}`;
      ctx.fillText(label, sx + 1, sy - 6);
      ctx.fillStyle = locked ? '#fca5a5' : isDown ? '#fde68a' : '#e2e8f0';
      ctx.fillText(label, sx, sy - 7);
    }
  }

  ctx.restore();
}

export function drawWorldPropSprite(
  ctx: CanvasRenderingContext2D,
  prop: WorldProp,
  sx: number,
  sy: number,
  time: number,
  isVis: boolean,
  hovered: boolean
) {
  ctx.save();
  if (!isVis) ctx.globalAlpha = 0.35;
  if (hovered) {
    ctx.shadowColor = '#facc15';
    ctx.shadowBlur = 14;
  }

  switch (prop.kind) {
    case 'torch': {
      // Warm ground radial pool
      const flick = Math.sin(time * 15 + prop.x * 2) * 2.4;
      const glow = ctx.createRadialGradient(sx, sy - 20, 2, sx, sy - 10, 44);
      glow.addColorStop(0, 'rgba(251, 146, 60, 0.24)');
      glow.addColorStop(1, 'rgba(251, 146, 60, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(sx, sy - 10, 44, 0, Math.PI * 2);
      ctx.fill();

      // Iron post + sconce cup
      ctx.fillStyle = '#292524';
      ctx.fillRect(sx - 2.5, sy - 29, 5, 29);
      ctx.fillStyle = '#78716c';
      ctx.fillRect(sx - 4.5, sy - 31, 9, 4);

      // Layered Diablo II flame
      ctx.fillStyle = '#ea580c';
      ctx.beginPath();
      ctx.moveTo(sx - 5.5, sy - 30);
      ctx.quadraticCurveTo(sx + flick * 0.4, sy - 44, sx + 5.5, sy - 30);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(sx + flick * 0.15, sy - 33, 3.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'campfire': {
      // Warm radial glow on Rogue Encampment ground
      const flick = Math.sin(time * 13) * 2.8;
      const glow = ctx.createRadialGradient(sx, sy - 6, 4, sx, sy - 6, 68);
      glow.addColorStop(0, 'rgba(249, 115, 22, 0.34)');
      glow.addColorStop(0.55, 'rgba(234, 88, 12, 0.12)');
      glow.addColorStop(1, 'rgba(234, 88, 12, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.ellipse(sx, sy - 2, 68, 34, 0, 0, Math.PI * 2);
      ctx.fill();

      // Stone hearth circle
      ctx.fillStyle = '#44403c';
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(sx + Math.cos(a) * 13, sy + Math.sin(a) * 6, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Crossed logs
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(sx - 10, sy + 2);
      ctx.lineTo(sx + 10, sy - 4);
      ctx.moveTo(sx + 10, sy + 2);
      ctx.lineTo(sx - 10, sy - 4);
      ctx.stroke();

      // Multi-tongue flame
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(sx - 9, sy);
      ctx.quadraticCurveTo(sx - 4, sy - 22, sx + flick, sy - 28);
      ctx.quadraticCurveTo(sx + 6, sy - 18, sx + 9, sy);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.moveTo(sx - 6, sy);
      ctx.lineTo(sx + flick * 0.6, sy - 21);
      ctx.lineTo(sx + 6, sy);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(sx, sy - 7, 4.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'barrel': {
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.beginPath();
      ctx.ellipse(sx, sy + 2, 11, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();

      const grad = ctx.createLinearGradient(sx - 9, sy - 22, sx + 9, sy);
      grad.addColorStop(0, '#92400e');
      grad.addColorStop(0.55, '#78350f');
      grad.addColorStop(1, '#451a03');
      ctx.fillStyle = grad;
      roundRect(ctx, sx - 9, sy - 21, 18, 21, 4);
      ctx.fill();
      ctx.strokeStyle = '#292524';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Top lid + iron hoops
      ctx.fillStyle = '#a16207';
      ctx.beginPath();
      ctx.ellipse(sx, sy - 20, 8.5, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#a8a29e';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(sx - 9, sy - 14);
      ctx.lineTo(sx + 9, sy - 14);
      ctx.moveTo(sx - 9, sy - 6);
      ctx.lineTo(sx + 9, sy - 6);
      ctx.stroke();
      break;
    }
    case 'urn': {
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.beginPath();
      ctx.ellipse(sx, sy + 2, 9, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();

      const uGrad = ctx.createLinearGradient(sx - 8, sy - 20, sx + 8, sy);
      uGrad.addColorStop(0, '#b45309');
      uGrad.addColorStop(1, '#451a03');
      ctx.fillStyle = uGrad;
      ctx.beginPath();
      ctx.ellipse(sx, sy - 10, 7.5, 10.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d97706';
      ctx.fillRect(sx - 4.5, sy - 22, 9, 3.5);
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(sx - 2.5, sy - 22.5, 5, 1.5);
      break;
    }
    case 'chest':
    case 'stash_chest': {
      const isStash = prop.kind === 'stash_chest';
      ctx.fillStyle = 'rgba(0,0,0,0.48)';
      ctx.beginPath();
      ctx.ellipse(sx, sy + 2, 16, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();

      const bodyColor = prop.interacted ? '#3f2210' : isStash ? '#92400e' : '#78350f';
      ctx.fillStyle = bodyColor;
      roundRect(ctx, sx - 14, sy - 17, 28, 17, 3);
      ctx.fill();
      // Domed lid
      ctx.fillStyle = shadeHex(bodyColor, 1.22);
      roundRect(ctx, sx - 14, sy - 22, 28, 7, 3);
      ctx.fill();

      // Iron / Gold straps
      ctx.strokeStyle = isStash ? '#facc15' : '#cbd5e1';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(sx - 14, sy - 21, 28, 21);
      ctx.beginPath();
      ctx.moveTo(sx - 7, sy - 21);
      ctx.lineTo(sx - 7, sy);
      ctx.moveTo(sx + 7, sy - 21);
      ctx.lineTo(sx + 7, sy);
      ctx.stroke();

      if (!prop.interacted) {
        ctx.fillStyle = isStash ? '#38bdf8' : '#fde047';
        ctx.fillRect(sx - 2.5, sy - 13, 5, 6);
      }
      break;
    }
    case 'shrine': {
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.beginPath();
      ctx.ellipse(sx, sy + 2, 14, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      const sGrad = ctx.createLinearGradient(sx - 9, sy - 38, sx + 9, sy);
      sGrad.addColorStop(0, '#64748b');
      sGrad.addColorStop(1, '#1e293b');
      ctx.fillStyle = sGrad;
      ctx.beginPath();
      ctx.moveTo(sx - 10, sy);
      ctx.lineTo(sx - 7, sy - 35);
      ctx.lineTo(sx, sy - 41);
      ctx.lineTo(sx + 7, sy - 35);
      ctx.lineTo(sx + 10, sy);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      if (!prop.interacted) {
        const scolor =
          prop.shrineType === 'health'
            ? '#ef4444'
            : prop.shrineType === 'mana'
              ? '#3b82f6'
              : prop.shrineType === 'experience'
                ? '#facc15'
                : '#a855f7';
        ctx.shadowColor = scolor;
        ctx.shadowBlur = 12;
        ctx.fillStyle = scolor;
        const bob = Math.sin(time * 4.5) * 2.2;
        ctx.beginPath();
        ctx.arc(sx, sy - 45 + bob, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(sx - 1.5, sy - 46.5 + bob, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'waypoint': {
      const pulse = 0.72 + Math.sin(time * 4) * 0.25;
      // Stone dais base
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.ellipse(sx, sy + 1, 26, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Inner azure arcane rune ring
      ctx.strokeStyle = `rgba(56, 189, 248, ${pulse})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(sx, sy, 18, 9, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = `rgba(56, 189, 248, ${0.26 * pulse})`;
      ctx.fill();

      // 4 rune corner pillars
      for (const ang of [0.4, Math.PI - 0.4, Math.PI + 0.4, -0.4]) {
        const px = sx + Math.cos(ang) * 21;
        const py = sy + Math.sin(ang) * 10;
        ctx.fillStyle = '#475569';
        ctx.fillRect(px - 2, py - 9, 4, 9);
        ctx.fillStyle = '#7dd3fc';
        ctx.fillRect(px - 1.5, py - 10, 3, 2.5);
      }
      break;
    }
    case 'npc_akara':
    case 'npc_charsi': {
      const isAkara = prop.kind === 'npc_akara';
      ctx.fillStyle = 'rgba(0,0,0,0.48)';
      ctx.beginPath();
      ctx.ellipse(sx, sy + 2, 15, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();

      const breath = Math.sin(time * 2.8 + (isAkara ? 0 : 1.5)) * 1.1;

      if (!isAkara) {
        // Charsi's iron anvil beside her
        ctx.fillStyle = '#334155';
        ctx.fillRect(sx - 22, sy - 9, 10, 7);
        ctx.fillStyle = '#64748b';
        ctx.fillRect(sx - 25, sy - 12, 15, 4);
      }

      // Layered NPC robe / armor
      ctx.fillStyle = isAkara ? '#581c87' : '#7c2d12';
      ctx.beginPath();
      ctx.moveTo(sx - 9, sy - 34 - breath);
      ctx.lineTo(sx + 9, sy - 34 - breath);
      ctx.lineTo(sx + 12, sy - 2);
      ctx.lineTo(sx - 12, sy - 2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = isAkara ? '#c084fc' : '#f59e0b';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // NPC Staff or Hammer
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(sx + 12, sy - 2);
      ctx.lineTo(sx + 13, sy - (isAkara ? 42 : 28) - breath);
      ctx.stroke();
      if (isAkara) {
        ctx.fillStyle = '#c084fc';
        ctx.beginPath();
        ctx.arc(sx + 13, sy - 44 - breath, 3.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(sx + 9, sy - 31 - breath, 8, 5);
      }

      // Head & Hood/Hair
      ctx.fillStyle = '#e7c29f';
      ctx.beginPath();
      ctx.arc(sx, sy - 40 - breath, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isAkara ? '#4c1d95' : '#9a3412';
      ctx.beginPath();
      ctx.arc(sx, sy - 41 - breath, 7, Math.PI * 0.85, Math.PI * 2.15);
      ctx.fill();

      ctx.font = '700 11px "Inter", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(0,0,0,0.85)';
      ctx.fillText(isAkara ? 'Akara' : 'Charsi', sx + 1, sy - 54);
      ctx.fillStyle = '#facc15';
      ctx.fillText(isAkara ? 'Akara' : 'Charsi', sx, sy - 55);
      break;
    }
    case 'npc_smuggler': {
      ctx.fillStyle = 'rgba(0,0,0,0.52)';
      ctx.beginPath();
      ctx.ellipse(sx, sy + 2, 16, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      const breath = Math.sin(time * 2.5 + 0.7) * 1.1;

      // Subtle emerald-gold merchant aura ring
      ctx.strokeStyle = hovered ? 'rgba(250, 204, 21, 0.9)' : 'rgba(52, 211, 153, 0.55)';
      ctx.lineWidth = hovered ? 2.0 : 1.4;
      ctx.beginPath();
      ctx.ellipse(sx, sy + 2, 19, 9.5, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Coin crate beside him
      ctx.fillStyle = '#451a03';
      ctx.fillRect(sx - 23, sy - 11, 12, 10);
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 1;
      ctx.strokeRect(sx - 23, sy - 11, 12, 10);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(sx - 20, sy - 13, 6, 3);

      // Dark emerald-charcoal smuggler cloak
      ctx.fillStyle = '#064e3b';
      ctx.beginPath();
      ctx.moveTo(sx - 10, sy - 35 - breath);
      ctx.lineTo(sx + 10, sy - 35 - breath);
      ctx.lineTo(sx + 14, sy - 1);
      ctx.lineTo(sx - 14, sy - 1);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Gold belt sash
      ctx.fillStyle = '#92400e';
      ctx.fillRect(sx - 10, sy - 19 - breath, 20, 4);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(sx - 3, sy - 19.5 - breath, 6, 5);

      // Lantern staff on right hand
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(sx + 12, sy - 2);
      ctx.lineTo(sx + 14, sy - 36 - breath);
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(sx + 14, sy - 38 - breath, 3.8, 0, Math.PI * 2);
      ctx.fill();

      // Face + shadowed hood + bandana mask
      ctx.fillStyle = '#e7c29f';
      ctx.beginPath();
      ctx.arc(sx, sy - 41 - breath, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#065f46';
      ctx.fillRect(sx - 5.5, sy - 40 - breath, 11, 4.5);
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(sx, sy - 42 - breath, 7.5, Math.PI * 0.85, Math.PI * 2.15);
      ctx.fill();

      ctx.font = '700 11px "Inter", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(0,0,0,0.88)';
      ctx.fillText('Trùm Buôn Lậu', sx + 1, sy - 56);
      ctx.fillStyle = '#34d399';
      ctx.fillText('Trùm Buôn Lậu', sx, sy - 57);
      break;
    }
  }

  if (
    hovered &&
    prop.kind !== 'npc_akara' &&
    prop.kind !== 'npc_charsi' &&
    prop.kind !== 'npc_smuggler'
  ) {
    ctx.font = '600 11px "Inter", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0,0,0,0.85)';
    ctx.fillText(prop.name, sx + 1, sy - 49);
    ctx.fillStyle = '#fde68a';
    ctx.fillText(prop.name, sx, sy - 50);
  }

  ctx.restore();
}

export function drawTownPortalSprite(ctx: CanvasRenderingContext2D, sx: number, sy: number, time: number) {
  ctx.save();
  const pulse = 1 + Math.sin(time * 6) * 0.08;

  // Ground arcane pool
  ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 2, 22 * pulse, 10 * pulse, 0, 0, Math.PI * 2);
  ctx.fill();

  const grad = ctx.createRadialGradient(sx, sy - 26, 2, sx, sy - 26, 28 * pulse);
  grad.addColorStop(0, '#f0f9ff');
  grad.addColorStop(0.35, '#7dd3fc');
  grad.addColorStop(0.7, '#2563eb');
  grad.addColorStop(1, 'rgba(30, 58, 138, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(sx, sy - 26, 17 * pulse, 30 * pulse, 0, 0, Math.PI * 2);
  ctx.fill();

  // Swirling inner vortex ring
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.85)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(sx, sy - 26, 11 * pulse, 22 * pulse, Math.sin(time * 2) * 0.15, 0, Math.PI * 2);
  ctx.stroke();

  // Orbiting arcane motes
  for (let i = 0; i < 4; i++) {
    const a = time * 4 + (i * Math.PI) / 2;
    const mx = sx + Math.cos(a) * 13;
    const my = sy - 26 + Math.sin(a) * 23;
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(mx, my, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.font = '600 11px "Inter", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.85)';
  ctx.fillText('Cổng Về Trại', sx + 1, sy - 61);
  ctx.fillStyle = '#bae6fd';
  ctx.fillText('Cổng Về Trại', sx, sy - 62);
  ctx.restore();
}

export function drawGroundLootSprite(
  ctx: CanvasRenderingContext2D,
  g: GroundLoot,
  sx: number,
  sy: number,
  time: number
) {
  ctx.save();
  if (g.gold) {
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath();
    ctx.ellipse(sx, sy + 2, 7, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.arc(sx - 3.2, sy, 3.8, 0, Math.PI * 2);
    ctx.arc(sx + 3.2, sy + 0.8, 3.4, 0, Math.PI * 2);
    ctx.arc(sx, sy - 2.2, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(sx - 1, sy - 3, 2, 2);
  } else if (g.item) {
    const c = getRarityColor(g.item.rarity);
    if (g.item.rarity === 'unique' || g.item.rarity === 'set') {
      const beamH = 48 + Math.sin(time * 5) * 6;
      const beam = ctx.createLinearGradient(sx, sy, sx, sy - beamH);
      beam.addColorStop(0, c);
      beam.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.strokeStyle = beam;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx, sy - beamH);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.ellipse(sx, sy + 2, 8, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    if (g.item.category === 'potion') {
      const pCol =
        g.item.potionType === 'hp'
          ? '#ef4444'
          : g.item.potionType === 'mana'
            ? '#3b82f6'
            : g.item.potionType === 'rejuv'
              ? '#a855f7'
              : '#eab308';
      ctx.fillStyle = pCol;
      ctx.beginPath();
      ctx.arc(sx, sy - 3, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e7e5e4';
      ctx.fillRect(sx - 1.5, sy - 9, 3, 3);
    } else if (g.item.category === 'socketable') {
      ctx.fillStyle = g.item.socketableData?.color ?? c;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 9);
      ctx.lineTo(sx + 5, sy - 4);
      ctx.lineTo(sx, sy + 1);
      ctx.lineTo(sx - 5, sy - 4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    } else {
      ctx.fillStyle = c;
      roundRect(ctx, sx - 6.5, sy - 6, 13, 8, 2);
      ctx.fill();
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(sx - 4, sy - 4.5, 8, 1.5);
    }
  }
  ctx.restore();
}

export function drawDiabloAutomap(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  floor: DungeonFloor,
  hero: HeroState,
  monsters: MonsterEntity[],
  townPortal: TownPortalState | null
) {
  ctx.save();
  const cell = Math.min(width, height) < 480 ? 3.8 : 5.5;
  const cx = width / 2;
  const cy = height / 2 - (Math.min(width, height) < 480 ? 16 : 30);

  ctx.fillStyle = 'rgba(10, 10, 14, 0.22)';
  ctx.fillRect(0, 0, width, height);

  for (let y = 0; y < floor.height; y++) {
    for (let x = 0; x < floor.width; x++) {
      if (!floor.explored[y][x]) continue;
      const t = floor.tiles[y][x];
      if (t === 'void') continue;
      const dx = x - hero.x;
      const dy = y - hero.y;
      const px = cx + (dx - dy) * cell;
      const py = cy + (dx + dy) * (cell * 0.5);

      if (t === 'wall' || t === 'pillar') {
        ctx.fillStyle = 'rgba(195, 175, 130, 0.55)';
        ctx.fillRect(px - 1.5, py - 1.5, 3, 3);
      } else if (t === 'stairs_down') {
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(px - 3, py - 3, 6, 6);
      } else if (t === 'stairs_up') {
        ctx.fillStyle = '#93c5fd';
        ctx.fillRect(px - 3, py - 3, 6, 6);
      } else if (t === 'water' || t === 'lava') {
        ctx.fillStyle = t === 'lava' ? 'rgba(239, 68, 68, 0.35)' : 'rgba(56, 189, 248, 0.35)';
        ctx.fillRect(px - 1.5, py - 1.5, 3, 3);
      } else {
        ctx.fillStyle = 'rgba(90, 80, 65, 0.22)';
        ctx.fillRect(px - 1.5, py - 1.5, 3, 3);
      }
    }
  }

  for (const p of floor.props) {
    if (!floor.explored[Math.floor(p.y)]?.[Math.floor(p.x)]) continue;
    const dx = p.x - hero.x;
    const dy = p.y - hero.y;
    const px = cx + (dx - dy) * cell;
    const py = cy + (dx + dy) * (cell * 0.5);
    if (p.kind === 'waypoint') {
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(px - 3, py - 3, 6, 6);
    } else if (p.kind === 'shrine' && !p.interacted) {
      ctx.fillStyle = '#facc15';
      ctx.fillRect(px - 2.5, py - 2.5, 5, 5);
    }
  }

  if (townPortal && townPortal.active && townPortal.floorNumber === floor.floorNumber) {
    const dx = townPortal.x - hero.x;
    const dy = townPortal.y - hero.y;
    const px = cx + (dx - dy) * cell;
    const py = cy + (dx + dy) * (cell * 0.5);
    ctx.fillStyle = '#60a5fa';
    ctx.beginPath();
    ctx.arc(px, py, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const m of monsters) {
    if (m.dead || m.rank === 'normal') continue;
    if (!floor.visible[Math.floor(m.y)]?.[Math.floor(m.x)]) continue;
    const dx = m.x - hero.x;
    const dy = m.y - hero.y;
    const px = cx + (dx - dy) * cell;
    const py = cy + (dx + dy) * (cell * 0.5);
    ctx.fillStyle = m.rank === 'boss' ? '#ef4444' : '#facc15';
    ctx.beginPath();
    ctx.arc(px, py, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 5, cy);
  ctx.lineTo(cx + 5, cy);
  ctx.moveTo(cx, cy - 5);
  ctx.lineTo(cx, cy + 5);
  ctx.stroke();

  ctx.restore();
}
