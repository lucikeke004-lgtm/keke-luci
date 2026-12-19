import { createPotionItem, generateRandomLoot, MAX_INVENTORY_SIZE, nextUid } from '../data/items';
import { getSkillById } from '../data/skills';
import { audioFX } from '../engine/audio';
import { computeDerivedStats } from '../engine/stats';
import {
  EquipSlot,
  GameItem,
  HeroAttributes,
  HeroState,
  PotionType,
} from '../types/game';
import { spawnParticles } from './combatLogic';
import { D2_POTION_SECONDS } from './d2Clock';
import { LogicCallbacks, SimWorld } from './types';

export function useBeltSlotAction(
  world: SimWorld | null,
  hero: HeroState,
  idx: number,
  callbacks: LogicCallbacks
): void {
  const slot = hero.belt[idx];
  if (!slot || slot.count <= 0) return;
  const derived = computeDerivedStats(hero);
  slot.count -= 1;
  if (slot.count <= 0) hero.belt[idx] = null;

  if (slot.potionType === 'hp') {
    hero.hp = Math.min(derived.maxHp, hero.hp + 85);
  } else if (slot.potionType === 'mana') {
    hero.mana = Math.min(derived.maxMana, hero.mana + 75);
  } else if (slot.potionType === 'rejuv') {
    hero.hp = derived.maxHp;
    hero.mana = derived.maxMana;
  } else if (slot.potionType === 'stamina') {
    hero.stamina = derived.maxStamina;
  }
  audioFX.playPotion();
  hero.buffAnimTimer = D2_POTION_SECONDS;
  if (world) {
    const pColor =
      slot.potionType === 'hp' ? '#ef4444' : slot.potionType === 'mana' ? '#3b82f6' : '#a855f7';
    spawnParticles(world, hero.x, hero.y, pColor, 10);
  }
  callbacks.syncUI();
}

export function usePotionByTypeAction(
  world: SimWorld | null,
  hero: HeroState,
  potionType: 'hp' | 'mana',
  callbacks: LogicCallbacks
): void {
  const beltIdx = hero.belt.findIndex((b) => b && b.potionType === potionType && b.count > 0);
  if (beltIdx !== -1) {
    useBeltSlotAction(world, hero, beltIdx, callbacks);
    return;
  }

  const invIdx = hero.inventory.findIndex(
    (item) => item.category === 'potion' && item.potionType === potionType
  );
  if (invIdx !== -1) {
    const derived = computeDerivedStats(hero);
    if (potionType === 'hp') {
      hero.hp = Math.min(derived.maxHp, hero.hp + 85);
    } else {
      hero.mana = Math.min(derived.maxMana, hero.mana + 75);
    }
    hero.inventory.splice(invIdx, 1);
    audioFX.playPotion();
    hero.buffAnimTimer = D2_POTION_SECONDS;
    if (world) {
      spawnParticles(world, hero.x, hero.y, potionType === 'hp' ? '#ef4444' : '#3b82f6', 10);
    }
    callbacks.syncUI();
    return;
  }

  callbacks.showNotice(potionType === 'hp' ? 'Hết Bình Máu!' : 'Hết Bình Mana!');
}

export function allocateAttrAction(
  hero: HeroState,
  attr: keyof HeroAttributes,
  callbacks: LogicCallbacks
): void {
  if (hero.statPoints <= 0) return;
  hero.baseAttrs[attr] += 1;
  hero.statPoints -= 1;
  const derived = computeDerivedStats(hero);
  hero.hp = Math.min(derived.maxHp, hero.hp + 5);
  hero.mana = Math.min(derived.maxMana, hero.mana + 3);
  callbacks.syncUI();
  callbacks.saveHero();
}

export function upgradeSkillAction(
  hero: HeroState,
  skillId: string,
  callbacks: LogicCallbacks
): void {
  const s = getSkillById(skillId);
  if (!s || hero.skillPoints <= 0 || hero.level < s.reqLevel) return;
  const cur = hero.skillRanks[skillId] ?? 0;
  if (cur >= s.maxRank) return;
  hero.skillRanks[skillId] = cur + 1;
  hero.skillPoints -= 1;
  audioFX.playLevelUp();
  callbacks.syncUI();
  callbacks.saveHero();
}

