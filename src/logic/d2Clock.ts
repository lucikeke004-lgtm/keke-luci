import { HeroActionState, PetActionState } from '../types/game';

/**
 * Chuẩn xung nhịp Diablo II: 25 khung hình logic / giây (40ms mỗi tick).
 * Toàn bộ tốc đánh (FPA), tốc cast (FCR), phục hồi trúng đòn (FHR) và nhịp sprite
 * đều quy về bội số chính xác của 1 tick = 0.04s.
 */
export const D2_TICK_RATE = 25;
export const D2_FIXED_DT = 1 / D2_TICK_RATE; // 0.04s (40ms)
export const D2_FIXED_MS = 1000 / D2_TICK_RATE; // 40ms
export const D2_MAX_FRAME_DELTA = 0.16; // Chặn nhảy cóc khi rớt khung hình / đổi tab
export const D2_MAX_TICKS_PER_FRAME = 4;
export const D2_UI_SYNC_INTERVAL = 2 * D2_FIXED_DT; // 0.08s = đồng bộ HUD mỗi 2 tick D2

// Các mốc thời lượng theo số frame chuẩn Diablo II
export const D2_FHR_SECONDS = 4 * D2_FIXED_DT; // 4 frames = 0.16s (Hit Recovery)
export const D2_BUFF_SECONDS = 14 * D2_FIXED_DT; // 14 frames = 0.56s (Buff / Hào quang / Triệu hồi)
export const D2_POTION_SECONDS = 9 * D2_FIXED_DT; // 9 frames = 0.36s (Uống bình)
export const D2_MINION_ATK_SECONDS = 7 * D2_FIXED_DT; // 7 frames = 0.28s (Pet vung kiếm)
export const D2_MINION_COOLDOWN_SECONDS = 21 * D2_FIXED_DT; // 21 frames = 0.84s
export const D2_CLICK_MARKER_SECONDS = 12 * D2_FIXED_DT; // 12 frames = 0.48s

export interface D2ActionTiming {
  cooldownFrames: number;
  actionFrames: number;
  cooldownSec: number;
  animSec: number;
}

/** Quy đổi tốc đánh (IAS) / tốc niệm (FCR) sang số frame chuẩn Diablo II (FPA/FCR) */
export function computeD2ActionTiming(baseCooldownSec: number, speedBonusPct: number): D2ActionTiming {
  const speedFactor = Math.max(0.5, 1 + speedBonusPct / 100);
  const rawCooldown = Math.max(4 * D2_FIXED_DT, baseCooldownSec / speedFactor);
  const cooldownFrames = Math.max(4, Math.round(rawCooldown * D2_TICK_RATE));
  const actionFrames = Math.min(9, Math.max(5, Math.round(cooldownFrames * 0.72)));

  return {
    cooldownFrames,
    actionFrames,
    cooldownSec: cooldownFrames * D2_FIXED_DT,
    animSec: actionFrames * D2_FIXED_DT,
  };
}

export interface D2SpriteCycleSpec {
  frames: number;
  fps: number;
}

/** Bảng số frame & nhịp FPS chuẩn cho từng trạng thái khóa của Nhân vật */
export const D2_HERO_CYCLE_SPEC: Record<HeroActionState, D2SpriteCycleSpec> = {
  idle: { frames: 8, fps: 10 },
  move: { frames: 8, fps: 18 },
  attack: { frames: 8, fps: 25 },
  buff: { frames: 8, fps: 15 },
  hit: { frames: 4, fps: 25 },
  dead: { frames: 1, fps: 1 },
};

/** Bảng số frame & nhịp FPS chuẩn cho từng trạng thái khóa của Pet / Xương Triệu Hồi */
export const D2_PET_CYCLE_SPEC: Record<PetActionState, D2SpriteCycleSpec> = {
  follow: { frames: 8, fps: 12 },
  chase: { frames: 8, fps: 20 },
  attack: { frames: 7, fps: 25 },
  hit: { frames: 4, fps: 25 },
};

export interface D2FrameSample {
  frameIndex: number;
  frameCount: number;
  /** Tiến trình rời rạc theo từng frame D2 [0..1) */
  steppedProgress: number;
  /** Tiến trình liên tục đã đồng bộ theo xung 25Hz [0..1) */
  smoothProgress: number;
}

/** Lấy mẫu pha animation đồng bộ theo đồng hồ 25 FPS Diablo II */
export function sampleD2FramePhase(elapsedSec: number, fps: number, frameCount: number): D2FrameSample {
  const safeCount = Math.max(1, frameCount);
  const totalFrames = Math.max(0, elapsedSec * fps);
  const frameIndex = Math.floor(totalFrames) % safeCount;
  const smoothProgress = (totalFrames % safeCount) / safeCount;
  return {
    frameIndex,
    frameCount: safeCount,
    steppedProgress: frameIndex / safeCount,
    smoothProgress,
  };
}
