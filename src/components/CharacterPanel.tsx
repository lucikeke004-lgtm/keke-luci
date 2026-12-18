import React, { useRef } from 'react';
import { ImagePlus, Plus, X } from 'lucide-react';
import { CHARACTER_SKINS, getSkinById } from '../data/characterSkins';
import { CLASS_METADATA } from '../data/skills';
import { DerivedStats, HeroAttributes, HeroState } from '../types/game';

interface CharacterPanelProps {
  hero: HeroState;
  derived: DerivedStats;
  onAllocateAttr: (attr: keyof HeroAttributes) => void;
  onChangeSkin: (skinId: string) => void;
  onUploadPortrait: (dataUrl: string) => void;
  onClose: () => void;
}

export const CharacterPanel: React.FC<CharacterPanelProps> = ({
  hero,
  derived,
  onAllocateAttr,
  onChangeSkin,
  onUploadPortrait,
  onClose,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const meta = CLASS_METADATA[hero.heroClass];
  const currentSkin = getSkinById(hero.skinId, hero.heroClass);
  const portraitSrc = hero.customPortraitUrl || currentSkin.portraitUrl;

  const attrs: Array<{ key: keyof HeroAttributes; label: string; total: number; desc: string }> = [
    { key: 'str', label: 'Sức Mạnh (Strength)', total: derived.totalStr, desc: 'Tăng sát thương cận chiến & mặc giáp nặng' },
    { key: 'dex', label: 'Nhanh Nhẹn (Dexterity)', total: derived.totalDex, desc: 'Tăng Chính xác, Giáp, Chí mạng & Đỡ đòn' },
    { key: 'vit', label: 'Thể Lực (Vitality)', total: derived.totalVit, desc: 'Tăng Máu tối đa & Thể lực chạy' },
    { key: 'ene', label: 'Năng Lượng (Energy)', total: derived.totalEne, desc: 'Tăng Mana tối đa & Sức mạnh Phép thuật' },
  ];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUploadPortrait(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="absolute inset-x-2 sm:inset-x-auto sm:left-4 top-14 z-30 sm:w-[410px] max-h-[calc(100%-122px)] overflow-y-auto rounded-md border border-[#7c5d32] bg-[#100e12]/96 p-4 shadow-[0_18px_50px_rgba(0,0,0,0.96)]">
      <div className="flex items-start justify-between border-b border-[#3a2d1d] pb-3 mb-3 gap-3">
        <div className="flex items-center gap-3">
          <div className="w-16 h-16 rounded border border-[#8c6838] overflow-hidden bg-[#0a090c] shrink-0">
            <img
              src={portraitSrc}
              alt={hero.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <h2 className="font-diablo text-base font-bold text-[#f4da9c]">{hero.name}</h2>
            <div className="text-xs text-[#b8924a]">{currentSkin.name}</div>
            <div className="text-xs text-[#9e927a] mt-0.5">
              {meta.title} · Cấp {hero.level} · Điểm còn:{' '}
              <span className="text-[#facc15] font-mono-num font-bold">{hero.statPoints}</span>
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded border border-[#4c3a23] p-1 text-[#cbb894] hover:border-[#d4af5f] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Live Skin / Model Switcher */}
      <div className="mb-4 rounded border border-[#3a2d1d] bg-[#151215] p-2.5">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold text-[#e6dac0]">
            Đổi Ngoại Hình &amp; Mẫu Nhân Vật 2.5D
          </span>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1 text-[11px] text-[#f4cf6e] hover:underline cursor-pointer whitespace-nowrap"
          >
            <ImagePlus className="w-3.5 h-3.5" /> Tải ảnh riêng
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>
        <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
          {CHARACTER_SKINS.map((skin) => {
            const active = hero.skinId === skin.id && !hero.customPortraitUrl;
            return (
              <button
                key={skin.id}
                type="button"
                title={`${skin.name} (${skin.title})`}
                onClick={() => onChangeSkin(skin.id)}
                className={`aspect-square rounded overflow-hidden border transition cursor-pointer ${
                  active
                    ? 'border-[#facc15] ring-1 ring-[#facc15] scale-105'
                    : 'border-[#3a2d1d] opacity-80 hover:opacity-100 hover:border-[#8c6838]'
                }`}
              >
                <img
                  src={skin.portraitUrl}
                  alt={skin.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* Core Attributes */}
      <div className="space-y-2 mb-4">
        {attrs.map((a) => (
          <div
            key={a.key}
            className="flex items-center justify-between rounded border border-[#2f2518] bg-[#161316] px-3 py-2"
          >
            <div>
              <div className="text-xs font-semibold text-[#e6dac0]">{a.label}</div>
              <div className="text-[10px] text-[#847964]">{a.desc}</div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="font-mono-num text-sm font-bold text-[#f4cf6e]">{a.total}</span>
              {hero.statPoints > 0 && (
                <button
                  type="button"
                  onClick={() => onAllocateAttr(a.key)}
                  className="rounded border border-[#b8924a] bg-[#4a1c1c] p-1 text-[#ffe8b5] hover:brightness-125 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Combat & Defensive Stats */}
      <div className="border-t border-[#3a2d1d] pt-3 space-y-1.5 text-xs">
        <StatRow label="Sát thương Vật lý" value={`${derived.minPhysDmg} – ${derived.maxPhysDmg}`} />
        <StatRow label="Sát thương Nguyên tố" value={`${derived.elemMinDmg} – ${derived.elemMaxDmg}`} valueClass="text-[#fb923c]" />
        <StatRow label="Sức mạnh Phép thuật" value={`+${derived.spellPowerPct}%`} valueClass="text-[#60a5fa]" />
        <StatRow label="Độ chính xác (AR)" value={`${derived.attackRating}`} />
        <StatRow label="Phòng thủ (Defense)" value={`${derived.defense}`} />
        <StatRow label="Chí mạng / Đỡ đòn" value={`${derived.critChance}% / ${derived.blockChance}%`} />
        <StatRow label="Hút Máu / Hút Mana" value={`${derived.lifeSteal}% / ${derived.manaSteal}%`} />
        <StatRow label="Tốc Đánh / Thi Triển" value={`+${derived.attackSpeedPct}% / +${derived.castRatePct}%`} />
        <StatRow label="Tốc Chạy / Magic Find" value={`${Math.round(derived.moveSpeedMult * 100)}% / +${derived.magicFind}%`} valueClass="text-[#facc15]" />
        <StatRow label="Bán Kính Ánh Sáng" value={`${derived.lightRadius.toFixed(1)} ô`} />
      </div>

      {/* Elemental Resistances (Ngũ Hành) */}
      <div className="mt-3 pt-3 border-t border-[#3a2d1d]">
        <div className="grid grid-cols-5 gap-1.5 text-center font-mono-num text-xs">
          <div className="rounded bg-[#1f1a0c] border border-[#6e551a] py-1.5">
            <div className="text-[10px] text-[#fde68a]">Kim</div>
            <div className="font-bold text-[#fbbf24]">{derived.metalRes}%</div>
          </div>
          <div className="rounded bg-[#0f1c12] border border-[#1e4a27] py-1.5">
            <div className="text-[10px] text-[#86efac]">Mộc</div>
            <div className="font-bold text-[#4ade80]">{derived.woodRes}%</div>
          </div>
          <div className="rounded bg-[#101826] border border-[#1e3a5f] py-1.5">
            <div className="text-[10px] text-[#93c5fd]">Thủy</div>
            <div className="font-bold text-[#38bdf8]">{derived.waterRes}%</div>
          </div>
          <div className="rounded bg-[#1a1111] border border-[#4a2020] py-1.5">
            <div className="text-[10px] text-[#fca5a5]">Hỏa</div>
            <div className="font-bold text-[#ef4444]">{derived.fireRes}%</div>
          </div>
          <div className="rounded bg-[#1c150c] border border-[#5c3e18] py-1.5">
            <div className="text-[10px] text-[#fed7aa]">Thổ</div>
            <div className="font-bold text-[#d97706]">{derived.earthRes}%</div>
          </div>
        </div>
        <div className="mt-2 text-center text-[10px] text-[#9e927a]">
          Kim khắc Mộc · Mộc khắc Thổ · Thổ khắc Thủy · Thủy khắc Hỏa · Hỏa khắc Kim (+35% ST)
        </div>
      </div>
    </div>
  );
};

function StatRow({
  label,
  value,
  valueClass = 'text-[#e6dac0]',
}: {
  label: string;
  value: string;
  valueClass?: string;
}) {
  return (
    <div className="flex items-center justify-between py-0.5 border-b border-white/[0.04]">
      <span className="text-[#a79c84]">{label}</span>
      <span className={`font-mono-num font-semibold ${valueClass}`}>{value}</span>
    </div>
  );
}