export function equipItemAction(
  hero: HeroState,
  itemUid: string,
  callbacks: LogicCallbacks
): void {
  const idx = hero.inventory.findIndex((i) => i.uid === itemUid);
  if (idx === -1) return;
  const item = hero.inventory[idx];
  const derived = computeDerivedStats(hero);

  if (
    hero.level < item.levelReq ||
    derived.totalStr < item.strReq ||
    derived.totalDex < item.dexReq
  ) {
    callbacks.showNotice(`Không đủ điều kiện mặc ${item.name}!`);
    return;
  }

  let targetSlot: EquipSlot;
  if (item.category === 'ring') {
    targetSlot = !hero.equipment.ring1 ? 'ring1' : !hero.equipment.ring2 ? 'ring2' : 'ring1';
  } else if (item.category === 'potion' || item.category === 'socketable') {
    return;
  } else {
    targetSlot = item.category as EquipSlot;
  }

  const previous = hero.equipment[targetSlot];
  hero.equipment[targetSlot] = item;
  hero.inventory.splice(idx, 1);
  if (previous) hero.inventory.push(previous);

  audioFX.playGold();
  callbacks.syncUI();
  callbacks.saveHero();
}

export function unequipSlotAction(
  hero: HeroState,
  slot: EquipSlot,
  callbacks: LogicCallbacks
): void {
  const item = hero.equipment[slot];
  if (!item) return;
  if (hero.inventory.length >= MAX_INVENTORY_SIZE) {
    callbacks.showNotice('Túi đồ đã đầy!');
    return;
  }
  delete hero.equipment[slot];
  hero.inventory.push(item);
  callbacks.syncUI();
  callbacks.saveHero();
}

export function useConsumableAction(
  hero: HeroState,
  itemUid: string,
  callbacks: LogicCallbacks
): void {
  const idx = hero.inventory.findIndex((i) => i.uid === itemUid);
  if (idx === -1) return;
  const item = hero.inventory[idx];
  if (item.category !== 'potion' || !item.potionType) return;
  const derived = computeDerivedStats(hero);
  if (item.potionType === 'hp') hero.hp = Math.min(derived.maxHp, hero.hp + 85);
  if (item.potionType === 'mana') hero.mana = Math.min(derived.maxMana, hero.mana + 75);
  if (item.potionType === 'rejuv') {
    hero.hp = derived.maxHp;
    hero.mana = derived.maxMana;
  }
  if (item.potionType === 'stamina') hero.stamina = derived.maxStamina;
  hero.inventory.splice(idx, 1);
  audioFX.playPotion();
  callbacks.syncUI();
}

export function socketItemAction(
  hero: HeroState,
  socketableUid: string,
  targetUid: string,
  isEquipped: boolean,
  slot: EquipSlot | undefined,
  callbacks: LogicCallbacks
): void {
  const sockIdx = hero.inventory.findIndex((i) => i.uid === socketableUid);
  if (sockIdx === -1) return;
  const sockItem = hero.inventory[sockIdx];
  if (!sockItem.socketableData) return;

  const target =
    isEquipped && slot
      ? hero.equipment[slot]
      : hero.inventory.find((i) => i.uid === targetUid);
  if (!target || target.sockets <= target.socketed.length) return;

  target.socketed.push(sockItem.socketableData);
  hero.inventory.splice(sockIdx, 1);
  audioFX.playLevelUp();
  callbacks.showNotice(`Đã khảm ${sockItem.name} vào ${target.name}!`);
  callbacks.syncUI();
  callbacks.saveHero();
}

export function dropItemAction(
  world: SimWorld | null,
  hero: HeroState,
  itemUid: string,
  callbacks: LogicCallbacks
): void {
  const idx = hero.inventory.findIndex((i) => i.uid === itemUid);
  if (idx === -1) return;
  const [removed] = hero.inventory.splice(idx, 1);
  if (world) {
    world.loot.push({
      id: nextUid('drop'),
      x: hero.x + (Math.random() - 0.5) * 0.8,
      y: hero.y + (Math.random() - 0.5) * 0.8,
      dropTime: Date.now(),
      noAutoPickup: true,
      item: removed,
    });
  }
  callbacks.syncUI();
}

export function sortInventoryAction(hero: HeroState, callbacks: LogicCallbacks): void {
  const rarityRank: Record<string, number> = {
    unique: 0,
    set: 1,
    rare: 2,
    magic: 3,
    normal: 4,
  };
  const catRank: Record<string, number> = {
    weapon: 0,
    offhand: 1,
    helm: 2,
    armor: 3,
    gloves: 4,
    belt: 5,
    boots: 6,
    amulet: 7,
    ring: 8,
    socketable: 9,
    potion: 10,
  };
  hero.inventory.sort((a, b) => {
    const rDiff = (rarityRank[a.rarity] ?? 9) - (rarityRank[b.rarity] ?? 9);
    if (rDiff !== 0) return rDiff;
    const cDiff = (catRank[a.category] ?? 99) - (catRank[b.category] ?? 99);
    if (cDiff !== 0) return cDiff;
    return a.name.localeCompare(b.name);
  });
  audioFX.playGold();
  callbacks.showNotice('Đã sắp xếp túi đồ!');
  callbacks.syncUI();
  callbacks.saveHero();
}

