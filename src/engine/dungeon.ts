import {
  BiomeTheme,
  DungeonFloor,
  MonsterArchetype,
  MonsterEntity,
  MonsterRank,
  TileKind,
  WorldProp,
} from '../types/game';

interface Room {
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
}

const ELITE_AFFIXES = [
  'Tốc Độ Cao',
  'Liệt Hỏa Ấn (Hệ Hỏa)',
  'Hàn Thủy Ấn (Hệ Thủy)',
  'Kim Cương Ấn (Hệ Kim)',
  'Mộc Độc Ấn (Hệ Mộc)',
  'Địa Thạch Ấn (Da Đá)',
];

const ELITE_TITLES = [
  'Độc Nanh',
  'Tủy Trảm',
  'Hủ Trảo',
  'Tro Cốt',
  'U Gai',
  'Huyết Giác',
  'Ma Nhãn',
  'Ác Cốt',
  'Hỏa Ngạ',
];

function createMatrix<T>(w: number, h: number, fill: T): T[][] {
  return Array.from({ length: h }, () => Array.from({ length: w }, () => fill));
}

export function isTileWalkable(floor: DungeonFloor, tx: number, ty: number): boolean {
  const ix = Math.floor(tx);
  const iy = Math.floor(ty);
  if (ix < 0 || iy < 0 || ix >= floor.width || iy >= floor.height) return false;
  const t = floor.tiles[iy][ix];
  return t === 'floor' || t === 'stairs_down' || t === 'stairs_up';
}

export function hasClearLineOfSight(
  floor: DungeonFloor,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  clearance = 0.22
): boolean {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy);
  if (dist < 0.05) return isTileWalkable(floor, x2, y2);

  const steps = Math.max(2, Math.ceil(dist * 4));
  const nx = -dy / dist;
  const ny = dx / dist;

  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const px = x1 + dx * t;
    const py = y1 + dy * t;
    if (!isTileWalkable(floor, px, py)) return false;
    if (clearance > 0 && i < steps) {
      if (
        !isTileWalkable(floor, px + nx * clearance, py + ny * clearance) ||
        !isTileWalkable(floor, px - nx * clearance, py - ny * clearance)
      ) {
        return false;
      }
    }
  }
  return true;
}

export function findWalkableSpotNear(
  floor: DungeonFloor,
  cx: number,
  cy: number,
  minDist = 0.55,
  maxDist = 1.6
): { x: number; y: number } {
  for (let attempt = 0; attempt < 16; attempt++) {
    const ang = (attempt / 16) * Math.PI * 2 + Math.random() * 0.4;
    const r = minDist + Math.random() * Math.max(0.1, maxDist - minDist);
    const tx = cx + Math.cos(ang) * r;
    const ty = cy + Math.sin(ang) * r;
    if (isTileWalkable(floor, tx, ty) && hasClearLineOfSight(floor, cx, cy, tx, ty, 0.12)) {
      return { x: tx, y: ty };
    }
  }
  for (let r = 1; r <= 3; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const tx = Math.floor(cx) + dx + 0.5;
        const ty = Math.floor(cy) + dy + 0.5;
        if (isTileWalkable(floor, tx, ty)) return { x: tx, y: ty };
      }
    }
  }
  return { x: cx, y: cy };
}

