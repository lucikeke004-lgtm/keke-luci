import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Backpack,
  BookOpen,
  ChevronsUp,
  Coins,
  Crown,
  FlaskConical,
  Gem,
  Shield,
  Sparkles,
  Sword,
  Trash2,
  X,
} from 'lucide-react';
import woodSpiritPortraitUrl from '../assets/images/wood_spirit_portrait_1797570270941.jpg';
import { getSkinById } from '../data/characterSkins';
import { getRarityColor, getRarityLabel } from '../data/items';
import { CLASS_METADATA, getClassSkills } from '../data/skills';
import { DerivedStats, EquipSlot, GameItem, HeroState, ItemRarity } from '../types/game';
import { EmptySlotSilhouette, GameItemIcon, PaperdollSilhouetteBackdrop } from './ItemArtwork';

interface InventoryPanelProps {
  hero: HeroState;
  derived: DerivedStats;
  minionsSummary?: { skeletons: number; golems: number };
  onEquipItem: (itemUid: string) => void;
  onUnequipSlot: (slot: EquipSlot) => void;
  onUseConsumable: (itemUid: string) => void;
  onUseBeltSlot: (slotIdx: number) => void;
  onSocketItem: (socketableUid: string, targetUid: string, isEquipped: boolean, slot?: EquipSlot) => void;
  onDropItem: (itemUid: string) => void;
  onSortInventory: () => void;
  onSelectRightSkill: (skillId: string) => void;
  onClose: () => void;
}

type BagFilter = 'all' | 'weapon' | 'defense' | 'jewelry' | 'consumable';

const SLOT_LABELS: Record<EquipSlot, string> = {
  helm: 'Mũ',
  amulet: 'Dây Chuyền',
  gloves: 'Găng Tay',
  ring1: 'Nhẫn Trái',
  armor: 'Áo Giáp',
  ring2: 'Nhẫn Phải',
  weapon: 'Vũ Khí',
  belt: 'Thắt Lưng',
  offhand: 'Khiên / Cầu',
  boots: 'Giày',
};

function getParchmentRarityInk(rarity: ItemRarity): string {
  switch (rarity) {
    case 'unique':
      return '#7c2d12';
    case 'set':
      return '#14532d';
    case 'rare':
      return '#854d0e';
    case 'magic':
      return '#1e40af';
    default:
      return '#1f2937';
  }
}

