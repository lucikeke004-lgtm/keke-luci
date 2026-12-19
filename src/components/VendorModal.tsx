import React, { useState } from 'react';
import { Coins, Compass, Heart, Sparkles, X } from 'lucide-react';
import { getRarityColor } from '../data/items';
import { GameItem, HeroState, PotionType } from '../types/game';

interface VendorModalProps {
  hero: HeroState;
  vendorStock: GameItem[];
  initialTab: 'merchant' | 'stash' | 'waypoint';
  currentFloor: number;
  onBuyItem: (item: GameItem) => void;
  onBuyPotion: (type: PotionType, cost: number) => void;
  onGambleGear: () => void;
  onSellItem: (itemUid: string) => void;
  onHealFree: () => void;
  onMoveToStash: (itemUid: string) => void;
  onTakeFromStash: (itemUid: string) => void;
  onWarpFloor: (floorNum: number) => void;
  onClose: () => void;
}

export const VendorModal: React.FC<VendorModalProps> = ({
  hero,
  vendorStock,
  initialTab,
  currentFloor,
  onBuyItem,
  onBuyPotion,
  onGambleGear,
  onSellItem,
  onHealFree,
  onMoveToStash,
  onTakeFromStash,
  onWarpFloor,
  onClose,
}) => {
  const [tab, setTab] = useState<'merchant' | 'stash' | 'waypoint'>(initialTab);

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/65 p-2 sm:p-4">
      <div className="w-full max-w-3xl max-h-[90%] overflow-y-auto rounded-md border border-[#7c5d32] bg-[#100e12] p-3.5 sm:p-5 shadow-[0_24px_80px_rgba(0,0,0,0.98)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#3a2d1d] pb-3 mb-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('merchant')}
              className={`px-3.5 py-1.5 rounded border text-xs font-semibold cursor-pointer whitespace-nowrap ${
                tab === 'merchant'
                  ? 'border-[#d4af5f] bg-[#362819] text-[#ffe596]'
                  : 'border-[#3a2d1d] bg-[#161316] text-[#a79c84]'
              }`}
            >
              Thương Nhân &amp; Thợ Rèn
            </button>
            <button
              type="button"
              onClick={() => setTab('stash')}
              className={`px-3.5 py-1.5 rounded border text-xs font-semibold cursor-pointer whitespace-nowrap ${
                tab === 'stash'
                  ? 'border-[#d4af5f] bg-[#362819] text-[#ffe596]'
                  : 'border-[#3a2d1d] bg-[#161316] text-[#a79c84]'
              }`}
            >
              Rương Đồ ({hero.stash.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('waypoint')}
              className={`px-3.5 py-1.5 rounded border text-xs font-semibold cursor-pointer whitespace-nowrap ${
                tab === 'waypoint'
                  ? 'border-[#38bdf8] bg-[#102036] text-[#bae6fd]'
                  : 'border-[#3a2d1d] bg-[#161316] text-[#a79c84]'
              }`}
            >
              Điểm Dịch Chuyển
            </button>
          </div>

          <div className="flex items-center gap-3">
            <span className="font-mono-num text-xs font-bold text-[#facc15] flex items-center gap-1">
              <Coins className="w-3.5 h-3.5" /> {hero.gold.toLocaleString()} Vàng
            </span>
            <button
              type="button"
              onClick={onClose}
              className="rounded border border-[#4c3a23] p-1 text-[#cbb894] hover:border-[#d4af5f] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {tab === 'merchant' && (
          <div className="space-y-4">
            {/* Healing & Potions Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#3a2d1d] bg-[#161316] p-3">
              <button
                type="button"
                onClick={onHealFree}
                className="flex items-center gap-1.5 rounded border border-[#4e8a5c] bg-[#153520] px-3.5 py-2 text-xs font-bold text-[#bbf7d0] hover:brightness-115 cursor-pointer whitespace-nowrap"
              >
                <Heart className="w-3.5 h-3.5" /> Hồi Phục Đầy Máu &amp; Mana (Miễn Phí)
              </button>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onBuyPotion('hp', 30)}
                  className="rounded border border-[#7c3232] bg-[#2a1111] px-2.5 py-1.5 text-xs font-semibold text-[#fca5a5] hover:border-[#ef4444] cursor-pointer whitespace-nowrap"
                >
                  +Bình Máu (30 vàng)
                </button>
                <button
                  type="button"
                  onClick={() => onBuyPotion('mana', 30)}
                  className="rounded border border-[#1e40af] bg-[#0e1733] px-2.5 py-1.5 text-xs font-semibold text-[#93c5fd] hover:border-[#60a5fa] cursor-pointer whitespace-nowrap"
                >
                  +Bình Mana (30 vàng)
                </button>
                <button
                  type="button"
                  onClick={() => onBuyPotion('rejuv', 80)}
                  className="rounded border border-[#6b21a8] bg-[#1d0f2e] px-2.5 py-1.5 text-xs font-semibold text-[#e9d5ff] hover:border-[#c084fc] cursor-pointer whitespace-nowrap"
                >
                  +Tái Tạo 100% (80 vàng)
                </button>
                <button
                  type="button"
                  onClick={onGambleGear}
                  className="flex items-center gap-1 rounded border border-[#b8924a] bg-[#362819] px-3 py-1.5 text-xs font-bold text-[#fde68a] hover:brightness-115 cursor-pointer whitespace-nowrap"
                >
                  <Sparkles className="w-3.5 h-3.5" /> Thử Vận May (220 vàng)
                </button>
              </div>
            </div>

            {/* Buy & Sell Two Columns */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <div className="text-xs font-semibold text-[#b8ae99] mb-2">Hàng Charsi Đang Bán</div>
                <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                  {vendorStock.map((item) => {
                    const price = item.goldValue * 2;
                    return (
                      <div
                        key={item.uid}
                        className="flex items-center justify-between gap-2 rounded border border-[#3a2d1d] bg-[#151215] px-3 py-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold truncate" style={{ color: getRarityColor(item.rarity) }}>
                            {item.name}
                          </div>
                          <div className="text-[10px] text-[#847964] truncate">
                            {item.affixLines[0] ?? item.baseName}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={hero.gold < price}
                          onClick={() => onBuyItem(item)}
                          className="rounded border border-[#8c6838] bg-[#2a2112] px-2.5 py-1 text-[11px] font-mono-num font-bold text-[#facc15] disabled:opacity-40 cursor-pointer whitespace-nowrap shrink-0"
                        >
                          Mua {price} v
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-[#b8ae99] mb-2">Bán Đồ Trong Túi</div>
                <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                  {hero.inventory.length === 0 ? (
                    <div className="rounded border border-dashed border-[#3a2d1d] py-8 text-center text-xs text-[#7a7160]">
                      Không có vật phẩm nào để bán.
                    </div>
                  ) : (
                    hero.inventory.map((item) => (
                      <div
                        key={item.uid}
                        className="flex items-center justify-between gap-2 rounded border border-[#3a2d1d] bg-[#151215] px-3 py-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold truncate" style={{ color: getRarityColor(item.rarity) }}>
                            {item.name}
                          </div>
                          <div className="text-[10px] text-[#847964] truncate">{item.baseName}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onSellItem(item.uid)}
                          className="rounded border border-[#4e8a5c] bg-[#142a1b] px-2.5 py-1 text-[11px] font-mono-num font-bold text-[#86efac] hover:brightness-115 cursor-pointer whitespace-nowrap shrink-0"
                        >
                          Bán +{item.goldValue} v
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'stash' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <div className="text-xs font-semibold text-[#b8ae99] mb-2">Túi Đồ Cá Nhân (Nhấn để cất)</div>
              <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
                {hero.inventory.map((item) => (
                  <button
                    key={item.uid}
                    type="button"
                    onClick={() => onMoveToStash(item.uid)}
                    className="w-full flex items-center justify-between rounded border border-[#3a2d1d] bg-[#151215] px-3 py-2 text-left hover:border-[#d4af5f] cursor-pointer"
                  >
                    <span className="text-xs font-semibold truncate" style={{ color: getRarityColor(item.rarity) }}>
                      {item.name}
                    </span>
                    <span className="text-[10px] text-[#9e927a] shrink-0">Cất vào Rương →</span>
                  </button>
                ))}
              </div>
            </div>
            <div>
              <div className="text-xs font-semibold text-[#b8ae99] mb-2">Rương Lưu Trữ (Nhấn để lấy)</div>
              <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
                {hero.stash.length === 0 ? (
                  <div className="rounded border border-dashed border-[#3a2d1d] py-8 text-center text-xs text-[#7a7160]">
                    Rương đang trống.
                  </div>
                ) : (
                  hero.stash.map((item) => (
                    <button
                      key={item.uid}
                      type="button"
                      onClick={() => onTakeFromStash(item.uid)}
                      className="w-full flex items-center justify-between rounded border border-[#3a2d1d] bg-[#151215] px-3 py-2 text-left hover:border-[#d4af5f] cursor-pointer"
                    >
                      <span className="text-xs font-semibold truncate" style={{ color: getRarityColor(item.rarity) }}>
                        {item.name}
                      </span>
                      <span className="text-[10px] text-[#86efac] shrink-0">← Lấy ra</span>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {tab === 'waypoint' && (
          <div className="space-y-2">
            <div className="text-xs text-[#b8ae99] mb-2">
              Chọn khu vực đã mở khóa để dịch chuyển tức thời (mỗi lần xuống hầm ngục sẽ sinh bản đồ mới):
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {Array.from({ length: Math.max(2, hero.maxFloorReached + 1) }).map((_, fNum) => {
                const label =
                  fNum === 0
                    ? 'Tầng 0 · Trại Rogue (An Toàn)'
                    : fNum <= 2
                      ? `Tầng ${fNum} · Hầm Mộ Cổ`
                      : fNum <= 4
                        ? `Tầng ${fNum} · Mê Cung Hầm Sâu`
                        : `Tầng ${fNum} · Thánh Địa Hỗn Mang`;
                const isHere = currentFloor === fNum;
                const unlocked = fNum <= hero.maxFloorReached || fNum <= 1;
                return (
                  <button
                    key={fNum}
                    type="button"
                    disabled={!unlocked || isHere}
                    onClick={() => {
                      onWarpFloor(fNum);
                      onClose();
                    }}
                    className={`flex items-center justify-between rounded border px-3.5 py-2.5 text-xs font-semibold cursor-pointer ${
                      isHere
                        ? 'border-[#38bdf8] bg-[#0f2238] text-[#bae6fd]'
                        : unlocked
                          ? 'border-[#4c3a23] bg-[#161316] text-[#f3dba0] hover:border-[#38bdf8]'
                          : 'border-[#262018] bg-[#0c0a0c] text-[#5c5344] opacity-50 cursor-not-allowed'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Compass className="w-4 h-4 text-[#38bdf8]" />
                      {label}
                    </span>
                    <span className="text-[10px]">{isHere ? 'Đang ở đây' : 'Dịch chuyển'}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