export function generateTownFloor(): DungeonFloor {
  const width = 34;
  const height = 34;
  const tiles = createMatrix<TileKind>(width, height, 'void');
  const tileVariant = createMatrix<number>(width, height, 0);
  const explored = createMatrix<boolean>(width, height, true);
  const visible = createMatrix<boolean>(width, height, true);

  for (let y = 4; y < height - 4; y++) {
    for (let x = 4; x < width - 4; x++) {
      const isEdge = x === 4 || y === 4 || x === width - 5 || y === height - 5;
      tiles[y][x] = isEdge ? 'wall' : 'floor';
      tileVariant[y][x] = (x * 7 + y * 13) % 5;
    }
  }

  // Opening gate at bottom-right wall & decorative water moat strip
  for (let x = 6; x < 11; x++) {
    tiles[6][x] = 'water';
    tiles[7][x] = 'water';
  }

  // Central pillars around campfire
  tiles[12][12] = 'pillar';
  tiles[12][21] = 'pillar';
  tiles[21][12] = 'pillar';
  tiles[21][21] = 'pillar';

  // Stairs / Dungeon Gate
  tiles[8][24] = 'stairs_down';

  const props: WorldProp[] = [
    { id: 'town_fire', kind: 'campfire', x: 16.5, y: 16.5, name: 'Lửa Trại Rogue' },
    { id: 'town_stash', kind: 'stash_chest', x: 14.5, y: 14.0, name: 'Rương Đồ Cá Nhân' },
    { id: 'town_akara', kind: 'npc_akara', x: 19.5, y: 14.5, name: 'Akara — Dược Sư & Hồi Phục' },
    { id: 'town_charsi', kind: 'npc_charsi', x: 14.0, y: 19.5, name: 'Charsi — Thợ Rèn Trang Bị' },
    { id: 'town_smuggler', kind: 'npc_smuggler', x: 16.5, y: 13.5, name: 'Trùm Buôn Lậu — Thuê Đồng Hành (1000 vàng)' },
    { id: 'town_wp', kind: 'waypoint', x: 19.5, y: 19.5, name: 'Điểm Dịch Chuyển' },
    { id: 'town_torch_1', kind: 'torch', x: 12.5, y: 12.5, name: 'Đuốc Trại' },
    { id: 'town_torch_2', kind: 'torch', x: 21.5, y: 12.5, name: 'Đuốc Trại' },
    { id: 'town_torch_3', kind: 'torch', x: 23.0, y: 8.5, name: 'Cổng Hầm Ngục' },
  ];

  return {
    floorNumber: 0,
    name: 'Trại Rogue',
    theme: 'town',
    width,
    height,
    tiles,
    tileVariant,
    explored,
    visible,
    spawnX: 16.5,
    spawnY: 18.0,
    stairsDownX: 24.5,
    stairsDownY: 8.5,
    props,
    seed: 1000,
  };
}