export const InventoryPanel: React.FC<InventoryPanelProps> = ({
  hero,
  derived,
  minionsSummary,
  onEquipItem,
  onUnequipSlot,
  onUseConsumable,
  onUseBeltSlot,
  onSocketItem,
  onDropItem,
  onSortInventory,
  onSelectRightSkill,
  onClose,
}) => {
  const [inspected, setInspected] = useState<{ item: GameItem; equipped: boolean; slot?: EquipSlot } | null>(null);
  const [pendingSocketable, setPendingSocketable] = useState<GameItem | null>(null);
  const [bagFilter, setBagFilter] = useState<BagFilter>('all');
  const [showCombatSummary, setShowCombatSummary] = useState(false);

  const skin = getSkinById(hero.skinId, hero.heroClass);
  const classMeta = CLASS_METADATA[hero.heroClass];
  const portraitSrc = hero.customPortraitUrl || skin.portraitUrl;

  const canEquip = (item: GameItem): boolean => {
    return (
      hero.level >= item.levelReq &&
      derived.totalStr >= item.strReq &&
      derived.totalDex >= item.dexReq
    );
  };

  const filteredItems = useMemo(() => {
    if (bagFilter === 'all') return hero.inventory;
    return hero.inventory.filter((item) => {
      if (bagFilter === 'weapon') return item.category === 'weapon';
      if (bagFilter === 'defense') {
        return ['armor', 'helm', 'offhand', 'gloves', 'belt', 'boots'].includes(item.category);
      }
      if (bagFilter === 'jewelry') return item.category === 'ring' || item.category === 'amulet';
      return item.category === 'potion' || item.category === 'socketable';
    });
  }, [bagFilter, hero.inventory]);

  const totalBagCells = Math.max(24, Math.ceil(Math.max(filteredItems.length, 24) / 4) * 4);

  const handleBackpackClick = (item: GameItem, e: React.MouseEvent<HTMLButtonElement>) => {
    if (pendingSocketable) {
      if (item.uid === pendingSocketable.uid) {
        setPendingSocketable(null);
        return;
      }
      if (item.sockets > item.socketed.length) {
        onSocketItem(pendingSocketable.uid, item.uid, false);
        setPendingSocketable(null);
        return;
      }
    }

    // On touch input, tap once to inspect in parchment scroll, tap again to equip/use
    const nativeEvt = e.nativeEvent as PointerEvent;
    const isTouch = nativeEvt?.pointerType === 'touch';
    if (isTouch && inspected?.item.uid !== item.uid) {
      setInspected({ item, equipped: false });
      return;
    }

    if (item.category === 'socketable') {
      setPendingSocketable(item);
      setInspected({ item, equipped: false });
      return;
    }

    if (item.category === 'potion') {
      onUseConsumable(item.uid);
      if (inspected?.item.uid === item.uid) setInspected(null);
      return;
    }

    if (!canEquip(item)) {
      setInspected({ item, equipped: false });
      return;
    }

    onEquipItem(item.uid);
    setInspected({ item, equipped: true });
  };

  const handleEquipSlotClick = (slot: EquipSlot, e: React.MouseEvent<HTMLButtonElement>) => {
    const item = hero.equipment[slot];
    if (!item) return;

    if (pendingSocketable && item.sockets > item.socketed.length) {
      onSocketItem(pendingSocketable.uid, item.uid, true, slot);
      setPendingSocketable(null);
      return;
    }

    const nativeEvt = e.nativeEvent as PointerEvent;
    const isTouch = nativeEvt?.pointerType === 'touch';
    if (isTouch && (!inspected || !inspected.equipped || inspected.slot !== slot)) {
      setInspected({ item, equipped: true, slot });
      return;
    }

    onUnequipSlot(slot);
    setInspected(null);
  };

  const renderEquipSlot = (slot: EquipSlot) => {
    const item = hero.equipment[slot];
    const canSock = Boolean(pendingSocketable && item && item.sockets > item.socketed.length);
    const isSelected = inspected?.equipped && inspected.slot === slot;

    return (
      <button
        key={slot}
        type="button"
        title={item ? `${item.name} (${SLOT_LABELS[slot]})` : `${SLOT_LABELS[slot]} (Trống)`}
        onClick={(e) => handleEquipSlotClick(slot, e)}
        onMouseEnter={() => item && setInspected({ item, equipped: true, slot })}
        className={`relative h-12 w-12 sm:h-14 sm:w-14 rounded-[4px] border transition-colors cursor-pointer flex items-center justify-center shrink-0 ${
          canSock
            ? 'border-[#facc15] bg-[#2a230f] ring-1 ring-[#facc15]'
            : isSelected
              ? 'border-[#e6c478] bg-[#1b2c4a] ring-1 ring-[#e6c478]/70'
              : item
                ? 'border-[#8f7748] bg-[#132038]/95 hover:border-[#d9b86c] shadow-[inset_0_0_12px_rgba(0,0,0,0.65)]'
                : 'border-[#4d596e]/75 bg-[#121f36]/85 hover:border-[#7888a6] shadow-[inset_0_0_10px_rgba(0,0,0,0.7)]'
        }`}
      >
        <div className="pointer-events-none absolute inset-[2px] rounded-[2px] border border-white/[0.06]" />
        {item ? (
          <>
            <GameItemIcon item={item} className="w-8 h-8 sm:w-9 sm:h-9 drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]" />
            <span
              className="pointer-events-none absolute top-0.5 right-0.5 h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: getRarityColor(item.rarity) }}
            />
            {item.sockets > 0 && (
              <div className="pointer-events-none absolute bottom-0.5 left-1 flex items-center gap-0.5">
                {Array.from({ length: item.sockets }).map((_, idx) => {
                  const sock = item.socketed[idx];
                  return (
                    <span
                      key={idx}
                      className="h-1.5 w-1.5 rounded-full border border-white/50"
                      style={{ backgroundColor: sock ? sock.color : '#09101d' }}
                    />
                  );
                })}
              </div>
            )}
          </>
        ) : (
          <EmptySlotSilhouette kind={slot} className="w-7 h-7 sm:w-8 sm:h-8 opacity-85" />
        )}
      </button>
    );
  };

  const renderBeltPouch = (beltIdx: number) => {
    const slot = hero.belt[beltIdx];
    const hasPotions = Boolean(slot && slot.count > 0);
    const potPreview: GameItem | null = slot
      ? {
          uid: `belt_${beltIdx}`,
          templateId: `potion_${slot.potionType}`,
          name:
            slot.potionType === 'hp'
              ? 'Bình Máu'
              : slot.potionType === 'mana'
                ? 'Bình Mana'
                : slot.potionType === 'rejuv'
                  ? 'Bình Tái Tạo'
                  : 'Bình Thể Lực',
          baseName: 'Thắt lưng',
          category: 'potion',
          rarity: 'normal',
          levelReq: 1,
          strReq: 0,
          dexReq: 0,
          itemLevel: 1,
          goldValue: 20,
          stats: {},
          affixLines: [`Số lượng: ${slot.count}/8 · Nhấn để uống ngay`],
          sockets: 0,
          socketed: [],
          potionType: slot.potionType,
        }
      : null;

    return (
      <button
        key={`belt_${beltIdx}`}
        type="button"
        title={hasPotions ? `Ô Thắt Lưng ${beltIdx + 1} (Nhấn để uống)` : `Ô Thắt Lưng ${beltIdx + 1} (Trống)`}
        onClick={() => hasPotions && onUseBeltSlot(beltIdx)}
        className={`relative h-12 w-12 sm:h-14 sm:w-14 rounded-[4px] border transition-colors cursor-pointer flex items-center justify-center shrink-0 ${
          hasPotions
            ? 'border-[#8f7748] bg-[#132038]/95 hover:border-[#d9b86c] shadow-[inset_0_0_12px_rgba(0,0,0,0.65)]'
            : 'border-[#4d596e]/75 bg-[#121f36]/85 shadow-[inset_0_0_10px_rgba(0,0,0,0.7)]'
        }`}
      >
        <div className="pointer-events-none absolute inset-[2px] rounded-[2px] border border-white/[0.06]" />
        {potPreview && slot ? (
          <>
            <GameItemIcon item={potPreview} className="w-7 h-7 sm:w-8 sm:h-8" />
            <span className="pointer-events-none absolute bottom-0.5 right-1 font-mono-num text-[10px] font-bold text-[#fde68a] drop-shadow-[0_1px_2px_rgba(0,0,0,1)]">
              {slot.count}
            </span>
          </>
        ) : (
          <EmptySlotSilhouette kind="pouch" className="w-7 h-7 sm:w-8 sm:h-8 opacity-80" />
        )}
      </button>
    );
  };

  // Bottom 7 Hexagonal Slots: Unlocked Skills + Summoned Minions + Gems/Runes
  const hexEntries = useMemo(() => {
    const entries: Array<{
      id: string;
      label: string;
      countText?: string;
      accent: string;
      portraitUrl?: string;
      active?: boolean;
      kind: 'skill' | 'minion' | 'socketable';
      onClick: () => void;
    }> = [];

    const unlockedSkills = getClassSkills(hero.heroClass).filter(
      (s) => (hero.skillRanks[s.id] ?? 0) > 0 && s.canRightClick
    );
    for (const sk of unlockedSkills.slice(0, 3)) {
      const rank = (hero.skillRanks[sk.id] ?? 0) + derived.allSkills;
      entries.push({
        id: `sk_${sk.id}`,
        label: sk.name,
        countText: `${rank}`,
        accent: sk.color,
        portraitUrl:
          sk.type === 'summon'
            ? woodSpiritPortraitUrl
            : undefined,
        active: hero.rightSkillId === sk.id,
        kind: 'skill',
        onClick: () => onSelectRightSkill(sk.id),
      });
    }

    if (minionsSummary && minionsSummary.skeletons > 0) {
      entries.push({
        id: 'min_skel',
        label: 'Mộc Linh Triệu Hồi',
        countText: `${minionsSummary.skeletons}`,
        accent: '#4ade80',
        portraitUrl: woodSpiritPortraitUrl,
        kind: 'minion',
        onClick: () => setShowCombatSummary((v) => !v),
      });
    }
    if (minionsSummary && minionsSummary.golems > 0) {
      entries.push({
        id: 'min_golem',
        label: 'Người Đá Golem',
        countText: `${minionsSummary.golems}`,
        accent: '#fb923c',
        kind: 'minion',
        onClick: () => setShowCombatSummary((v) => !v),
      });
    }

    const socketables = hero.inventory.filter((i) => i.category === 'socketable');
    for (const sock of socketables) {
      if (entries.length >= 7) break;
      entries.push({
        id: `hex_sock_${sock.uid}`,
        label: sock.name,
        countText: sock.socketableData?.runeCode || 'Ngọc',
        accent: sock.tintColor || '#facc15',
        active: pendingSocketable?.uid === sock.uid,
        kind: 'socketable',
        onClick: () => {
          setPendingSocketable(sock);
          setInspected({ item: sock, equipped: false });
        },
      });
    }

    return entries.slice(0, 7);
  }, [derived.allSkills, hero.heroClass, hero.inventory, hero.rightSkillId, hero.skillRanks, minionsSummary, onSelectRightSkill, pendingSocketable?.uid]);

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/55 p-2 sm:p-4 pointer-events-auto">
      <div className="relative w-full max-w-[650px] max-h-[calc(100%-24px)] overflow-y-auto rounded-[6px] border-2 border-[#7c653e] bg-[#0e192d] shadow-[0_24px_70px_rgba(0,0,0,0.95)]">
        {/* Top Brass Filigree Edge */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#584628] via-[#d9ba74] to-[#584628]" />

        {/* TOP HEADER: Overlapping Portrait + Navy Banner + Parchment Bio / Inspector */}
        <div className="relative flex flex-col sm:flex-row bg-[#0d172a] border-b-2 border-[#6e5a37]">
          {/* Left Portrait Medallion Column */}
          <div className="relative flex sm:flex-col items-center justify-start gap-3 sm:gap-1.5 px-3 pt-3 pb-2 sm:w-[132px] shrink-0 bg-gradient-to-b from-[#13223b] to-[#0d1729] border-b sm:border-b-0 sm:border-r border-[#493b24]">
            <div className="relative">
              <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-full border-[3px] border-[#c8a760] bg-[#09111f] p-0.5 shadow-[0_6px_18px_rgba(0,0,0,0.85)] overflow-hidden">
                <img
                  src={portraitSrc}
                  alt={hero.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full rounded-full object-cover"
                />
              </div>
              {/* Level Badge centered at bottom of portrait */}
              <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 flex h-6 min-w-[24px] items-center justify-center rounded-full border border-[#c8a760] bg-[#16233a] px-1.5 font-mono-num text-[11px] font-bold text-[#f4dfae] shadow">
                {hero.level}
              </div>
            </div>

            {/* Small Crest Ring Toggle */}
            <button
              type="button"
              title="Chuyển nhanh Tiểu sử / Chỉ số nhân vật"
              onClick={() => {
                setInspected(null);
                setShowCombatSummary((v) => !v);
              }}
              className="mt-1 sm:mt-2 flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#b7954f] bg-[#132138] text-[#e6c985] hover:border-[#f3d999] hover:brightness-110 transition cursor-pointer shadow-[inset_0_0_8px_rgba(0,0,0,0.75)]"
            >
              <Crown className="h-4 w-4" />
            </button>

            <div className="sm:hidden flex-1 min-w-0">
              <div className="font-diablo text-sm font-bold text-[#f3dca6] truncate">{hero.name}</div>
              <div className="text-[11px] text-[#a9b7cf] truncate">{classMeta.title}</div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng túi đồ"
              className="sm:hidden flex h-10 w-10 items-center justify-center rounded-full border border-[#7c653e] bg-[#16243d] text-[#e6d5af] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Right Header: Navy Name Banner + Textured Parchment Scroll */}
          <div className="flex-1 min-w-0 flex flex-col">
            {/* Desktop Banner Strip */}
            <div className="hidden sm:flex items-center justify-between gap-2 bg-gradient-to-r from-[#162642] via-[#1c3052] to-[#111e35] px-3 py-1.5 border-b border-[#6e5a37]">
              <div className="flex items-center gap-2 min-w-0">
                <span className="flex h-6 w-6 items-center justify-center rounded border border-[#b7954f] bg-[#0e192d] text-[#f3d58c] shrink-0">
                  <Shield className="h-3.5 w-3.5" />
                </span>
                <span className="font-diablo text-sm font-bold text-[#f4dfae] truncate">{hero.name}</span>
                <span className="text-xs text-[#9fb2d1] whitespace-nowrap">· {classMeta.title}</span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  title="Xem chỉ số tổng hợp"
                  onClick={() => {
                    setInspected(null);
                    setShowCombatSummary((v) => !v);
                  }}
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-[#8e7445] bg-[#16243d] text-[#e8d5a8] hover:border-[#f0cf80] cursor-pointer"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Đóng bảng trang bị"
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-[#8e7445] bg-[#2c1922] text-[#f3d9c6] hover:border-[#f0cf80] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Warm Textured Parchment Panel */}
            <div className="relative flex-1 bg-gradient-to-b from-[#e1d4b7] to-[#ccb992] px-3.5 py-2.5 text-[#261c13] shadow-[inset_0_2px_10px_rgba(74,52,22,0.28)]">
              {/* Woven geometric top/bottom trim line */}
              <div className="pointer-events-none absolute inset-x-0 top-0 h-[3px] border-b border-[#9d8760]/60 bg-[#b9a37b]/50" />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px] border-t border-[#9d8760]/60 bg-[#b9a37b]/50" />

              {inspected ? (
                <div className="space-y-1.5 text-xs">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div
                        className="font-diablo text-sm font-bold leading-snug"
                        style={{ color: getParchmentRarityInk(inspected.item.rarity) }}
                      >
                        {inspected.item.name}
                      </div>
                      <div className="text-[11px] font-medium text-[#52402c]">
                        {inspected.item.baseName} · {getRarityLabel(inspected.item.rarity)}
                        {inspected.equipped ? ' · Đang mặc' : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono-num text-[11px] font-bold text-[#6e4c14]">
                        {inspected.item.goldValue}g
                      </span>
                      <button
                        type="button"
                        onClick={() => setInspected(null)}
                        className="rounded border border-[#8c7550] px-1.5 py-0.5 text-[10px] font-semibold text-[#3d2d1d] hover:bg-[#cbb790] cursor-pointer"
                      >
                        Tiểu sử
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-[#2c2116]">
                    {inspected.item.stats.minDmg !== undefined && (
                      <span className="font-semibold">
                        Sát thương: <span className="font-mono-num">{inspected.item.stats.minDmg}–{inspected.item.stats.maxDmg}</span>
                      </span>
                    )}
                    {inspected.item.stats.defense !== undefined && (
                      <span className="font-semibold">
                        Giáp: <span className="font-mono-num">{inspected.item.stats.defense}</span>
                      </span>
                    )}
                    {inspected.item.affixLines.map((line, i) => (
                      <span key={i} className="text-[#1e3a8a] font-medium">
                        · {line}
                      </span>
                    ))}
                    {inspected.item.socketed.map((s, i) => (
                      <span key={`sock_${i}`} className="text-[#7c2d12] font-semibold">
                        [{s.name}: {s.bonusText}]
                      </span>
                    ))}
                    {inspected.item.sockets > 0 && (
                      <span className="text-[#5c4832]">
                        Lỗ khảm: {inspected.item.socketed.length}/{inspected.item.sockets}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#a38e68]/60">
                    <div className="flex items-center gap-2 text-[10px] font-mono-num text-[#4a3927]">
                      <span>Cấp {inspected.item.levelReq}</span>
                      {inspected.item.strReq > 0 && (
                        <span className={derived.totalStr < inspected.item.strReq ? 'font-bold text-[#991b1b]' : ''}>
                          STR {inspected.item.strReq}
                        </span>
                      )}
                      {inspected.item.dexReq > 0 && (
                        <span className={derived.totalDex < inspected.item.dexReq ? 'font-bold text-[#991b1b]' : ''}>
                          DEX {inspected.item.dexReq}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      {!inspected.equipped && (
                        <button
                          type="button"
                          onClick={() => {
                            if (inspected.item.category === 'socketable') {
                              setPendingSocketable(inspected.item);
                            } else if (inspected.item.category === 'potion') {
                              onUseConsumable(inspected.item.uid);
                              setInspected(null);
                            } else if (canEquip(inspected.item)) {
                              onEquipItem(inspected.item.uid);
                              setInspected({ item: inspected.item, equipped: true });
                            }
                          }}
                          className="rounded border border-[#4a3519] bg-[#1e3354] px-2.5 py-1 text-[11px] font-semibold text-[#f3dfb0] hover:brightness-110 cursor-pointer whitespace-nowrap"
                        >
                          {inspected.item.category === 'socketable'
                            ? 'Khảm vào đồ'
                            : inspected.item.category === 'potion'
                              ? 'Uống ngay'
                              : canEquip(inspected.item)
                                ? 'Trang bị'
                                : 'Thiếu ĐK'}
                        </button>
                      )}
                      {inspected.equipped && inspected.slot && (
                        <button
                          type="button"
                          onClick={() => {
                            onUnequipSlot(inspected.slot!);
                            setInspected(null);
                          }}
                          className="rounded border border-[#4a3519] bg-[#1e3354] px-2.5 py-1 text-[11px] font-semibold text-[#f3dfb0] hover:brightness-110 cursor-pointer whitespace-nowrap"
                        >
                          Tháo ra
                        </button>
                      )}
                      {!inspected.equipped && (
                        <button
                          type="button"
                          onClick={() => {
                            onDropItem(inspected.item.uid);
                            setInspected(null);
                          }}
                          className="rounded border border-[#7c2d12] bg-[#991b1b] px-2 py-1 text-[11px] font-semibold text-[#fee2e2] hover:brightness-110 cursor-pointer flex items-center gap-1 whitespace-nowrap"
                        >
                          <Trash2 className="w-3 h-3" /> Vứt
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ) : showCombatSummary ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-3 gap-y-1 text-[11px] text-[#2b2015]">
                  <div>Máu: <strong className="font-mono-num">{Math.round(hero.hp)}/{derived.maxHp}</strong></div>
                  <div>Mana: <strong className="font-mono-num">{Math.round(hero.mana)}/{derived.maxMana}</strong></div>
                  <div>Sát thương: <strong className="font-mono-num">{derived.minPhysDmg}–{derived.maxPhysDmg}</strong></div>
                  <div>Giáp: <strong className="font-mono-num">{derived.defense}</strong></div>
                  <div>Phép: <strong className="font-mono-num">+{derived.spellPowerPct}%</strong></div>
                  <div>Magic Find: <strong className="font-mono-num">+{derived.magicFind}%</strong></div>
                  <div>STR / DEX: <strong className="font-mono-num">{derived.totalStr} / {derived.totalDex}</strong></div>
                  <div>VIT / ENE: <strong className="font-mono-num">{derived.totalVit} / {derived.totalEne}</strong></div>
                  <div>Ngũ Hành: <strong className="font-mono-num">{derived.metalRes}/{derived.woodRes}/{derived.waterRes}/{derived.fireRes}/{derived.earthRes}%</strong></div>
                </div>
              ) : (
                <div className="space-y-1 text-xs leading-relaxed">
                  <p className="text-[#2a2015]">
                    <strong>{skin.name}</strong> — {skin.description}
                  </p>
                  <p className="text-[11px] text-[#4f3e2b] font-mono-num">
                    Sát thương {derived.minPhysDmg}–{derived.maxPhysDmg} · Giáp {derived.defense} · Tốc chạy {Math.round(derived.moveSpeedMult * 100)}% · MF +{derived.magicFind}%
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Pending Socket Notice */}
        {pendingSocketable && (
          <div className="flex items-center justify-between gap-2 border-b border-[#8a6d33] bg-[#2a2010] px-3 py-1.5 text-xs text-[#fde68a]">
            <span>
              Đang chọn <strong>{pendingSocketable.name}</strong> — Chạm vào trang bị có lỗ trống để khảm!
            </span>
            <button
              type="button"
              onClick={() => setPendingSocketable(null)}
              className="rounded border border-[#a16207] px-2 py-0.5 text-[11px] font-semibold text-[#fca5a5] cursor-pointer whitespace-nowrap"
            >
              Hủy
            </button>
          </div>
        )}

        {/* MAIN SPLIT: Left Paperdoll Equipment + Right Inventory Grid */}
        <div className="grid grid-cols-1 md:grid-cols-[270px_1fr] gap-2 p-2.5 bg-[#0f1c32]">
          {/* LEFT PANE: Equipment Paperdoll with Sunburst & Silhouette */}
          <div className="relative overflow-hidden rounded-[4px] border border-[#3a4b6b] bg-[#0c1629] px-3 py-3 flex flex-col justify-between min-h-[310px]">
            <PaperdollSilhouetteBackdrop />

            <div className="relative z-10 flex flex-col gap-2.5 items-center justify-center my-auto">
              {/* Row 1: Amulet | Helm | Gloves */}
              <div className="grid grid-cols-3 gap-x-5 sm:gap-x-6 items-center">
                {renderEquipSlot('amulet')}
                <div className="-mt-1">{renderEquipSlot('helm')}</div>
                {renderEquipSlot('gloves')}
              </div>

              {/* Row 2: Ring 1 | Armor | Ring 2 */}
              <div className="grid grid-cols-3 gap-x-5 sm:gap-x-6 items-center">
                {renderEquipSlot('ring1')}
                {renderEquipSlot('armor')}
                {renderEquipSlot('ring2')}
              </div>

              {/* Row 3: Weapon | Belt | Offhand */}
              <div className="grid grid-cols-3 gap-x-5 sm:gap-x-6 items-center">
                {renderEquipSlot('weapon')}
                {renderEquipSlot('belt')}
                {renderEquipSlot('offhand')}
              </div>

              {/* Row 4: Belt Pouch 1 | Silhouette Gap | Belt Pouch 2 */}
              <div className="grid grid-cols-3 gap-x-5 sm:gap-x-6 items-center">
                {renderBeltPouch(0)}
                <div className="h-12 w-12 sm:h-14 sm:w-14 pointer-events-none" aria-hidden="true" />
                {renderBeltPouch(1)}
              </div>

              {/* Row 5: Belt Pouch 3 | Boots | Belt Pouch 4 */}
              <div className="grid grid-cols-3 gap-x-5 sm:gap-x-6 items-center">
                {renderBeltPouch(2)}
                {renderEquipSlot('boots')}
                {renderBeltPouch(3)}
              </div>
            </div>
          </div>

          {/* RIGHT PANE: Filter Bar + 4-Col Inventory Grid + Gold Footer */}
          <div className="flex flex-col rounded-[4px] border border-[#3a4b6b] bg-[#0c1629] overflow-hidden">
            {/* Top Category Filter & Sort Strip */}
            <div className="flex items-center justify-between gap-1 border-b border-[#2c3c59] bg-[#122038] px-2 py-1.5">
              <div className="flex items-center gap-1">
                {(
                  [
                    { id: 'all', label: 'Tất cả', icon: Backpack },
                    { id: 'weapon', label: 'Vũ khí', icon: Sword },
                    { id: 'defense', label: 'Giáp trụ', icon: Shield },
                    { id: 'jewelry', label: 'Trang sức', icon: Crown },
                    { id: 'consumable', label: 'Bình & Ngọc', icon: FlaskConical },
                  ] as const
                ).map((tab) => {
                  const Icon = tab.icon;
                  const active = bagFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      title={tab.label}
                      onClick={() => setBagFilter(tab.id)}
                      className={`flex h-8 w-8 items-center justify-center rounded-[3px] border transition-colors cursor-pointer ${
                        active
                          ? 'border-[#d8bc78] bg-[#e0cfb0] text-[#281e12] shadow-sm'
                          : 'border-transparent bg-transparent text-[#8fa1c2] hover:bg-[#1a2c4a] hover:text-[#e2d4b8]'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                title="Sắp xếp túi đồ theo độ hiếm"
                onClick={onSortInventory}
                className="flex h-8 items-center gap-1 rounded-[3px] border border-[#36496b] bg-[#172742] px-2 text-[11px] font-medium text-[#b6c6e3] hover:border-[#c8a862] hover:text-[#f5e3b8] cursor-pointer whitespace-nowrap"
              >
                <ArrowUpDown className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sắp xếp</span>
              </button>
            </div>

            {/* 4-Column Fixed Beveled Bag Grid */}
            <div className="flex-1 p-2 max-h-[256px] overflow-y-auto">
              <div className="grid grid-cols-4 gap-1.5">
                {Array.from({ length: totalBagCells }).map((_, idx) => {
                  const item = filteredItems[idx];
                  if (!item) {
                    return (
                      <div
                        key={`empty_${idx}`}
                        className="aspect-square min-h-[54px] rounded-[4px] border border-[#334461] bg-[#111e35] shadow-[inset_0_2px_8px_rgba(0,0,0,0.65)]"
                      />
                    );
                  }

                  const canSock = Boolean(pendingSocketable && item.sockets > item.socketed.length);
                  const usable = item.category === 'potion' || item.category === 'socketable' || canEquip(item);
                  const isSelected = !inspected?.equipped && inspected?.item.uid === item.uid;

                  return (
                    <div
                      key={item.uid}
                      onMouseEnter={() => setInspected({ item, equipped: false })}
                      className={`group relative aspect-square min-h-[54px] rounded-[4px] border transition-colors flex flex-col items-center justify-center p-1 ${
                        canSock
                          ? 'border-[#facc15] bg-[#2a230f] ring-1 ring-[#facc15]'
                          : isSelected
                            ? 'border-[#e6c478] bg-[#1b2d4d]'
                            : 'border-[#5a5649] bg-[#15233c] hover:border-[#c8a862]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={(e) => handleBackpackClick(item, e)}
                        title={`${item.name} — ${getRarityLabel(item.rarity)}`}
                        className="flex h-full w-full flex-col items-center justify-center cursor-pointer"
                      >
                        <GameItemIcon item={item} className="w-7 h-7 sm:w-8 sm:h-8 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]" />
                        <span
                          className="mt-0.5 w-full truncate text-center text-[9px] font-semibold leading-none"
                          style={{ color: getRarityColor(item.rarity) }}
                        >
                          {item.name}
                        </span>
                      </button>

                      {/* Rarity corner indicator */}
                      <span
                        className="pointer-events-none absolute top-1 left-1 h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: getRarityColor(item.rarity) }}
                      />

                      {/* Missing Req indicator */}
                      {!usable && (
                        <span className="pointer-events-none absolute top-0.5 right-1 text-[9px] font-bold text-[#f87171]">
                          !
                        </span>
                      )}

                      {/* Sockets */}
                      {item.sockets > 0 && (
                        <div className="pointer-events-none absolute bottom-1 left-1 flex items-center gap-0.5">
                          {Array.from({ length: item.sockets }).map((_, sIdx) => (
                            <span
                              key={sIdx}
                              className="h-1.5 w-1.5 rounded-full border border-white/50"
                              style={{ backgroundColor: item.socketed[sIdx] ? item.socketed[sIdx].color : '#09101d' }}
                            />
                          ))}
                        </div>
                      )}

                      {/* Quick Drop Button (hover on desktop) */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDropItem(item.uid);
                          if (inspected?.item.uid === item.uid) setInspected(null);
                        }}
                        title="Vứt bỏ"
                        className="opacity-0 group-hover:opacity-100 absolute top-0.5 right-0.5 rounded bg-[#0c1629]/90 p-0.5 text-[#9fb2d1] hover:text-[#f87171] cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Bottom Gold & Capacity Footer inside Inventory Pane */}
            <div className="flex items-center justify-between border-t border-[#2c3c59] bg-[#101c33] px-2.5 py-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  title="Sắp xếp nhanh"
                  onClick={onSortInventory}
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-[#6e5a37] bg-[#182844] text-[#d9bc7a] hover:border-[#f0cf80] cursor-pointer"
                >
                  <ChevronsUp className="h-4 w-4" />
                </button>
                <span className="font-mono-num text-[11px] text-[#8ea0bf]">
                  {hero.inventory.length}/32 ô
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="font-mono-num text-sm font-bold text-[#f3e5c2]">
                  {hero.gold.toLocaleString()}
                </span>
                <span className="flex h-5 w-5 items-center justify-center rounded-full border border-[#c8a860] bg-[#3b2f17] text-[#facc15]">
                  <Coins className="h-3 w-3" />
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* BOTTOM STRIP: 7 Hexagonal Skill / Minion / Gem Slots */}
        <div className="border-t border-[#344666] bg-[#0b1526] px-2.5 py-2.5">
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2 max-w-[600px] mx-auto">
            {Array.from({ length: 7 }).map((_, idx) => {
              const entry = hexEntries[idx];
              if (!entry) {
                return (
                  <div
                    key={`hex_empty_${idx}`}
                    className="relative aspect-[1/1.08] flex items-center justify-center [clip-path:polygon(50%_0%,100%_25%,100%_75%,50%_100%,0%_75%,0%_25%)] bg-[#324361] p-[2px]"
                  >
                    <div className="h-full w-full [clip-path:polygon(50%_0%,100%_25%,100%_75%,50%_100%,0%_75%,0%_25%)] bg-[#101c31] opacity-85" />
                  </div>
                );
              }

              return (
                <button
                  key={entry.id}
                  type="button"
                  title={entry.label}
                  onClick={entry.onClick}
                  className={`relative aspect-[1/1.08] flex items-center justify-center [clip-path:polygon(50%_0%,100%_25%,100%_75%,50%_100%,0%_75%,0%_25%)] p-[2px] transition-transform active:scale-95 cursor-pointer ${
                    entry.active ? 'bg-[#facc15]' : 'bg-[#7d6840] hover:bg-[#d4b46a]'
                  }`}
                >
                  <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden [clip-path:polygon(50%_0%,100%_25%,100%_75%,50%_100%,0%_75%,0%_25%)] bg-gradient-to-b from-[#1e3152] to-[#0f1a2e] px-1 text-center">
                    {entry.portraitUrl ? (
                      <img
                        src={entry.portraitUrl}
                        alt={entry.label}
                        referrerPolicy="no-referrer"
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                    ) : entry.kind === 'socketable' ? (
                      <Gem className="h-4 w-4 sm:h-5 sm:w-5" style={{ color: entry.accent }} />
                    ) : entry.kind === 'minion' ? (
                      <Shield className="h-4 w-4 sm:h-5 sm:w-5" style={{ color: entry.accent }} />
                    ) : (
                      <Sparkles className="h-4 w-4 sm:h-5 sm:w-5" style={{ color: entry.accent }} />
                    )}
                    {entry.countText && (
                      <span
                        className={`relative z-10 font-mono-num text-[10px] font-bold leading-none text-[#f4dfae] drop-shadow-[0_1px_2px_rgba(0,0,0,1)] ${
                          entry.portraitUrl ? 'mt-auto mb-1 rounded bg-black/75 px-1.5 py-0.5' : 'mt-0.5'
                        }`}
                      >
                        {entry.countText}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
