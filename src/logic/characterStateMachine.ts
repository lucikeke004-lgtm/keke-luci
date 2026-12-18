import {
  Direction4,
  Direction8,
  HeroActionState,
  HeroState,
  MinionEntity,
  PetActionState,
} from '../types/game';

/**
 * Bảng khóa trạng thái hành động chuẩn cho Nhân vật chính (HeroStateMachine).
 * Thứ tự ưu tiên chuyển đổi: dead -> hit -> attack -> buff -> move -> idle
 */
export interface LockedCharacterStateSpec {
  state: HeroActionState;
  label: string;
  priority: number;
  supports8Dir: boolean;
  supports4Dir: boolean;
  description: string;
}

export const LOCKED_HERO_STATES: readonly LockedCharacterStateSpec[] = [
  {
    state: 'idle',
    label: 'Đứng yên (Idle)',
    priority: 1,
    supports8Dir: true,
    supports4Dir: true,
    description: 'Nhịp thở tĩnh, giữ nguyên hướng mặt 4/8 hướng.',
  },
  {
    state: 'move',
    label: 'Di chuyển / Chạy 4-8 hướng (Move/Run)',
    priority: 2,
    supports8Dir: true,
    supports4Dir: true,
    description: 'Sải chân, độ nhún và vạt áo choàng bay theo hướng di chuyển.',
  },
  {
    state: 'buff',
    label: 'Kích hoạt Buff / Hào quang / Triệu hồi Pet (Buff)',
    priority: 3,
    supports8Dir: true,
    supports4Dir: true,
    description: 'Bật hào quang Ngũ Hành, uống thuốc cường hóa hoặc gọi Pet.',
  },
  {
    state: 'attack',
    label: 'Tấn công / Thi triển phép (Attack/Cast)',
    priority: 4,
    supports8Dir: true,
    supports4Dir: true,
    description: 'Vung vũ khí hoặc tung chiêu về phía mục tiêu theo góc hướng.',
  },
  {
    state: 'hit',
    label: 'Trúng đòn (Hit/Hurt)',
    priority: 5,
    supports8Dir: true,
    supports4Dir: true,
    description: 'Nháy đỏ và giật lùi nhẹ khi nhận sát thương từ quái.',
  },
  {
    state: 'dead',
    label: 'Gục ngã (Dead)',
    priority: 6,
    supports8Dir: false,
    supports4Dir: false,
    description: 'HP về 0, khóa mọi hành động di chuyển và chiến đấu.',
  },
] as const;

export const LOCKED_PET_STATES: readonly {
  state: PetActionState;
  label: string;
  description: string;
}[] = [
  { state: 'follow', label: 'Theo chủ (Follow)', description: 'Đi theo sau nhân vật khi không có quái.' },
  { state: 'chase', label: 'Truy đuổi (Chase)', description: 'Lao về phía quái vật trong tầm phát hiện.' },
  { state: 'attack', label: 'Tấn công (Attack)', description: 'Vung kiếm xương đánh cận chiến.' },
  { state: 'hit', label: 'Trúng đòn (Hit)', description: 'Nháy sáng khi Pet bị quái đánh trúng.' },
] as const;

/** Quy đổi 8 hướng isometric sang 4 hướng chính (S / W / N / E) */
export function toDirection4(dir8: Direction8): Direction4 {
  switch (dir8) {
    case 0:
    case 7:
      return 'S';
    case 1:
    case 2:
      return 'W';
    case 3:
    case 4:
      return 'N';
    case 5:
    case 6:
    default:
      return 'E';
  }
}

/** Xác định và khóa trạng thái hiện tại của Nhân vật theo thứ tự ưu tiên */
export function resolveHeroActionState(hero: HeroState): HeroActionState {
  if (hero.hp <= 0) return 'dead';
  if (hero.hurtFlash > 0) return 'hit';
  if (hero.attackAnimTimer > 0) return 'attack';
  if (hero.buffAnimTimer > 0) return 'buff';
  if (hero.path.length > 0 || Math.hypot(hero.vx, hero.vy) > 0.05) return 'move';
  return 'idle';
}

/** Xác định và khóa trạng thái hiện tại của Pet / Lính triệu hồi */
export function resolvePetActionState(
  min: MinionEntity,
  hasTarget: boolean,
  inMeleeRange: boolean
): PetActionState {
  if (min.hurtFlash > 0) return 'hit';
  if (min.attackAnim > 0 || (hasTarget && inMeleeRange)) return 'attack';
  if (hasTarget) return 'chase';
  return 'follow';
}
