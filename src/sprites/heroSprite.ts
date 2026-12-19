import { getSkinById } from '../data/characterSkins';
import { resolveHeroActionState, toDirection4 } from '../logic/characterStateMachine';
import { D2_BUFF_SECONDS, D2_HERO_CYCLE_SPEC, sampleD2FramePhase } from '../logic/d2Clock';
import { Direction4, HeroActionState, HeroState, PartnerState } from '../types/game';
import { ELEMENT_SPRITE_COLORS, roundRect, shadeHex } from './canvasUtils';
import { getProcessedSprite, getProcessedSpriteSheet } from './spriteSheetCache';

export interface HeroAnimPose {
  state: HeroActionState;
  dir4: Direction4;
  frameIndex: number;
  frameCount: number;
  isMoving: boolean;
  isHit: boolean;
  isBuffing: boolean;
  stride: number;
  bob: number;
  recoilX: number;
  facingLeft: boolean;
  facingUp: boolean;
  flip: 1 | -1;
  swingAngle: number;
  attackProgress: number;
}

export function computeHeroAnimPose(hero: HeroState, time: number): HeroAnimPose {
  const state = hero.actionState ?? resolveHeroActionState(hero);
  const dir = hero.dir;
  const dir4 = toDirection4(dir);
  const facingLeft = dir === 1 || dir === 2 || dir === 3;
  const facingUp = dir === 3 || dir === 4 || dir === 5;
  const flip: 1 | -1 = facingLeft ? -1 : 1;

  const isMoving =
    state === 'move' ||
    ((state === 'attack' || state === 'buff' || state === 'hit') &&
      (hero.path.length > 0 || Math.hypot(hero.vx, hero.vy) > 0.05));
  const isHit = state === 'hit' || hero.hurtFlash > 0;
  const isBuffing = state === 'buff' || hero.buffAnimTimer > 0;

  const cycleSpec = D2_HERO_CYCLE_SPEC[state];
  const activeFps = state === 'move' ? (hero.isRunning ? 22 : 14) : cycleSpec.fps;
  const sampleElapsed = state === 'idle' ? time : hero.animTime;
  const frameSample = sampleD2FramePhase(sampleElapsed, activeFps, cycleSpec.frames);

  const stridePhase = frameSample.smoothProgress * Math.PI * 2;
  const stride = isMoving ? Math.sin(stridePhase) : 0;
  const bob = isMoving
    ? Math.abs(Math.cos(stridePhase)) * (hero.isRunning ? 2.6 : 1.7)
    : Math.sin(frameSample.steppedProgress * Math.PI * 2) * 1.05;

  const recoilX = isHit ? -2.8 * flip : 0;

  const rawAtkProg =
    hero.attackAnimTimer > 0
      ? Math.max(0, Math.min(1, 1 - hero.attackAnimTimer / Math.max(0.08, hero.attackAnimDuration)))
      : 0;
  // Quantize to Diablo II discrete attack frames so weapon swing beats with 25Hz FPA
  const atkFrames = D2_HERO_CYCLE_SPEC.attack.frames;
  const attackProgress =
    hero.attackAnimTimer > 0
      ? Math.min(1, Math.floor(rawAtkProg * atkFrames) / atkFrames + 0.06)
      : 0;

  const swingAngle =
    hero.attackAnimTimer > 0
      ? (-0.85 + attackProgress * 2.2) * flip
      : isBuffing
        ? -0.35 * flip
        : (0.26 + stride * 0.14) * flip;

  return {
    state,
    dir4,
    frameIndex: frameSample.frameIndex,
    frameCount: frameSample.frameCount,
    isMoving,
    isHit,
    isBuffing,
    stride,
    bob,
    recoilX,
    facingLeft,
    facingUp,
    flip,
    swingAngle,
    attackProgress,
  };
}

