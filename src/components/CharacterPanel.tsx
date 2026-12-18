import React from 'react';
import { Plus, X } from 'lucide-react';
import { getSkinById } from '../data/characterSkins';
import { CLASS_METADATA } from '../data/skills';
import { DerivedStats, HeroAttributes, HeroState } from '../types/game';

interface CharacterPanelProps {
  hero: HeroState;
  derived: DerivedStats;
  onAllocateAttr: (attr: keyof HeroAttributes) => void;
  onClose: () => void;
}

export const CharacterPanel: React.FC<CharacterPanelProps> = ({
  hero,
  derived,
  onAllocateAttr,
  onClose,
}) => {
  const meta = CLASS_METADATA[hero.heroClass];
  const currentSkin = getSkinById(hero.skinId, hero.heroClass);
  const portraitSrc = hero.customPortraitUrl || currentSkin.portraitUrl;

  const attrs: Array<{ key: keyof HeroAttributes; label: string; shortDesc: string; total: number }> = [
    { key: 'str', label: 'Sức Mạnh', shortDesc: 'ST cận chiến & Giáp', total: derived.totalStr },
    { key: 'dex', label: 'Nhanh Nhẹn', shortDesc: 'Chính xác, Chí mạng, Đỡ', total: derived.totalDex },
    { key: 'vit', label: 'Thể Lực', shortDesc: 'Máu tối đa & Thể lực', total: derived.totalVit },
    { key: 'ene', label: 'Năng Lượng', shortDesc: 'Mana & Phép thuật', total: derived.totalEne },
  ];

  return (
    <div
      onClick={onClose}
      className="absolute inset-0 z-30 flex items-center justify-center bg-black/60 p-1.5 sm:p-4 pointer-events-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[540px] sm:max-w-[680px] max-h-[94%] overflow-hidden rounded-md border-2 border-[#7c653e] bg-[#100e12]/97 p-2 sm:p-3.5 shadow-[0_24px_70px_rgba(0,0,0,0.96)] flex flex-col"
      >
        {/* Compact Header */}
        <div className="flex items-center justify-between border-b border-[#3a2d1d] pb-1.5 sm:pb-2.5 mb-2 sm:mb-3 gap-2 shrink-0">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <div className="w-9 h-9 sm:w-12 sm:h-12 rounded border border-[#8c6838] overflow-hidden bg-[#0a090c] shrink-0">
              <img
                src={portraitSrc}
                alt={hero.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 truncate">
                <h2 className="font-diablo text-xs sm:text-base font-bold text-[#f4da9c] truncate">
                  {hero.name}
                </h2>
                <span className="text-[10px] sm:text-xs text-[#b8924a] shrink-0">
                  · {meta.title} Lv.{hero.level}
                </span>
              </div>
              <div className="text-[10px] sm:text-xs text-[#9e927a] mt-0.5 truncate">
                {currentSkin.name} · Điểm tiềm năng:{' '}
                <span className="text-[#facc15] font-mono-num font-bold">{hero.statPoints}</span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bảng chỉ số"
            className="rounded border border-[#4c3a23] p-1 text-[#cbb894] hover:border-[#d4af5f] cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>
        </div>

        {/* Full Two-Column Layout — fits 100% without vertical scrolling on Mobile & PC */}
        <div className="grid grid-cols-2 gap-2 sm:gap-3 items-stretch min-h-0">
          {/* Left Column: 4 Core Attributes + 5 Elemental Resistances */}
          <div className="flex flex-col justify-between gap-1.5 sm:gap-2 min-w-0">
            <div className="space-y-1 sm:space-y-1.5">
              {attrs.map((a) => (
                <div
                  key={a.key}
                  className="flex items-center justify-between rounded border border-[#2f2518] bg-[#161316] px-2 py-1 sm:px-3 sm:py-1.5 gap-1.5"
                >
                  <div className="min-w-0">
                    <div className="text-[11px] sm:text-xs font-semibold text-[#e6dac0] truncate">
                      {a.label}
                    </div>
                    <div className="text-[9px] sm:text-[10px] text-[#847964] truncate">
                      {a.shortDesc}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="font-mono-num text-xs sm:text-sm font-bold text-[#f4cf6e]">
                      {a.total}
                    </span>
                    {hero.statPoints > 0 && (
                      <button
                        type="button"
                        onClick={() => onAllocateAttr(a.key)}
                        aria-label={`Cộng điểm ${a.label}`}
                        className="rounded border border-[#b8924a] bg-[#4a1c1c] p-0.5 sm:p-1 text-[#ffe8b5] hover:brightness-125 cursor-pointer"
                      >
                        <Plus className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Elemental Resistances (Ngũ Hành) */}
            <div className="rounded border border-[#2f2518] bg-[#141114] p-1.5 sm:p-2">
              <div className="grid grid-cols-5 gap-1 text-center font-mono-num text-[10px] sm:text-xs">
                <div className="rounded bg-[#1f1a0c] border border-[#6e551a] py-1">
                  <div className="text-[9px] sm:text-[10px] text-[#fde68a]">Kim</div>
                  <div className="font-bold text-[#fbbf24]">{derived.metalRes}%</div>
                </div>
                <div className="rounded bg-[#0f1c12] border border-[#1e4a27] py-1">
                  <div className="text-[9px] sm:text-[10px] text-[#86efac]">Mộc</div>
                  <div className="font-bold text-[#4ade80]">{derived.woodRes}%</div>
                </div>
                <div className="rounded bg-[#101826] border border-[#1e3a5f] py-1">
                  <div className="text-[9px] sm:text-[10px] text-[#93c5fd]">Thủy</div>
                  <div className="font-bold text-[#38bdf8]">{derived.waterRes}%</div>
                </div>
                <div className="rounded bg-[#1a1111] border border-[#4a2020] py-1">
                  <div className="text-[9px] sm:text-[10px] text-[#fca5a5]">Hỏa</div>
                  <div className="font-bold text-[#ef4444]">{derived.fireRes}%</div>
                </div>
                <div className="rounded bg-[#1c150c] border border-[#5c3e18] py-1">
                  <div className="text-[9px] sm:text-[10px] text-[#fed7aa]">Thổ</div>
                  <div className="font-bold text-[#d97706]">{derived.earthRes}%</div>
                </div>
              </div>
              <div className="mt-1 text-center text-[8px] sm:text-[9px] text-[#9e927a] truncate">
                Kim &gt; Mộc &gt; Thổ &gt; Thủy &gt; Hỏa &gt; Kim (+35% ST)
              </div>
            </div>
          </div>

          {/* Right Column: Combat & Defensive Stats */}
          <div className="rounded border border-[#2f2518] bg-[#151215] px-2 py-1.5 sm:px-3 sm:py-2 flex flex-col justify-between text-[10px] sm:text-xs min-w-0">
            <StatRow label="ST Vật lý" value={`${derived.minPhysDmg} – ${derived.maxPhysDmg}`} />
            <StatRow
              label="ST Nguyên tố"
              value={`${derived.elemMinDmg} – ${derived.elemMaxDmg}`}
              valueClass="text-[#fb923c]"
            />
            <StatRow
              label="SM Phép thuật"
              value={`+${derived.spellPowerPct}%`}
              valueClass="text-[#60a5fa]"
            />
            <StatRow label="Chính xác (AR)" value={`${derived.attackRating}`} />
            <StatRow label="Phòng thủ (DEF)" value={`${derived.defense}`} />
            <StatRow
              label="Chí mạng / Đỡ"
              value={`${derived.critChance}% / ${derived.blockChance}%`}
            />
            <StatRow
              label="Hút Máu / Mana"
              value={`${derived.lifeSteal}% / ${derived.manaSteal}%`}
            />
            <StatRow
              label="Tốc Đánh / Cast"
              value={`+${derived.attackSpeedPct}% / +${derived.castRatePct}%`}
            />
            <StatRow
              label="Chạy / Magic Find"
              value={`${Math.round(derived.moveSpeedMult * 100)}% / +${derived.magicFind}%`}
              valueClass="text-[#facc15]"
            />
            <StatRow
              label="Ánh Sáng"
              value={`${derived.lightRadius.toFixed(1)} ô`}
              isLast
            />
          </div>
        </div>
      </div>
    </div>
  );
};

function StatRow({
  label,
  value,
  valueClass = 'text-[#e6dac0]',
  isLast = false,
}: {
  label: string;
  value: string;
  valueClass?: string;
  isLast?: boolean;
}) {
  return (
    <div
      className={`flex items-center justify-between gap-1 py-0.5 ${
        isLast ? '' : 'border-b border-white/[0.05]'
      }`}
    >
      <span className="text-[#a79c84] truncate">{label}</span>
      <span className={`font-mono-num font-semibold shrink-0 ${valueClass}`}>{value}</span>
    </div>
  );
}
