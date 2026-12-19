import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Backpack,
  ChevronsUp,
  Coins,
  Crown,
  FlaskConical,
  Heart,
  Shield,
  Sword,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { getSkinById } from '../data/characterSkins';
import { ELEMENT_MAP } from '../data/elements';
import { getRarityColor, getRarityLabel, MAX_INVENTORY_SIZE } from '../data/items';
import { PARTNER_REVIVE_COST, computePartnerStats, getPartnerOffer } from '../logic/partnerLogic';
import { EquipSlot, GameItem, HeroState } from '../types/game';
import { EmptySlotSilhouette, GameItemIcon, PaperdollSilhouetteBackdrop } from './ItemArtwork';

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

interface PartnerPanelProps {
  hero: HeroState;
  inTown: boolean;
  selectedPartnerId?: string | null;
  onSelectPartnerId?: (id: string) => void;
  onEquipPartnerItem: (partnerId: string, itemUid: string) => void;
  onUnequipPartnerSlot: (partnerId: string, slot: EquipSlot) => void;
  onDropItem: (itemUid: string) => void;
  onSortInventory: () => void;
  onRevivePartner: (partnerId: string, free: boolean) => void;
  onClose: () => void;
}

function isUsableByPartner(item: GameItem): boolean {
  return (
    item.category !== 'socketable' &&
    (item.category !== 'potion' || item.potionType === 'hp')
  );
}