export function drawHero25D(
  ctx: CanvasRenderingContext2D,
  hero: HeroState,
  sx: number,
  sy: number,
  time: number
) {
  ctx.save();
  const skin = getSkinById(hero.skinId, hero.heroClass);
  const {
    state,
    isMoving,
    isHit,
    isBuffing,
    stride,
    bob,
    recoilX,
    facingUp,
    flip,
    swingAngle,
    attackProgress,
  } = computeHeroAnimPose(hero, time);

  if (state === 'dead') {
    ctx.globalAlpha = 0.65;
  }

  const rx = sx + recoilX;
  const weaponEl = hero.equipment.weapon?.glowElement;
  const weaponSlashColor =
    (weaponEl ? ELEMENT_SPRITE_COLORS[weaponEl] : undefined) ?? skin.weaponGlow;

  // Diablo II Aura / Buff Rune Circle on ground
  if (hero.activeAuraId === 'pal_holy_fire' || isBuffing) {
    const pulse = 0.65 + Math.sin(time * 6.28) * 0.2;
    const auraColor =
      hero.activeAuraId === 'pal_holy_fire'
        ? `rgba(249, 115, 22, ${pulse})`
        : `rgba(250, 204, 21, ${pulse})`;
    const radX = isBuffing ? 34 : 30;
    const radY = isBuffing ? 17 : 15;

    ctx.fillStyle =
      hero.activeAuraId === 'pal_holy_fire'
        ? `rgba(234, 88, 12, ${pulse * 0.14})`
        : `rgba(250, 204, 21, ${pulse * 0.14})`;
    ctx.beginPath();
    ctx.ellipse(rx, sy + 1, radX, radY, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = auraColor;
    ctx.lineWidth = isBuffing ? 2.6 : 2.0;
    ctx.stroke();

    // Rotating 4 cardinal rune ticks around the D2 aura
    ctx.fillStyle = hero.activeAuraId === 'pal_holy_fire' ? '#fde047' : '#fef08a';
    for (let i = 0; i < 4; i++) {
      const a = time * 2.4 + (i * Math.PI) / 2;
      const gx = rx + Math.cos(a) * radX;
      const gy = sy + 1 + Math.sin(a) * radY;
      ctx.beginPath();
      ctx.arc(gx, gy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Movement dust / hoof puffs behind hero
  if (isMoving) {
    for (let i = 0; i < 2; i++) {
      const phase = ((time * (hero.isRunning ? 5.5 : 3.5) + i * 0.5) % 1);
      const dxOff = -flip * (6 + phase * 18);
      const dyOff = 2 - phase * 6;
      ctx.fillStyle = `rgba(180, 165, 140, ${(1 - phase) * 0.28})`;
      ctx.beginPath();
      ctx.arc(rx + dxOff, sy + dyOff, 2.2 + phase * 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Soft 2.5D ground contact shadow (breathes subtly with bob)
  const sheetSpec = skin.spriteSheet;
  const processedSheet = sheetSpec ? getProcessedSpriteSheet(sheetSpec.url) : null;
  const processedSprite =
    !sheetSpec && skin.spriteUrl ? getProcessedSprite(skin.spriteUrl) : null;
  const shadowScale = 1 - Math.min(0.14, Math.abs(bob) * 0.03);
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.beginPath();
  ctx.ellipse(
    rx,
    sy + 2,
    (processedSprite ? 26 : processedSheet ? 19 : 18) * shadowScale,
    (processedSprite ? 12 : processedSheet ? 9.5 : 9) * shadowScale,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();

  // Multi-direction animated sprite sheet renderer (e.g. Necromancer 8-dir IDLE/WALK/SUMMON/CAST)
  if (sheetSpec && processedSheet) {
    const dirRow = Math.max(0, Math.min(7, hero.dir));
    let clip = sheetSpec.animations.idle;
    let frameOffset = 0;

    if (state === 'dead') {
      if (sheetSpec.animations.die) {
        clip = sheetSpec.animations.die;
        frameOffset = clip.frames - 1;
      } else {
        clip = sheetSpec.animations.idle;
        frameOffset = 0;
      }
    } else if (hero.attackAnimTimer > 0) {
      clip = sheetSpec.animations.attack;
      const rawAtkProg = Math.max(
        0,
        Math.min(0.999, 1 - hero.attackAnimTimer / Math.max(0.08, hero.attackAnimDuration))
      );
      frameOffset = Math.floor(rawAtkProg * clip.frames);
    } else if (isBuffing) {
      clip = sheetSpec.animations.buff;
      const rawBuffProg = Math.max(
        0,
        Math.min(0.999, 1 - hero.buffAnimTimer / Math.max(0.12, D2_BUFF_SECONDS))
      );
      frameOffset = Math.floor(rawBuffProg * clip.frames);
    } else if (isMoving) {
      clip = sheetSpec.animations.move;
      const activeFps = hero.isRunning ? clip.fps * 1.2 : clip.fps * 0.8;
      frameOffset = Math.floor(hero.animTime * activeFps) % clip.frames;
    } else {
      clip = sheetSpec.animations.idle;
      frameOffset = Math.floor(time * clip.fps) % clip.frames;
    }

    const srcCol = clip.startCol + frameOffset;
    const srcX = srcCol * sheetSpec.cellW;
    const srcY = dirRow * sheetSpec.cellH;
    const scale = sheetSpec.targetHeight / sheetSpec.cellH;
    const drawW = sheetSpec.cellW * scale;
    const drawH = sheetSpec.cellH * scale;
    const anchorDrawX = sheetSpec.anchorX * scale;
    const anchorDrawY = sheetSpec.anchorY * scale;

    ctx.save();
    ctx.translate(rx, sy + 2);
    if (state === 'dead') {
      ctx.rotate(-0.45 * flip);
    }
    const imgToDraw = isHit ? processedSheet.hitCanvas : processedSheet.canvas;
    ctx.drawImage(
      imgToDraw,
      srcX,
      srcY,
      sheetSpec.cellW,
      sheetSpec.cellH,
      -anchorDrawX,
      -anchorDrawY,
      drawW,
      drawH
    );
    ctx.restore();
    ctx.restore();
    return;
  }

  if (processedSprite) {
    const targetH = 88;
    const scale = targetH / processedSprite.height;
    const drawW = processedSprite.width * scale;
    const drawH = targetH;

    const lungeX = hero.attackAnimTimer > 0 ? Math.sin(attackProgress * Math.PI) * 8 * flip : 0;
    const buffLift = isBuffing ? -3.5 : 0;
    const gallopTilt = state === 'dead' ? -0.35 * flip : stride * 0.045;

    ctx.save();
    ctx.translate(rx + lungeX, sy + 3 - bob * 1.35 + buffLift);
    ctx.scale(flip, 1);
    ctx.rotate(gallopTilt);
    const imgToDraw = isHit ? processedSprite.hitCanvas : processedSprite.canvas;
    ctx.drawImage(imgToDraw, -drawW / 2, -drawH, drawW, drawH);

    // Multi-layered Diablo II Attack Crescent Arc
    if (hero.attackAnimTimer > 0) {
      const slashAlpha = Math.sin(attackProgress * Math.PI);
      const startAng = -Math.PI * 0.48 + attackProgress * 0.68;
      const endAng = Math.PI * 0.28 + attackProgress * 0.68;

      ctx.strokeStyle = weaponSlashColor;
      ctx.globalAlpha = slashAlpha * 0.62;
      ctx.lineWidth = 7.5;
      ctx.shadowColor = weaponSlashColor;
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(10, -44, 26, startAng, endAng);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.globalAlpha = slashAlpha * 0.92;
      ctx.lineWidth = 2.4;
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.arc(10, -44, 26, startAng + 0.08, endAng);
      ctx.stroke();
    }

    ctx.restore();
    ctx.restore();
    return;
  }

  sx = rx;

  const armor = hero.equipment.armor;
  const helm = hero.equipment.helm;
  const weapon = hero.equipment.weapon;
  const offhand = hero.equipment.offhand;

  const armorColor = armor?.tintColor ?? skin.primaryColor;
  const trimColor = skin.trimColor;
  const capeColor = skin.cloakColor;

  // Flowing Cloak behind torso (with gold/arcane hem trim)
  if (!facingUp) {
    ctx.fillStyle = capeColor;
    ctx.beginPath();
    ctx.moveTo(sx - 9 * flip, sy - 37 - bob);
    ctx.lineTo(sx - 18 * flip, sy - 7 - bob + stride * 2.4);
    ctx.lineTo(sx + 8 * flip, sy - 5 - bob - stride * 1.5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = trimColor;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  // Articulated Legs & Greaves
  const leftFootX = sx - 5 - stride * 5.5 * flip;
  const rightFootX = sx + 5 + stride * 5.5 * flip;
  ctx.lineCap = 'round';
  ctx.lineWidth = 5.5;
  ctx.strokeStyle = '#1c1917';
  ctx.beginPath();
  ctx.moveTo(sx - 4.5, sy - 16 - bob);
  ctx.lineTo(leftFootX, sy - 1);
  ctx.moveTo(sx + 4.5, sy - 16 - bob);
  ctx.lineTo(rightFootX, sy - 1);
  ctx.stroke();

  // Shin armor plates
  ctx.strokeStyle = shadeHex(armorColor, 0.88);
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(sx - 4.5, sy - 11 - bob);
  ctx.lineTo(leftFootX, sy - 2);
  ctx.moveTo(sx + 4.5, sy - 11 - bob);
  ctx.lineTo(rightFootX, sy - 2);
  ctx.stroke();

  // Boots with trim
  ctx.fillStyle = hero.equipment.boots?.tintColor ?? '#44403c';
  roundRect(ctx, leftFootX - 3.5, sy - 4, 7, 5, 1.5);
  ctx.fill();
  roundRect(ctx, rightFootX - 3.5, sy - 4, 7, 5, 1.5);
  ctx.fill();

  // Sculpted 2.5D Torso Armor / Robe
  const torsoGrad = ctx.createLinearGradient(sx - 13, sy - 40 - bob, sx + 13, sy - 12 - bob);
  torsoGrad.addColorStop(0, shadeHex(armorColor, 1.32));
  torsoGrad.addColorStop(0.55, armorColor);
  torsoGrad.addColorStop(1, shadeHex(armorColor, 0.45));
  ctx.fillStyle = isHit ? '#ef4444' : torsoGrad;

  if (armor?.armorVisual === 'robe' || skin.chestEmblem === 'shroud') {
    ctx.beginPath();
    ctx.moveTo(sx - 10, sy - 38 - bob);
    ctx.lineTo(sx + 10, sy - 38 - bob);
    ctx.lineTo(sx + 14, sy - 5 - bob);
    ctx.lineTo(sx - 14, sy - 5 - bob);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = trimColor;
    ctx.lineWidth = 1.1;
    ctx.stroke();
  } else {
    roundRect(ctx, sx - 11, sy - 39 - bob, 22, 24, 5);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.65)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }

  // Skin-specific Chest Emblem (Templar Cross, Bone Ribs, Arcane Runes)
  if (!facingUp) {
    if (skin.chestEmblem === 'cross') {
      ctx.fillStyle = skin.secondaryColor;
      ctx.fillRect(sx - 5.5, sy - 36 - bob, 11, 20);
      ctx.fillStyle = trimColor;
      ctx.fillRect(sx - 1.2, sy - 34 - bob, 2.4, 12);
      ctx.fillRect(sx - 4, sy - 30 - bob, 8, 2.2);
    } else if (skin.chestEmblem === 'ribs') {
      ctx.strokeStyle = '#e7e5e4';
      ctx.lineWidth = 1.6;
      for (let r = 0; r < 3; r++) {
        const ry = sy - 34 + r * 4.2 - bob;
        ctx.beginPath();
        ctx.moveTo(sx - 7, ry);
        ctx.quadraticCurveTo(sx, ry + 2.2, sx + 7, ry);
        ctx.stroke();
      }
    } else if (skin.chestEmblem === 'runes') {
      ctx.fillStyle = skin.secondaryColor;
      ctx.fillRect(sx - 3.5, sy - 36 - bob, 7, 19);
      ctx.strokeStyle = trimColor;
      ctx.lineWidth = 1.1;
      ctx.strokeRect(sx - 3.5, sy - 36 - bob, 7, 19);
    }
  }

  // Ornate Shoulder Pauldrons
  const py = sy - 35 - bob;
  ctx.fillStyle = shadeHex(armorColor, 1.38);
  ctx.strokeStyle = trimColor;
  ctx.lineWidth = 1.2;
  for (const side of [-1, 1]) {
    const px = sx + side * 11.5;
    ctx.beginPath();
    ctx.arc(px, py, 5.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (skin.pauldronStyle === 'spiked') {
      ctx.fillStyle = trimColor;
      ctx.beginPath();
      ctx.moveTo(px - 2, py - 5);
      ctx.lineTo(px + side * 2, py - 11);
      ctx.lineTo(px + 2, py - 5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = shadeHex(armorColor, 1.38);
    } else if (skin.pauldronStyle === 'skull') {
      ctx.fillStyle = '#d6d3d1';
      ctx.beginPath();
      ctx.arc(px, py - 1, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = skin.weaponGlow;
      ctx.fillRect(px - 1.5, py - 1.5, 1.2, 1.2);
      ctx.fillRect(px + 0.5, py - 1.5, 1.2, 1.2);
      ctx.fillStyle = shadeHex(armorColor, 1.38);
    }
  }

  // Belt & Buckle
  ctx.fillStyle = '#451a03';
  ctx.fillRect(sx - 10, sy - 20 - bob, 20, 3.5);
  ctx.fillStyle = trimColor;
  ctx.fillRect(sx - 2.5, sy - 20.5 - bob, 5, 4.5);

  // Offhand (Heraldic Shield / Glowing Orb / Shrunken Skull)
  if (offhand) {
    const ox = sx - 14 * flip;
    const oy = sy - 26 - bob;
    if (offhand.offhandVisual === 'shield') {
      ctx.fillStyle = offhand.tintColor ?? skin.secondaryColor;
      ctx.strokeStyle = trimColor;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(ox - 7, oy - 9);
      ctx.lineTo(ox + 7, oy - 9);
      ctx.lineTo(ox + 6, oy + 4);
      ctx.lineTo(ox, oy + 12);
      ctx.lineTo(ox - 6, oy + 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = trimColor;
      ctx.beginPath();
      ctx.arc(ox, oy - 1, 2.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (offhand.offhandVisual === 'orb') {
      ctx.save();
      ctx.shadowColor = skin.weaponGlow;
      ctx.shadowBlur = 12;
      ctx.fillStyle = skin.weaponGlow;
      ctx.beginPath();
      ctx.arc(ox, oy - 3 + Math.sin(time * 5) * 2.2, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ox - 1.5, oy - 4.5 + Math.sin(time * 5) * 2.2, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (offhand.offhandVisual === 'head') {
      ctx.save();
      ctx.shadowColor = skin.weaponGlow;
      ctx.shadowBlur = 8;
      ctx.fillStyle = '#d6d3d1';
      ctx.beginPath();
      ctx.arc(ox, oy, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = skin.weaponGlow;
      ctx.fillRect(ox - 2, oy - 1, 1.5, 1.5);
      ctx.fillRect(ox + 0.8, oy - 1, 1.5, 1.5);
      ctx.restore();
    }
  }

  // Weapon + Attack Swing Arc
  ctx.save();
  ctx.translate(sx + 12 * flip, sy - 27 - bob);
  ctx.rotate(swingAngle);

  const wVisual = weapon?.weaponVisual ?? 'unarmed';
  const wColor = weapon?.tintColor ?? '#e2e8f0';
  ctx.shadowColor = weapon?.glowElement
    ? ELEMENT_SPRITE_COLORS[weapon.glowElement] ?? skin.weaponGlow
    : skin.weaponGlow;
  ctx.shadowBlur = 10;

  if (wVisual === 'sword') {
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-1.5, -2, 3, 7);
    ctx.fillStyle = trimColor;
    ctx.fillRect(-5.5, -3.5, 11, 2.8);
    ctx.fillStyle = wColor;
    ctx.beginPath();
    ctx.moveTo(-2.2, -3.5);
    ctx.lineTo(0, -27);
    ctx.lineTo(2.2, -3.5);
    ctx.closePath();
    ctx.fill();
  } else if (wVisual === 'axe') {
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-1.5, -23, 3, 27);
    ctx.fillStyle = wColor;
    ctx.beginPath();
    ctx.moveTo(0, -23);
    ctx.lineTo(11 * flip, -20);
    ctx.lineTo(9 * flip, -10);
    ctx.lineTo(0, -14);
    ctx.closePath();
    ctx.fill();
  } else if (wVisual === 'mace') {
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-1.5, -20, 3, 24);
    ctx.fillStyle = trimColor;
    ctx.beginPath();
    ctx.arc(0, -21, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = skin.weaponGlow;
    ctx.beginPath();
    ctx.arc(0, -21, 2.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (wVisual === 'staff' || wVisual === 'wand') {
    const len = wVisual === 'staff' ? 30 : 20;
    ctx.fillStyle = wVisual === 'wand' ? '#e7e5e4' : '#713f12';
    ctx.fillRect(-1.6, -len, 3.2, len + 5);
    ctx.fillStyle = skin.weaponGlow;
    ctx.beginPath();
    ctx.arc(0, -len - 2.5, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (wVisual === 'scythe') {
    ctx.fillStyle = '#44403c';
    ctx.fillRect(-1.6, -28, 3.2, 32);
    ctx.strokeStyle = wColor;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(7 * flip, -21, 11, Math.PI * 0.85, Math.PI * 1.82);
    ctx.stroke();
  }
  ctx.restore();

  // Head & Detailed Helm / Crown / Hood / Death Mask
  const hy = sy - 46 - bob;
  ctx.fillStyle = hero.heroClass === 'necromancer' ? '#d6ccc2' : '#e7c29f';
  ctx.beginPath();
  ctx.arc(sx, hy, 7.2, 0, Math.PI * 2);
  ctx.fill();

  const helmVis = helm?.helmVisual ?? 'none';
  const helmTint = helm?.tintColor ?? skin.primaryColor;
  if (helmVis === 'none') {
    if (skin.defaultHelmStyle === 'chainmail') {
      ctx.fillStyle = '#71717a';
      ctx.beginPath();
      ctx.arc(sx, hy - 1, 7.8, Math.PI * 0.85, Math.PI * 2.15);
      ctx.fill();
    } else if (skin.defaultHelmStyle === 'crown' || skin.defaultHelmStyle === 'circlet') {
      ctx.fillStyle = trimColor;
      ctx.beginPath();
      ctx.moveTo(sx - 7, hy - 3);
      ctx.lineTo(sx - 5, hy - 11);
      ctx.lineTo(sx, hy - 13);
      ctx.lineTo(sx + 5, hy - 11);
      ctx.lineTo(sx + 7, hy - 3);
      ctx.closePath();
      ctx.fill();
    } else if (skin.defaultHelmStyle === 'hood') {
      ctx.fillStyle = skin.primaryColor;
      ctx.beginPath();
      ctx.arc(sx, hy - 1, 8.6, Math.PI * 0.8, Math.PI * 2.2);
      ctx.fill();
      ctx.strokeStyle = trimColor;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    } else if (skin.defaultHelmStyle === 'death_mask') {
      ctx.fillStyle = '#d6d3d1';
      ctx.beginPath();
      ctx.arc(sx, hy, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = skin.weaponGlow;
      ctx.fillRect(sx - 3.2, hy - 1.5, 2, 2);
      ctx.fillRect(sx + 1.2, hy - 1.5, 2, 2);
    } else {
      ctx.fillStyle = skin.defaultHelmStyle === 'hair_silver' ? '#e5e7eb' : '#292524';
      ctx.beginPath();
      ctx.arc(sx, hy - 2, 7.8, Math.PI * 0.9, Math.PI * 2.1);
      ctx.fill();
    }
  } else if (helmVis === 'cap' || helmVis === 'hood') {
    ctx.fillStyle = helmTint;
    ctx.beginPath();
    ctx.arc(sx, hy - 1, 8.2, Math.PI * 0.88, Math.PI * 2.12);
    ctx.fill();
  } else if (helmVis === 'helm' || helmVis === 'skull') {
    ctx.fillStyle = helmTint;
    ctx.beginPath();
    ctx.arc(sx, hy, 8.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#09090b';
    ctx.fillRect(sx - 4.5, hy - 1, 9, 2.2);
  } else if (helmVis === 'crown') {
    ctx.fillStyle = helmTint;
    ctx.beginPath();
    ctx.moveTo(sx - 7.5, hy - 3);
    ctx.lineTo(sx - 6, hy - 12);
    ctx.lineTo(sx - 2, hy - 7);
    ctx.lineTo(sx, hy - 13);
    ctx.lineTo(sx + 2, hy - 7);
    ctx.lineTo(sx + 6, hy - 12);
    ctx.lineTo(sx + 7.5, hy - 3);
    ctx.closePath();
    ctx.fill();
  }

  // Cape over torso if facing up
  if (facingUp) {
    ctx.fillStyle = capeColor;
    ctx.beginPath();
    ctx.moveTo(sx - 10, sy - 37 - bob);
    ctx.lineTo(sx + 10, sy - 37 - bob);
    ctx.lineTo(sx + 13, sy - 7 - bob);
    ctx.lineTo(sx - 13, sy - 7 - bob);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = trimColor;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  ctx.restore();
}

export function drawPartner25D(
  ctx: CanvasRenderingContext2D,
  partner: PartnerState,
  sx: number,
  sy: number,
  time: number
) {
  ctx.save();

  if (partner.dead) {
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.beginPath();
    ctx.ellipse(sx, sy + 2, 16, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '700 10px "Inter", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0,0,0,0.85)';
    ctx.fillText(`${partner.name} (Gục ngã)`, sx + 1, sy - 10);
    ctx.fillStyle = '#fca5a5';
    ctx.fillText(`${partner.name} (Gục ngã)`, sx, sy - 11);
    ctx.restore();
    return;
  }

  // Friendly cyan/emerald partner aura ring on the ground
  const accent =
    partner.heroClass === 'paladin'
      ? 'rgba(250, 204, 21, 0.7)'
      : partner.heroClass === 'sorceress'
        ? 'rgba(56, 189, 248, 0.75)'
        : 'rgba(74, 222, 128, 0.75)';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(sx, sy + 2, 18, 9, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Reuse hero renderer with a lightweight proxy HeroState
  const proxyHero: HeroState = {
    name: partner.name,
    heroClass: partner.heroClass,
    skinId: partner.skinId,
    level: partner.level,
    xp: partner.xp,
    xpToNext: partner.xpToNext,
    hp: partner.hp,
    mana: 100,
    stamina: 100,
    gold: 0,
    statPoints: 0,
    skillPoints: 0,
    baseAttrs: { str: 20, dex: 20, vit: 20, ene: 20 },
    skillRanks: {},
    leftSkillId: '',
    rightSkillId: '',
    activeAuraId: null,
    equipment: partner.equipment,
    inventory: partner.inventory,
    stash: [],
    belt: [null, null, null, null],
    x: partner.x,
    y: partner.y,
    vx: partner.actionState === 'move' ? 1 : 0,
    vy: 0,
    dir: partner.dir,
    actionState: partner.actionState,
    isRunning: partner.isRunning,
    path: partner.path,
    animTime: partner.animTime,
    attackAnimTimer: partner.attackAnimTimer,
    attackAnimDuration: partner.attackAnimDuration,
    buffAnimTimer: partner.buffAnimTimer,
    hurtFlash: partner.hurtFlash,
    skillCooldowns: {},
    kills: 0,
    elitesKilled: 0,
    bossesKilled: 0,
    maxFloorReached: 1,
  };

  drawHero25D(ctx, proxyHero, sx, sy, time);

  // Overhead Partner Nameplate & HP bar
  const partnerSkin = getSkinById(partner.skinId, partner.heroClass);
  const barY = partnerSkin.spriteSheet ? sy - 80 : sy - 62;
  const bw = 38;
  const ratio = partner.maxHp > 0 ? Math.max(0, Math.min(1, partner.hp / partner.maxHp)) : 0;

  ctx.fillStyle = 'rgba(0,0,0,0.88)';
  ctx.fillRect(sx - bw / 2 - 1, barY - 1, bw + 2, 5);
  ctx.fillStyle = ratio > 0.5 ? '#38bdf8' : ratio > 0.25 ? '#facc15' : '#ef4444';
  ctx.fillRect(sx - bw / 2, barY, bw * ratio, 3);

  ctx.font = '700 10px "Inter", system-ui, sans-serif';
  ctx.textAlign = 'center';
  const label = `Cấp ${partner.level} ${partner.name}`;
  ctx.fillStyle = 'rgba(0,0,0,0.88)';
  ctx.fillText(label, sx + 1, barY - 4);
  ctx.fillStyle = '#e0f2fe';
  ctx.fillText(label, sx, barY - 5);

  ctx.restore();
}
