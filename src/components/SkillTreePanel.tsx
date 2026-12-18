import React from 'react';
import { Plus, X } from 'lucide-react';
import { ELEMENT_MAP } from '../data/elements';
import { getClassSkills } from '../data/skills';
import { DerivedStats, HeroState } from '../types/game';
import { renderSkillIcon } from './HudOverlay';

interface SkillTreePanelProps {
  hero: HeroState;
  derived: DerivedStats;
  onUpgradeSkill: (skillId: string) => void;
  onBindLeft: (skillId: string) => void;
  onBindRight: (skillId: string) => void;
  onClose: () => void;
}

export const SkillTreePanel: React.FC<SkillTreePanelProps> = ({
  hero,
  derived,
  onUpgradeSkill,
  onBindLeft,
  onBindRight,
  onClose,
}) => {
  const skills = getClassSkills(hero.heroClass);

  return (
    <div className="absolute inset-x-2 sm:inset-x-auto sm:left-4 top-14 z-30 sm:w-[440px] max-h-[calc(100%-122px)] overflow-y-auto rounded-md border border-[#7c5d32] bg-[#100e12]/96 p-4 shadow-[0_18px_50px_rgba(0,0,0,0.96)]">
      <div className="flex items-center justify-between border-b border-[#3a2d1d] pb-2.5 mb-3">
        <div>
          <h2 className="font-diablo text-base font-bold text-[#f4da9c]">Bảng Kỹ Năng</h2>
          <div className="text-xs text-[#9e927a]">
            Điểm kỹ năng còn: <span className="font-mono-num font-bold text-[#facc15]">{hero.skillPoints}</span>
            {derived.allSkills > 0 && (
              <span className="ml-2 text-[#60a5fa]">(+{derived.allSkills} từ trang bị)</span>
            )}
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

      <div className="space-y-2.5">
        {skills.map((s) => {
          const baseRank = hero.skillRanks[s.id] ?? 0;
          const totalRank = baseRank + (baseRank > 0 ? derived.allSkills : 0);
          const canUpgrade =
            hero.skillPoints > 0 && hero.level >= s.reqLevel && baseRank < s.maxRank;
          const isLeft = hero.leftSkillId === s.id;
          const isRight = hero.rightSkillId === s.id;

          return (
            <div
              key={s.id}
              className="rounded border border-[#3a2d1d] bg-[#151215] p-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <div
                    className="w-10 h-10 rounded border border-[#5a4a31] bg-[#0b0a0c] flex items-center justify-center shrink-0"
                    style={{ color: s.color }}
                  >
                    {renderSkillIcon(s.iconKey, 'w-5 h-5')}
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[#f3dba0]">{s.name}</div>
                    <div className="text-[11px] text-[#9e927a]">
                      <span style={{ color: ELEMENT_MAP[s.element]?.color ?? '#e6dac0' }}>
                        {ELEMENT_MAP[s.element]?.name}
                      </span>{' '}
                      · Mana: {s.manaCost} · Hồi: {s.cooldown}s · Yêu cầu Cấp {s.reqLevel}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono-num text-xs font-bold text-[#fde68a]">
                    {totalRank}/{s.maxRank}
                  </span>
                  {canUpgrade && (
                    <button
                      type="button"
                      onClick={() => onUpgradeSkill(s.id)}
                      className="rounded border border-[#b8924a] bg-[#4a1c1c] p-1 text-[#ffe8b5] hover:brightness-125 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <p className="mt-2 text-xs text-[#b8ae99] leading-relaxed">{s.description}</p>

              {totalRank > 0 && (
                <div className="mt-2.5 flex items-center gap-2">
                  {s.canLeftClick && (
                    <button
                      type="button"
                      onClick={() => onBindLeft(s.id)}
                      className={`px-2.5 py-1 rounded border text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                        isLeft
                          ? 'border-[#d4af5f] bg-[#362819] text-[#ffe596]'
                          : 'border-[#3a2d1d] bg-[#0e0c10] text-[#b8ae99] hover:border-[#8c6838]'
                      }`}
                    >
                      {isLeft ? 'Đang gắn Chuột Trái' : 'Gắn Chuột Trái'}
                    </button>
                  )}
                  {s.canRightClick && (
                    <button
                      type="button"
                      onClick={() => onBindRight(s.id)}
                      className={`px-2.5 py-1 rounded border text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                        isRight
                          ? 'border-[#60a5fa] bg-[#142038] text-[#dbeafe]'
                          : 'border-[#3a2d1d] bg-[#0e0c10] text-[#b8ae99] hover:border-[#8c6838]'
                      }`}
                    >
                      {isRight ? 'Đang gắn Chuột Phải' : 'Gắn Chuột Phải'}
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