export function generateDungeonFloor(floorNumber: number): {
  floor: DungeonFloor;
  monsters: MonsterEntity[];
} {
  const width = 56;
  const height = 56;
  const tiles = createMatrix<TileKind>(width, height, 'void');
  const tileVariant = createMatrix<number>(width, height, 0);
  const explored = createMatrix<boolean>(width, height, false);
  const visible = createMatrix<boolean>(width, height, false);

  const theme: BiomeTheme =
    floorNumber <= 2 ? 'crypt' : floorNumber <= 4 ? 'catacombs' : 'chaos';

  const floorNames: Record<number, string> = {
    1: 'Hầm Mộ Cổ — Tầng 1',
    2: 'Hầm Mộ Cổ — Tầng 2',
    3: 'Mê Cung Hầm Sâu — Tầng 3',
    4: 'Mê Cung Hầm Sâu — Tầng 4',
    5: 'Thánh Địa Hỗn Mang',
  };

  const rooms: Room[] = [];
  const attempts = 36;

  for (let i = 0; i < attempts && rooms.length < 11; i++) {
    const rw = 6 + Math.floor(Math.random() * 6);
    const rh = 6 + Math.floor(Math.random() * 6);
    const rx = 4 + Math.floor(Math.random() * (width - rw - 8));
    const ry = 4 + Math.floor(Math.random() * (height - rh - 8));

    const overlaps = rooms.some(
      (r) => rx < r.x + r.w + 2 && rx + rw + 2 > r.x && ry < r.y + r.h + 2 && ry + rh + 2 > r.y
    );
    if (!overlaps) {
      rooms.push({
        x: rx,
        y: ry,
        w: rw,
        h: rh,
        cx: Math.floor(rx + rw / 2),
        cy: Math.floor(ry + rh / 2),
      });
    }
  }

  // Carve rooms
  for (const r of rooms) {
    for (let y = r.y; y < r.y + r.h; y++) {
      for (let x = r.x; x < r.x + r.w; x++) {
        tiles[y][x] = 'floor';
        tileVariant[y][x] = Math.floor(Math.random() * 6);
      }
    }
  }

  // Connect rooms with 2-wide corridors (Diablo 2 feel: spacious corridors!)
  for (let i = 1; i < rooms.length; i++) {
    const a = rooms[i - 1];
    const b = rooms[i];
    let x = a.cx;
    let y = a.cy;
    while (x !== b.cx) {
      tiles[y][x] = 'floor';
      if (y + 1 < height - 2) tiles[y + 1][x] = 'floor';
      x += x < b.cx ? 1 : -1;
    }
    while (y !== b.cy) {
      tiles[y][x] = 'floor';
      if (x + 1 < width - 2) tiles[y][x + 1] = 'floor';
      y += y < b.cy ? 1 : -1;
    }
  }

  // Build walls around all floor tiles
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      if (tiles[y][x] === 'void') {
        let touchesFloor = false;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (tiles[y + dy][x + dx] === 'floor') touchesFloor = true;
          }
        }
        if (touchesFloor) {
          tiles[y][x] = 'wall';
        }
      }
    }
  }

  const startRoom = rooms[0];
  // Choose farthest room from startRoom for Boss / Stairs Down
  let endRoom = rooms[rooms.length - 1];
  let bestDist = -1;
  for (const r of rooms) {
    const d = Math.hypot(r.cx - startRoom.cx, r.cy - startRoom.cy);
    if (d > bestDist) {
      bestDist = d;
      endRoom = r;
    }
  }

  tiles[startRoom.cy][startRoom.cx] = 'stairs_up';
  tiles[endRoom.cy][endRoom.cx] = 'stairs_down';

  const props: WorldProp[] = [];
  const monsters: MonsterEntity[] = [];

  // Decorate middle rooms with pillars, water/lava pools, torches, barrels, chests, shrines
  let propSeq = 1;
  let monSeq = 1;

  for (let i = 0; i < rooms.length; i++) {
    const r = rooms[i];

    // Add corner torch in most rooms
    props.push({
      id: `torch_${propSeq++}`,
      kind: 'torch',
      x: r.x + 1.2,
      y: r.y + 1.2,
      name: 'Đuốc Hầm Ngục',
    });

    if (r === startRoom) {
      // Waypoint in start room
      props.push({
        id: `wp_${propSeq++}`,
        kind: 'waypoint',
        x: r.cx + 1.5,
        y: r.cy - 1.2,
        name: `Điểm Dịch Chuyển Tầng ${floorNumber}`,
      });
      continue;
    }

    // Pillars or central pool in larger rooms
    if (r.w >= 8 && r.h >= 8 && r !== endRoom) {
      if (Math.random() < 0.55) {
        tiles[r.y + 2][r.x + 2] = 'pillar';
        tiles[r.y + 2][r.x + r.w - 3] = 'pillar';
        tiles[r.y + r.h - 3][r.x + 2] = 'pillar';
        tiles[r.y + r.h - 3][r.x + r.w - 3] = 'pillar';
      } else {
        const hazard: TileKind = theme === 'chaos' ? 'lava' : 'water';
        tiles[r.cy][r.cx] = hazard;
        tiles[r.cy][r.cx + 1] = hazard;
      }
    }

    // Barrels / Urns
    const barrelCount = 1 + Math.floor(Math.random() * 3);
    for (let b = 0; b < barrelCount; b++) {
      const bx = r.x + 1 + Math.floor(Math.random() * (r.w - 2)) + 0.5;
      const by = r.y + 1 + Math.floor(Math.random() * (r.h - 2)) + 0.5;
      if (tiles[Math.floor(by)][Math.floor(bx)] === 'floor') {
        props.push({
          id: `prop_${propSeq++}`,
          kind: Math.random() < 0.55 ? 'barrel' : 'urn',
          x: bx,
          y: by,
          name: Math.random() < 0.5 ? 'Thùng Gỗ Cổ' : 'Bình Tro Hài Cốt',
        });
      }
    }

    // Chest chance
    if (Math.random() < 0.45) {
      const cx = r.x + 1.5;
      const cy = r.y + r.h - 1.5;
      if (tiles[Math.floor(cy)][Math.floor(cx)] === 'floor') {
        props.push({
          id: `chest_${propSeq++}`,
          kind: 'chest',
          x: cx,
          y: cy,
          name: 'Rương Báu Hầm Ngục',
        });
      }
    }

    // Shrine chance
    if (Math.random() < 0.3) {
      const shrinePool: Array<{
        type: 'health' | 'mana' | 'experience' | 'fortune' | 'combat';
        label: string;
      }> = [
        { type: 'health', label: 'Đền Thờ Sinh Lực' },
        { type: 'mana', label: 'Đền Thờ Ma Lực' },
        { type: 'experience', label: 'Đền Thờ Tri Thức (+KN)' },
        { type: 'fortune', label: 'Đền Thờ May Mắn (+Đồ)' },
        { type: 'combat', label: 'Đền Thờ Chiến Tranh (Hồi đầy)' },
      ];
      const pick = shrinePool[Math.floor(Math.random() * shrinePool.length)];
      props.push({
        id: `shrine_${propSeq++}`,
        kind: 'shrine',
        shrineType: pick.type,
        x: r.x + r.w - 1.5,
        y: r.y + 1.5,
        name: pick.label,
      });
    }

    // Spawn 1 guardian boss at the exit stairs on every dungeon floor
    const isBossRoom = r === endRoom;
    if (isBossRoom) {
      const bossArch: MonsterArchetype =
        floorNumber >= 5
          ? 'boss_diablo'
          : floorNumber === 3
            ? 'boss_andariel'
            : 'boss_hellhound';
      monsters.push(
        createMonster(
          `boss_${monSeq++}`,
          bossArch,
          'boss',
          floorNumber,
          r.cx + 0.5,
          r.cy + 0.5
        )
      );
    }

    const packSize = 3 + Math.floor(Math.random() * 4);
    const hasElite = r !== endRoom && Math.random() < 0.45;
    for (let m = 0; m < packSize; m++) {
      const mx = r.x + 1 + Math.random() * (r.w - 2);
      const my = r.y + 1 + Math.random() * (r.h - 2);
      if (tiles[Math.floor(my)][Math.floor(mx)] !== 'floor') continue;

      const arch = pickArchetypeForFloor(floorNumber);
      const rank: MonsterRank =
        hasElite && m === 0 ? (Math.random() < 0.45 ? 'unique' : 'champion') : 'normal';
      monsters.push(createMonster(`mon_${monSeq++}`, arch, rank, floorNumber, mx, my));
    }
  }

  const floor: DungeonFloor = {
    floorNumber,
    name: floorNames[floorNumber] ?? `Địa Ngục Vô Tận — Tầng ${floorNumber}`,
    theme,
    width,
    height,
    tiles,
    tileVariant,
    explored,
    visible,
    spawnX: startRoom.cx + 0.5,
    spawnY: startRoom.cy + 1.2,
    stairsDownX: endRoom.cx + 0.5,
    stairsDownY: endRoom.cy + 0.5,
    props,
    seed: Math.floor(Math.random() * 999999),
  };

  return { floor, monsters };
}

