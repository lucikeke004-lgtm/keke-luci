import {
  DungeonFloor,
  FloatingText,
  GroundLoot,
  HeroClass,
  HeroState,
  MinionEntity,
  MonsterEntity,
  Particle,
  Projectile,
  TownPortalState,
} from '../types/game';

export const SAVE_KEY = 'huyet_an_sanctuary_save_v1';

export interface SavedPayload {
  hero: HeroState;
  savedAt: number;
}

export interface SavedSummary {
  name: string;
  heroClass: HeroClass;
  level: number;
  floor: number;
}

export interface SimWorld {
  floor: DungeonFloor;
  floorCache: Record<number, { floor: DungeonFloor; monsters: MonsterEntity[]; loot: GroundLoot[] }>;
  monsters: MonsterEntity[];
  minions: MinionEntity[];
  loot: GroundLoot[];
  projectiles: Projectile[];
  particles: Particle[];
  floatingTexts: FloatingText[];
  townPortal: TownPortalState | null;
  targetMonsterId: string | null;
  pendingPropId: string | null;
  pendingLootId: string | null;
  pendingStairs: 'down' | 'up' | null;
  hoveredMonsterId: string | null;
  hoveredPropId: string | null;
  clickMarker: { x: number; y: number; timer: number } | null;
  mouseLeftDown: boolean;
  shiftDown: boolean;
  altDown: boolean;
  mouseScreenX: number;
  mouseScreenY: number;
  auraTick: number;
  regenTick?: number;
}

export interface LogicCallbacks {
  showNotice: (msg: string) => void;
  syncUI: () => void;
  saveHero: () => void;
  onLevelUp?: (newLevel: number) => void;
  onFloorEntered?: (floorName: string, floorNumber: number) => void;
  onOpenVendor?: (tab: 'merchant' | 'stash' | 'waypoint') => void;
  onOpenSmuggler?: () => void;
  onVictory?: () => void;
  onHeroDeath?: () => void;
}
