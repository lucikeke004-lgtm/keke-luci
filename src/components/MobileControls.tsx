import React, { useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { getSkillById } from '../data/skills';
import { HeroState } from '../types/game';
import { renderSkillIcon } from './HudOverlay';

interface MobileControlsProps {
  hero: HeroState;
  isLandscapeMobile: boolean;
  isRotatedLandscape?: boolean;
  onJoystickMove: (dx: number, dy: number) => void;
  onCastPrimary: () => void;
  onCastSecondary: () => void;
  onCycleSecondarySkill: () => void;
}

export const MobileControls: React.FC<MobileControlsProps> = ({
  hero,
  isLandscapeMobile,
  isRotatedLandscape = false,
  onJoystickMove,
  onCastPrimary,
  onCastSecondary,
  onCycleSecondarySkill,
}) => {
  const stickRef = useRef<HTMLDivElement | null>(null);
  const [knob, setKnob] = useState<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  const leftSkill = getSkillById(hero.leftSkillId);
  const rightSkill = getSkillById(hero.rightSkillId);
  const rightCd = rightSkill ? hero.skillCooldowns[rightSkill.id] ?? 0 : 0;

  const updateStick = (clientX: number, clientY: number) => {
    const el = stickRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = (isRotatedLandscape ? rect.height : rect.width) * 0.38;

    const screenDx = clientX - cx;
    const screenDy = clientY - cy;
    let dx = isRotatedLandscape ? screenDy : screenDx;
    let dy = isRotatedLandscape ? -screenDx : screenDy;

    const dist = Math.hypot(dx, dy);
    if (dist > maxR && dist > 0) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }

    setKnob({ x: dx, y: dy, active: true });

    const nx = dx / maxR;
    const ny = dy / maxR;
    if (Math.hypot(nx, ny) < 0.14) {
      onJoystickMove(0, 0);
    } else {
      const wx = nx + ny;
      const wy = ny - nx;
      const len = Math.hypot(wx, wy) || 1;
      onJoystickMove(wx / len, wy / len);
    }
  };

  const resetStick = () => {
    setKnob({ x: 0, y: 0, active: false });
    onJoystickMove(0, 0);
  };

  return (
    <div
      className={`pointer-events-none absolute inset-x-0 z-20 flex items-end justify-between ${
        isLandscapeMobile ? 'bottom-2 px-2.5' : 'bottom-[54px] px-2.5'
      }`}
    >
      {/* Left Thumb: Compact Virtual Analog Joystick */}
      <div
        ref={stickRef}
        onPointerDown={(e) => {
          e.stopPropagation();
          (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
          updateStick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (!knob.active) return;
          e.stopPropagation();
          updateStick(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          e.stopPropagation();
          resetStick();
        }}
        onPointerCancel={resetStick}
        className="pointer-events-auto relative w-20 h-20 rounded-full border-2 border-[#7c5d32]/65 bg-[#0e0c10]/45 backdrop-blur-xs flex items-center justify-center touch-none shadow-[0_4px_18px_rgba(0,0,0,0.7)]"
      >
        <div className="absolute inset-2 rounded-full border border-[#4c3a23]/45 pointer-events-none" />
        <div
          className="w-9 h-9 rounded-full border-2 border-[#d4af5f] bg-gradient-to-b from-[#3d2d1d] to-[#1a130d] shadow-md pointer-events-none transition-transform duration-75"
          style={{
            transform: `translate(${knob.x}px, ${knob.y}px)`,
          }}
        />
      </div>

      {/* Right Thumb: Compact Attack & Skill Cluster */}
      <div className="pointer-events-auto flex items-end gap-1.5 touch-none">
        {/* Cycle Right Skill */}
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            onCycleSecondarySkill();
          }}
          title="Đổi kỹ năng phụ"
          className="w-8 h-8 rounded-full border border-[#6e522d] bg-[#141115]/85 flex items-center justify-center text-[#f3dba0] active:scale-95 shadow cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
        </button>

        {/* Secondary / Right Skill Button */}
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            onCastSecondary();
          }}
          className="relative w-11 h-11 rounded-full border-2 border-[#3b82f6] bg-gradient-to-b from-[#172554]/85 to-[#090d1a]/90 flex flex-col items-center justify-center active:scale-95 shadow-[0_4px_14px_rgba(0,0,0,0.85)] cursor-pointer"
        >
          {rightSkill && (
            <span style={{ color: rightSkill.color }}>{renderSkillIcon(rightSkill.iconKey, 'w-4 h-4')}</span>
          )}
          <span className="text-[7px] text-[#dbeafe] font-semibold mt-0.5 max-w-[34px] truncate leading-none">
            {rightSkill?.name.split(' (')[0] ?? 'Kỹ năng'}
          </span>
          {rightCd > 0 && (
            <div className="absolute inset-0 rounded-full bg-black/75 flex items-center justify-center font-mono-num text-[10px] font-bold text-[#ffe596]">
              {rightCd.toFixed(1)}
            </div>
          )}
        </button>

        {/* Primary Attack Button */}
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            onCastPrimary();
          }}
          className="w-12 h-12 rounded-full border-2 border-[#d4af5f] bg-gradient-to-b from-[#691c18]/90 to-[#2b0b09]/95 flex flex-col items-center justify-center active:scale-95 shadow-[0_4px_16px_rgba(0,0,0,0.9)] cursor-pointer"
        >
          {leftSkill && (
            <span style={{ color: leftSkill.color }}>{renderSkillIcon(leftSkill.iconKey, 'w-5 h-5')}</span>
          )}
          <span className="text-[8px] font-bold text-[#ffe8b5] mt-0.5 leading-none">Đánh</span>
        </button>
      </div>
    </div>
  );
};
