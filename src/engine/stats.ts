import { CLASS_METADATA } from '../data/skills';
import { DerivedStats, EquipSlot, GameItem, HeroState, ItemStats } from '../types/game';

export function getEffectiveItemStats(item: GameItem): ItemStats {
  const out: ItemStats = { ...item.stats };
  for (const sock of item.socketed) {
    (Object.keys(sock.stats) as (keyof ItemStats)[]).forEach((k) => {
      const val = sock.stats[k];
      if (typeof val === 'number') {
        out[k] = (out[k] ?? 0) + val;
      }
    });
  }
  return out;
}

export function computeDerivedStats(hero: HeroState): DerivedStats {
  const meta = CLASS_METADATA[hero.heroClass];

  let str = hero.baseAttrs.str;
  let dex = hero.baseAttrs.dex;
  let vit = hero.baseAttrs.vit;
  let ene = hero.baseAttrs.ene;

  let hpBonus = 0;
  let manaBonus = 0;
  let minPhys = 3;
  let maxPhys = 6;
  let elemMin = 0;
  let elemMax = 0;
  let spellPower = 0;
  let defense = 8;
  let blockChance = 0;
  let critChance = 5;
  let attackSpeed = 0;
  let castRate = 0;
  let moveSpeed = 0;
  let lifeSteal = 0;
  let manaSteal = 0;
  let metalRes = 0;
  let woodRes = 0;
  let waterRes = 0;
  let fireRes = 0;
  let earthRes = 0;
  let magicFind = 0;
  let lightRadius = 6.5;
  let allSkills = 0;

  let immortalSetCount = 0;

  const slots: EquipSlot[] = [
    'helm',
    'amulet',
    'armor',
    'weapon',
    'offhand',
    'gloves',
    'belt',
    'boots',
    'ring1',
    'ring2',
  ];

  for (const slot of slots) {
    const item = hero.equipment[slot];
    if (!item) continue;
    if (item.setName?.includes('Immortal Legacy')) {
      immortalSetCount += 1;
    }
    const st = getEffectiveItemStats(item);
    // Support legacy field fallback smoothly if loading older saves
    const legacy = st as ItemStats & {
      coldDmg?: number;
      lightningDmg?: number;
      poisonDmg?: number;
      coldRes?: number;
      lightRes?: number;
      poisonRes?: number;
    };

    str += st.str ?? 0;
    dex += st.dex ?? 0;
    vit += st.vit ?? 0;
    ene += st.ene ?? 0;
    hpBonus += st.hp ?? 0;
    manaBonus += st.mana ?? 0;
    if (st.minDmg) minPhys += st.minDmg;
    if (st.maxDmg) maxPhys += st.maxDmg;

    const el =
      (st.metalDmg ?? 0) +
      (st.woodDmg ?? 0) +
      (st.waterDmg ?? 0) +
      (st.fireDmg ?? 0) +
      (st.earthDmg ?? 0) +
      (legacy.coldDmg ?? 0) +
      (legacy.lightningDmg ?? 0) +
      (legacy.poisonDmg ?? 0);
    elemMin += Math.floor(el * 0.75);
    elemMax += Math.ceil(el * 1.25);

    spellPower += st.spellPower ?? 0;
    defense += st.defense ?? 0;
    blockChance += st.blockChance ?? 0;
    critChance += st.critChance ?? 0;
    attackSpeed += st.attackSpeed ?? 0;
    castRate += st.castRate ?? 0;
    moveSpeed += st.moveSpeed ?? 0;
    lifeSteal += st.lifeSteal ?? 0;
    manaSteal += st.manaSteal ?? 0;

    metalRes += (st.metalRes ?? 0) + (legacy.lightRes ?? 0);
    woodRes += (st.woodRes ?? 0) + (legacy.poisonRes ?? 0);
    waterRes += (st.waterRes ?? 0) + (legacy.coldRes ?? 0);
    fireRes += st.fireRes ?? 0;
    earthRes += st.earthRes ?? 0;

    magicFind += st.magicFind ?? 0;
    lightRadius += st.lightRadius ?? 0;
    allSkills += st.allSkills ?? 0;
  }

  // Set bonuses
  if (immortalSetCount >= 2) {
    str += 12;
    hpBonus += 50;
    metalRes += 15;
    woodRes += 15;
    waterRes += 15;
    fireRes += 15;
    earthRes += 15;
  }
  if (immortalSetCount >= 3) {
    allSkills += 2;
    minPhys += 18;
    maxPhys += 30;
    magicFind += 35;
  }

  // Paladin Holy Fire Aura bonus (Hệ Hỏa)
  if (hero.activeAuraId === 'pal_holy_fire') {
    const rank = (hero.skillRanks['pal_holy_fire'] ?? 0) + allSkills;
    if (rank > 0) {
      elemMin += 6 + rank * 4;
      elemMax += 12 + rank * 6;
      fireRes += 10 + rank * 2;
      lightRadius += 1.2;
    }
  }

  // Attribute scaling
  const strMult = 1 + str * 0.015;
  const maxHp = Math.round(45 + hero.level * 12 + vit * meta.hpPerVit + hpBonus);
  const maxMana = Math.round(25 + hero.level * 6 + ene * meta.manaPerEne + manaBonus);
  const maxStamina = Math.round(70 + vit * 1.5);

  const minPhysDmg = Math.max(2, Math.round(minPhys * strMult));
  const maxPhysDmg = Math.max(minPhysDmg + 2, Math.round(maxPhys * strMult));

  const spellPowerPct = Math.round(spellPower + ene * 0.8);
  const attackRating = Math.round(60 + dex * 4 + hero.level * 8);
  const totalDefense = Math.round(defense + dex * 0.6);

  return {
    maxHp,
    maxMana,
    maxStamina,
    minPhysDmg,
    maxPhysDmg,
    elemMinDmg: elemMin,
    elemMaxDmg: elemMax,
    spellPowerPct,
    attackRating,
    defense: totalDefense,
    blockChance: Math.min(75, Math.round(blockChance + (blockChance > 0 ? dex * 0.15 : 0))),
    critChance: Math.min(65, Math.round(critChance + dex * 0.12)),
    attackSpeedPct: Math.max(-20, Math.min(120, attackSpeed)),
    castRatePct: Math.max(0, Math.min(120, castRate)),
    moveSpeedMult: 1 + Math.min(0.85, moveSpeed / 100),
    lifeSteal: Math.min(35, lifeSteal),
    manaSteal: Math.min(35, manaSteal),
    metalRes: Math.min(75, metalRes),
    woodRes: Math.min(75, woodRes),
    waterRes: Math.min(75, waterRes),
    fireRes: Math.min(75, fireRes),
    earthRes: Math.min(75, earthRes),
    magicFind,
    lightRadius: Math.min(12, Math.max(4.5, lightRadius)),
    allSkills,
    totalStr: str,
    totalDex: dex,
    totalVit: vit,
    totalEne: ene,
  };
}
