import React, { useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { getSkillById } from '../data/skills';
import { HeroState } from '../types/game';
import { renderSkillIcon } from './HudOverlay';

interface MobileControlsProps {
  hero: HeroState;
  onJoystickMove: (dx: number, dy: number) => void;
  onCastPrimary: () => void;
  onCastSecondary: () => void;
  onCycleSecondarySkill: () => void;
}

export const MobileControls: React.FC<MobileControlsProps> = ({
  hero,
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
    const maxR = rect.width * 0.38;

    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR && dist > 0) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }

    setKnob({ x: dx, y: dy, active: true });

    // Normalize screen vector and convert to isometric world vector
    const nx = dx / maxR;
    const ny = dy / maxR;
    if (Math.hypot(nx, ny) < 0.14) {
      onJoystickMove(0, 0);
    } else {
      // Screen X = wx - wy, Screen Y = (wx + wy) * 0.5
      // Inverse: wx = nx + ny, wy = ny - nx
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
    <div className="pointer-events-none absolute inset-x-0 bottom-[64px] sm:bottom-24 z-20 flex items-end justify-between px-3 sm:px-6">
      {/* Left Thumb: Virtual Analog Joystick */}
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
        className="pointer-events-auto relative w-24 h-24 sm:w-28 sm:h-28 rounded-full border-2 border-[#7c5d32]/75 bg-[#0e0c10]/55 backdrop-blur-xs flex items-center justify-center touch-none shadow-[0_6px_24px_rgba(0,0,0,0.75)]"
      >
        <div className="absolute inset-2.5 sm:inset-3 rounded-full border border-[#4c3a23]/55 pointer-events-none" />
        <div
          className="w-10 h-10 sm:w-12 sm:h-12 rounded-full border-2 border-[#d4af5f] bg-gradient-to-b from-[#3d2d1d] to-[#1a130d] shadow-lg pointer-events-none transition-transform duration-75"
          style={{
            transform: `translate(${knob.x}px, ${knob.y}px)`,
          }}
        />
      </div>

      {/* Right Thumb: Attack & Skill Cluster */}
      <div className="pointer-events-auto flex items-end gap-2 sm:gap-2.5 touch-none">
        {/* Cycle Right Skill */}
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            onCycleSecondarySkill();
          }}
          title="Đổi kỹ năng phụ"
          className="w-10 h-10 sm:w-11 sm:h-11 rounded-full border border-[#6e522d] bg-[#141115]/90 flex items-center justify-center text-[#f3dba0] active:scale-95 shadow-lg cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" />
        </button>

        {/* Secondary / Right Skill Button */}
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            onCastSecondary();
          }}
          className="relative w-12 h-12 sm:w-14 sm:h-14 rounded-full border-2 border-[#3b82f6] bg-gradient-to-b from-[#172554]/90 to-[#090d1a]/95 flex flex-col items-center justify-center active:scale-95 shadow-[0_4px_18px_rgba(0,0,0,0.85)] cursor-pointer"
        >
          {rightSkill && (
            <span style={{ color: rightSkill.color }}>{renderSkillIcon(rightSkill.iconKey, 'w-5 h-5 sm:w-6 sm:h-6')}</span>
          )}
          <span className="text-[8px] sm:text-[9px] text-[#dbeafe] font-semibold mt-0.5 max-w-[40px] sm:max-w-[44px] truncate">
            {rightSkill?.name.split(' (')[0] ?? 'Skill'}
          </span>
          {rightCd > 0 && (
            <div className="absolute inset-0 rounded-full bg-black/75 flex items-center justify-center font-mono-num text-xs font-bold text-[#ffe596]">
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
          className="w-14 h-14 sm:w-16 sm:h-16 rounded-full border-2 border-[#d4af5f] bg-gradient-to-b from-[#691c18]/95 to-[#2b0b09]/95 flex flex-col items-center justify-center active:scale-95 shadow-[0_6px_22px_rgba(0,0,0,0.9)] cursor-pointer"
        >
          {leftSkill && (
            <span style={{ color: leftSkill.color }}>{renderSkillIcon(leftSkill.iconKey, 'w-6 h-6 sm:w-7 sm:h-7')}</span>
          )}
          <span className="text-[9px] sm:text-[10px] font-bold text-[#ffe8b5] mt-0.5">Đánh</span>
        </button>
      </div>
    </div>
  );
};
