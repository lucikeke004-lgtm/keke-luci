import archerSheetUrl from '../assets/images/archer_sheet.png';
import fallenSheetUrl from '../assets/images/fallen_sheet.png';
import hellhoundSheetUrl from '../assets/images/hellhound_sheet.png';
import lordOfTerrorSheetUrl from '../assets/images/lordofterror_sheet.png';
import skeletonSheetUrl from '../assets/images/skeleton_sheet.png';
import {
  D2_MINION_ATK_SECONDS,
  D2_PET_CYCLE_SPEC,
  sampleD2FramePhase,
} from '../logic/d2Clock';
import { MinionEntity, MonsterEntity, Projectile } from '../types/game';
import { ELEMENT_SPRITE_COLORS, roundRect, shadeHex } from './canvasUtils';
import { getProcessedSpriteSheet } from './spriteSheetCache';

const SKELETON_SHEET = {
  url: skeletonSheetUrl,
  cellW: 96,
  cellH: 96,
  anchorX: 48,
  anchorY: 82,
  // Rows 0..7 match Direction8 order: S, SW, W, NW, N, NE, E, SE
  idle: { startCol: 0, frames: 3, fps: 4.5 },
  walk: { startCol: 3, frames: 4, fps: 9.0 },
  attack: { startCol: 7, frames: 4, fps: 12.0 },
  die: { startCol: 11, frames: 4, frameSec: 0.14 },
} as const;

const FALLEN_SHEET = {
  url: fallenSheetUrl,
  cellW: 96,
  cellH: 96,
  anchorX: 48,
  anchorY: 82,
  // Rows 0..7 match Direction8 order: S, SW, W, NW, N, NE, E, SE
  idle: { startCol: 0, frames: 3, fps: 4.5 },
  walk: { startCol: 3, frames: 4, fps: 9.5 },
  attack: { startCol: 7, frames: 4, fps: 12.0 },
  die: { startCol: 11, frames: 4, frameSec: 0.14 },
} as const;

const HELLHOUND_SHEET = {
  url: hellhoundSheetUrl,
  cellW: 168,
  cellH: 152,
  anchorX: 84,
  anchorY: 142,
  idle: { row: 0, frames: 8, fps: 7.5 },
  walk: { row: 1, frames: 8, fps: 10.5 },
  attack: { row: 2, frames: 8, fps: 12.5 },
  die: { row: 3, frames: 8, frameSec: 0.14 },
} as const;

const LORDOFTERROR_SHEET = {
  url: lordOfTerrorSheetUrl,
  cellW: 180,
  cellH: 124,
  anchorX: 76,
  anchorY: 114,
  idle: { row: 0, frames: 6, fps: 6.5 },
  walk: { row: 1, frames: 6, fps: 8.5 },
  attack: { row: 2, frames: 7, fps: 12.0 },
  cast: { row: 3, frames: 7, fps: 9.0 },
  fireBreath: { row: 4, frames: 6, fps: 10.5 },
  hurt: { row: 5, frames: 5, fps: 10.0 },
  die: { row: 6, frames: 8, frameSec: 0.15 },
} as const;

const ARCHER_SHEET = {
  url: archerSheetUrl,
  cellW: 148,
  cellH: 128,
  anchorX: 62,
  anchorY: 118,
  idle: { row: 0, frames: 6, fps: 6.0 },
  walk: { row: 1, frames: 6, fps: 9.0 },
  attack: { row: 2, frames: 8, fps: 12.0 },
  hurt: { row: 4, frames: 5, fps: 10.0 },
  die: { row: 5, frames: 8, frameSec: 0.14 },
} as const;