function pickArchetypeForFloor(floorNumber: number): MonsterArchetype {
  const r = Math.random();
  if (floorNumber === 1) {
    if (r < 0.35) return 'fallen';
    if (r < 0.65) return 'zombie';
    if (r < 0.85) return 'skeleton';
    return 'archer';
  }
  if (floorNumber <= 3) {
    if (r < 0.25) return 'skeleton';
    if (r < 0.5) return 'zombie';
    if (r < 0.72) return 'archer';
    if (r < 0.88) return 'mage';
    return 'brute';
  }
  if (r < 0.22) return 'skeleton';
  if (r < 0.45) return 'archer';
  if (r < 0.72) return 'mage';
  return 'brute';
}

function createMonster(
  id: string,
  archetype: MonsterArchetype,
  rank: MonsterRank,
  floorNumber: number,
  x: number,
  y: number
): MonsterEntity {
  const level = floorNumber * 2 + (rank === 'boss' ? 3 : rank === 'unique' ? 2 : 0);
  const scale = 1 + (floorNumber - 1) * 0.42;

  const defs: Record<
    MonsterArchetype,
    { name: string; hp: number; dmg: number; speed: number; range: number; cd: number; el: MonsterEntity['element']; xp: number }
  > = {
    fallen: { name: 'Tiểu Quỷ Sa Ngã', hp: 36, dmg: 6, speed: 3.1, range: 1.15, cd: 1.0, el: 'fire', xp: 24 },
    zombie: { name: 'Thây Ma Trỗi Dậy', hp: 62, dmg: 9, speed: 1.65, range: 1.2, cd: 1.35, el: 'wood', xp: 30 },
    skeleton: { name: 'Chiến Binh Xương', hp: 50, dmg: 10, speed: 2.35, range: 1.25, cd: 1.05, el: 'metal', xp: 34 },
    archer: { name: 'Cung Thủ Bóng Tối', hp: 40, dmg: 9, speed: 2.2, range: 6.2, cd: 1.45, el: 'wood', xp: 36 },
    mage: { name: 'Pháp Sư Lãng Quên', hp: 48, dmg: 12, speed: 1.9, range: 6.8, cd: 1.6, el: 'water', xp: 45 },
    brute: { name: 'Ác Quỷ Vực Thẳm', hp: 110, dmg: 15, speed: 1.95, range: 1.45, cd: 1.35, el: 'earth', xp: 62 },
    boss_hellhound: { name: 'Chó Săn Địa Ngục', hp: 280, dmg: 18, speed: 2.55, range: 2.35, cd: 1.15, el: 'fire', xp: 280 },
    boss_andariel: { name: 'Andariel — Nữ Hoàng Độc Mộc', hp: 480, dmg: 22, speed: 2.3, range: 2.2, cd: 1.15, el: 'wood', xp: 420 },
    boss_diablo: { name: 'Diablo — Chúa Tể Liệt Hỏa', hp: 820, dmg: 30, speed: 2.5, range: 2.6, cd: 1.05, el: 'fire', xp: 900 },
  };

  const d = defs[archetype];
  const rankHpMult = rank === 'boss' ? 1 : rank === 'unique' ? 2.5 : rank === 'champion' ? 1.75 : 1;
  const rankDmgMult = rank === 'boss' ? 1 : rank === 'unique' ? 1.45 : rank === 'champion' ? 1.25 : 1;

  const affixes: string[] = [];
  let speedMult = 1;
  if (rank === 'champion' || rank === 'unique') {
    const shuffled = [...ELITE_AFFIXES].sort(() => Math.random() - 0.5);
    const count = rank === 'unique' ? 2 : 1;
    for (let i = 0; i < count; i++) {
      affixes.push(shuffled[i]);
      if (shuffled[i].includes('Tốc Độ Cao')) speedMult = 1.35;
    }
  }

  let displayName = d.name;
  if (rank === 'champion') displayName = `Tinh Anh ${d.name}`;
  if (rank === 'unique') {
    const title = ELITE_TITLES[Math.floor(Math.random() * ELITE_TITLES.length)];
    displayName = `${title} (${d.name})`;
  }

  const maxHp = Math.round(d.hp * scale * rankHpMult);
  const baseDmg = d.dmg * scale * rankDmgMult;

  return {
    id,
    archetype,
    rank,
    name: displayName,
    affixes,
    level,
    x,
    y,
    homeX: x,
    homeY: y,
    dir: (Math.floor(Math.random() * 8) as MonsterEntity['dir']),
    hp: maxHp,
    maxHp,
    minDmg: Math.max(2, Math.round(baseDmg * 0.8)),
    maxDmg: Math.max(4, Math.round(baseDmg * 1.2)),
    speed: d.speed * speedMult,
    attackRange: d.range,
    attackCooldown: d.cd,
    attackTimer: Math.random() * 0.5,
    animTime: Math.random() * 5,
    attackAnim: 0,
    hurtFlash: 0,
    chilledTimer: 0,
    poisonTimer: 0,
    cursedTimer: 0,
    element: d.el,
    xpReward: Math.round(d.xp * scale * (rank === 'unique' ? 3 : rank === 'champion' ? 2 : 1)),
    alerted: false,
    dead: false,
    corpseTimer: 0,
  };
}

