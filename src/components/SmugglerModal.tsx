import React from 'react';
import { Coins, Shield, Sparkles, Swords, Users, X } from 'lucide-react';
import { getSkinById } from '../data/characterSkins';
import { PARTNER_OFFERS, PARTNER_PRICE } from '../logic/partnerLogic';
import { HeroClass, HeroState } from '../types/game';

interface SmugglerModalProps {
  hero: HeroState;
  onBuyPartner: (heroClass: HeroClass) => void;
  onOpenPartnerPanel: () => void;
  onClose: () => void;
}

export const SmugglerModal: React.FC<SmugglerModalProps> = ({
  hero,
  onBuyPartner,
  onOpenPartnerPanel,
  onClose,
}) => {
  const hiredClasses = new Set((hero.partners ?? []).map((p) => p.heroClass));

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/70 p-2 sm:p-4">
      <div className="w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-md border border-[#3d7a5c] bg-[#0d1110] p-3 sm:p-5 shadow-[0_24px_80px_rgba(0,0,0,0.98)]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#264236] pb-2.5 mb-3.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded border border-[#34d399]/60 bg-[#0b231b] flex items-center justify-center shrink-0">
              <Users className="w-4.5 h-4.5 text-[#34d399]" />
            </div>
            <div className="min-w-0">
              <h2 className="font-diablo text-sm sm:text-base font-bold text-[#6ee7b7] truncate">
                Trùm Buôn Lậu — Tuyển Mộ Đồng Hành
              </h2>
              <p className="text-[11px] text-[#9eb8ac] truncate">
                Đồng Hành có cấp độ, kinh nghiệm, máu, dùng chung túi đồ 200 ô và tự đi theo đánh quái.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <span className="font-mono-num text-xs font-bold text-[#facc15] flex items-center gap-1">
              <Coins className="w-3.5 h-3.5" /> {hero.gold.toLocaleString()} vàng
            </span>
            <button
              type="button"
              onClick={onClose}
              className="rounded border border-[#3d7a5c] p-1 text-[#b7d6c8] hover:border-[#6ee7b7] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 3 Class Partner Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {PARTNER_OFFERS.map((offer) => {
            const skin = getSkinById(offer.skinId, offer.heroClass);
            const hired = hiredClasses.has(offer.heroClass);
            const canAfford = hero.gold >= PARTNER_PRICE;

            return (
              <div
                key={offer.heroClass}
                className="flex flex-col rounded border border-[#2f4b3e] bg-[#121816] p-2.5 sm:p-3 gap-2"
              >
                <div className="flex items-center gap-2.5">
                  <img
                    src={skin.portraitUrl}
                    alt={offer.name}
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded border object-cover shrink-0 bg-[#09080a]"
                    style={{ borderColor: offer.accentColor }}
                  />
                  <div className="min-w-0">
                    <div
                      className="font-bold text-xs sm:text-sm truncate"
                      style={{ color: offer.accentColor }}
                    >
                      {offer.name}
                    </div>
                    <div className="text-[10px] text-[#a7b8b0] truncate">{offer.title}</div>
                    <div className="text-[10px] font-semibold text-[#d1fae5] flex items-center gap-1 mt-0.5">
                      {offer.heroClass === 'paladin' ? (
                        <Shield className="w-3 h-3 text-[#eab308]" />
                      ) : offer.heroClass === 'sorceress' ? (
                        <Sparkles className="w-3 h-3 text-[#38bdf8]" />
                      ) : (
                        <Swords className="w-3 h-3 text-[#4ade80]" />
                      )}
                      {offer.role}
                    </div>
                  </div>
                </div>

                <p className="text-[11px] text-[#b8c4be] leading-snug flex-1">
                  {offer.attackDesc}
                </p>

                <div className="text-[10px] text-[#94a89e] border-t border-[#23372e] pt-1.5 flex items-center justify-between">
                  <span>Khởi đầu: Cấp {Math.max(1, hero.level)}</span>
                  <span>Túi chung: 200 ô</span>
                </div>

                {hired ? (
                  <button
                    type="button"
                    onClick={onOpenPartnerPanel}
                    className="w-full rounded border border-[#34d399]/60 bg-[#0c2d21] py-1.5 text-xs font-bold text-[#6ee7b7] hover:brightness-115 cursor-pointer"
                  >
                    Đã Thuê · Mở Túi [P]
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onBuyPartner(offer.heroClass)}
                    className={`w-full rounded border py-1.5 text-xs font-bold transition ${
                      canAfford
                        ? 'border-[#d4af5f] bg-[#362819] text-[#ffe596] hover:brightness-115 cursor-pointer'
                        : 'border-[#333] bg-[#1a1a1a] text-[#666] cursor-not-allowed'
                    }`}
                  >
                    Thuê — {PARTNER_PRICE.toLocaleString()} vàng
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {(hero.partners?.length ?? 0) > 0 && (
          <div className="mt-3 flex items-center justify-between rounded border border-[#264236] bg-[#111917] px-3 py-2">
            <span className="text-xs text-[#a7f3d0]">
              Đang đồng hành: <strong>{hero.partners?.length}</strong>/3 Đồng Hành (đã hồi đầy máu miễn phí tại trại).
            </span>
            <button
              type="button"
              onClick={onOpenPartnerPanel}
              className="rounded border border-[#34d399] bg-[#0b2e22] px-3 py-1 text-xs font-bold text-[#a7f3d0] hover:brightness-115 cursor-pointer whitespace-nowrap"
            >
              Quản Lý Đồng Hành [P]
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