export function drawMonster25D(
  ctx: CanvasRenderingContext2D,
  m: MonsterEntity,
  sx: number,
  sy: number,
  time: number,
  hovered: boolean
) {
  ctx.save();

  if (m.dead) {
    if (m.archetype === 'boss_diablo') {
      const sheet = getProcessedSpriteSheet(LORDOFTERROR_SHEET.url);
      if (sheet) {
        const flip: 1 | -1 = m.dir === 1 || m.dir === 2 || m.dir === 3 ? -1 : 1;
        const elapsed = Math.max(0, 999999 - m.corpseTimer);
        const dieFrame = Math.min(
          LORDOFTERROR_SHEET.die.frames - 1,
          Math.floor(elapsed / LORDOFTERROR_SHEET.die.frameSec)
        );
        const targetH = 148;
        const sc = targetH / LORDOFTERROR_SHEET.cellH;
        const drawW = LORDOFTERROR_SHEET.cellW * sc;
        const drawH = targetH;
        ctx.save();
        ctx.translate(sx, sy + 6);
        ctx.scale(flip, 1);
        ctx.drawImage(
          sheet.canvas,
          dieFrame * LORDOFTERROR_SHEET.cellW,
          LORDOFTERROR_SHEET.die.row * LORDOFTERROR_SHEET.cellH,
          LORDOFTERROR_SHEET.cellW,
          LORDOFTERROR_SHEET.cellH,
          -LORDOFTERROR_SHEET.anchorX * sc,
          -LORDOFTERROR_SHEET.anchorY * sc,
          drawW,
          drawH
        );
        ctx.restore();
        if (hovered) {
          ctx.font = '700 10px "Inter", system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#fde68a';
          ctx.fillText('Xác Boss — Dùng Khống Chế', sx, sy - 42);
        }
        ctx.restore();
        return;
      }
    }
    if (m.archetype === 'boss_hellhound') {
      const sheet = getProcessedSpriteSheet(HELLHOUND_SHEET.url);
      if (sheet) {
        const flip: 1 | -1 = m.dir === 1 || m.dir === 2 || m.dir === 3 ? -1 : 1;
        const elapsed = Math.max(0, 999999 - m.corpseTimer);
        const dieFrame = Math.min(
          HELLHOUND_SHEET.die.frames - 1,
          Math.floor(elapsed / HELLHOUND_SHEET.die.frameSec)
        );
        const targetH = 128;
        const sc = targetH / HELLHOUND_SHEET.cellH;
        const drawW = HELLHOUND_SHEET.cellW * sc;
        const drawH = targetH;
        ctx.save();
        ctx.translate(sx, sy + 6);
        ctx.scale(flip, 1);
        ctx.drawImage(
          sheet.canvas,
          dieFrame * HELLHOUND_SHEET.cellW,
          HELLHOUND_SHEET.die.row * HELLHOUND_SHEET.cellH,
          HELLHOUND_SHEET.cellW,
          HELLHOUND_SHEET.cellH,
          -HELLHOUND_SHEET.anchorX * sc,
          -HELLHOUND_SHEET.anchorY * sc,
          drawW,
          drawH
        );
        ctx.restore();
        if (hovered) {
          ctx.font = '700 10px "Inter", system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#fde68a';
          ctx.fillText('Xác Boss — Dùng Khống Chế', sx, sy - 40);
        }
        ctx.restore();
        return;
      }
    }
    if (m.archetype === 'archer') {
      const sheet = getProcessedSpriteSheet(ARCHER_SHEET.url);
      if (sheet) {
        const flip: 1 | -1 = m.dir === 1 || m.dir === 2 || m.dir === 3 ? -1 : 1;
        const elapsed = Math.max(0, 5 - m.corpseTimer);
        const dieFrame = Math.min(
          ARCHER_SHEET.die.frames - 1,
          Math.floor(elapsed / ARCHER_SHEET.die.frameSec)
        );
        const targetH = 98;
        const sc = targetH / ARCHER_SHEET.cellH;
        const fade = m.corpseTimer < 1 ? Math.max(0, m.corpseTimer) : 1;
        ctx.save();
        ctx.translate(sx, sy + 2);
        ctx.scale(flip, 1);
        ctx.globalAlpha = (dieFrame === ARCHER_SHEET.die.frames - 1 ? 0.88 : 1) * fade;
        ctx.drawImage(
          sheet.canvas,
          dieFrame * ARCHER_SHEET.cellW,
          ARCHER_SHEET.die.row * ARCHER_SHEET.cellH,
          ARCHER_SHEET.cellW,
          ARCHER_SHEET.cellH,
          -ARCHER_SHEET.anchorX * sc,
          -ARCHER_SHEET.anchorY * sc,
          ARCHER_SHEET.cellW * sc,
          targetH
        );
        ctx.restore();
        ctx.restore();
        return;
      }
    }
    if (m.archetype === 'skeleton' || m.archetype === 'fallen') {
      const sheetCfg = m.archetype === 'skeleton' ? SKELETON_SHEET : FALLEN_SHEET;
      const sheet = getProcessedSpriteSheet(sheetCfg.url);
      if (sheet) {
        const dirRow = Math.max(0, Math.min(7, m.dir));
        const elapsed = Math.max(0, 5 - m.corpseTimer);
        const dieFrame = Math.min(
          sheetCfg.die.frames - 1,
          Math.floor(elapsed / sheetCfg.die.frameSec)
        );
        const srcCol = sheetCfg.die.startCol + dieFrame;
        const targetH = m.archetype === 'fallen' ? 88 : 96;
        const sc = targetH / sheetCfg.cellH;
        const drawW = sheetCfg.cellW * sc;
        const drawH = targetH;
        const fade = m.corpseTimer < 1 ? Math.max(0, m.corpseTimer) : 1;
        ctx.globalAlpha = (dieFrame === sheetCfg.die.frames - 1 ? 0.88 : 1) * fade;
        ctx.drawImage(
          sheet.canvas,
          srcCol * sheetCfg.cellW,
          dirRow * sheetCfg.cellH,
          sheetCfg.cellW,
          sheetCfg.cellH,
          sx - sheetCfg.anchorX * sc,
          sy + 2 - sheetCfg.anchorY * sc,
          drawW,
          drawH
        );
        ctx.restore();
        return;
      }
      ctx.globalAlpha = 0.78;
      ctx.fillStyle = '#d6d3d1';
      ctx.beginPath();
      ctx.ellipse(sx, sy, 12, 5, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#a8a29e';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(sx - 6, sy - 1);
      ctx.lineTo(sx + 7, sy + 2);
      ctx.stroke();
      ctx.fillStyle = '#e7e5e4';
      ctx.beginPath();
      ctx.arc(sx - 8, sy - 2, 4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.globalAlpha = 0.78;
      ctx.fillStyle = m.archetype === 'zombie' ? '#2c3e1b' : '#4a1414';
      ctx.beginPath();
      ctx.ellipse(sx, sy + 1, 14, 6.5, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = m.archetype === 'zombie' ? '#4d7c0f' : '#7f1d1d';
      ctx.beginPath();
      ctx.ellipse(sx - 2, sy - 1, 10, 4.5, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  const isBoss = m.rank === 'boss';
  const scale = isBoss ? 1.68 : m.archetype === 'brute' ? 1.32 : m.archetype === 'fallen' ? 0.86 : 1;
  const monCycle = sampleD2FramePhase(m.animTime, 14, 8);
  const stride = Math.sin(monCycle.smoothProgress * Math.PI * 2);
  const bob = Math.abs(Math.cos(monCycle.steppedProgress * Math.PI * 2)) * 2.0;
  const flip: 1 | -1 = m.dir === 1 || m.dir === 2 || m.dir === 3 ? -1 : 1;

  const isAttacking = m.attackAnim > 0;
  const atkProg = isAttacking ? Math.min(1, 1 - m.attackAnim / D2_MINION_ATK_SECONDS) : 0;
  const lungeX = isAttacking ? Math.sin(atkProg * Math.PI) * 5.5 * flip : 0;

  // Boss hellfire pentagram / Elite aura ring
  if (m.rank !== 'normal' || hovered) {
    const ringColor = hovered
      ? '#ef4444'
      : m.rank === 'boss'
        ? m.archetype === 'boss_andariel'
          ? '#22c55e'
          : '#f97316'
        : m.rank === 'unique'
          ? '#eab308'
          : '#60a5fa';
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = hovered ? 2.4 : 1.7;
    ctx.beginPath();
    ctx.ellipse(sx, sy + 2, 18 * scale, 9 * scale, 0, 0, Math.PI * 2);
    ctx.stroke();

    if (isBoss) {
      const pulse = 0.22 + Math.sin(time * 5) * 0.1;
      ctx.fillStyle =
        m.archetype === 'boss_andariel'
          ? `rgba(34, 197, 94, ${pulse})`
          : `rgba(234, 88, 12, ${pulse})`;
      ctx.fill();
    }
  }

  // Contact shadow
  ctx.fillStyle = 'rgba(0,0,0,0.54)';
  ctx.beginPath();
  ctx.ellipse(sx + lungeX * 0.5, sy + 2, 14 * scale, 7 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Boss Lord of Terror (Diablo) 7-row x 8-col sprite sheet renderer
  if (m.archetype === 'boss_diablo') {
    const sheet = getProcessedSpriteSheet(LORDOFTERROR_SHEET.url);
    if (sheet) {
      let clip: { row: number; frames: number; fps: number } = LORDOFTERROR_SHEET.idle;
      let frameCol = 0;
      if (m.hurtFlash > 0) {
        clip = LORDOFTERROR_SHEET.hurt;
        frameCol = Math.floor(m.animTime * clip.fps) % clip.frames;
      } else if (isAttacking) {
        clip = Math.floor(m.animTime * 0.5) % 2 === 0
          ? LORDOFTERROR_SHEET.fireBreath
          : LORDOFTERROR_SHEET.attack;
        frameCol = Math.min(clip.frames - 1, Math.floor(atkProg * clip.frames));
      } else if (m.alerted) {
        clip = LORDOFTERROR_SHEET.walk;
        frameCol = Math.floor(m.animTime * clip.fps) % clip.frames;
      } else {
        clip = LORDOFTERROR_SHEET.idle;
        frameCol = Math.floor((m.animTime + time * 0.15) * clip.fps) % clip.frames;
      }

      const targetH = 156;
      const sc = targetH / LORDOFTERROR_SHEET.cellH;
      const drawW = LORDOFTERROR_SHEET.cellW * sc;
      const drawH = targetH;

      ctx.save();
      ctx.translate(sx, sy + 6);
      ctx.scale(flip, 1);
      if (m.poisonTimer > 0) {
        ctx.filter = 'hue-rotate(55deg) saturate(1.25)';
      } else if (m.chilledTimer > 0) {
        ctx.filter = 'hue-rotate(155deg) saturate(1.35) brightness(1.08)';
      }
      ctx.drawImage(
        m.hurtFlash > 0 ? sheet.hitCanvas : sheet.canvas,
        frameCol * LORDOFTERROR_SHEET.cellW,
        clip.row * LORDOFTERROR_SHEET.cellH,
        LORDOFTERROR_SHEET.cellW,
        LORDOFTERROR_SHEET.cellH,
        -LORDOFTERROR_SHEET.anchorX * sc,
        -LORDOFTERROR_SHEET.anchorY * sc,
        drawW,
        drawH
      );
      ctx.restore();

      const barY = sy - 150;
      if (m.cursedTimer > 0) {
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sx, barY + 2, 8, time * 3, time * 3 + Math.PI * 1.65);
        ctx.stroke();
      }
      const bw = 78;
      ctx.fillStyle = 'rgba(0,0,0,0.92)';
      ctx.fillRect(sx - bw / 2 - 1, barY, bw + 2, 8);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(sx - bw / 2, barY + 1, bw * Math.max(0, m.hp / m.maxHp), 6);
      ctx.font = '700 11px "Inter", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(0,0,0,0.9)';
      ctx.fillText(m.name, sx + 1, barY - 4);
      ctx.fillStyle = '#fef08a';
      ctx.fillText(m.name, sx, barY - 5);

      ctx.restore();
      return;
    }
  }

  // Boss Hellhound 4-row x 8-col sprite sheet renderer
  if (m.archetype === 'boss_hellhound') {
    const sheet = getProcessedSpriteSheet(HELLHOUND_SHEET.url);
    if (sheet) {
      let clip: { row: number; frames: number; fps: number } = HELLHOUND_SHEET.idle;
      let frameCol = 0;
      if (isAttacking) {
        clip = HELLHOUND_SHEET.attack;
        frameCol = Math.min(clip.frames - 1, Math.floor(atkProg * clip.frames));
      } else if (m.alerted) {
        clip = HELLHOUND_SHEET.walk;
        frameCol = Math.floor(m.animTime * clip.fps) % clip.frames;
      } else {
        clip = HELLHOUND_SHEET.idle;
        frameCol = Math.floor((m.animTime + time * 0.2) * clip.fps) % clip.frames;
      }

      const targetH = 132;
      const sc = targetH / HELLHOUND_SHEET.cellH;
      const drawW = HELLHOUND_SHEET.cellW * sc;
      const drawH = targetH;

      ctx.save();
      ctx.translate(sx, sy + 6);
      ctx.scale(flip, 1);
      if (m.poisonTimer > 0) {
        ctx.filter = 'hue-rotate(55deg) saturate(1.25)';
      } else if (m.chilledTimer > 0) {
        ctx.filter = 'hue-rotate(155deg) saturate(1.35) brightness(1.08)';
      }
      ctx.drawImage(
        m.hurtFlash > 0 ? sheet.hitCanvas : sheet.canvas,
        frameCol * HELLHOUND_SHEET.cellW,
        clip.row * HELLHOUND_SHEET.cellH,
        HELLHOUND_SHEET.cellW,
        HELLHOUND_SHEET.cellH,
        -HELLHOUND_SHEET.anchorX * sc,
        -HELLHOUND_SHEET.anchorY * sc,
        drawW,
        drawH
      );
      ctx.restore();

      const barY = sy - 118;
      if (m.cursedTimer > 0) {
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sx, barY + 2, 7.5, time * 3, time * 3 + Math.PI * 1.65);
        ctx.stroke();
      }
      const bw = 64;
      ctx.fillStyle = 'rgba(0,0,0,0.9)';
      ctx.fillRect(sx - bw / 2 - 1, barY, bw + 2, 7);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(sx - bw / 2, barY + 1, bw * Math.max(0, m.hp / m.maxHp), 5);
      ctx.font = '700 11px "Inter", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(0,0,0,0.88)';
      ctx.fillText(m.name, sx + 1, barY - 4);
      ctx.fillStyle = '#fed7aa';
      ctx.fillText(m.name, sx, barY - 5);

      ctx.restore();
      return;
    }
  }

  // Ranged Skeleton Archer 6-row x 8-col sprite sheet renderer
  if (m.archetype === 'archer') {
    const sheet = getProcessedSpriteSheet(ARCHER_SHEET.url);
    if (sheet) {
      let clip: { row: number; frames: number; fps: number } = ARCHER_SHEET.idle;
      let frameCol = 0;
      if (m.hurtFlash > 0) {
        clip = ARCHER_SHEET.hurt;
        frameCol = Math.floor(m.animTime * clip.fps) % clip.frames;
      } else if (isAttacking) {
        clip = ARCHER_SHEET.attack;
        frameCol = Math.min(clip.frames - 1, Math.floor(atkProg * clip.frames));
      } else if (m.alerted) {
        clip = ARCHER_SHEET.walk;
        frameCol = Math.floor(m.animTime * clip.fps) % clip.frames;
      } else {
        clip = ARCHER_SHEET.idle;
        frameCol = Math.floor((m.animTime + time * 0.15) * clip.fps) % clip.frames;
      }

      const targetH = 102 * scale;
      const sc = targetH / ARCHER_SHEET.cellH;
      const drawW = ARCHER_SHEET.cellW * sc;
      const drawH = targetH;

      ctx.save();
      ctx.translate(sx, sy + 2);
      ctx.scale(flip, 1);
      if (m.poisonTimer > 0) {
        ctx.filter = 'hue-rotate(55deg) saturate(1.25)';
      } else if (m.chilledTimer > 0) {
        ctx.filter = 'hue-rotate(155deg) saturate(1.35) brightness(1.08)';
      }
      ctx.drawImage(
        m.hurtFlash > 0 ? sheet.hitCanvas : sheet.canvas,
        frameCol * ARCHER_SHEET.cellW,
        clip.row * ARCHER_SHEET.cellH,
        ARCHER_SHEET.cellW,
        ARCHER_SHEET.cellH,
        -ARCHER_SHEET.anchorX * sc,
        -ARCHER_SHEET.anchorY * sc,
        drawW,
        drawH
      );
      ctx.restore();

      const barY = sy - 92 * scale;
      if (m.cursedTimer > 0) {
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(sx, barY + 2, 6.5, time * 3, time * 3 + Math.PI * 1.65);
        ctx.stroke();
      }
      if (m.hp < m.maxHp || hovered || m.rank !== 'normal') {
        const bw = m.rank === 'boss' ? 56 : 38;
        ctx.fillStyle = 'rgba(0,0,0,0.88)';
        ctx.fillRect(sx - bw / 2 - 1, barY, bw + 2, 5);
        ctx.fillStyle = m.rank === 'boss' ? '#f59e0b' : m.rank === 'unique' ? '#eab308' : '#dc2626';
        ctx.fillRect(sx - bw / 2, barY + 1, bw * Math.max(0, m.hp / m.maxHp), 3);
      }

      ctx.restore();
      return;
    }
  }

  // Enemy Skeleton Warrior & Fallen Imp 8-direction sprite sheet renderer
  if (m.archetype === 'skeleton' || m.archetype === 'fallen') {
    const sheetCfg = m.archetype === 'skeleton' ? SKELETON_SHEET : FALLEN_SHEET;
    const sheet = getProcessedSpriteSheet(sheetCfg.url);
    if (sheet) {
      const dirRow = Math.max(0, Math.min(7, m.dir));
      let clip: { startCol: number; frames: number; fps: number } = sheetCfg.idle;
      let frameOffset = 0;

      if (isAttacking) {
        clip = sheetCfg.attack;
        frameOffset = Math.min(clip.frames - 1, Math.floor(atkProg * clip.frames));
      } else if (m.alerted) {
        clip = sheetCfg.walk;
        frameOffset = Math.floor(m.animTime * clip.fps) % clip.frames;
      } else {
        clip = sheetCfg.idle;
        frameOffset = Math.floor((m.animTime + time * 0.15) * clip.fps) % clip.frames;
      }

      const srcCol = clip.startCol + frameOffset;
      const targetH = m.archetype === 'fallen' ? 92 * Math.max(scale, 0.96) : 96 * scale;
      const sc = targetH / sheetCfg.cellH;
      const drawW = sheetCfg.cellW * sc;
      const drawH = targetH;

      ctx.save();
      ctx.translate(sx, sy + 2);
      if (m.poisonTimer > 0) {
        ctx.filter = 'hue-rotate(55deg) saturate(1.25)';
      } else if (m.chilledTimer > 0) {
        ctx.filter = 'hue-rotate(155deg) saturate(1.35) brightness(1.08)';
      }
      ctx.drawImage(
        m.hurtFlash > 0 ? sheet.hitCanvas : sheet.canvas,
        srcCol * sheetCfg.cellW,
        dirRow * sheetCfg.cellH,
        sheetCfg.cellW,
        sheetCfg.cellH,
        -sheetCfg.anchorX * sc,
        -sheetCfg.anchorY * sc,
        drawW,
        drawH
      );
      ctx.restore();

      const barY = sy - (m.archetype === 'fallen' ? 62 : 66) * Math.max(scale, 0.92);
      if (m.cursedTimer > 0) {
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(sx, barY + 2, 6.5, time * 3, time * 3 + Math.PI * 1.65);
        ctx.stroke();
      }
      if (m.hp < m.maxHp || hovered) {
        const bw = 36;
        ctx.fillStyle = 'rgba(0,0,0,0.88)';
        ctx.fillRect(sx - bw / 2 - 1, barY, bw + 2, 5);
        ctx.fillStyle = m.rank === 'boss' ? '#f59e0b' : '#dc2626';
        ctx.fillRect(sx - bw / 2, barY + 1, bw * Math.max(0, m.hp / m.maxHp), 3);
      }

      ctx.restore();
      return;
    }
  }

  const baseTint =
    m.hurtFlash > 0
      ? '#ffffff'
      : m.chilledTimer > 0
        ? '#38bdf8'
        : m.poisonTimer > 0
          ? '#4ade80'
          : m.archetype === 'fallen'
            ? '#b91c1c'
            : m.archetype === 'zombie'
              ? '#5a7a22'
              : m.archetype === 'skeleton'
                ? '#d6d3d1'
                : m.archetype === 'archer'
                  ? '#581c87'
                  : m.archetype === 'mage'
                    ? '#312e81'
                    : m.archetype === 'brute'
                      ? '#7f1d1d'
                      : m.archetype === 'boss_andariel'
                        ? '#15803d'
                        : '#991b1b';

  ctx.translate(sx + lungeX, sy);
  ctx.scale(scale, scale);

  // Poisoned / Chilled aura indicators
  if (m.poisonTimer > 0) {
    ctx.fillStyle = 'rgba(74, 222, 128, 0.32)';
    ctx.beginPath();
    ctx.arc(-5 + Math.sin(time * 6) * 4, -22 - ((time * 16) % 14), 2.5, 0, Math.PI * 2);
    ctx.arc(6 + Math.cos(time * 5) * 3, -16 - ((time * 12 + 5) % 14), 2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Articulated legs with stride
  const lx = -4.5 - stride * 3.5 * flip;
  const rx = 4.5 + stride * 3.5 * flip;
  ctx.strokeStyle = m.archetype === 'skeleton' ? '#a8a29e' : '#1c1917';
  ctx.lineWidth = m.archetype === 'brute' || isBoss ? 4.8 : 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, -12 - bob);
  ctx.lineTo(lx, 0);
  ctx.moveTo(4, -12 - bob);
  ctx.lineTo(rx, 0);
  ctx.stroke();

  // Archetype-specific Diablo II 2.5D body, armor, and weapons
  if (m.archetype === 'boss_andariel') {
    // 4 animated barbed back tendrils
    ctx.strokeStyle = m.hurtFlash > 0 ? '#ffffff' : '#14532d';
    ctx.lineWidth = 2.8;
    for (const side of [-1, 1]) {
      const sway = Math.sin(time * 5 + side) * 3;
      ctx.beginPath();
      ctx.moveTo(side * 6, -28 - bob);
      ctx.quadraticCurveTo(side * 19, -42 - bob + sway, side * 23, -29 - bob);
      ctx.moveTo(side * 5, -33 - bob);
      ctx.quadraticCurveTo(side * 16, -49 - bob - sway, side * 19, -41 - bob);
      ctx.stroke();
    }
    const bodyG = ctx.createLinearGradient(-10, -36 - bob, 10, -10 - bob);
    bodyG.addColorStop(0, shadeHex(baseTint, 1.3));
    bodyG.addColorStop(1, shadeHex(baseTint, 0.5));
    ctx.fillStyle = m.hurtFlash > 0 ? '#ffffff' : bodyG;
    ctx.beginPath();
    ctx.moveTo(-9, -34 - bob);
    ctx.lineTo(9, -34 - bob);
    ctx.lineTo(7, -10 - bob);
    ctx.lineTo(-7, -10 - bob);
    ctx.closePath();
    ctx.fill();
  } else if (m.archetype === 'boss_diablo') {
    // Dorsal spikes behind shoulders
    ctx.fillStyle = '#1c1917';
    for (const sxOff of [-10, -4, 4, 10]) {
      ctx.beginPath();
      ctx.moveTo(sxOff - 2, -33 - bob);
      ctx.lineTo(sxOff, -44 - bob);
      ctx.lineTo(sxOff + 2, -33 - bob);
      ctx.closePath();
      ctx.fill();
    }
    const dGrad = ctx.createLinearGradient(-13, -38 - bob, 13, -10 - bob);
    dGrad.addColorStop(0, shadeHex(baseTint, 1.35));
    dGrad.addColorStop(1, shadeHex(baseTint, 0.45));
    ctx.fillStyle = m.hurtFlash > 0 ? '#ffffff' : dGrad;
    roundRect(ctx, -12, -35 - bob, 24, 24, 6);
    ctx.fill();
    // Blazing soulstone on Diablo's chest
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(0, -25 - bob, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (m.archetype === 'mage' || m.archetype === 'archer') {
    // Flared hooded robe / cloak
    ctx.fillStyle = m.hurtFlash > 0 ? '#ffffff' : baseTint;
    ctx.beginPath();
    ctx.moveTo(-8, -33 - bob);
    ctx.lineTo(8, -33 - bob);
    ctx.lineTo(11, -3 - bob);
    ctx.lineTo(-11, -3 - bob);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = m.archetype === 'mage' ? '#6366f1' : '#a855f7';
    ctx.lineWidth = 1.1;
    ctx.stroke();
  } else if (m.archetype === 'skeleton') {
    // Exposed spine & ribcage
    ctx.fillStyle = m.hurtFlash > 0 ? '#ffffff' : '#d6d3d1';
    ctx.fillRect(-1.5, -31 - bob, 3, 18);
    ctx.strokeStyle = m.hurtFlash > 0 ? '#ffffff' : '#e7e5e4';
    ctx.lineWidth = 1.8;
    for (let r = 0; r < 3; r++) {
      const ry = -29 + r * 4 - bob;
      ctx.beginPath();
      ctx.moveTo(-7, ry);
      ctx.quadraticCurveTo(0, ry + 2, 7, ry);
      ctx.stroke();
    }
    // Iron buckler shield on offhand
    ctx.fillStyle = '#57534e';
    ctx.strokeStyle = '#a8a29e';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(-9 * flip, -22 - bob, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    // Fallen / Zombie / Brute sculpted torso
    const w = m.archetype === 'brute' ? 12 : 9;
    const tGrad = ctx.createLinearGradient(-w, -33 - bob, w, -11 - bob);
    tGrad.addColorStop(0, shadeHex(baseTint, 1.25));
    tGrad.addColorStop(1, shadeHex(baseTint, 0.52));
    ctx.fillStyle = m.hurtFlash > 0 ? '#ffffff' : tGrad;
    roundRect(ctx, -w, -33 - bob, w * 2, 21, 5);
    ctx.fill();
    if (m.archetype === 'brute') {
      // Iron shoulder pauldrons
      ctx.fillStyle = '#44403c';
      ctx.beginPath();
      ctx.arc(-11, -30 - bob, 5, 0, Math.PI * 2);
      ctx.arc(11, -30 - bob, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Head / Horns / Hood
  const hy = -39 - bob;
  if (m.archetype === 'boss_diablo') {
    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-5, hy - 3);
    ctx.quadraticCurveTo(-15, hy - 14, -10, hy - 18);
    ctx.moveTo(5, hy - 3);
    ctx.quadraticCurveTo(15, hy - 14, 10, hy - 18);
    ctx.stroke();
  } else if (m.archetype === 'fallen') {
    // Pointed imp ears
    ctx.fillStyle = baseTint;
    ctx.beginPath();
    ctx.moveTo(-5, hy);
    ctx.lineTo(-12, hy - 5);
    ctx.lineTo(-4, hy - 4);
    ctx.moveTo(5, hy);
    ctx.lineTo(12, hy - 5);
    ctx.lineTo(4, hy - 4);
    ctx.fill();
  }

  ctx.fillStyle = m.hurtFlash > 0 ? '#ffffff' : m.archetype === 'skeleton' ? '#f5f5f4' : shadeHex(baseTint, 1.15);
  ctx.beginPath();
  ctx.arc(0, hy, m.archetype === 'brute' ? 7.2 : 6.2, 0, Math.PI * 2);
  ctx.fill();

  if (m.archetype === 'archer' || m.archetype === 'mage') {
    ctx.fillStyle = shadeHex(baseTint, 0.78);
    ctx.beginPath();
    ctx.arc(0, hy - 1, 7.0, Math.PI * 0.82, Math.PI * 2.18);
    ctx.fill();
  }

  // Glowing eyes facing direction
  const eyeShift = flip * 1.2;
  ctx.fillStyle =
    m.archetype === 'boss_diablo'
      ? '#fde047'
      : m.archetype === 'boss_andariel'
        ? '#4ade80'
        : m.archetype === 'mage'
          ? '#a5b4fc'
          : '#ef4444';
  ctx.fillRect(-2.8 + eyeShift, hy - 1, 2, 2);
  ctx.fillRect(0.8 + eyeShift, hy - 1, 2, 2);

  // Held weapon & synchronized attack swing
  ctx.save();
  ctx.translate(9 * flip, -24 - bob);
  const swingRot = isAttacking ? (-0.9 + atkProg * 2.1) * flip : 0.2 * flip;
  ctx.rotate(swingRot);
  if (m.archetype === 'archer') {
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-2 * flip, 0, 10, -Math.PI * 0.45, Math.PI * 0.45, flip < 0);
    ctx.stroke();
  } else if (m.archetype === 'mage') {
    ctx.strokeStyle = '#57534e';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.lineTo(0, -18);
    ctx.stroke();
    ctx.fillStyle = '#818cf8';
    ctx.beginPath();
    ctx.arc(0, -20, 3.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (m.archetype === 'brute') {
    ctx.fillStyle = '#57534e';
    ctx.fillRect(-1.5, -18, 3, 20);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(-5, -22, 10, 6);
  } else if (m.archetype === 'fallen' || m.archetype === 'skeleton') {
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.moveTo(-1.5, 0);
    ctx.lineTo(0, -16);
    ctx.lineTo(2, -1);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Amplify Damage overhead rotating sigil
  if (m.cursedTimer > 0) {
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, -53 - bob, 6.5, time * 3, time * 3 + Math.PI * 1.65);
    ctx.stroke();
  }

  // Mini HP bar above damaged / hovered monsters
  if (m.hp < m.maxHp || hovered) {
    const bw = 36;
    ctx.fillStyle = 'rgba(0,0,0,0.88)';
    ctx.fillRect(-bw / 2 - 1, -55 - bob, bw + 2, 5);
    ctx.fillStyle = m.rank === 'boss' ? '#f59e0b' : '#dc2626';
    ctx.fillRect(-bw / 2, -54 - bob, bw * Math.max(0, m.hp / m.maxHp), 3);
  }

  ctx.restore();
}

function drawMinionHealthBar(
  ctx: CanvasRenderingContext2D,
  min: MinionEntity,
  cx: number,
  topY: number
) {
  const bw = 32;
  const bh = 3;
  const ratio = min.maxHp > 0 ? Math.max(0, Math.min(1, min.hp / min.maxHp)) : 0;
  ctx.fillStyle = 'rgba(0,0,0,0.88)';
  ctx.fillRect(cx - bw / 2 - 1, topY - 1, bw + 2, bh + 2);
  ctx.fillStyle = ratio > 0.5 ? '#22c55e' : ratio > 0.25 ? '#facc15' : '#ef4444';
  ctx.fillRect(cx - bw / 2, topY, bw * ratio, bh);
}

export function drawMinion25D(
  ctx: CanvasRenderingContext2D,
  min: MinionEntity,
  sx: number,
  sy: number
) {
  ctx.save();
  const isAttacking = min.state === 'attack' || min.attackAnim > 0;
  const isHit = min.state === 'hit' || min.hurtFlash > 0;
  const isChasing = min.state === 'chase';
  const petSpec = D2_PET_CYCLE_SPEC[min.state];
  const petCycle = sampleD2FramePhase(min.animTime, petSpec.fps, petSpec.frames);
  const bob = Math.sin(petCycle.smoothProgress * Math.PI * 2) * (isChasing ? 2.2 : 1.4);
  const flip = min.dir === 1 || min.dir === 2 || min.dir === 3 ? -1 : 1;

  // Summoned Boss Pet (Thú Triệu Hồi) via Khống Chế skill
  if (min.kind === 'boss_pet') {
    const isDiablo = min.archetype === 'boss_diablo';
    const isHound = min.archetype === 'boss_hellhound';

    // Friendly golden-orange dominion aura ring
    ctx.fillStyle = isAttacking ? 'rgba(250, 204, 21, 0.22)' : 'rgba(249, 115, 22, 0.16)';
    ctx.beginPath();
    ctx.ellipse(sx, sy + 2, isDiablo ? 30 : 25, isDiablo ? 14 : 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = isAttacking ? '#fde047' : '#fb923c';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.beginPath();
    ctx.ellipse(sx, sy + 2, 22, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    let barY = sy - 108;
    const sheet = isDiablo
      ? getProcessedSpriteSheet(LORDOFTERROR_SHEET.url)
      : isHound
        ? getProcessedSpriteSheet(HELLHOUND_SHEET.url)
        : null;

    if (sheet && isDiablo) {
      const clip = isAttacking
        ? LORDOFTERROR_SHEET.attack
        : isChasing || min.moving
          ? LORDOFTERROR_SHEET.walk
          : LORDOFTERROR_SHEET.idle;
      const frameCol = isAttacking
        ? Math.min(clip.frames - 1, Math.floor((1 - Math.max(0, min.attackAnim) / D2_MINION_ATK_SECONDS) * clip.frames))
        : Math.floor(min.animTime * clip.fps) % clip.frames;
      const targetH = 136;
      const sc = targetH / LORDOFTERROR_SHEET.cellH;
      ctx.save();
      ctx.translate(sx, sy + 4);
      ctx.scale(flip, 1);
      ctx.drawImage(
        isHit ? sheet.hitCanvas : sheet.canvas,
        frameCol * LORDOFTERROR_SHEET.cellW,
        clip.row * LORDOFTERROR_SHEET.cellH,
        LORDOFTERROR_SHEET.cellW,
        LORDOFTERROR_SHEET.cellH,
        -LORDOFTERROR_SHEET.anchorX * sc,
        -LORDOFTERROR_SHEET.anchorY * sc,
        LORDOFTERROR_SHEET.cellW * sc,
        targetH
      );
      ctx.restore();
      barY = sy - 128;
    } else if (sheet && isHound) {
      const clip = isAttacking
        ? HELLHOUND_SHEET.attack
        : isChasing || min.moving
          ? HELLHOUND_SHEET.walk
          : HELLHOUND_SHEET.idle;
      const frameCol = isAttacking
        ? Math.min(clip.frames - 1, Math.floor((1 - Math.max(0, min.attackAnim) / D2_MINION_ATK_SECONDS) * clip.frames))
        : Math.floor(min.animTime * clip.fps) % clip.frames;
      const targetH = 114;
      const sc = targetH / HELLHOUND_SHEET.cellH;
      ctx.save();
      ctx.translate(sx, sy + 4);
      ctx.scale(flip, 1);
      ctx.drawImage(
        isHit ? sheet.hitCanvas : sheet.canvas,
        frameCol * HELLHOUND_SHEET.cellW,
        clip.row * HELLHOUND_SHEET.cellH,
        HELLHOUND_SHEET.cellW,
        HELLHOUND_SHEET.cellH,
        -HELLHOUND_SHEET.anchorX * sc,
        -HELLHOUND_SHEET.anchorY * sc,
        HELLHOUND_SHEET.cellW * sc,
        targetH
      );
      ctx.restore();
      barY = sy - 102;
    } else {
      // Fallback for Andariel / other boss pets
      ctx.fillStyle = isHit ? '#fca5a5' : '#16a34a';
      ctx.beginPath();
      ctx.ellipse(sx, sy - 34 - bob, 16, 28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(sx, sy - 64 - bob, 9, 0, Math.PI * 2);
      ctx.fill();
      barY = sy - 86 - bob;
    }

    // Overhead HP Bar + Name + Level badge for Summoned Boss Pet
    const bw = 66;
    const bh = 6;
    const ratio = min.maxHp > 0 ? Math.max(0, Math.min(1, min.hp / min.maxHp)) : 0;
    ctx.fillStyle = 'rgba(0,0,0,0.92)';
    ctx.fillRect(sx - bw / 2 - 1, barY - 1, bw + 2, bh + 2);
    ctx.fillStyle = ratio > 0.5 ? '#22c55e' : ratio > 0.25 ? '#facc15' : '#ef4444';
    ctx.fillRect(sx - bw / 2, barY, bw * ratio, bh);

    const petLabel = `${min.name} · Cấp ${min.level ?? 1}`;
    ctx.font = '700 10px "Inter", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0,0,0,0.9)';
    ctx.fillText(petLabel, sx + 1, barY - 4);
    ctx.fillStyle = '#fde68a';
    ctx.fillText(petLabel, sx, barY - 5);

    ctx.restore();
    return;
  }

  // Xương Triệu Hồi friendly spectral bone aura ring & orbiting bone sparks
  ctx.fillStyle = isAttacking ? 'rgba(250, 204, 21, 0.14)' : 'rgba(203, 213, 225, 0.14)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 1, 17, 8.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = isAttacking ? 'rgba(250, 204, 21, 0.85)' : 'rgba(203, 213, 225, 0.72)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.fillStyle = '#e2e8f0';
  for (let i = 0; i < 2; i++) {
    const a = min.animTime * 3.5 + i * Math.PI;
    ctx.beginPath();
    ctx.arc(sx + Math.cos(a) * 16, sy + 1 + Math.sin(a) * 8, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 1, 13, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();

  const skelSheet = getProcessedSpriteSheet(SKELETON_SHEET.url);
  if (skelSheet) {
    const dirRow = Math.max(0, Math.min(7, min.dir));
    let clip: { startCol: number; frames: number; fps: number } = SKELETON_SHEET.idle;
    let frameOffset = 0;

    if (isAttacking) {
      clip = SKELETON_SHEET.attack;
      const rawAtkProg =
        min.attackAnim > 0
          ? Math.max(0, Math.min(0.999, 1 - min.attackAnim / D2_MINION_ATK_SECONDS))
          : 0;
      frameOffset = Math.floor(rawAtkProg * clip.frames);
    } else if (isChasing || min.moving) {
      clip = SKELETON_SHEET.walk;
      frameOffset = Math.floor(min.animTime * clip.fps) % clip.frames;
    } else {
      clip = SKELETON_SHEET.idle;
      frameOffset = Math.floor(min.animTime * clip.fps) % clip.frames;
    }

    const srcCol = clip.startCol + frameOffset;
    const targetH = 100;
    const sc = targetH / SKELETON_SHEET.cellH;
    const drawW = SKELETON_SHEET.cellW * sc;
    const drawH = targetH;

    ctx.drawImage(
      isHit ? skelSheet.hitCanvas : skelSheet.canvas,
      srcCol * SKELETON_SHEET.cellW,
      dirRow * SKELETON_SHEET.cellH,
      SKELETON_SHEET.cellW,
      SKELETON_SHEET.cellH,
      sx - SKELETON_SHEET.anchorX * sc,
      sy + 2 - SKELETON_SHEET.anchorY * sc,
      drawW,
      drawH
    );

    drawMinionHealthBar(ctx, min, sx, sy - 69);

    ctx.restore();
    return;
  }

  ctx.fillStyle = isHit ? '#fca5a5' : '#e7e5e4';
  roundRect(ctx, sx - 6, sy - 27 - bob, 12, 15, 3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(sx, sy - 33 - bob, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = isAttacking ? '#facc15' : '#4ade80';
  ctx.fillRect(sx - 2.5, sy - 34 - bob, 1.8, 1.8);
  ctx.fillRect(sx + 1, sy - 34 - bob, 1.8, 1.8);

  // Sword slash angle by PetActionState
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  if (isAttacking) {
    ctx.moveTo(sx + 6 * flip, sy - 24 - bob);
    ctx.lineTo(sx + 18 * flip, sy - 16 - bob);
  } else {
    ctx.moveTo(sx + 7 * flip, sy - 22 - bob);
    ctx.lineTo(sx + 15 * flip, sy - 34 - bob);
  }
  ctx.stroke();

  drawMinionHealthBar(ctx, min, sx, sy - 46 - bob);

  ctx.restore();
}

export function drawProjectileSprite(
  ctx: CanvasRenderingContext2D,
  p: Projectile,
  sx: number,
  sy: number,
  time: number
) {
  ctx.save();
  if (p.visual === 'hammer') {
    ctx.translate(sx, sy);
    ctx.rotate(time * 18);
    ctx.shadowColor = '#facc15';
    ctx.shadowBlur = 14;
    // Spinning holy trail arc
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.55)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 1.15);
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(-2.5, -10, 5, 20);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(-9, -11, 18, 7);
    ctx.restore();
    return;
  }

  const colorMap: Record<Projectile['visual'], string> = {
    fireball: '#f97316',
    icebolt: '#38bdf8',
    bonespear: '#fbbf24',
    lightning: '#fbbf24',
    hammer: '#d97706',
    arrow: '#d6d3d1',
    demonbolt: '#ef4444',
    holybolt: '#fde047',
  };
  const color = ELEMENT_SPRITE_COLORS[p.element] ?? colorMap[p.visual];
  ctx.shadowColor = color;
  ctx.shadowBlur = 12;

  const rotAngle = Math.atan2(p.vy, p.vx);

  if (p.visual === 'bonespear') {
    ctx.translate(sx, sy);
    ctx.rotate(rotAngle);
    // Spectral bone spear tail
    const tail = ctx.createLinearGradient(-22, 0, 14, 0);
    tail.addColorStop(0, 'rgba(251, 191, 36, 0)');
    tail.addColorStop(1, '#fef3c7');
    ctx.fillStyle = tail;
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(-22, -4.5);
    ctx.lineTo(-14, 0);
    ctx.lineTo(-22, 4.5);
    ctx.closePath();
    ctx.fill();
  } else if (p.visual === 'arrow') {
    ctx.translate(sx, sy);
    ctx.rotate(rotAngle);
    ctx.strokeStyle = '#d6d3d1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-11, 0);
    ctx.lineTo(10, 0);
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(13, 0);
    ctx.lineTo(7, -3.5);
    ctx.lineTo(7, 3.5);
    ctx.closePath();
    ctx.fill();
  } else if (p.visual === 'icebolt') {
    ctx.translate(sx, sy);
    ctx.rotate(rotAngle);
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(-6, -4.5);
    ctx.lineTo(-12, 0);
    ctx.lineTo(-6, 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(-3, -2);
    ctx.lineTo(-3, 2);
    ctx.closePath();
    ctx.fill();
  } else if (p.visual === 'fireball' || p.visual === 'demonbolt') {
    ctx.translate(sx, sy);
    ctx.rotate(rotAngle);
    const tailGrad = ctx.createLinearGradient(-20, 0, 8, 0);
    tailGrad.addColorStop(0, 'rgba(0,0,0,0)');
    tailGrad.addColorStop(1, color);
    ctx.fillStyle = tailGrad;
    ctx.beginPath();
    ctx.moveTo(-20, -2);
    ctx.lineTo(2, -7);
    ctx.lineTo(2, 7);
    ctx.lineTo(-20, 2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, p.visual === 'fireball' ? 8 : 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.visual === 'demonbolt' ? '#fef08a' : '#ffffff';
    ctx.beginPath();
    ctx.arc(2, 0, 3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(sx, sy, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
