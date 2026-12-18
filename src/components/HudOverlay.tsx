import React, { useState } from 'react';
import {
  Backpack,
  Compass,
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
  statusBanner: string | null;
  onTogglePanel: (panel: ActivePanel) => void;
  onUseBeltSlot: (index: number) => void;
  onSelectLeftSkill: (skillId: string) => void;
  onSelectRightSkill: (skillId: string) => void;
  onToggleRun: () => void;
  onToggleAutomap: () => void;
  onToggleMute: () => void;
  onToggleTouchControls: () => void;
  onToggleAutoAttack: () => void;
  onToggleMinimize: () => void;
  onCastTownPortal: () => void;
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
    default:
      return <Sparkles className={className} />;
  }
}

export const HudOverlay: React.FC<HudOverlayProps> = ({
  hero,
  derived,
  floorName,
  floorNumber,
  hoveredMonster,
  activePanel,
  showAutomap,
  muted,
  touchControlsEnabled,
  autoAttackEnabled,
  isMinimized,
  statusBanner,
  onTogglePanel,
  onUseBeltSlot,
  onSelectLeftSkill,
  onSelectRightSkill,
  onToggleRun,
  onToggleAutomap,
  onToggleMute,
  onToggleTouchControls,
  onToggleAutoAttack,
  onToggleMinimize,
  onCastTownPortal,
}) => {
  const [skillPickerSide, setSkillPickerSide] = useState<'left' | 'right' | null>(null);

  const hpPct = Math.max(0, Math.min(100, (hero.hp / Math.max(1, derived.maxHp)) * 100));
  const manaPct = Math.max(0, Math.min(100, (hero.mana / Math.max(1, derived.maxMana)) * 100));
  const stamPct = Math.max(0, Math.min(100, (hero.stamina / Math.max(1, derived.maxStamina)) * 100));
  const xpPct = Math.max(0, Math.min(100, (hero.xp / Math.max(1, hero.xpToNext)) * 100));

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
      {/* Top Bar: Zone Info, Target HP, Utility Controls */}
      <div className="flex flex-wrap items-start justify-between px-2 sm:px-4 pt-1.5 sm:pt-3 gap-1.5 sm:gap-4">
        {/* Top Left: Portrait Medallion, Location & Gold */}
        <div className="pointer-events-auto flex items-center gap-2 sm:gap-2.5 rounded border border-[#4c3a23] bg-[#0e0c10]/90 px-2 sm:px-3 py-1 sm:py-2 shadow-lg max-w-[46vw] sm:max-w-none">
          <button
            type="button"
            onClick={() => onTogglePanel(activePanel === 'character' ? 'none' : 'character')}
            title="Nhấn để xem Chỉ Số & Đổi Mẫu Nhân Vật [C]"
            className="w-9 h-9 sm:w-11 sm:h-11 rounded border border-[#8c6838] overflow-hidden bg-[#09080a] hover:border-[#facc15] transition cursor-pointer shrink-0"
          >
            <img
              src={portraitSrc}
              alt={hero.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </button>
          <div className="min-w-0">
            <div className="font-diablo text-[11px] sm:text-xs font-bold tracking-wide text-[#f2d06b] truncate">
              {floorName}
            </div>
            <div className="mt-0.5 flex items-center gap-1.5 sm:gap-2 text-[10px] sm:text-[11px] text-[#b8ae99] font-mono-num truncate">
              <span>Lv.{hero.level}</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#facc15]">{hero.gold.toLocaleString()}g</span>
              <span className="hidden sm:inline" aria-hidden="true">·</span>
              <span className="hidden sm:inline">Diệt: {hero.kills}</span>
            </div>
          </div>
        </div>

        {/* Top Center: Diablo 2 Enemy Target Nameplate */}
        <div className="hidden md:flex flex-1 max-w-md flex-col items-center">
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
            <div className="mt-2 rounded border border-[#9e7738] bg-[#14100d]/92 px-4 py-1.5 text-xs font-medium text-[#ffe596] shadow">
              {statusBanner}
            </div>
          )}
        </div>

        {/* Top Right: Automap, Town Portal, Touch Pad Toggle, Audio, Screen Size, Help */}
        <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5">
          {floorNumber > 0 && (
            <button
              type="button"
              onClick={onCastTownPortal}
              title="Mở Cổng Về Trại (Phím T)"
              className="flex items-center justify-center gap-1 rounded border border-[#3b6a9c] bg-[#0e1726]/90 min-h-[36px] sm:min-h-[38px] px-2 sm:px-3 py-1 text-xs font-semibold text-[#bae6fd] hover:border-[#7dd3fc] cursor-pointer whitespace-nowrap shrink-0"
            >
              <Compass className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Về Trại [T]</span>
            </button>
          )}
          <button
            type="button"
            onClick={onToggleAutomap}
            title="Bật/Tắt Bản Đồ (Tab)"
            className={`flex items-center justify-center gap-1 rounded border min-h-[36px] sm:min-h-[38px] px-2 sm:px-2.5 py-1 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
              showAutomap
                ? 'border-[#d4af5f] bg-[#2a2112] text-[#ffe596]'
                : 'border-[#4c3a23] bg-[#0e0c10]/90 text-[#cbb894] hover:border-[#8c6838]'
            }`}
          >
            <MapIcon className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Map [Tab]</span>
          </button>
          <button
            type="button"
            onClick={onToggleAutoAttack}
            title="Tự Động Tấn Công Khi Quái Vào Tầm [A]"
            className={`flex items-center justify-center gap-1 rounded border min-h-[36px] sm:min-h-[38px] px-2 sm:px-2.5 py-1 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
              autoAttackEnabled
                ? 'border-[#d4af5f] bg-[#362412] text-[#ffe596]'
                : 'border-[#4c3a23] bg-[#0e0c10]/90 text-[#847964] hover:border-[#8c6838]'
            }`}
          >
            <Swords className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Tự Đánh</span>
          </button>
          <button
            type="button"
            onClick={onToggleTouchControls}
            title="Bật/Tắt Joystick Cảm Ứng"
            className={`flex items-center justify-center rounded border min-h-[36px] min-w-[36px] sm:min-h-[38px] sm:min-w-[38px] p-1.5 cursor-pointer shrink-0 ${
              touchControlsEnabled
                ? 'border-[#d4af5f] bg-[#2a2112] text-[#ffe596]'
                : 'border-[#4c3a23] bg-[#0e0c10]/90 text-[#cbb894] hover:border-[#8c6838]'
            }`}
          >
            <Gamepad2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            title="Bật/Tắt Âm Thanh"
            className="flex items-center justify-center rounded border border-[#4c3a23] bg-[#0e0c10]/90 min-h-[36px] min-w-[36px] sm:min-h-[38px] sm:min-w-[38px] p-1.5 text-[#cbb894] hover:border-[#8c6838] cursor-pointer shrink-0"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onToggleMinimize}
            title={isMinimized ? 'Phóng to toàn màn hình' : 'Thu nhỏ màn hình'}
            className={`flex items-center justify-center gap-1 rounded border min-h-[36px] min-w-[36px] sm:min-h-[38px] px-2 sm:px-2.5 py-1 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
              isMinimized
                ? 'border-[#d4af5f] bg-[#2a2112] text-[#ffe596]'
                : 'border-[#4c3a23] bg-[#0e0c10]/90 text-[#f3dba0] hover:border-[#8c6838]'
            }`}
          >
            {isMinimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
            <span className="hidden md:inline">{isMinimized ? 'Toàn màn' : 'Thu nhỏ'}</span>
          </button>
          <button
            type="button"
            onClick={() => onTogglePanel(activePanel === 'help' ? 'none' : 'help')}
            title="Hướng Dẫn Điều Khiển"
            className="hidden sm:flex items-center justify-center rounded border border-[#4c3a23] bg-[#0e0c10]/90 min-h-[38px] min-w-[38px] p-1.5 text-[#cbb894] hover:border-[#8c6838] cursor-pointer shrink-0"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Mobile Floating Status Banner & Enemy Bar */}
      <div className="md:hidden px-3 flex flex-col items-center">
        {hoveredMonster && !hoveredMonster.dead && (
          <div className="w-full max-w-xs rounded border border-[#5c3626] bg-[#120b0d]/90 px-3 py-1.5 text-center">
            <div className="font-diablo text-[11px] font-bold text-[#f4da9c] truncate">
              {hoveredMonster.name} (Lv.{hoveredMonster.level})
              {hoveredMonster.element !== 'physical' && (
                <span style={{ color: ELEMENT_MAP[hoveredMonster.element]?.color ?? '#e6dac0' }}>
                  {' '}· {ELEMENT_MAP[hoveredMonster.element]?.shortName}
                </span>
              )}
            </div>
            <div className="mt-1 h-2 w-full rounded-sm bg-[#1f1214] overflow-hidden">
              <div
                className="h-full bg-[#dc2626]"
                style={{ width: `${Math.max(0, (hoveredMonster.hp / hoveredMonster.maxHp) * 100)}%` }}
              />
            </div>
          </div>
        )}
        {statusBanner && (
          <div className="mt-1.5 rounded border border-[#9e7738] bg-[#14100d]/92 px-3 py-1 text-[11px] font-medium text-[#ffe596] text-center shadow">
            {statusBanner}
          </div>
        )}
      </div>

      {/* Skill Picker Popover */}
      {skillPickerSide && (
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

      {/* Bottom Classic Diablo 2 Gothic Action Bar (Responsive for Mobile & Desktop) */}
      <div className="pointer-events-auto mx-auto mb-1 sm:mb-2 flex items-end gap-1 sm:gap-2 px-1.5 sm:px-3 max-w-full">
        {/* Left Crimson Life Orb */}
        <div className="relative flex flex-col items-center shrink-0">
          <div className="relative w-12 h-12 sm:w-24 sm:h-24 rounded-full border-2 sm:border-4 border-[#5a4224] bg-[#120809] overflow-hidden shadow-[inset_0_0_16px_#000,0_6px_22px_rgba(0,0,0,0.95)]">
            <div
              className="orb-liquid absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#6b0d0d] via-[#b91c1c] to-[#ef4444] transition-all duration-150"
              style={{ height: `${hpPct}%` }}
            />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_25%,rgba(255,255,255,0.22),transparent_55%)]" />
            <div className="absolute inset-0 flex items-center justify-center font-mono-num text-[10px] sm:text-xs font-bold text-white drop-shadow-[0_1px_2px_#000]">
              {Math.ceil(hero.hp)}
              <span className="hidden sm:inline">/{derived.maxHp}</span>
            </div>
          </div>
        </div>

        {/* Center Metallic Console */}
        <div className="rounded-md border border-[#6e522d] bg-gradient-to-b from-[#1c1815] to-[#0f0d0f] px-2 sm:px-3 py-1.5 sm:py-2 shadow-[0_8px_32px_rgba(0,0,0,0.95)] flex items-center gap-1.5 sm:gap-2.5">
          {/* Left-Click Skill Slot (Desktop) */}
          <button
            type="button"
            onClick={() => setSkillPickerSide(skillPickerSide === 'left' ? null : 'left')}
            title={`Kỹ năng Chuột Trái: ${leftSkill?.name ?? ''}`}
            className="hidden sm:flex relative w-12 h-12 rounded border border-[#8c6838] bg-[#141110] flex-col items-center justify-center hover:border-[#f4cf6e] cursor-pointer shrink-0"
          >
            {leftSkill && (
              <span style={{ color: leftSkill.color }}>{renderSkillIcon(leftSkill.iconKey, 'w-5 h-5')}</span>
            )}
            <span className="text-[9px] text-[#cbb894] font-mono-num mt-0.5">LMB</span>
          </button>

          {/* Center Stack: Belt Potions, Stamina, XP, Menu */}
          <div className="flex flex-col gap-1 sm:gap-1.5">
            <div className="flex items-center gap-1 sm:gap-2">
              <button
                type="button"
                onClick={onToggleRun}
                title="Chuyển Chạy / Đi Bộ (Ctrl)"
                className={`hidden md:flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                  hero.isRunning
                    ? 'border-[#b8924a] bg-[#362819] text-[#ffe596]'
                    : 'border-[#3e3424] bg-[#141214] text-[#9c917b]'
                }`}
              >
                <Footprints className="w-3.5 h-3.5" />
                <span>{hero.isRunning ? 'Chạy' : 'Đi bộ'}</span>
              </button>

              {/* Belt Potion Slots (show 2 priority slots on very small screens or all 4 cleanly) */}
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
                      className={`relative w-9 h-10 sm:w-9 sm:h-9 rounded border border-[#5a4a31] bg-[#0b0a0c] flex items-center justify-center hover:border-[#d4af5f] cursor-pointer ${
                        idx === 3 ? 'hidden sm:flex' : 'flex'
                      }`}
                    >
                      {slot && slot.count > 0 && (
                        <>
                          <div
                            className="w-4 h-5 rounded-b-full rounded-t-sm border border-white/25"
                            style={{ backgroundColor: color }}
                          />
                          <span className="absolute bottom-0 right-0.5 text-[9px] font-mono-num font-bold text-[#f2ead4] drop-shadow">
                            {slot.count}
                          </span>
                        </>
                      )}
                      <span className="absolute top-0 left-0.5 text-[9px] font-mono-num text-[#9e927a]">
                        {idx + 1}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Quick Panel Buttons (40px+ tap height on mobile) */}
              <div className="flex items-center gap-1 pl-1 border-l border-[#3a2d1d]">
                <button
                  type="button"
                  onClick={() => onTogglePanel(activePanel === 'character' ? 'none' : 'character')}
                  className={`relative flex items-center justify-center gap-1 rounded border min-h-[40px] sm:min-h-0 px-2 py-1.5 text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                    activePanel === 'character'
                      ? 'border-[#d4af5f] bg-[#362819] text-[#ffe596]'
                      : 'border-[#4c3a23] bg-[#161312] text-[#ded4bc] hover:border-[#8c6838]'
                  }`}
                >
                  <User className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">C</span>
                  {hero.statPoints > 0 && (
                    <span className="text-[#facc15] font-mono-num">+{hero.statPoints}</span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onTogglePanel(activePanel === 'inventory' ? 'none' : 'inventory')}
                  className={`flex items-center justify-center gap-1 rounded border min-h-[40px] sm:min-h-0 px-2 py-1.5 text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                    activePanel === 'inventory'
                      ? 'border-[#d4af5f] bg-[#362819] text-[#ffe596]'
                      : 'border-[#4c3a23] bg-[#161312] text-[#ded4bc] hover:border-[#8c6838]'
                  }`}
                >
                  <Backpack className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">I</span>
                </button>
                <button
                  type="button"
                  onClick={() => onTogglePanel(activePanel === 'skills' ? 'none' : 'skills')}
                  className={`relative flex items-center justify-center gap-1 rounded border min-h-[40px] sm:min-h-0 px-2 py-1.5 text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                    activePanel === 'skills'
                      ? 'border-[#d4af5f] bg-[#362819] text-[#ffe596]'
                      : 'border-[#4c3a23] bg-[#161312] text-[#ded4bc] hover:border-[#8c6838]'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">S</span>
                  {hero.skillPoints > 0 && (
                    <span className="text-[#facc15] font-mono-num">+{hero.skillPoints}</span>
                  )}
                </button>
              </div>
            </div>

            {/* Stamina + 10-segment Diablo 2 XP Bar */}
            <div className="flex flex-col gap-1">
              <div className="hidden sm:flex items-center gap-2">
                <span className="text-[10px] text-[#9e927a] w-12">Thể lực</span>
                <div className="flex-1 h-2 rounded-sm bg-[#09080a] border border-[#3a2d1d] overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#b45309] to-[#facc15]"
                    style={{ width: `${stamPct}%` }}
                  />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="hidden sm:inline text-[10px] text-[#9e927a] w-12">Kinh nghiệm</span>
                <div className="flex-1 h-1.5 sm:h-2 rounded-sm bg-[#09080a] border border-[#3a2d1d] relative overflow-hidden">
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

          {/* Right-Click Skill Slot (Desktop) */}
          <button
            type="button"
            onClick={() => setSkillPickerSide(skillPickerSide === 'right' ? null : 'right')}
            title={`Kỹ năng Chuột Phải: ${rightSkill?.name ?? ''}`}
            className="hidden sm:flex relative w-12 h-12 rounded border border-[#8c6838] bg-[#141110] flex-col items-center justify-center hover:border-[#f4cf6e] cursor-pointer shrink-0"
          >
            {rightSkill && (
              <span style={{ color: rightSkill.color }}>{renderSkillIcon(rightSkill.iconKey, 'w-5 h-5')}</span>
            )}
            <span className="text-[9px] text-[#cbb894] font-mono-num mt-0.5">RMB</span>
            {rightSkill && (hero.skillCooldowns[rightSkill.id] ?? 0) > 0 && (
              <div className="absolute inset-0 bg-black/75 flex items-center justify-center font-mono-num text-xs font-bold text-[#ffe596]">
                {hero.skillCooldowns[rightSkill.id].toFixed(1)}
              </div>
            )}
          </button>
        </div>

        {/* Right Sapphire Mana Orb */}
        <div className="relative flex flex-col items-center shrink-0">
          <div className="relative w-12 h-12 sm:w-24 sm:h-24 rounded-full border-2 sm:border-4 border-[#5a4224] bg-[#070a14] overflow-hidden shadow-[inset_0_0_16px_#000,0_6px_22px_rgba(0,0,0,0.95)]">
            <div
              className="orb-liquid absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1e3a8a] via-[#2563eb] to-[#60a5fa] transition-all duration-150"
              style={{ height: `${manaPct}%` }}
            />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_25%,rgba(255,255,255,0.24),transparent_55%)]" />
            <div className="absolute inset-0 flex items-center justify-center font-mono-num text-[10px] sm:text-xs font-bold text-white drop-shadow-[0_1px_2px_#000]">
              {Math.floor(hero.mana)}
              <span className="hidden sm:inline">/{derived.maxMana}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