export function buyVendorItemAction(
  hero: HeroState,
  item: GameItem,
  callbacks: LogicCallbacks
): boolean {
  const cost = item.goldValue * 2;
  if (hero.gold < cost || hero.inventory.length >= MAX_INVENTORY_SIZE) return false;
  hero.gold -= cost;
  hero.inventory.push(item);
  audioFX.playGold();
  callbacks.syncUI();
  callbacks.saveHero();
  return true;
}

export function buyPotionAction(
  hero: HeroState,
  type: PotionType,
  cost: number,
  callbacks: LogicCallbacks
): void {
  if (hero.gold < cost) return;
  const match = hero.belt.findIndex((b) => b && b.potionType === type && b.count < 8);
  const empty = hero.belt.findIndex((b) => !b || b.count === 0);
  if (match !== -1 && hero.belt[match]) {
    hero.belt[match]!.count += 1;
  } else if (empty !== -1) {
    hero.belt[empty] = { potionType: type, count: 1 };
  } else if (hero.inventory.length < MAX_INVENTORY_SIZE) {
    hero.inventory.push(createPotionItem(type));
  } else {
    callbacks.showNotice('Thắt lưng & túi đồ đã đầy!');
    return;
  }
  hero.gold -= cost;
  audioFX.playPotion();
  callbacks.syncUI();
}

export function gambleGearAction(
  hero: HeroState,
  magicFind: number,
  callbacks: LogicCallbacks
): void {
  if (hero.gold < 220 || hero.inventory.length >= MAX_INVENTORY_SIZE) {
    callbacks.showNotice('Cần 220 vàng và 1 ô trống trong túi!');
    return;
  }
  hero.gold -= 220;
  const roll = Math.random();
  const rarity = roll < 0.14 ? 'unique' : roll < 0.24 ? 'set' : roll < 0.58 ? 'rare' : 'magic';
  const g = generateRandomLoot(Math.max(2, hero.level + 1), magicFind + 40, rarity);
  hero.inventory.push(g);
  audioFX.playLootDrop(true);
  callbacks.showNotice(`Thử vận may nhận được: ${g.name}!`);
  callbacks.syncUI();
  callbacks.saveHero();
}

export function sellItemAction(
  hero: HeroState,
  uid: string,
  callbacks: LogicCallbacks
): void {
  const idx = hero.inventory.findIndex((i) => i.uid === uid);
  if (idx === -1) return;
  const [sold] = hero.inventory.splice(idx, 1);
  hero.gold += sold.goldValue;
  audioFX.playGold();
  callbacks.showNotice(`Đã bán ${sold.name} (+${sold.goldValue.toLocaleString()} vàng)!`);
  callbacks.syncUI();
  callbacks.saveHero();
}

export function sellItemsAction(
  hero: HeroState,
  uids: string[],
  callbacks: LogicCallbacks
): void {
  if (uids.length === 0) return;
  const idSet = new Set(uids);
  let totalGold = 0;
  let soldCount = 0;
  const remaining: typeof hero.inventory = [];
  for (const item of hero.inventory) {
    if (idSet.has(item.uid)) {
      totalGold += item.goldValue;
      soldCount += 1;
    } else {
      remaining.push(item);
    }
  }
  if (soldCount === 0) return;
  hero.inventory = remaining;
  hero.gold += totalGold;
  audioFX.playGold();
  callbacks.showNotice(
    `Đã bán ${soldCount} vật phẩm, nhận +${totalGold.toLocaleString()} vàng!`
  );
  callbacks.syncUI();
  callbacks.saveHero();
}

export function healFreeAction(hero: HeroState, callbacks: LogicCallbacks): void {
  const derived = computeDerivedStats(hero);
  hero.hp = derived.maxHp;
  hero.mana = derived.maxMana;
  hero.stamina = derived.maxStamina;
  audioFX.playPotion();
  callbacks.syncUI();
}

export function moveToStashAction(
  hero: HeroState,
  uid: string,
  callbacks: LogicCallbacks
): void {
  const idx = hero.inventory.findIndex((i) => i.uid === uid);
  if (idx === -1) return;
  const [itm] = hero.inventory.splice(idx, 1);
  hero.stash.push(itm);
  callbacks.syncUI();
  callbacks.saveHero();
}

export function takeFromStashAction(
  hero: HeroState,
  uid: string,
  callbacks: LogicCallbacks
): void {
  if (hero.inventory.length >= MAX_INVENTORY_SIZE) return;
  const idx = hero.stash.findIndex((i) => i.uid === uid);
  if (idx === -1) return;
  const [itm] = hero.stash.splice(idx, 1);
  hero.inventory.push(itm);
  callbacks.syncUI();
  callbacks.saveHero();
}
