import React, { useState } from 'react';
import {
  Backpack,
  Compass,
  Crown,
  Flame,
  Footprints,
  Gamepad2,
  HelpCircle,
  Map as MapIcon,
  Maximize2,
  Minimize2,
  Shield,
  Skull,
  Snowflake,
  Sparkles,
  Sword,
  Swords,
  User,
  Users,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react';
import { getSkinById } from '../data/characterSkins';
import { ELEMENT_MAP } from '../data/elements';
import { getClassSkills, getSkillById } from '../data/skills';
import { ActivePanel, DerivedStats, HeroState, MonsterEntity, SkillDefinition } from '../types/game';

interface HudOverlayProps {
  hero: HeroState;
  derived: DerivedStats;
  floorName: string;
  floorNumber: number;
  hoveredMonster: MonsterEntity | null;
  activePanel: ActivePanel;
  showAutomap: boolean;
  muted: boolean;
  touchControlsEnabled: boolean;
  autoAttackEnabled: boolean;
  isMinimized: boolean;
  isCompactHud: boolean;
  statusBanner: string | null;
  onTogglePanel: (panel: ActivePanel) => void;
  onUseBeltSlot: (index: number) => void;
  onUsePotionType: (potionType: 'hp' | 'mana') => void;
  onSelectLeftSkill: (skillId: string) => void;
  onSelectRightSkill: (skillId: string) => void;
  onToggleRun: () => void;
  onToggleAutomap: () => void;
  onToggleMute: () => void;
  onToggleTouchControls: () => void;
  onToggleAutoAttack: () => void;
  onToggleMinimize: () => void;
  onCastTownPortal: () => void;
  onOpenPartnerById: (partnerId: string) => void;
}

export function renderSkillIcon(iconKey: string, className = 'w-5 h-5') {
  switch (iconKey) {
    case 'sword':
      return <Sword className={className} />;
    case 'flame':
      return <Flame className={className} />;
    case 'snowflake':
      return <Snowflake className={className} />;
    case 'zap':
      return <Zap className={className} />;
    case 'skull':
      return <Skull className={className} />;
    case 'hammer':
      return <Shield className={className} />;
    case 'wind':
      return <Wind className={className} />;
    case 'crown':
      return <Crown className={className} />;
    default:
      return <Sparkles className={className} />;
  }
}

export const HudOverlay: React.FC<HudOverlayProps> = ({
  hero,
  derived,
  floorName,
  hoveredMonster,
  activePanel,
  showAutomap,
  muted,
  touchControlsEnabled,
  autoAttackEnabled,
  isMinimized,
  isCompactHud,
  floorNumber,
  statusBanner,
  onTogglePanel,
  onUseBeltSlot,
  onUsePotionType,
  onSelectLeftSkill,
  onSelectRightSkill,
  onToggleRun,
  onToggleAutomap,
  onToggleMute,
  onToggleTouchControls,
  onToggleAutoAttack,
  onToggleMinimize,
  onCastTownPortal,
  onOpenPartnerById,
}) => {
  const [skillPickerSide, setSkillPickerSide] = useState<'left' | 'right' | null>(null);

  const hpPct = Math.max(0, Math.min(100, (hero.hp / Math.max(1, derived.maxHp)) * 100));
  const manaPct = Math.max(0, Math.min(100, (hero.mana / Math.max(1, derived.maxMana)) * 100));
  const stamPct = Math.max(0, Math.min(100, (hero.stamina / Math.max(1, derived.maxStamina)) * 100));
  const xpPct = Math.max(0, Math.min(100, (hero.xp / Math.max(1, hero.xpToNext)) * 100));

  const hpPotionCount =
    hero.belt.reduce((sum, s) => sum + (s?.potionType === 'hp' ? s.count : 0), 0) +
    hero.inventory.filter((i) => i.category === 'potion' && i.potionType === 'hp').length;
  const manaPotionCount =
    hero.belt.reduce((sum, s) => sum + (s?.potionType === 'mana' ? s.count : 0), 0) +
    hero.inventory.filter((i) => i.category === 'potion' && i.potionType === 'mana').length;

  const classSkills = getClassSkills(hero.heroClass);
  const leftSkill = getSkillById(hero.leftSkillId);
  const rightSkill = getSkillById(hero.rightSkillId);

  const handleSelectSkill = (side: 'left' | 'right', s: SkillDefinition) => {
    if (side === 'left') onSelectLeftSkill(s.id);
    else onSelectRightSkill(s.id);
    setSkillPickerSide(null);
  };

  const currentSkin = getSkinById(hero.skinId, hero.heroClass);
  const portraitSrc = hero.customPortraitUrl || currentSkin.portraitUrl;

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between">
      {/* Top Bar: Single sleek row on mobile/compact, full layout on desktop */}
      <div
        className={`flex items-start justify-between ${
          isCompactHud ? 'flex-nowrap px-2 pt-1.5 gap-1.5' : 'flex-wrap px-4 pt-3 gap-4'
        }`}
      >
        {/* Top Left: Portrait Medallion, Location, Gold + Hired Partner Icons underneath */}
        <div className="flex flex-col items-start gap-1.5 min-w-0">
          <div
            className={`pointer-events-auto flex items-center rounded border border-[#4c3a23] bg-[#0e0c10]/85 shadow-lg min-w-0 ${
              isCompactHud
                ? 'gap-1.5 px-1.5 py-0.5 max-w-[39vw] sm:max-w-[44vw]'
                : 'gap-2.5 px-3 py-2 max-w-none'
            }`}
          >
            <button
              type="button"
              onClick={() => onTogglePanel(activePanel === 'character' ? 'none' : 'character')}
              title="Bảng Chỉ Số Nhân Vật [C]"
              className={`rounded border border-[#8c6838] overflow-hidden bg-[#09080a] hover:border-[#facc15] transition cursor-pointer shrink-0 ${
                isCompactHud ? 'w-7 h-7' : 'w-11 h-11'
              }`}
            >
              <img
                src={portraitSrc}
                alt={hero.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </button>
            <div className="min-w-0">
              <div
                className={`font-diablo font-bold tracking-wide text-[#f2d06b] truncate ${
                  isCompactHud ? 'text-[10px] leading-tight' : 'text-xs'
                }`}
              >
                {floorName}
              </div>
              <div
                className={`flex items-center gap-1.5 text-[#b8ae99] font-mono-num truncate ${
                  isCompactHud ? 'text-[9px] leading-tight mt-0.5' : 'text-[11px] mt-0.5 gap-2'
                }`}
              >
                <span>Cấp {hero.level}</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#facc15]">
                  {hero.gold.toLocaleString()} {isCompactHud ? 'v' : 'vàng'}
                </span>
                {!isCompactHud && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Diệt: {hero.kills}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Hired Partner Portrait Icons directly below hero portrait */}
          {(hero.partners?.length ?? 0) > 0 && (
            <div className="pointer-events-auto flex items-center gap-1.5">
              {hero.partners?.map((pt) => {
                const ptSkin = getSkinById(pt.skinId, pt.heroClass);
                const ptHpPct = pt.dead
                  ? 0
                  : Math.max(0, Math.min(100, (pt.hp / Math.max(1, pt.maxHp)) * 100));
                const hpBarColor =
                  ptHpPct > 50 ? '#38bdf8' : ptHpPct > 25 ? '#facc15' : '#ef4444';
                return (
                  <button
                    key={pt.id}
                    type="button"
                    onClick={() => onOpenPartnerById(pt.id)}
                    title={`${pt.name} (Cấp ${pt.level}) — Nhấn để xem chỉ số & túi đồ`}
                    className={`relative rounded border overflow-hidden bg-[#09080a] shadow-md transition cursor-pointer shrink-0 ${
                      isCompactHud ? 'w-8 h-8' : 'w-11 h-11'
                    } ${
                      pt.dead
                        ? 'border-[#dc2626] opacity-70 grayscale'
                        : 'border-[#38bdf8]/80 hover:border-[#facc15]'
                    }`}
                  >
                    <img
                      src={ptSkin.portraitUrl}
                      alt={pt.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <span
                      className={`absolute top-0 right-0 px-0.5 rounded-bl bg-black/80 font-mono-num font-bold text-[#fde68a] leading-none ${
                        isCompactHud ? 'text-[7px] py-0.5' : 'text-[8px] py-0.5'
                      }`}
                    >
                      {pt.level}
                    </span>
                    <div className="absolute inset-x-0 bottom-0 h-1 bg-black/85">
                      <div
                        className="h-full transition-all duration-100"
                        style={{ width: `${ptHpPct}%`, backgroundColor: hpBarColor }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Desktop Center Target Nameplate & Banner */}
        {!isCompactHud && (
          <div className="flex flex-1 max-w-md flex-col items-center">
            {hoveredMonster && !hoveredMonster.dead && (
              <div className="w-full rounded border border-[#5c3626] bg-[#120b0d]/92 px-4 py-2 text-center shadow-lg">
                <div
                  className={`font-diablo text-xs font-bold tracking-wide ${
                    hoveredMonster.rank === 'boss'
                      ? 'text-[#f59e0b]'
                      : hoveredMonster.rank === 'unique'
                        ? 'text-[#facc15]'
                        : hoveredMonster.rank === 'champion'
                          ? 'text-[#60a5fa]'
                          : 'text-[#e6dac0]'
                  }`}
                >
                  {hoveredMonster.name} · Cấp {hoveredMonster.level}
                  {hoveredMonster.element !== 'physical' && (
                    <span style={{ color: ELEMENT_MAP[hoveredMonster.element]?.color ?? '#e6dac0' }}>
                      {' '}· {ELEMENT_MAP[hoveredMonster.element]?.name}
                    </span>
                  )}
                </div>
                <div className="mt-1.5 h-2.5 w-full rounded-sm bg-[#1f1214] border border-[#4a2222] overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#8f1d1d] to-[#dc2626] transition-all duration-75"
                    style={{ width: `${Math.max(0, (hoveredMonster.hp / hoveredMonster.maxHp) * 100)}%` }}
                  />
                </div>
                {hoveredMonster.affixes.length > 0 && (
                  <div className="mt-1 text-[10px] text-[#c7bca4]">
                    {hoveredMonster.affixes.join(' · ')}
                  </div>
                )}
              </div>
            )}

            {statusBanner && (
              <div className="mt-2 rounded border border-[#9e7738] bg-[#14100d]/92 px-3.5 py-1 text-xs font-medium text-[#ffe596] shadow">
                {statusBanner}
              </div>
            )}
          </div>
        )}

        {/* Top Right Utility Controls: Compact icon-only strip on mobile, labeled buttons on desktop */}
        <div className="pointer-events-auto flex items-center gap-1 shrink-0">
          {floorNumber > 0 && (
            <button
              type="button"
              onClick={onCastTownPortal}
              title="Mở Cổng Về Trại (Phím T)"
              className={`flex items-center justify-center gap-1 rounded border border-[#3b6a9c] bg-[#0e1726]/85 font-semibold text-[#bae6fd] hover:border-[#7dd3fc] cursor-pointer whitespace-nowrap shrink-0 ${
                isCompactHud ? 'w-7 h-7' : 'min-h-[38px] px-3 py-1 text-xs'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              {!isCompactHud && <span>Về Trại [T]</span>}
            </button>
          )}
          <button
            type="button"
            onClick={onToggleAutomap}
            title="Bật/Tắt Bản Đồ (Tab)"
            className={`flex items-center justify-center gap-1 rounded border font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
              isCompactHud ? 'w-7 h-7' : 'min-h-[38px] px-2.5 py-1 text-xs'
            } ${
              showAutomap
                ? 'border-[#d4af5f] bg-[#2a2112] text-[#ffe596]'
                : 'border-[#4c3a23] bg-[#0e0c10]/85 text-[#cbb894] hover:border-[#8c6838]'
            }`}
          >
            <MapIcon className="w-3.5 h-3.5" />
            {!isCompactHud && <span>Bản Đồ [Tab]</span>}
          </button>
          <button
            type="button"
            onClick={onToggleAutoAttack}
            title="Tự Động Tấn Công Khi Quái Vào Tầm [A]"
            className={`flex items-center justify-center gap-1 rounded border font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
              isCompactHud ? 'w-7 h-7' : 'min-h-[38px] px-2.5 py-1 text-xs'
            } ${
              autoAttackEnabled
                ? 'border-[#d4af5f] bg-[#362412] text-[#ffe596]'
                : 'border-[#4c3a23] bg-[#0e0c10]/85 text-[#847964] hover:border-[#8c6838]'
            }`}
          >
            <Swords className="w-3.5 h-3.5" />
            {!isCompactHud && <span>Tự Đánh</span>}
          </button>
          <button
            type="button"
            onClick={onToggleTouchControls}
            title="Bật/Tắt Joystick Cảm Ứng"
            className={`flex items-center justify-center rounded border cursor-pointer shrink-0 ${
              isCompactHud ? 'w-7 h-7' : 'min-h-[38px] min-w-[38px] p-1.5'
            } ${
              touchControlsEnabled
                ? 'border-[#d4af5f] bg-[#2a2112] text-[#ffe596]'
                : 'border-[#4c3a23] bg-[#0e0c10]/85 text-[#cbb894] hover:border-[#8c6838]'
            }`}
          >
            <Gamepad2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            title="Bật/Tắt Âm Thanh"
            className={`flex items-center justify-center rounded border border-[#4c3a23] bg-[#0e0c10]/85 text-[#cbb894] hover:border-[#8c6838] cursor-pointer shrink-0 ${
              isCompactHud ? 'w-7 h-7' : 'min-h-[38px] min-w-[38px] p-1.5'
            }`}
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={onToggleMinimize}
            title={isMinimized ? 'Phóng to toàn màn hình' : 'Thu nhỏ màn hình'}
            className={`flex items-center justify-center gap-1 rounded border font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
              isCompactHud ? 'w-7 h-7' : 'min-h-[38px] px-2.5 py-1 text-xs'
            } ${
              isMinimized
                ? 'border-[#d4af5f] bg-[#2a2112] text-[#ffe596]'
                : 'border-[#4c3a23] bg-[#0e0c10]/85 text-[#f3dba0] hover:border-[#8c6838]'
            }`}
          >
            {isMinimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
            {!isCompactHud && <span>{isMinimized ? 'Toàn màn' : 'Thu nhỏ'}</span>}
          </button>
          {!isCompactHud && (
            <button
              type="button"
              onClick={() => onTogglePanel(activePanel === 'help' ? 'none' : 'help')}
              title="Hướng Dẫn Điều Khiển"
              className="flex items-center justify-center rounded border border-[#4c3a23] bg-[#0e0c10]/85 min-h-[38px] min-w-[38px] p-1.5 text-[#cbb894] hover:border-[#8c6838] cursor-pointer shrink-0"
            >
              <HelpCircle className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Compact Mobile Floating Target & Subtle Notice (non-blocking, pinned below top bar) */}
      {isCompactHud && (hoveredMonster && !hoveredMonster.dead || statusBanner) && (
        <div className="pointer-events-none absolute top-11 inset-x-0 flex flex-col items-center gap-1 px-3">
          {hoveredMonster && !hoveredMonster.dead && (
            <div className="w-full max-w-[210px] rounded border border-[#5c3626]/90 bg-[#120b0d]/85 px-2.5 py-1 text-center shadow">
              <div className="font-diablo text-[10px] font-bold text-[#f4da9c] truncate">
                {hoveredMonster.name} · Cấp {hoveredMonster.level}
                {hoveredMonster.element !== 'physical' && (
                  <span style={{ color: ELEMENT_MAP[hoveredMonster.element]?.color ?? '#e6dac0' }}>
                    {' '}· {ELEMENT_MAP[hoveredMonster.element]?.shortName}
                  </span>
                )}
              </div>
              <div className="mt-0.5 h-1.5 w-full rounded-sm bg-[#1f1214] overflow-hidden">
                <div
                  className="h-full bg-[#dc2626]"
                  style={{ width: `${Math.max(0, (hoveredMonster.hp / hoveredMonster.maxHp) * 100)}%` }}
                />
              </div>
            </div>
          )}
          {statusBanner && (
            <div className="max-w-[74vw] truncate rounded border border-[#9e7738]/75 bg-[#120e0c]/82 px-2.5 py-0.5 text-[10px] font-medium text-[#ffe596] text-center shadow">
              {statusBanner}
            </div>
          )}
        </div>
      )}

      {/* Skill Picker Popover (Desktop) */}
      {skillPickerSide && !isCompactHud && (
        <div className="pointer-events-auto self-center mb-2 max-w-[94vw] overflow-x-auto rounded border border-[#7c5d32] bg-[#100e12]/95 p-2 shadow-2xl flex items-center gap-2">
          {classSkills
            .filter((s) => (skillPickerSide === 'left' ? s.canLeftClick : s.canRightClick))
            .map((s) => {
              const rank = (hero.skillRanks[s.id] ?? 0) + derived.allSkills;
              const unlocked = rank > 0;
              return (
                <button
                  key={s.id}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => handleSelectSkill(skillPickerSide, s)}
                  className={`flex flex-col items-center gap-1 rounded border px-2.5 py-2 text-[11px] transition cursor-pointer whitespace-nowrap shrink-0 ${
                    unlocked
                      ? 'border-[#5a4a31] bg-[#1b1714] hover:border-[#d4af5f] text-[#f2e4c2]'
                      : 'border-[#2a2217] bg-[#0b0a0c] text-[#665c4a] opacity-50 cursor-not-allowed'
                  }`}
                >
                  <span style={{ color: s.color }}>{renderSkillIcon(s.iconKey, 'w-5 h-5')}</span>
                  <span className="max-w-[96px] truncate font-semibold">{s.name.split(' (')[0]}</span>
                  <span className="text-[10px] font-mono-num text-[#b8924a]">Cấp {rank}</span>
                </button>
              );
            })}
        </div>
      )}

      {/* Bottom Action Bar: Compact Center Strip on Mobile vs Full Gothic Console on Desktop */}
      <div
        className={`pointer-events-auto mx-auto flex items-end max-w-full ${
          isCompactHud ? 'mb-1 gap-1 px-1' : 'mb-2 gap-2 px-3'
        }`}
      >
        {/* Left Crimson Life Orb (click/tap to drink HP potion) */}
        <div className="relative flex flex-col items-center shrink-0">
          <button
            type="button"
            onClick={() => onUsePotionType('hp')}
            title={`Nhấn để dùng Bình Máu (Còn ${hpPotionCount} bình)`}
            aria-label={`Dùng Bình Máu, còn ${hpPotionCount} bình`}
            className={`relative rounded-full border-[#5a4224] bg-[#120809] overflow-hidden shadow-[inset_0_0_14px_#000,0_4px_16px_rgba(0,0,0,0.9)] cursor-pointer transition-transform hover:brightness-110 hover:border-[#f87171] active:scale-95 ${
              isCompactHud ? 'w-10 h-10 border-2' : 'w-24 h-24 border-4'
            }`}
          >
            <div
              className="orb-liquid absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#6b0d0d] via-[#b91c1c] to-[#ef4444] transition-all duration-150 pointer-events-none"
              style={{ height: `${hpPct}%` }}
            />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_25%,rgba(255,255,255,0.22),transparent_55%)] pointer-events-none" />
            <div
              className={`absolute inset-0 flex items-center justify-center font-mono-num font-bold text-white drop-shadow-[0_1px_2px_#000] pointer-events-none ${
                isCompactHud ? 'text-[9px]' : 'text-xs'
              }`}
            >
              {Math.ceil(hero.hp)}
              {!isCompactHud && <span>/{derived.maxHp}</span>}
            </div>
          </button>
          {/* HP Potion Count Badge */}
          <span
            className={`pointer-events-none absolute flex items-center gap-0.5 rounded-full border font-mono-num font-bold shadow-md ${
              hpPotionCount > 0
                ? 'border-[#ef4444] bg-[#2a0b0b]/95 text-[#fecaca]'
                : 'border-[#4c3a23] bg-[#141010]/90 text-[#8a7d6a]'
            } ${
              isCompactHud
                ? '-top-1 -right-1 px-1 py-0 text-[8px] leading-[13px]'
                : 'bottom-0 right-0 px-1.5 py-0.5 text-[11px] leading-none'
            }`}
          >
            <span
              className={`inline-block rounded-b-full rounded-t-xs border border-white/40 ${
                hpPotionCount > 0 ? 'bg-[#ef4444]' : 'bg-[#52463a]'
              } ${isCompactHud ? 'w-1.5 h-2' : 'w-2 h-2.5'}`}
            />
            {hpPotionCount}
          </span>
        </div>

        {/* Center Metallic Console */}
        <div
          className={`rounded-md border border-[#6e522d] bg-gradient-to-b from-[#1c1815]/95 to-[#0f0d0f]/95 shadow-[0_6px_24px_rgba(0,0,0,0.92)] flex items-center ${
            isCompactHud ? 'px-1.5 py-1 gap-1' : 'px-3 py-2 gap-2.5'
          }`}
        >
          {/* Left-Click Skill Slot (Desktop only) */}
          {!isCompactHud && (
            <button
              type="button"
              onClick={() => setSkillPickerSide(skillPickerSide === 'left' ? null : 'left')}
              title={`Kỹ năng Chuột Trái: ${leftSkill?.name ?? ''}`}
              className="relative w-12 h-12 rounded border border-[#8c6838] bg-[#141110] flex flex-col items-center justify-center hover:border-[#f4cf6e] cursor-pointer shrink-0"
            >
              {leftSkill && (
                <span style={{ color: leftSkill.color }}>{renderSkillIcon(leftSkill.iconKey, 'w-5 h-5')}</span>
              )}
              <span className="text-[9px] text-[#cbb894] font-mono-num mt-0.5">CT</span>
            </button>
          )}

          {/* Center Stack: Belt Potions, Quick Panels, XP */}
          <div className={`flex flex-col ${isCompactHud ? 'gap-1' : 'gap-1.5'}`}>
            <div className={`flex items-center ${isCompactHud ? 'gap-1' : 'gap-2'}`}>
              {!isCompactHud && (
                <button
                  type="button"
                  onClick={onToggleRun}
                  title="Chuyển Chạy / Đi Bộ (Ctrl)"
                  className={`flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                    hero.isRunning
                      ? 'border-[#b8924a] bg-[#362819] text-[#ffe596]'
                      : 'border-[#3e3424] bg-[#141214] text-[#9c917b]'
                  }`}
                >
                  <Footprints className="w-3.5 h-3.5" />
                  <span>{hero.isRunning ? 'Chạy' : 'Đi bộ'}</span>
                </button>
              )}

              {/* Belt Potion Slots */}
              <div className="flex items-center gap-1">
                {hero.belt.map((slot, idx) => {
                  const color =
                    slot?.potionType === 'hp'
                      ? '#ef4444'
                      : slot?.potionType === 'mana'
                        ? '#3b82f6'
                        : slot?.potionType === 'rejuv'
                          ? '#a855f7'
                          : slot?.potionType === 'stamina'
                            ? '#eab308'
                            : '#332d25';
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => onUseBeltSlot(idx)}
                      title={`Phím ${idx + 1}: Dùng bình`}
                      className={`relative rounded border border-[#5a4a31] bg-[#0b0a0c] flex items-center justify-center hover:border-[#d4af5f] cursor-pointer ${
                        isCompactHud ? 'w-7 h-7' : 'w-9 h-9'
                      } ${isCompactHud && idx === 3 ? 'hidden' : 'flex'}`}
                    >
                      {slot && slot.count > 0 && (
                        <>
                          <div
                            className={`rounded-b-full rounded-t-sm border border-white/25 ${
                              isCompactHud ? 'w-3 h-4' : 'w-4 h-5'
                            }`}
                            style={{ backgroundColor: color }}
                          />
                          <span className="absolute bottom-0 right-0.5 text-[8px] font-mono-num font-bold text-[#f2ead4] drop-shadow">
                            {slot.count}
                          </span>
                        </>
                      )}
                      {!isCompactHud && (
                        <span className="absolute top-0 left-0.5 text-[9px] font-mono-num text-[#9e927a]">
                          {idx + 1}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Quick Panel Buttons: C, I, S */}
              <div className="flex items-center gap-1 pl-1 border-l border-[#3a2d1d]">
                <button
                  type="button"
                  onClick={() => onTogglePanel(activePanel === 'character' ? 'none' : 'character')}
                  title="Bảng Chỉ Số [C]"
                  className={`relative flex items-center justify-center gap-0.5 rounded border font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                    isCompactHud ? 'w-7 h-7 text-[10px]' : 'px-2 py-1.5 text-[11px]'
                  } ${
                    activePanel === 'character'
                      ? 'border-[#d4af5f] bg-[#362819] text-[#ffe596]'
                      : 'border-[#4c3a23] bg-[#161312] text-[#ded4bc] hover:border-[#8c6838]'
                  }`}
                >
                  <User className="w-3.5 h-3.5" />
                  {!isCompactHud && <span>C</span>}
                  {hero.statPoints > 0 && (
                    <span className="text-[#facc15] font-mono-num text-[9px]">+{hero.statPoints}</span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onTogglePanel(activePanel === 'inventory' ? 'none' : 'inventory')}
                  title="Túi Đồ [I]"
                  className={`flex items-center justify-center gap-0.5 rounded border font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                    isCompactHud ? 'w-7 h-7 text-[10px]' : 'px-2 py-1.5 text-[11px]'
                  } ${
                    activePanel === 'inventory'
                      ? 'border-[#d4af5f] bg-[#362819] text-[#ffe596]'
                      : 'border-[#4c3a23] bg-[#161312] text-[#ded4bc] hover:border-[#8c6838]'
                  }`}
                >
                  <Backpack className="w-3.5 h-3.5" />
                  {!isCompactHud && <span>I</span>}
                </button>
                <button
                  type="button"
                  onClick={() => onTogglePanel(activePanel === 'skills' ? 'none' : 'skills')}
                  title="Bảng Kỹ Năng [S]"
                  className={`relative flex items-center justify-center gap-0.5 rounded border font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                    isCompactHud ? 'w-7 h-7 text-[10px]' : 'px-2 py-1.5 text-[11px]'
                  } ${
                    activePanel === 'skills'
                      ? 'border-[#d4af5f] bg-[#362819] text-[#ffe596]'
                      : 'border-[#4c3a23] bg-[#161312] text-[#ded4bc] hover:border-[#8c6838]'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {!isCompactHud && <span>S</span>}
                  {hero.skillPoints > 0 && (
                    <span className="text-[#facc15] font-mono-num text-[9px]">+{hero.skillPoints}</span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onTogglePanel(activePanel === 'partner' ? 'none' : 'partner')}
                  title="Bảng Đồng Hành [P]"
                  className={`relative flex items-center justify-center gap-0.5 rounded border font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                    isCompactHud ? 'w-7 h-7 text-[10px]' : 'px-2 py-1.5 text-[11px]'
                  } ${
                    activePanel === 'partner'
                      ? 'border-[#38bdf8] bg-[#0e2336] text-[#bae6fd]'
                      : 'border-[#4c3a23] bg-[#161312] text-[#ded4bc] hover:border-[#38bdf8]'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  {!isCompactHud && <span>P</span>}
                  {(hero.partners?.length ?? 0) > 0 && (
                    <span className="text-[#38bdf8] font-mono-num text-[9px]">
                      {hero.partners?.length}
                    </span>
                  )}
                </button>
              </div>
            </div>

            {/* Stamina (desktop) + 10-segment Diablo 2 XP Bar */}
            <div className="flex flex-col gap-1">
              {!isCompactHud && (
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-[#9e927a] w-12">Thể lực</span>
                  <div className="flex-1 h-2 rounded-sm bg-[#09080a] border border-[#3a2d1d] overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#b45309] to-[#facc15]"
                      style={{ width: `${stamPct}%` }}
                    />
                  </div>
                </div>
              )}
              <div className="flex items-center gap-2">
                {!isCompactHud && <span className="text-[10px] text-[#9e927a] w-12">Kinh nghiệm</span>}
                <div
                  className={`flex-1 rounded-sm bg-[#09080a] border border-[#3a2d1d] relative overflow-hidden ${
                    isCompactHud ? 'h-1' : 'h-2'
                  }`}
                >
                  <div
                    className="h-full bg-gradient-to-r from-[#854d0e] via-[#d4af5f] to-[#fef08a]"
                    style={{ width: `${xpPct}%` }}
                  />
                  <div className="absolute inset-0 grid grid-cols-10 pointer-events-none">
                    {Array.from({ length: 10 }).map((_, i) => (
                      <div key={i} className="border-r border-black/55 h-full" />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right-Click Skill Slot (Desktop only) */}
          {!isCompactHud && (
            <button
              type="button"
              onClick={() => setSkillPickerSide(skillPickerSide === 'right' ? null : 'right')}
              title={`Kỹ năng Chuột Phải: ${rightSkill?.name ?? ''}`}
              className="relative w-12 h-12 rounded border border-[#8c6838] bg-[#141110] flex flex-col items-center justify-center hover:border-[#f4cf6e] cursor-pointer shrink-0"
            >
              {rightSkill && (
                <span style={{ color: rightSkill.color }}>{renderSkillIcon(rightSkill.iconKey, 'w-5 h-5')}</span>
              )}
              <span className="text-[9px] text-[#cbb894] font-mono-num mt-0.5">CP</span>
              {rightSkill && (hero.skillCooldowns[rightSkill.id] ?? 0) > 0 && (
                <div className="absolute inset-0 bg-black/75 flex items-center justify-center font-mono-num text-xs font-bold text-[#ffe596]">
                  {hero.skillCooldowns[rightSkill.id].toFixed(1)}
                </div>
              )}
            </button>
          )}
        </div>

        {/* Right Sapphire Mana Orb (click/tap to drink Mana potion) */}
        <div className="relative flex flex-col items-center shrink-0">
          <button
            type="button"
            onClick={() => onUsePotionType('mana')}
            title={`Nhấn để dùng Bình Mana (Còn ${manaPotionCount} bình)`}
            aria-label={`Dùng Bình Mana, còn ${manaPotionCount} bình`}
            className={`relative rounded-full border-[#5a4224] bg-[#070a14] overflow-hidden shadow-[inset_0_0_14px_#000,0_4px_16px_rgba(0,0,0,0.9)] cursor-pointer transition-transform hover:brightness-110 hover:border-[#60a5fa] active:scale-95 ${
              isCompactHud ? 'w-10 h-10 border-2' : 'w-24 h-24 border-4'
            }`}
          >
            <div
              className="orb-liquid absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1e3a8a] via-[#2563eb] to-[#60a5fa] transition-all duration-150 pointer-events-none"
              style={{ height: `${manaPct}%` }}
            />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_25%,rgba(255,255,255,0.24),transparent_55%)] pointer-events-none" />
            <div
              className={`absolute inset-0 flex items-center justify-center font-mono-num font-bold text-white drop-shadow-[0_1px_2px_#000] pointer-events-none ${
                isCompactHud ? 'text-[9px]' : 'text-xs'
              }`}
            >
              {Math.floor(hero.mana)}
              {!isCompactHud && <span>/{derived.maxMana}</span>}
            </div>
          </button>
          {/* Mana Potion Count Badge */}
          <span
            className={`pointer-events-none absolute flex items-center gap-0.5 rounded-full border font-mono-num font-bold shadow-md ${
              manaPotionCount > 0
                ? 'border-[#3b82f6] bg-[#0b1736]/95 text-[#bfdbfe]'
                : 'border-[#4c3a23] bg-[#101218]/90 text-[#8a8f9c]'
            } ${
              isCompactHud
                ? '-top-1 -left-1 px-1 py-0 text-[8px] leading-[13px]'
                : 'bottom-0 left-0 px-1.5 py-0.5 text-[11px] leading-none'
            }`}
          >
            <span
              className={`inline-block rounded-b-full rounded-t-xs border border-white/40 ${
                manaPotionCount > 0 ? 'bg-[#3b82f6]' : 'bg-[#424957]'
              } ${isCompactHud ? 'w-1.5 h-2' : 'w-2 h-2.5'}`}
            />
            {manaPotionCount}
          </span>
        </div>
      </div>
    </div>
  );
};
