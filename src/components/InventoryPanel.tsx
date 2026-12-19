import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Backpack,
  Check,
  ChevronsUp,
  Coins,
  Crown,
  FlaskConical,
  Heart,
  Shield,
  Sword,
  Trash2,
  X,
} from 'lucide-react';
import { getSkinById } from '../data/characterSkins';
import { getRarityColor, getRarityLabel, MAX_INVENTORY_SIZE } from '../data/items';
import { PARTNER_REVIVE_COST, computePartnerStats } from '../logic/partnerLogic';
import { DerivedStats, EquipSlot, GameItem, HeroState } from '../types/game';
import { EmptySlotSilhouette, GameItemIcon, PaperdollSilhouetteBackdrop } from './ItemArtwork';

interface InventoryPanelProps {
  hero: HeroState;
  derived: DerivedStats;
  inTown?: boolean;
  minionsSummary?: { skeletons: number; golems: number };
  onEquipItem: (itemUid: string) => void;
  onUnequipSlot: (slot: EquipSlot) => void;
  onEquipPartnerItem?: (partnerId: string, itemUid: string) => void;
  onUnequipPartnerSlot?: (partnerId: string, slot: EquipSlot) => void;
  onRevivePartner?: (partnerId: string, free: boolean) => void;
  onUseConsumable: (itemUid: string) => void;
  onUseBeltSlot: (slotIdx: number) => void;
  onSocketItem: (socketableUid: string, targetUid: string, isEquipped: boolean, slot?: EquipSlot) => void;
  onDropItem: (itemUid: string) => void;
  onSellItems?: (itemUids: string[]) => void;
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

export const InventoryPanel: React.FC<InventoryPanelProps> = ({
  hero,
  derived,
  inTown = false,
  onEquipItem,
  onUnequipSlot,
  onEquipPartnerItem,
  onUnequipPartnerSlot,
  onRevivePartner,
  onUseConsumable,
  onUseBeltSlot,
  onSocketItem,
  onDropItem,
  onSellItems,
  onSortInventory,
  onClose,
}) => {
  const [ownerId, setOwnerId] = useState<'hero' | string>('hero');
  const [inspected, setInspected] = useState<{ item: GameItem; equipped: boolean; slot?: EquipSlot } | null>(null);
  const [pendingSocketable, setPendingSocketable] = useState<GameItem | null>(null);
  const [bagFilter, setBagFilter] = useState<BagFilter>('all');
  const [sellMode, setSellMode] = useState(false);
  const [selectedSellIds, setSelectedSellIds] = useState<string[]>([]);

  const partners = hero.partners ?? [];
  const activePartner = ownerId === 'hero' ? null : partners.find((p) => p.id === ownerId) ?? null;
  const activeEquipment = activePartner ? activePartner.equipment : hero.equipment;
  const heroSkin = getSkinById(hero.skinId, hero.heroClass);
  const heroPortrait = hero.customPortraitUrl || heroSkin.portraitUrl;
  const activePartnerStats = activePartner ? computePartnerStats(activePartner) : null;

  const isUsableByPartner = (item: GameItem): boolean =>
    item.category !== 'socketable' && (item.category !== 'potion' || item.potionType === 'hp');

  const canEquip = (item: GameItem): boolean => {
    if (activePartner) return isUsableByPartner(item);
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

  // Show all 200 bag slots in 'all' view (internal scroll inside fixed 4-col pane), or multiples of 4 for filtered views
  const totalBagCells =
    bagFilter === 'all' ? MAX_INVENTORY_SIZE : Math.max(12, Math.ceil(filteredItems.length / 4) * 4);

  const selectedSellSet = useMemo(() => new Set(selectedSellIds), [selectedSellIds]);
  const selectedSellGold = useMemo(
    () =>
      hero.inventory.reduce(
        (sum, it) => (selectedSellSet.has(it.uid) ? sum + it.goldValue : sum),
        0
      ),
    [hero.inventory, selectedSellSet]
  );

  const toggleSelectForSell = (uid: string) => {
    setSelectedSellIds((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  const handleConfirmSell = () => {
    if (selectedSellIds.length === 0 || !onSellItems) return;
    onSellItems(selectedSellIds);
    setSelectedSellIds([]);
    setSellMode(false);
    setInspected(null);
  };

  const handleBackpackClick = (item: GameItem, e: React.MouseEvent<HTMLButtonElement>) => {
    if (sellMode) {
      toggleSelectForSell(item.uid);
      setInspected({ item, equipped: false });
      return;
    }

    if (!activePartner && pendingSocketable) {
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

    const nativeEvt = e.nativeEvent as PointerEvent;
    const isTouch = nativeEvt?.pointerType === 'touch';
    if (isTouch && inspected?.item.uid !== item.uid) {
      setInspected({ item, equipped: false });
      return;
    }

    if (activePartner) {
      if (!isUsableByPartner(item)) {
        setInspected({ item, equipped: false });
        return;
      }
      onEquipPartnerItem?.(activePartner.id, item.uid);
      if (item.category === 'potion') {
        setInspected(null);
      } else {
        setInspected({ item, equipped: true });
      }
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
    const item = activeEquipment[slot];
    if (!item) return;

    if (!activePartner && pendingSocketable && item.sockets > item.socketed.length) {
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

    if (activePartner) {
      onUnequipPartnerSlot?.(activePartner.id, slot);
    } else {
      onUnequipSlot(slot);
    }
    setInspected(null);
  };

  const renderEquipSlot = (slot: EquipSlot) => {
    const item = activeEquipment[slot];
    const canSock = Boolean(!activePartner && pendingSocketable && item && item.sockets > item.socketed.length);
    const isSelected = inspected?.equipped && inspected.slot === slot;

    return (
      <button
        key={slot}
        type="button"
        title={item ? `${item.name} (${SLOT_LABELS[slot]})` : `${SLOT_LABELS[slot]} (Trống)`}
        onClick={(e) => handleEquipSlotClick(slot, e)}
        onMouseEnter={() => item && setInspected({ item, equipped: true, slot })}
        className={`relative h-9 w-9 sm:h-11 sm:w-11 md:h-[52px] md:w-[52px] rounded-[4px] border transition-colors cursor-pointer flex items-center justify-center shrink-0 ${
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
            <GameItemIcon
              item={item}
              className="w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]"
            />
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
          <EmptySlotSilhouette kind={slot} className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7 opacity-85" />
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
        className={`relative h-9 w-9 sm:h-11 sm:w-11 md:h-[52px] md:w-[52px] rounded-[4px] border transition-colors cursor-pointer flex items-center justify-center shrink-0 ${
          hasPotions
            ? 'border-[#8f7748] bg-[#132038]/95 hover:border-[#d9b86c] shadow-[inset_0_0_12px_rgba(0,0,0,0.65)]'
            : 'border-[#4d596e]/75 bg-[#121f36]/85 shadow-[inset_0_0_10px_rgba(0,0,0,0.7)]'
        }`}
      >
        <div className="pointer-events-none absolute inset-[2px] rounded-[2px] border border-white/[0.06]" />
        {potPreview && slot ? (
          <>
            <GameItemIcon item={potPreview} className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7" />
            <span className="pointer-events-none absolute bottom-0 right-0.5 font-mono-num text-[9px] sm:text-[10px] font-bold text-[#fde68a] drop-shadow-[0_1px_2px_rgba(0,0,0,1)]">
              {slot.count}
            </span>
          </>
        ) : (
          <EmptySlotSilhouette kind="pouch" className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7 opacity-80" />
        )}
      </button>
    );
  };

  return (
    <div
      onClick={onClose}
      className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black/60 p-1.5 sm:p-4 pointer-events-auto"
    >
      {/* Clean 2-Pane Diablo Inventory Window matching reference screenshot, fits 100% in viewport without scrolling */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[440px] sm:max-w-[560px] md:max-w-[660px] max-h-[92%] overflow-hidden rounded-[6px] border-2 border-[#7c653e] bg-[#0f1c32] p-1.5 sm:p-2.5 shadow-[0_24px_70px_rgba(0,0,0,0.95)] flex flex-col"
      >
        {/* Top Owner Tabs: Hero + Hired Partners */}
        <div className="mb-1.5 flex items-center gap-1 overflow-x-auto rounded-[4px] border border-[#3a4b6b] bg-[#0c1629] p-1 shrink-0">
          <button
            type="button"
            onClick={() => {
              setOwnerId('hero');
              setInspected(null);
            }}
            className={`flex items-center gap-1.5 rounded-[3px] border px-2 py-1 text-[10px] sm:text-[11px] font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
              !activePartner
                ? 'border-[#d8bc78] bg-[#362819] text-[#ffe596]'
                : 'border-[#2c3c59] bg-[#121f36] text-[#9fb2d1] hover:border-[#8c6838] hover:text-[#f3dba0]'
            }`}
          >
            <img
              src={heroPortrait}
              alt={hero.name}
              referrerPolicy="no-referrer"
              className="h-4 w-4 sm:h-5 sm:w-5 rounded-sm border border-[#8c6838]/80 object-cover shrink-0 bg-[#09080a]"
            />
            <span className="truncate max-w-[100px]">{hero.name}</span>
            <span className="font-mono-num text-[9px] text-[#facc15]">Cấp {hero.level}</span>
          </button>

          {partners.map((pt) => {
            const ptSkin = getSkinById(pt.skinId, pt.heroClass);
            const active = activePartner?.id === pt.id;
            return (
              <button
                key={pt.id}
                type="button"
                onClick={() => {
                  setOwnerId(pt.id);
                  setPendingSocketable(null);
                  setInspected(null);
                }}
                className={`flex items-center gap-1.5 rounded-[3px] border px-2 py-1 text-[10px] sm:text-[11px] font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'border-[#38bdf8] bg-[#16314f] text-[#bae6fd]'
                    : 'border-[#2c3c59] bg-[#121f36] text-[#9fb2d1] hover:border-[#38bdf8]/70 hover:text-[#e0f2fe]'
                } ${pt.dead ? 'opacity-70' : ''}`}
              >
                <img
                  src={ptSkin.portraitUrl}
                  alt={pt.name}
                  referrerPolicy="no-referrer"
                  className={`h-4 w-4 sm:h-5 sm:w-5 rounded-sm border object-cover shrink-0 bg-[#09080a] ${
                    pt.dead ? 'border-[#dc2626] grayscale' : 'border-[#38bdf8]/80'
                  }`}
                />
                <span className="truncate max-w-[96px]">{pt.name}</span>
                <span className="font-mono-num text-[9px] text-[#7dd3fc]">Cấp {pt.level}</span>
              </button>
            );
          })}

          <div className="ml-auto flex items-center pl-1 shrink-0">
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng túi đồ"
              title="Đóng túi đồ [I]"
              className="flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-[3px] border border-[#5e4631] bg-[#24161b] text-[#e6d5af] hover:border-[#d4af5f] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Pending Socket Bar (only shown while socketing a rune/gem) */}
        {!activePartner && pendingSocketable && (
          <div className="mb-1.5 flex items-center justify-between gap-2 rounded border border-[#8a6d33] bg-[#2a2010] px-2.5 py-1 text-[11px] text-[#fde68a] shrink-0">
            <span className="truncate">
              Đang chọn <strong>{pendingSocketable.name}</strong> — Chạm trang bị có lỗ để khảm
            </span>
            <button
              type="button"
              onClick={() => setPendingSocketable(null)}
              className="rounded border border-[#a16207] px-1.5 py-0.5 text-[10px] font-semibold text-[#fca5a5] cursor-pointer whitespace-nowrap shrink-0"
            >
              Hủy
            </button>
          </div>
        )}

        {/* Side-by-side Split on BOTH Mobile and PC */}
        <div className="grid grid-cols-[auto_1fr] gap-1.5 sm:gap-2.5 items-stretch min-h-0">
          {/* LEFT PANE: Equipment Paperdoll with Silhouette & Belt Pouches (Hero) or Partner Stats */}
          <div className="relative overflow-hidden rounded-[4px] border border-[#3a4b6b] bg-[#0c1629] px-2 sm:px-3.5 py-2 sm:py-3 flex flex-col justify-center">
            <PaperdollSilhouetteBackdrop />

            {activePartner && activePartnerStats && (
              <div className="relative z-10 mb-1.5 flex flex-col items-center gap-0.5 rounded-[3px] border border-[#2c3c59] bg-[#091224]/85 px-1.5 py-1 text-[9px] font-mono-num">
                <div className="flex items-center gap-1.5 w-full justify-between">
                  <span className="flex items-center gap-0.5 text-[#bae6fd]">
                    <Heart className="w-2.5 h-2.5 text-[#38bdf8] shrink-0" />
                    {Math.round(activePartner.hp)}/{activePartnerStats.maxHp}
                  </span>
                  <span className="text-[#fde68a]">ST {activePartnerStats.minDmg}-{activePartnerStats.maxDmg}</span>
                </div>
                <div className="flex items-center gap-1.5 w-full justify-between">
                  <span className="text-[#cbd5e1]">Thủ {activePartnerStats.defense}</span>
                  {(activePartner.dead || activePartner.hp < activePartnerStats.maxHp) && onRevivePartner && (
                    <button
                      type="button"
                      onClick={() => onRevivePartner(activePartner.id, inTown || !activePartner.dead)}
                      className="rounded border border-[#4ade80]/70 bg-[#11311f] px-1 py-0.5 text-[8px] font-bold text-[#bbf7d0] hover:brightness-115 cursor-pointer"
                    >
                      {activePartner.dead
                        ? inTown
                          ? 'Hồi sinh (0v)'
                          : `Hồi sinh (${PARTNER_REVIVE_COST}v)`
                        : 'Hồi máu'}
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="relative z-10 flex flex-col gap-1.5 sm:gap-2.5 items-center justify-center">
              {/* Row 1: Amulet | Helm | Gloves */}
              <div className="grid grid-cols-3 gap-x-2.5 sm:gap-x-4 md:gap-x-5 items-center">
                {renderEquipSlot('amulet')}
                <div className="-mt-0.5">{renderEquipSlot('helm')}</div>
                {renderEquipSlot('gloves')}
              </div>

              {/* Row 2: Ring 1 | Armor | Ring 2 */}
              <div className="grid grid-cols-3 gap-x-2.5 sm:gap-x-4 md:gap-x-5 items-center">
                {renderEquipSlot('ring1')}
                {renderEquipSlot('armor')}
                {renderEquipSlot('ring2')}
              </div>

              {/* Row 3: Weapon | Belt | Offhand */}
              <div className="grid grid-cols-3 gap-x-2.5 sm:gap-x-4 md:gap-x-5 items-center">
                {renderEquipSlot('weapon')}
                {renderEquipSlot('belt')}
                {renderEquipSlot('offhand')}
              </div>

              {/* Row 4 & 5: Hero Belt Pouches + Boots OR Partner Boots */}
              {activePartner ? (
                <div className="grid grid-cols-3 gap-x-2.5 sm:gap-x-4 md:gap-x-5 items-center">
                  <div className="h-9 w-9 sm:h-11 sm:w-11 md:h-[52px] md:w-[52px] pointer-events-none" aria-hidden="true" />
                  {renderEquipSlot('boots')}
                  <div className="h-9 w-9 sm:h-11 sm:w-11 md:h-[52px] md:w-[52px] pointer-events-none" aria-hidden="true" />
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-3 gap-x-2.5 sm:gap-x-4 md:gap-x-5 items-center">
                    {renderBeltPouch(0)}
                    <div className="h-9 w-9 sm:h-11 sm:w-11 md:h-[52px] md:w-[52px] pointer-events-none" aria-hidden="true" />
                    {renderBeltPouch(1)}
                  </div>
                  <div className="grid grid-cols-3 gap-x-2.5 sm:gap-x-4 md:gap-x-5 items-center">
                    {renderBeltPouch(2)}
                    {renderEquipSlot('boots')}
                    {renderBeltPouch(3)}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* RIGHT PANE: Filter Bar + 4-Col Inventory Grid + Gold Footer */}
          <div className="flex flex-col rounded-[4px] border border-[#3a4b6b] bg-[#0c1629] overflow-hidden min-w-0">
            {/* Top Category Filter, Sort & Close */}
            <div className="flex items-center justify-between gap-1 border-b border-[#2c3c59] bg-[#122038] px-1.5 sm:px-2 py-1 sm:py-1.5 shrink-0">
              <div className="flex items-center gap-0.5 sm:gap-1 min-w-0">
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
                      className={`flex h-6 w-6 sm:h-7 sm:w-7 md:h-8 md:w-8 items-center justify-center rounded-[3px] border transition-colors cursor-pointer shrink-0 ${
                        active
                          ? 'border-[#d8bc78] bg-[#e0cfb0] text-[#281e12] shadow-sm'
                          : 'border-transparent bg-transparent text-[#8fa1c2] hover:bg-[#1a2c4a] hover:text-[#e2d4b8]'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    </button>
                  );
                })}

                {onSellItems && (
                  <button
                    type="button"
                    title="Chọn các vật phẩm trong túi để bán"
                    onClick={() => {
                      setSellMode((prev) => !prev);
                      setSelectedSellIds([]);
                      setPendingSocketable(null);
                    }}
                    className={`ml-0.5 flex h-6 sm:h-7 md:h-8 items-center gap-1 rounded-[3px] border px-1.5 sm:px-2 text-[10px] sm:text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      sellMode
                        ? 'border-[#facc15] bg-[#854d0e] text-[#fef08a] shadow-sm'
                        : 'border-[#7c5d32] bg-[#2a1f10] text-[#fde68a] hover:border-[#facc15] hover:bg-[#3a2a14]'
                    }`}
                  >
                    <Coins className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                    <span>Bán</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  title="Sắp xếp túi đồ theo độ hiếm"
                  onClick={onSortInventory}
                  className="flex h-6 sm:h-7 md:h-8 items-center gap-1 rounded-[3px] border border-[#36496b] bg-[#172742] px-1.5 sm:px-2 text-[10px] sm:text-[11px] font-medium text-[#b6c6e3] hover:border-[#c8a862] hover:text-[#f5e3b8] cursor-pointer whitespace-nowrap"
                >
                  <ArrowUpDown className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                  <span className="hidden sm:inline">Sắp xếp</span>
                </button>
              </div>
            </div>

            {/* Active Sell Mode Action Bar */}
            {sellMode && onSellItems && (
              <div className="flex flex-wrap items-center justify-between gap-1 border-b border-[#6e5224] bg-[#291e0d] px-2 py-1 text-[10px] shrink-0">
                <span className="text-[#fde68a] font-medium truncate">
                  Đã chọn <strong className="font-mono-num">{selectedSellIds.length}</strong> món
                  {selectedSellIds.length > 0 && (
                    <span className="text-[#facc15] font-mono-num">
                      {' '}
                      (+{selectedSellGold.toLocaleString()} vàng)
                    </span>
                  )}
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      const visibleIds = filteredItems.map((it) => it.uid);
                      const allSelected =
                        visibleIds.length > 0 &&
                        visibleIds.every((id) => selectedSellSet.has(id));
                      setSelectedSellIds(allSelected ? [] : visibleIds);
                    }}
                    className="rounded border border-[#8c6838] bg-[#1c1610] px-1.5 py-0.5 text-[9px] sm:text-[10px] font-semibold text-[#e6dac0] hover:border-[#facc15] cursor-pointer whitespace-nowrap"
                  >
                    Chọn hết
                  </button>
                  <button
                    type="button"
                    disabled={selectedSellIds.length === 0}
                    onClick={handleConfirmSell}
                    className="rounded border border-[#facc15] bg-[#15803d] px-2 py-0.5 text-[9px] sm:text-[10px] font-bold text-[#fefce8] hover:brightness-115 disabled:opacity-40 cursor-pointer whitespace-nowrap"
                  >
                    Xác nhận bán
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSellMode(false);
                      setSelectedSellIds([]);
                    }}
                    className="rounded border border-[#6e4238] bg-[#2b1414] px-1.5 py-0.5 text-[9px] sm:text-[10px] font-semibold text-[#fca5a5] hover:border-[#ef4444] cursor-pointer whitespace-nowrap"
                  >
                    Hủy
                  </button>
                </div>
              </div>
            )}

            {/* 4-Column Beveled Bag Grid (Fits 3 rows cleanly matching paperdoll height; scrolls only internally if > 12 items) */}
            <div className="flex-1 min-h-0 max-h-[196px] sm:max-h-[246px] md:max-h-[282px] p-1.5 sm:p-2 overflow-y-auto flex items-start">
              <div className="grid grid-cols-4 gap-1 sm:gap-1.5 w-full">
                {Array.from({ length: totalBagCells }).map((_, idx) => {
                  const item = filteredItems[idx];
                  if (!item) {
                    return (
                      <div
                        key={`empty_${idx}`}
                        className="aspect-square rounded-[4px] border border-[#334461] bg-[#111e35] shadow-[inset_0_2px_8px_rgba(0,0,0,0.65)]"
                      />
                    );
                  }

                  const canSock = Boolean(!sellMode && pendingSocketable && item.sockets > item.socketed.length);
                  const usable = item.category === 'potion' || item.category === 'socketable' || canEquip(item);
                  const isSelected = !inspected?.equipped && inspected?.item.uid === item.uid;
                  const isMarkedForSell = sellMode && selectedSellSet.has(item.uid);

                  return (
                    <div
                      key={item.uid}
                      onMouseEnter={() => setInspected({ item, equipped: false })}
                      className={`group relative aspect-square rounded-[4px] border transition-colors flex flex-col items-center justify-center p-0.5 sm:p-1 ${
                        isMarkedForSell
                          ? 'border-[#facc15] bg-[#3b290d] ring-1 ring-[#facc15]'
                          : canSock
                            ? 'border-[#facc15] bg-[#2a230f] ring-1 ring-[#facc15]'
                            : isSelected
                              ? 'border-[#e6c478] bg-[#1b2d4d]'
                              : sellMode
                                ? 'border-[#5a4e3b] bg-[#152036] hover:border-[#facc15]'
                                : 'border-[#5a5649] bg-[#15233c] hover:border-[#c8a862]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={(e) => handleBackpackClick(item, e)}
                        title={
                          sellMode
                            ? `${item.name} — Giá bán: ${item.goldValue.toLocaleString()} vàng`
                            : `${item.name} — ${getRarityLabel(item.rarity)}`
                        }
                        className="flex h-full w-full flex-col items-center justify-center cursor-pointer min-w-0"
                      >
                        <GameItemIcon
                          item={item}
                          className="w-5 h-5 sm:w-7 sm:h-7 md:w-8 md:h-8 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]"
                        />
                        <span
                          className="mt-0.5 w-full truncate text-center text-[8px] sm:text-[9px] font-semibold leading-none"
                          style={{ color: sellMode ? '#fde68a' : getRarityColor(item.rarity) }}
                        >
                          {sellMode ? `${item.goldValue}v` : item.name}
                        </span>
                      </button>

                      {/* Rarity dot */}
                      <span
                        className="pointer-events-none absolute top-0.5 left-0.5 sm:top-1 sm:left-1 h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: getRarityColor(item.rarity) }}
                      />

                      {/* Sell selection checkmark */}
                      {sellMode && (
                        <span
                          className={`pointer-events-none absolute top-0.5 right-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-sm border ${
                            isMarkedForSell
                              ? 'border-[#fde047] bg-[#16a34a] text-white'
                              : 'border-[#8c6838] bg-[#0c1629]/85'
                          }`}
                        >
                          {isMarkedForSell && <Check className="h-2.5 w-2.5" />}
                        </span>
                      )}

                      {/* Missing Req indicator */}
                      {!sellMode && !usable && (
                        <span className="pointer-events-none absolute top-0 right-1 text-[9px] font-bold text-[#f87171]">
                          !
                        </span>
                      )}

                      {/* Sockets */}
                      {!sellMode && item.sockets > 0 && (
                        <div className="pointer-events-none absolute bottom-0.5 left-0.5 sm:bottom-1 sm:left-1 flex items-center gap-0.5">
                          {Array.from({ length: item.sockets }).map((_, sIdx) => (
                            <span
                              key={sIdx}
                              className="h-1.5 w-1.5 rounded-full border border-white/50"
                              style={{ backgroundColor: item.socketed[sIdx] ? item.socketed[sIdx].color : '#09101d' }}
                            />
                          ))}
                        </div>
                      )}

                      {/* Quick Drop Button */}
                      {!sellMode && (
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
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Bottom Capacity & Gold Footer */}
            <div className="flex items-center justify-between border-t border-[#2c3c59] bg-[#101c33] px-2 sm:px-2.5 py-1.5 shrink-0">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  title="Sắp xếp nhanh"
                  onClick={onSortInventory}
                  className="flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-full border border-[#6e5a37] bg-[#182844] text-[#d9bc7a] hover:border-[#f0cf80] cursor-pointer"
                >
                  <ChevronsUp className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </button>
                <span className="font-mono-num text-[10px] sm:text-[11px] text-[#8ea0bf]">
                  {hero.inventory.length}/{MAX_INVENTORY_SIZE} ô
                </span>
              </div>

              <div className="flex items-center gap-1 sm:gap-1.5">
                <span className="font-mono-num text-xs sm:text-sm font-bold text-[#f3e5c2]">
                  {hero.gold.toLocaleString()}
                </span>
                <span className="flex h-4 w-4 sm:h-5 sm:w-5 items-center justify-center rounded-full border border-[#c8a860] bg-[#3b2f17] text-[#facc15]">
                  <Coins className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Subtle Floating Inspector Strip Below Inventory (never inflates or scrolls modal) */}
      {inspected && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="mt-1.5 w-full max-w-[440px] sm:max-w-[560px] md:max-w-[660px] rounded border border-[#6e5a37] bg-[#0c1424]/95 px-2.5 py-1.5 flex items-center justify-between gap-2 text-[11px] shadow-xl shrink-0"
        >
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 truncate">
              <span className="font-diablo font-bold truncate" style={{ color: getRarityColor(inspected.item.rarity) }}>
                {inspected.item.name}
              </span>
              <span className="text-[#8ea0bf] shrink-0">
                ({inspected.item.baseName} · {inspected.item.goldValue} vàng)
              </span>
            </div>
            <div className="text-[10px] text-[#b6c6e3] truncate">
              {inspected.item.stats.minDmg !== undefined && `ST ${inspected.item.stats.minDmg}–${inspected.item.stats.maxDmg} · `}
              {inspected.item.stats.defense !== undefined && `Giáp ${inspected.item.stats.defense} · `}
              {inspected.item.affixLines.slice(0, 2).join(' · ')}
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {!inspected.equipped ? (
              <>
                {(!activePartner || isUsableByPartner(inspected.item)) && (
                  <button
                    type="button"
                    onClick={() => {
                      if (activePartner) {
                        onEquipPartnerItem?.(activePartner.id, inspected.item.uid);
                        if (inspected.item.category === 'potion') {
                          setInspected(null);
                        } else {
                          setInspected({ item: inspected.item, equipped: true });
                        }
                      } else if (inspected.item.category === 'socketable') {
                        setPendingSocketable(inspected.item);
                      } else if (inspected.item.category === 'potion') {
                        onUseConsumable(inspected.item.uid);
                        setInspected(null);
                      } else if (canEquip(inspected.item)) {
                        onEquipItem(inspected.item.uid);
                        setInspected({ item: inspected.item, equipped: true });
                      }
                    }}
                    className="rounded border border-[#8e7445] bg-[#1e3354] px-2 py-1 text-[10px] font-semibold text-[#f3dfb0] cursor-pointer whitespace-nowrap"
                  >
                    {activePartner
                      ? inspected.item.category === 'potion'
                        ? 'Uống'
                        : 'Trang bị'
                      : inspected.item.category === 'socketable'
                        ? 'Khảm'
                        : inspected.item.category === 'potion'
                          ? 'Uống'
                          : canEquip(inspected.item)
                            ? 'Mặc'
                            : `Cần Cấp ${inspected.item.levelReq}`}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onDropItem(inspected.item.uid);
                    setInspected(null);
                  }}
                  className="rounded border border-[#7c2d12] bg-[#7f1d1d] px-1.5 py-1 text-[10px] font-semibold text-[#fee2e2] cursor-pointer flex items-center gap-0.5"
                >
                  <Trash2 className="w-3 h-3" /> Vứt
                </button>
              </>
            ) : (
              inspected.slot && (
                <button
                  type="button"
                  onClick={() => {
                    if (activePartner) {
                      onUnequipPartnerSlot?.(activePartner.id, inspected.slot!);
                    } else {
                      onUnequipSlot(inspected.slot!);
                    }
                    setInspected(null);
                  }}
                  className="rounded border border-[#8e7445] bg-[#1e3354] px-2 py-1 text-[10px] font-semibold text-[#f3dfb0] cursor-pointer whitespace-nowrap"
                >
                  Tháo
                </button>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
};