export function updateVisibility(floor: DungeonFloor, hx: number, hy: number, radius: number): void {
  if (floor.theme === 'town') return;
  for (let y = 0; y < floor.height; y++) {
    for (let x = 0; x < floor.width; x++) {
      floor.visible[y][x] = false;
    }
  }

  const rCeil = Math.ceil(radius) + 1;
  const minX = Math.max(0, Math.floor(hx) - rCeil);
  const maxX = Math.min(floor.width - 1, Math.floor(hx) + rCeil);
  const minY = Math.max(0, Math.floor(hy) - rCeil);
  const maxY = Math.min(floor.height - 1, Math.floor(hy) + rCeil);

  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const dist = Math.hypot(x + 0.5 - hx, y + 0.5 - hy);
      if (dist <= radius) {
        floor.visible[y][x] = true;
        floor.explored[y][x] = true;
      }
    }
  }
}

export function findPathAStar(
  floor: DungeonFloor,
  startX: number,
  startY: number,
  goalX: number,
  goalY: number
): Array<{ x: number; y: number }> {
  const sx = Math.floor(startX);
  const sy = Math.floor(startY);
  let gx = Math.floor(goalX);
  let gy = Math.floor(goalY);

  // If goal isn't walkable, find closest walkable tile within radius 4
  if (!isTileWalkable(floor, gx, gy)) {
    let bestD = Infinity;
    let found = false;
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const nx = gx + dx;
        const ny = gy + dy;
        if (isTileWalkable(floor, nx, ny)) {
          const d = dx * dx + dy * dy;
          if (d < bestD) {
            bestD = d;
            gx = nx;
            gy = ny;
            found = true;
          }
        }
      }
    }
    if (!found) return [];
  }

  if (sx === gx && sy === gy) {
    return [{ x: goalX, y: goalY }];
  }

  const key = (x: number, y: number) => y * floor.width + x;
  const open: number[] = [key(sx, sy)];
  const cameFrom = new Map<number, number>();
  const gScore = new Map<number, number>();
  const fScore = new Map<number, number>();
  const closed = new Set<number>();

  const startKey = key(sx, sy);
  gScore.set(startKey, 0);
  fScore.set(startKey, Math.hypot(gx - sx, gy - sy));

  const dirs = [
    [1, 0, 1],
    [-1, 0, 1],
    [0, 1, 1],
    [0, -1, 1],
    [1, 1, 1.414],
    [1, -1, 1.414],
    [-1, 1, 1.414],
    [-1, -1, 1.414],
  ];

  let iter = 0;
  while (open.length > 0 && iter < 850) {
    iter++;
    let bestIdx = 0;
    let bestF = fScore.get(open[0]) ?? Infinity;
    for (let i = 1; i < open.length; i++) {
      const f = fScore.get(open[i]) ?? Infinity;
      if (f < bestF) {
        bestF = f;
        bestIdx = i;
      }
    }

    const current = open.splice(bestIdx, 1)[0];
    const cx = current % floor.width;
    const cy = Math.floor(current / floor.width);

    if (cx === gx && cy === gy) {
      const path: Array<{ x: number; y: number }> = [];
      let cur: number | undefined = current;
      while (cur !== undefined && cur !== startKey) {
        const px = cur % floor.width;
        const py = Math.floor(cur / floor.width);
        path.unshift({ x: px + 0.5, y: py + 0.5 });
        cur = cameFrom.get(cur);
      }
      // Replace final tile center with exact walkable click coordinate if valid
      if (path.length > 0 && isTileWalkable(floor, goalX, goalY)) {
        path[path.length - 1] = { x: goalX, y: goalY };
      }
      return path;
    }

    closed.add(current);

    for (const [dx, dy, cost] of dirs) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (!isTileWalkable(floor, nx, ny)) continue;
      // Prevent diagonal corner cutting
      if (dx !== 0 && dy !== 0) {
        if (!isTileWalkable(floor, cx + dx, cy) || !isTileWalkable(floor, cx, cy + dy)) {
          continue;
        }
      }
      const nKey = key(nx, ny);
      if (closed.has(nKey)) continue;

      const tentativeG = (gScore.get(current) ?? Infinity) + cost;
      if (tentativeG < (gScore.get(nKey) ?? Infinity)) {
        cameFrom.set(nKey, current);
        gScore.set(nKey, tentativeG);
        fScore.set(nKey, tentativeG + Math.hypot(gx - nx, gy - ny));
        if (!open.includes(nKey)) open.push(nKey);
      }
    }
  }

  return [];
}
