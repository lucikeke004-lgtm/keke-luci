import React, { useEffect, useState } from 'react';
import { Flame, Maximize2, Minimize2, Shield, Skull, Sparkles, Sword } from 'lucide-react';
import { CHARACTER_SKINS, CharacterSkin } from '../data/characterSkins';
import { CLASS_METADATA } from '../data/skills';
import { HeroClass } from '../types/game';

interface TitleScreenProps {
  hasSavedGame: boolean;
  savedSummary?: { name: string; heroClass: HeroClass; level: number; floor: number } | null;
  isMinimized: boolean;
  onToggleMinimize: () => void;
  onStartNew: (heroClass: HeroClass, skinId: string, name: string) => void;
  onContinue: () => void;
}

const CLASSES: HeroClass[] = ['paladin', 'sorceress', 'necromancer'];

export const TitleScreen: React.FC<TitleScreenProps> = ({
  hasSavedGame,
  savedSummary,
  isMinimized,
  onToggleMinimize,
  onStartNew,
  onContinue,
}) => {
  const [selectedSkin, setSelectedSkin] = useState<CharacterSkin>(CHARACTER_SKINS[0]);
  const [filterClass, setFilterClass] = useState<HeroClass | 'all'>('all');
  const [heroName, setHeroName] = useState<string>('Wanderer');
  const [vp, setVp] = useState<{ w: number; h: number }>(() =>
    typeof window === 'undefined' ? { w: 1280, h: 720 } : { w: window.innerWidth, h: window.innerHeight }
  );

  useEffect(() => {
    const sync = () => setVp({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', sync);
    window.addEventListener('orientationchange', sync);
    return () => {
      window.removeEventListener('resize', sync);
      window.removeEventListener('orientationchange', sync);
    };
  }, []);

  const meta = CLASS_METADATA[selectedSkin.heroClass];
  const visibleSkins =
    filterClass === 'all'
      ? CHARACTER_SKINS
      : CHARACTER_SKINS.filter((s) => s.heroClass === filterClass);

  // Use side-by-side 2-column layout on PC, minimized desktop frame, AND landscape phones
  const effW = isMinimized ? Math.min(vp.w * 0.94, 920) : vp.w;
  const effH = isMinimized ? Math.min(vp.h * 0.74, 680) : vp.h;
  const isSideBySide = effW >= 540 && (effW >= 900 || effW > effH);
  const isShortScreen = effH < 520;

  const handleStart = () => {
    onStartNew(selectedSkin.heroClass, selectedSkin.id, heroName.trim() || 'Wanderer');
  };

  return (
    <div className="relative h-full w-full flex flex-col overflow-hidden bg-[#070609] text-[#e6dac0]">
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 18%, rgba(135, 28, 22, 0.24) 0%, rgba(18, 12, 16, 0.88) 56%, #070609 100%)',
        }}
      />

      {/* Top Header: Compact and fixed height */}
      <header
        className={`relative z-10 shrink-0 border-b border-[#3a2d1d] bg-[#0e0c10]/90 ${
          isShortScreen ? 'px-3 py-1.5' : 'px-3 sm:px-5 py-2 sm:py-2.5'
        }`}
      >
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-2">
          <div className="min-w-0">
            {!isShortScreen && (
              <div className="text-[9px] sm:text-[10px] tracking-[0.18em] text-[#b8924a] uppercase truncate">
                Diablo II Isometric 2.5D ARPG
              </div>
            )}
            <h1
              className={`font-diablo font-extrabold tracking-wider text-transparent bg-clip-text bg-gradient-to-b from-[#ffe699] via-[#d9a453] to-[#8c5a20] truncate ${
                isShortScreen ? 'text-base sm:text-xl' : 'text-lg sm:text-2xl'
              }`}
            >
              Huyết Ấn Sanctuary
            </h1>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {hasSavedGame && savedSummary && isSideBySide && (
              <button
                type="button"
                onClick={onContinue}
                className={`rounded border border-[#b8924a] bg-gradient-to-b from-[#7a231d] to-[#4a120f] font-bold text-[#ffe8b5] hover:brightness-110 transition cursor-pointer whitespace-nowrap ${
                  isShortScreen ? 'px-2.5 py-1 text-[10px]' : 'px-3.5 py-1.5 text-xs'
                }`}
              >
                Tiếp Tục: {savedSummary.name} · Lv.{savedSummary.level}
              </button>
            )}

            <button
              type="button"
              onClick={onToggleMinimize}
              title={isMinimized ? 'Phóng to toàn màn hình' : 'Thu nhỏ màn hình'}
              className={`inline-flex items-center gap-1 rounded border border-[#6e522d] bg-[#171315] font-semibold text-[#f3dba0] hover:border-[#d4af5f] cursor-pointer whitespace-nowrap ${
                isShortScreen ? 'px-2 py-1 text-[10px]' : 'px-2.5 py-1.5 text-xs'
              }`}
            >
              {isMinimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
              <span>{isMinimized ? 'Toàn màn' : 'Thu nhỏ'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Fit-to-Viewport Body: Zero Vertical Scrolling on PC & Mobile */}
      <div
        className={`relative z-10 flex-1 min-h-0 flex items-center justify-center overflow-hidden ${
          isShortScreen ? 'p-1.5' : 'p-2 sm:p-4'
        }`}
      >
        <div
          className={`w-full max-w-6xl h-full max-h-[640px] rounded-lg border border-[#4c3a23]/80 bg-[#100e12]/92 shadow-[0_24px_80px_rgba(0,0,0,0.92)] overflow-hidden flex flex-col ${
            isShortScreen ? 'p-2 gap-1.5' : 'p-2.5 sm:p-4 gap-2.5 sm:gap-4'
          }`}
        >
          {isSideBySide ? (
            /* PC & Landscape Mobile: 2-Column Side-by-Side Fitting 100% Inside Height */
            <div className="flex-1 min-h-0 grid grid-cols-12 gap-2.5 sm:gap-4">
              {/* Left 7 Cols: Filter Strip + 4x2 Character Grid (All 7 fit without scroll) */}
              <div className="col-span-7 flex flex-col min-h-0">
                <div className="flex items-center justify-between gap-2 mb-1.5 shrink-0">
                  <div className="text-[11px] sm:text-xs font-semibold text-[#d8c89e] truncate">
                    Chọn Nhân Vật ({visibleSkins.length})
                  </div>
                  <div className="flex items-center gap-0.5 sm:gap-1 rounded border border-[#3a2d1d] bg-[#0b090c] p-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setFilterClass('all')}
                      className={`px-1.5 sm:px-2 py-0.5 rounded text-[10px] sm:text-[11px] font-medium cursor-pointer whitespace-nowrap ${
                        filterClass === 'all' ? 'bg-[#362819] text-[#ffe596]' : 'text-[#9e927a] hover:text-[#e6dac0]'
                      }`}
                    >
                      Tất Cả
                    </button>
                    {CLASSES.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setFilterClass(c)}
                        className={`px-1.5 sm:px-2 py-0.5 rounded text-[10px] sm:text-[11px] font-medium cursor-pointer whitespace-nowrap ${
                          filterClass === c ? 'bg-[#362819] text-[#ffe596]' : 'text-[#9e927a] hover:text-[#e6dac0]'
                        }`}
                      >
                        {CLASS_METADATA[c].title}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex-1 min-h-0 grid grid-cols-4 grid-rows-2 gap-1.5 sm:gap-2.5">
                  {visibleSkins.map((skin) => {
                    const active = selectedSkin.id === skin.id;
                    const Icon =
                      skin.heroClass === 'paladin'
                        ? Shield
                        : skin.heroClass === 'sorceress'
                          ? Flame
                          : Skull;
                    return (
                      <button
                        key={skin.id}
                        type="button"
                        onClick={() => setSelectedSkin(skin)}
                        className={`group relative h-full w-full min-h-0 overflow-hidden rounded-md border text-left transition cursor-pointer bg-gradient-to-b from-[#1e1815] to-[#0a090c] flex items-center justify-center p-1 ${
                          active
                            ? 'border-[#f4cf6e] shadow-[0_0_16px_rgba(244,207,110,0.25)]'
                            : 'border-[#352b20] hover:border-[#7c5d32]'
                        }`}
                      >
                        <img
                          src={skin.portraitUrl}
                          alt={skin.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-contain transition duration-200 group-hover:scale-105"
                        />
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#09080b] via-[#09080b]/85 to-transparent" />
                        <div className="absolute bottom-1 left-1.5 right-1.5 flex items-center justify-between gap-1">
                          <span className="font-diablo text-[9px] sm:text-[11px] font-bold text-[#ffe596] truncate">
                            {skin.name}
                          </span>
                          <Icon
                            className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0"
                            style={{ color: CLASS_METADATA[skin.heroClass].accentColor }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right 5 Cols: Selected Hero Spotlight + Stats + Name & Start */}
              <div
                className={`col-span-5 rounded-md border border-[#4c3a23] bg-[#141115] flex flex-col justify-between min-h-0 overflow-hidden ${
                  isShortScreen ? 'p-2.5 gap-1.5' : 'p-3.5 gap-2.5'
                }`}
              >
                <div className="flex items-start gap-2.5 sm:gap-3 min-h-0">
                  <div
                    className={`rounded border border-[#8c6838] overflow-hidden shrink-0 bg-[#0a090c] p-1 flex items-center justify-center ${
                      isShortScreen ? 'w-16 h-20' : 'w-24 h-28 lg:w-28 lg:h-36'
                    }`}
                  >
                    <img
                      src={selectedSkin.portraitUrl}
                      alt={selectedSkin.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[10px] text-[#b8924a] font-medium truncate">{selectedSkin.title}</div>
                    <h2
                      className={`font-diablo font-bold text-[#f4da9c] leading-tight truncate ${
                        isShortScreen ? 'text-sm' : 'text-lg'
                      }`}
                    >
                      {selectedSkin.name}
                    </h2>
                    <p
                      className={`mt-1 text-[#b8ae99] leading-snug ${
                        isShortScreen ? 'text-[10px] line-clamp-2' : 'text-xs line-clamp-3'
                      }`}
                    >
                      {selectedSkin.description}
                    </p>
                  </div>
                </div>

                <div
                  className={`rounded border border-[#2f2518] bg-[#0e0c10] shrink-0 ${
                    isShortScreen ? 'p-1.5' : 'p-2.5'
                  }`}
                >
                  {!isShortScreen && (
                    <p className="text-[11px] text-[#a79c84] leading-snug mb-2 line-clamp-2">
                      {meta.description}
                    </p>
                  )}
                  <div className="grid grid-cols-4 gap-1.5 text-center font-mono-num text-[10px] sm:text-xs">
                    <div>
                      <div className="text-[9px] text-[#847964]">STR</div>
                      <div className="text-[#e6dac0] font-semibold">{meta.baseAttrs.str}</div>
                    </div>
                    <div>
                      <div className="text-[9px] text-[#847964]">DEX</div>
                      <div className="text-[#e6dac0] font-semibold">{meta.baseAttrs.dex}</div>
                    </div>
                    <div>
                      <div className="text-[9px] text-[#847964]">VIT</div>
                      <div className="text-[#e6dac0] font-semibold">{meta.baseAttrs.vit}</div>
                    </div>
                    <div>
                      <div className="text-[9px] text-[#847964]">ENE</div>
                      <div className="text-[#e6dac0] font-semibold">{meta.baseAttrs.ene}</div>
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5 sm:space-y-2 pt-1.5 border-t border-[#3a2d1d] shrink-0">
                  <div className="flex items-center gap-2">
                    <label
                      htmlFor="hero-name"
                      className="text-[11px] font-medium text-[#b8ae99] whitespace-nowrap shrink-0"
                    >
                      Tên:
                    </label>
                    <input
                      id="hero-name"
                      type="text"
                      maxLength={18}
                      value={heroName}
                      onChange={(e) => setHeroName(e.target.value)}
                      placeholder="Nhập tên nhân vật..."
                      className={`w-full rounded border border-[#4c3a23] bg-[#0a090c] px-2.5 text-[#f3dba0] focus:outline-none focus:border-[#d4af5f] ${
                        isShortScreen ? 'py-1 text-xs' : 'py-1.5 text-sm'
                      }`}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handleStart}
                    className={`w-full rounded border border-[#d4af5f] bg-gradient-to-b from-[#8f2d22] to-[#521410] font-diablo font-bold tracking-wider text-[#ffe8b5] hover:brightness-115 transition cursor-pointer ${
                      isShortScreen ? 'py-2 text-xs' : 'py-2.5 text-sm'
                    }`}
                  >
                    Bước Vào Sanctuary
                  </button>

                  {!isShortScreen && (
                    <div className="flex items-center justify-between text-[10px] text-[#8c816a]">
                      <span className="flex items-center gap-1">
                        <Sword className="w-3 h-3 text-[#d4af5f]" /> Click-to-Move 2.5D
                      </span>
                      <span className="flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-[#60a5fa]" /> Đổi mẫu được bất kỳ lúc nào [C]
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            /* Mobile Portrait: Compact Single-Screen Layout with Zero Scroll */
            <div className="flex-1 min-h-0 flex flex-col gap-2">
              {/* Compact Selected Hero + Name Bar */}
              <div className="shrink-0 rounded-md border border-[#4c3a23] bg-[#141115] p-2.5 flex flex-col gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-16 h-20 rounded border border-[#8c6838] bg-[#09080c] p-0.5 shrink-0 flex items-center justify-center overflow-hidden">
                    <img
                      src={selectedSkin.portraitUrl}
                      alt={selectedSkin.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[10px] text-[#b8924a] font-medium truncate">{selectedSkin.title}</div>
                    <h2 className="font-diablo text-sm font-bold text-[#f4da9c] leading-tight truncate">
                      {selectedSkin.name}
                    </h2>
                    <p className="mt-0.5 text-[10px] text-[#b8ae99] leading-snug line-clamp-2">
                      {selectedSkin.description}
                    </p>
                    <div className="mt-1.5 grid grid-cols-4 gap-1 rounded border border-[#2f2518] bg-[#0b090c] px-1.5 py-0.5 text-center font-mono-num text-[9px]">
                      <div>
                        <span className="text-[#847964]">STR </span>
                        <span className="text-[#e6dac0] font-semibold">{meta.baseAttrs.str}</span>
                      </div>
                      <div>
                        <span className="text-[#847964]">DEX </span>
                        <span className="text-[#e6dac0] font-semibold">{meta.baseAttrs.dex}</span>
                      </div>
                      <div>
                        <span className="text-[#847964]">VIT </span>
                        <span className="text-[#e6dac0] font-semibold">{meta.baseAttrs.vit}</span>
                      </div>
                      <div>
                        <span className="text-[#847964]">ENE </span>
                        <span className="text-[#e6dac0] font-semibold">{meta.baseAttrs.ene}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <label htmlFor="hero-name-portrait" className="text-[11px] font-medium text-[#b8ae99] shrink-0">
                    Tên:
                  </label>
                  <input
                    id="hero-name-portrait"
                    type="text"
                    maxLength={18}
                    value={heroName}
                    onChange={(e) => setHeroName(e.target.value)}
                    placeholder="Nhập tên nhân vật..."
                    className="flex-1 min-w-0 rounded border border-[#4c3a23] bg-[#0a090c] px-2 py-1 text-xs text-[#f3dba0] focus:outline-none focus:border-[#d4af5f]"
                  />
                </div>
              </div>

              {/* Filter Strip */}
              <div className="shrink-0 flex items-center justify-between gap-1">
                <span className="text-[11px] font-semibold text-[#d8c89e]">Chọn Nhân Vật</span>
                <div className="flex items-center gap-0.5 rounded border border-[#3a2d1d] bg-[#0b090c] p-0.5">
                  <button
                    type="button"
                    onClick={() => setFilterClass('all')}
                    className={`px-1.5 py-0.5 rounded text-[10px] font-medium cursor-pointer whitespace-nowrap ${
                      filterClass === 'all' ? 'bg-[#362819] text-[#ffe596]' : 'text-[#9e927a]'
                    }`}
                  >
                    Tất Cả
                  </button>
                  {CLASSES.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setFilterClass(c)}
                      className={`px-1.5 py-0.5 rounded text-[10px] font-medium cursor-pointer whitespace-nowrap ${
                        filterClass === c ? 'bg-[#362819] text-[#ffe596]' : 'text-[#9e927a]'
                      }`}
                    >
                      {CLASS_METADATA[c].title}
                    </button>
                  ))}
                </div>
              </div>

              {/* 4x2 Fit-to-Height Grid: All 7 Characters Fit Without Scroll */}
              <div className="flex-1 min-h-0 grid grid-cols-4 grid-rows-2 gap-1.5">
                {visibleSkins.map((skin) => {
                  const active = selectedSkin.id === skin.id;
                  return (
                    <button
                      key={skin.id}
                      type="button"
                      onClick={() => setSelectedSkin(skin)}
                      className={`relative h-full w-full min-h-0 overflow-hidden rounded border bg-gradient-to-b from-[#1e1815] to-[#0a090c] flex items-center justify-center p-0.5 cursor-pointer ${
                        active
                          ? 'border-[#f4cf6e] shadow-[0_0_12px_rgba(244,207,110,0.25)]'
                          : 'border-[#352b20]'
                      }`}
                    >
                      <img
                        src={skin.portraitUrl}
                        alt={skin.name}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-contain"
                      />
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-6 bg-gradient-to-t from-[#09080b] via-[#09080b]/85 to-transparent" />
                      <span className="absolute bottom-0.5 left-1 right-1 font-diablo text-[8px] font-bold text-[#ffe596] truncate text-center">
                        {skin.name}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Bottom Action Buttons */}
              <div className="shrink-0 flex items-center gap-2 pt-0.5">
                {hasSavedGame && savedSummary && (
                  <button
                    type="button"
                    onClick={onContinue}
                    className="min-h-[42px] px-3 rounded border border-[#8c6838] bg-[#2a1a17] text-[11px] font-bold text-[#f4da9c] cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Tiếp Tục (Lv.{savedSummary.level})
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleStart}
                  className="flex-1 min-h-[42px] px-4 rounded border border-[#d4af5f] bg-gradient-to-b from-[#8f2d22] to-[#521410] font-diablo text-sm font-bold tracking-wider text-[#ffe8b5] hover:brightness-115 transition cursor-pointer whitespace-nowrap"
                >
                  Bước Vào Sanctuary
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