export const PartnerPanel: React.FC<PartnerPanelProps> = ({
  hero,
  inTown,
  selectedPartnerId,
  onSelectPartnerId,
  onEquipPartnerItem,
  onUnequipPartnerSlot,
  onDropItem,
  onSortInventory,
  onRevivePartner,
  onClose,
}) => {
  const partners = hero.partners ?? [];
  const [localSelectedIdx, setLocalSelectedIdx] = useState(0);
  const [bagFilter, setBagFilter] = useState<BagFilter>('all');
  const [inspected, setInspected] = useState<{ item: GameItem; equipped: boolean; slot?: EquipSlot } | null>(null);

  const controlledIdx = selectedPartnerId
    ? partners.findIndex((p) => p.id === selectedPartnerId)
    : -1;
  const safeIdx =
    controlledIdx >= 0
      ? controlledIdx
      : Math.min(localSelectedIdx, Math.max(0, partners.length - 1));
  const partner = partners[safeIdx];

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

  const totalBagCells =
    bagFilter === 'all' ? MAX_INVENTORY_SIZE : Math.max(12, Math.ceil(filteredItems.length / 4) * 4);

  if (!partner) {
    return (
      <div
        onClick={onClose}
        className="absolute inset-0 z-30 flex items-center justify-center bg-black/65 p-3 pointer-events-auto"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-md rounded-md border-2 border-[#7c653e] bg-[#0f1c32] p-5 text-center shadow-2xl"
        >
          <div className="flex justify-end mb-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded border border-[#5e4631] bg-[#24161b] p-1 text-[#e6d5af] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <Users className="w-10 h-10 text-[#34d399] mx-auto mb-2" />
          <h3 className="font-diablo text-base font-bold text-[#f4da9c] mb-1">
            Chưa Có Đồng Hành
          </h3>
          <p className="text-xs text-[#b6c6e3]">
            Hãy gặp <strong className="text-[#34d399]">Trùm Buôn Lậu</strong> ở Trại Rogue để thuê Đồng Hành với giá 1,000 vàng.
          </p>
        </div>
      </div>
    );
  }

  const skin = getSkinById(partner.skinId, partner.heroClass);
  const offer = getPartnerOffer(partner.heroClass);
  const stats = computePartnerStats(partner);
  const elemMeta = ELEMENT_MAP[stats.element];
  const atkPerSec = (1 / Math.max(0.1, stats.attackCooldown)).toFixed(2);
  const hpPct = Math.max(0, Math.min(100, (partner.hp / Math.max(1, stats.maxHp)) * 100));
  const xpPct = Math.max(0, Math.min(100, (partner.xp / Math.max(1, partner.xpToNext)) * 100));

  const handleEquipSlotClick = (slot: EquipSlot, e: React.MouseEvent<HTMLButtonElement>) => {
    const item = partner.equipment[slot];
    if (!item) return;

    const nativeEvt = e.nativeEvent as PointerEvent;
    const isTouch = nativeEvt?.pointerType === 'touch';
    if (isTouch && (!inspected || !inspected.equipped || inspected.slot !== slot)) {
      setInspected({ item, equipped: true, slot });
      return;
    }

    onUnequipPartnerSlot(partner.id, slot);
    setInspected(null);
  };

  const handleBackpackClick = (item: GameItem, e: React.MouseEvent<HTMLButtonElement>) => {
    const nativeEvt = e.nativeEvent as PointerEvent;
    const isTouch = nativeEvt?.pointerType === 'touch';
    if (isTouch && inspected?.item.uid !== item.uid) {
      setInspected({ item, equipped: false });
      return;
    }

    if (!isUsableByPartner(item)) {
      setInspected({ item, equipped: false });
      return;
    }

    onEquipPartnerItem(partner.id, item.uid);
    if (item.category === 'potion') {
      setInspected(null);
    } else {
      setInspected({ item, equipped: true });
    }
  };

  const renderEquipSlot = (slot: EquipSlot) => {
    const item = partner.equipment[slot];
    const isSelected = inspected?.equipped && inspected.slot === slot;

    return (
      <button
        key={slot}
        type="button"
        title={item ? `${item.name} (${SLOT_LABELS[slot]})` : `${SLOT_LABELS[slot]} (Trống)`}
        onClick={(e) => handleEquipSlotClick(slot, e)}
        onMouseEnter={() => item && setInspected({ item, equipped: true, slot })}
        className={`relative h-9 w-9 sm:h-11 sm:w-11 md:h-[52px] md:w-[52px] rounded-[4px] border transition-colors cursor-pointer flex items-center justify-center shrink-0 ${
          isSelected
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

  return (
    <div
      onClick={onClose}
      className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black/65 p-1.5 sm:p-3 pointer-events-auto"
    >
      {/* Unified Diablo-style Partner Stats + Equipment Paperdoll + Shared 200-Slot Bag */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[540px] sm:max-w-[740px] md:max-w-[890px] max-h-[94%] overflow-hidden rounded-[6px] border-2 border-[#7c653e] bg-[#0f1c32] p-1.5 sm:p-2.5 shadow-[0_24px_70px_rgba(0,0,0,0.95)] flex flex-col gap-1.5 sm:gap-2"
      >
        {/* Top Bar: Partner Tabs & Stats Summary */}
        <div className="flex items-center justify-between gap-2 rounded-[4px] border border-[#3a4b6b] bg-[#0c1629] px-2 py-1.5 shrink-0">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <img
              src={skin.portraitUrl}
              alt={partner.name}
              referrerPolicy="no-referrer"
              className={`h-8 w-8 sm:h-10 sm:w-10 rounded border object-cover shrink-0 bg-[#09080a] ${
                partner.dead ? 'border-[#dc2626] grayscale' : 'border-[#38bdf8]/80'
              }`}
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                {partners.length > 1 ? (
                  <div className="flex items-center gap-1">
                    {partners.map((pt, idx) => (
                      <button
                        key={pt.id}
                        type="button"
                        onClick={() => {
                          setLocalSelectedIdx(idx);
                          onSelectPartnerId?.(pt.id);
                          setInspected(null);
                        }}
                        className={`rounded border px-1.5 py-0.5 text-[10px] font-bold cursor-pointer whitespace-nowrap ${
                          idx === safeIdx
                            ? 'border-[#38bdf8] bg-[#16314f] text-[#bae6fd]'
                            : 'border-[#334461] bg-[#111e35] text-[#8ea0bf]'
                        }`}
                      >
                        {pt.name} · Cấp {pt.level}
                      </button>
                    ))}
                  </div>
                ) : (
                  <span className="font-diablo text-xs sm:text-sm font-bold text-[#e0f2fe] truncate">
                    {partner.name} · Cấp {partner.level}
                  </span>
                )}
                {(partner.dead || partner.hp < stats.maxHp) && (
                  <button
                    type="button"
                    onClick={() => onRevivePartner(partner.id, inTown || !partner.dead)}
                    className="rounded border border-[#4ade80]/70 bg-[#11311f] px-1.5 py-0.5 text-[9px] sm:text-[10px] font-bold text-[#bbf7d0] hover:brightness-115 cursor-pointer shrink-0"
                  >
                    {partner.dead
                      ? inTown
                        ? 'Hồi sinh (0 vàng)'
                        : `Hồi sinh (${PARTNER_REVIVE_COST} vàng)`
                      : 'Hồi máu'}
                  </button>
                )}
              </div>

              {/* Compact HP / XP & Combat Stats Row */}
              <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[9px] sm:text-[10px] font-mono-num">
                <div className="flex items-center gap-1 min-w-[96px]">
                  <Heart className="w-2.5 h-2.5 text-[#38bdf8] shrink-0" />
                  <div className="w-12 sm:w-16 h-1.5 rounded-sm bg-[#09101d] border border-[#2c3c59] overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#0284c7] to-[#38bdf8]"
                      style={{ width: `${hpPct}%` }}
                    />
                  </div>
                  <span className="text-[#bae6fd]">
                    {Math.round(partner.hp)}/{stats.maxHp}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="text-[#facc15] font-bold">KN</span>
                  <div className="w-10 sm:w-14 h-1.5 rounded-sm bg-[#09101d] border border-[#2c3c59] overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#b45309] to-[#facc15]"
                      style={{ width: `${xpPct}%` }}
                    />
                  </div>
                </div>
                <span className="text-[#fde68a]">ST {stats.minDmg}-{stats.maxDmg}</span>
                <span className="text-[#cbd5e1]">Thủ {stats.defense}</span>
                <span className="hidden sm:inline text-[#facc15]">CM {stats.critChance}%</span>
                <span className="hidden sm:inline text-[#86efac]">Kháng {stats.allRes}%</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bảng Đồng Hành"
            title="Đóng bảng Đồng Hành [P]"
            className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-[3px] border border-[#5e4631] bg-[#24161b] text-[#e6d5af] hover:border-[#d4af5f] cursor-pointer shrink-0"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Main 3-Pane Split on sm+ (Stats | Paperdoll | Shared Bag), compact Stats strip above 2-Pane on narrow mobile */}
        <div className="sm:hidden rounded-[4px] border border-[#3a4b6b] bg-[#0c1629] px-2 py-1.5 grid grid-cols-4 gap-x-2 gap-y-1 text-[9px] font-mono-num shrink-0">
          <div className="flex flex-col">
            <span className="text-[#8ea0bf]">Hệ</span>
            <span className="font-bold" style={{ color: elemMeta?.color ?? '#fde68a' }}>
              {elemMeta?.shortName ?? stats.element}
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-[#8ea0bf]">ST</span>
            <span className="text-[#fde68a] font-bold">{stats.minDmg}-{stats.maxDmg}</span>
          </div>
          <div className="flex flex-col">
            <span className="text-[#8ea0bf]">Thủ</span>
            <span className="text-[#cbd5e1] font-bold">{stats.defense}</span>
          </div>
          <div className="flex flex-col">
            <span className="text-[#8ea0bf]">Chí mạng</span>
            <span className="text-[#facc15] font-bold">{stats.critChance}%</span>
          </div>
          <div className="flex flex-col">
            <span className="text-[#8ea0bf]">Tốc đánh</span>
            <span className="text-[#7dd3fc] font-bold">{atkPerSec}/s</span>
          </div>
          <div className="flex flex-col">
            <span className="text-[#8ea0bf]">Tầm đánh</span>
            <span className="text-[#e2e8f0] font-bold">{stats.attackRange.toFixed(1)} ô</span>
          </div>
          <div className="flex flex-col">
            <span className="text-[#8ea0bf]">Tốc chạy</span>
            <span className="text-[#e2e8f0] font-bold">{stats.moveSpeed.toFixed(1)}</span>
          </div>
          <div className="flex flex-col">
            <span className="text-[#8ea0bf]">Kháng</span>
            <span className="text-[#86efac] font-bold">{stats.allRes}%</span>
          </div>
        </div>

        <div className="grid grid-cols-[auto_1fr] sm:grid-cols-[190px_auto_1fr] md:grid-cols-[216px_auto_1fr] gap-1.5 sm:gap-2.5 items-stretch min-h-0">
          {/* STATS PANE: Dedicated Full Partner Stats Panel */}
          <div className="hidden sm:flex flex-col justify-between rounded-[4px] border border-[#3a4b6b] bg-[#0c1629] p-2.5 text-[11px] min-w-0">
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between border-b border-[#2c3c59] pb-1">
                <span className="font-diablo text-[11px] font-bold uppercase tracking-wider text-[#f4da9c]">
                  Bảng Chỉ Số
                </span>
                <span
                  className="text-[10px] font-bold"
                  style={{ color: elemMeta?.color ?? '#fde68a' }}
                >
                  {elemMeta?.name ?? stats.element}
                </span>
              </div>

              <div className="text-[10px] text-[#9fb2d1] leading-snug">
                <div className="font-semibold text-[#e0f2fe]">{offer.role}</div>
                <div className="mt-0.5 text-[9.5px] text-[#8ea0bf]">{offer.attackDesc}</div>
              </div>

              {/* HP & XP Bars */}
              <div className="flex flex-col gap-1 font-mono-num text-[10px] rounded-[3px] border border-[#24344f] bg-[#091224] px-2 py-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[#7dd3fc]">Máu</span>
                  <span className="text-[#e0f2fe] font-bold">
                    {Math.round(partner.hp)} / {stats.maxHp}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-sm bg-[#050b16] border border-[#2c3c59] overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#0284c7] to-[#38bdf8]"
                    style={{ width: `${hpPct}%` }}
                  />
                </div>
                <div className="mt-0.5 flex items-center justify-between">
                  <span className="text-[#facc15]">Kinh nghiệm</span>
                  <span className="text-[#fde68a] font-bold">
                    {partner.xp}/{partner.xpToNext}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-sm bg-[#050b16] border border-[#2c3c59] overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#b45309] to-[#facc15]"
                    style={{ width: `${xpPct}%` }}
                  />
                </div>
              </div>

              {/* Detailed Combat Stats Table */}
              <div className="flex flex-col gap-1 font-mono-num text-[10px] rounded-[3px] border border-[#24344f] bg-[#091224] px-2 py-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[#8ea0bf]">Sát thương</span>
                  <span className="font-bold text-[#fde68a]">
                    {stats.minDmg} – {stats.maxDmg}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#8ea0bf]">Phòng thủ</span>
                  <span className="font-bold text-[#cbd5e1]">{stats.defense}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#8ea0bf]">Chí mạng</span>
                  <span className="font-bold text-[#facc15]">{stats.critChance}%</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#8ea0bf]">Tốc độ đánh</span>
                  <span className="font-bold text-[#7dd3fc]">{atkPerSec} đòn/s</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#8ea0bf]">Tầm đánh</span>
                  <span className="font-bold text-[#e2e8f0]">{stats.attackRange.toFixed(1)} ô</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#8ea0bf]">Tốc chạy</span>
                  <span className="font-bold text-[#e2e8f0]">{stats.moveSpeed.toFixed(1)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#8ea0bf]">Kháng tất cả</span>
                  <span className="font-bold text-[#86efac]">{stats.allRes}%</span>
                </div>
              </div>
            </div>

            <div className="mt-1.5 flex items-center justify-between text-[9.5px] font-mono-num text-[#8ea0bf] border-t border-[#24344f] pt-1">
              <span>Cấp độ</span>
              <span className="font-bold text-[#f4da9c]">Cấp {partner.level}</span>
            </div>
          </div>

          {/* LEFT PANE: Equipment Paperdoll matching InventoryPanel */}
          <div className="relative overflow-hidden rounded-[4px] border border-[#3a4b6b] bg-[#0c1629] px-2 sm:px-3.5 py-2 sm:py-3 flex flex-col justify-center">
            <PaperdollSilhouetteBackdrop />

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

              {/* Row 4: Boots centered with flanking spacer */}
              <div className="grid grid-cols-3 gap-x-2.5 sm:gap-x-4 md:gap-x-5 items-center">
                <div className="h-9 w-9 sm:h-11 sm:w-11 md:h-[52px] md:w-[52px] pointer-events-none" aria-hidden="true" />
                {renderEquipSlot('boots')}
                <div className="h-9 w-9 sm:h-11 sm:w-11 md:h-[52px] md:w-[52px] pointer-events-none" aria-hidden="true" />
              </div>
            </div>
          </div>

          {/* RIGHT PANE: Shared 200-Slot Inventory Grid matching InventoryPanel */}
          <div className="flex flex-col rounded-[4px] border border-[#3a4b6b] bg-[#0c1629] overflow-hidden min-w-0">
            {/* Top Category Filter & Sort */}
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
              </div>

              <button
                type="button"
                title="Sắp xếp túi đồ chung theo độ hiếm"
                onClick={onSortInventory}
                className="flex h-6 sm:h-7 md:h-8 items-center gap-1 rounded-[3px] border border-[#36496b] bg-[#172742] px-1.5 sm:px-2 text-[10px] sm:text-[11px] font-medium text-[#b6c6e3] hover:border-[#c8a862] hover:text-[#f5e3b8] cursor-pointer whitespace-nowrap shrink-0"
              >
                <ArrowUpDown className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                <span className="hidden sm:inline">Sắp xếp</span>
              </button>
            </div>

            {/* 4-Column Shared Inventory Grid */}
            <div className="flex-1 min-h-0 max-h-[178px] sm:max-h-[224px] md:max-h-[260px] p-1.5 sm:p-2 overflow-y-auto flex items-start">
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

                  const usable = isUsableByPartner(item);
                  const isSelected = !inspected?.equipped && inspected?.item.uid === item.uid;

                  return (
                    <div
                      key={item.uid}
                      onMouseEnter={() => setInspected({ item, equipped: false })}
                      className={`group relative aspect-square rounded-[4px] border transition-colors flex flex-col items-center justify-center p-0.5 sm:p-1 ${
                        isSelected
                          ? 'border-[#e6c478] bg-[#1b2d4d]'
                          : usable
                            ? 'border-[#5a5649] bg-[#15233c] hover:border-[#38bdf8]'
                            : 'border-[#3a4252] bg-[#111a2c] opacity-65'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={(e) => handleBackpackClick(item, e)}
                        title={`${item.name} — ${getRarityLabel(item.rarity)}`}
                        className="flex h-full w-full flex-col items-center justify-center cursor-pointer min-w-0"
                      >
                        <GameItemIcon
                          item={item}
                          className="w-5 h-5 sm:w-7 sm:h-7 md:w-8 md:h-8 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]"
                        />
                        <span
                          className="mt-0.5 w-full truncate text-center text-[8px] sm:text-[9px] font-semibold leading-none"
                          style={{ color: getRarityColor(item.rarity) }}
                        >
                          {item.name}
                        </span>
                      </button>

                      <span
                        className="pointer-events-none absolute top-0.5 left-0.5 sm:top-1 sm:left-1 h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: getRarityColor(item.rarity) }}
                      />

                      {item.sockets > 0 && (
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

            {/* Bottom Shared Bag Capacity & Gold Footer */}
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
                  Túi chung: {hero.inventory.length}/{MAX_INVENTORY_SIZE} ô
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

      {/* Floating Inspector Strip Below Panel */}
      {inspected && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="mt-1.5 w-full max-w-[540px] sm:max-w-[740px] md:max-w-[890px] rounded border border-[#6e5a37] bg-[#0c1424]/95 px-2.5 py-1.5 flex items-center justify-between gap-2 text-[11px] shadow-xl shrink-0"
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
                {isUsableByPartner(inspected.item) && (
                  <button
                    type="button"
                    onClick={() => {
                      onEquipPartnerItem(partner.id, inspected.item.uid);
                      if (inspected.item.category === 'potion') {
                        setInspected(null);
                      } else {
                        setInspected({ item: inspected.item, equipped: true });
                      }
                    }}
                    className="rounded border border-[#38bdf8]/70 bg-[#15314f] px-2 py-1 text-[10px] font-semibold text-[#bae6fd] cursor-pointer whitespace-nowrap"
                  >
                    {inspected.item.category === 'potion' ? 'Uống' : 'Trang bị'}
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
                    onUnequipPartnerSlot(partner.id, inspected.slot!);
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
