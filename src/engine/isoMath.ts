import { Direction8 } from '../types/game';

export const TILE_W = 88;
export const TILE_H = 44;
export const WALL_H = 58;

export interface LootHitbox {
  lootId: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export function getResponsiveIsoZoom(canvasW: number, canvasH: number): number {
  const minDim = Math.min(canvasW, canvasH);
  const isLandscapePhone = canvasW >= 540 && canvasH < 520;
  if (isLandscapePhone) return 0.9;
  if (canvasW < 440) return 0.74;
  if (canvasW < 860 || minDim < 520) return 0.85;
  return 1;
}

export function worldToScreen(
  wx: number,
  wy: number,
  camX: number,
  camY: number,
  canvasW: number,
  canvasH: number,
  zoom = 1
): { sx: number; sy: number } {
  const dx = wx - camX;
  const dy = wy - camY;
  return {
    sx: canvasW / 2 + (dx - dy) * (TILE_W / 2) * zoom,
    sy: canvasH / 2 + (dx + dy) * (TILE_H / 2) * zoom,
  };
}

export function screenToWorld(
  sx: number,
  sy: number,
  camX: number,
  camY: number,
  canvasW: number,
  canvasH: number,
  zoom = getResponsiveIsoZoom(canvasW, canvasH)
): { wx: number; wy: number } {
  const safeZoom = Math.max(0.35, zoom);
  const rx = (sx - canvasW / 2) / ((TILE_W / 2) * safeZoom);
  const ry = (sy - canvasH / 2) / ((TILE_H / 2) * safeZoom);
  const dx = (rx + ry) / 2;
  const dy = (ry - rx) / 2;
  return { wx: camX + dx, wy: camY + dy };
}

export function vectorToDir8(dx: number, dy: number): Direction8 {
  // Screen-aligned isometric direction mapping
  const screenX = dx - dy;
  const screenY = dx + dy;
  const angle = Math.atan2(screenY, screenX); // -PI..PI, 0 is East on screen
  // 0=S (PI/2), 1=SW (3PI/4), 2=W (PI), 3=NW (-3PI/4), 4=N (-PI/2), 5=NE (-PI/4), 6=E (0), 7=SE (PI/4)
  const norm = ((angle - Math.PI / 2) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
  const idx = Math.round(norm / (Math.PI / 4)) % 8;
  return idx as Direction8;
}
