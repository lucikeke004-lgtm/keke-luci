import React, { useState } from 'react';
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

  const meta = CLASS_METADATA[selectedSkin.heroClass];
  const visibleSkins =
    filterClass === 'all'
      ? CHARACTER_SKINS
      : CHARACTER_SKINS.filter((s) => s.heroClass === filterClass);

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

      {/* Top Bar: Always visible on Mobile & Desktop */}
      <header className="relative z-10 shrink-0 border-b border-[#3a2d1d] bg-[#0e0c10]/90 px-3 sm:px-6 py-2.5 sm:py-3.5">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[10px] sm:text-xs tracking-[0.18em] text-[#b8924a] uppercase truncate">
              Diablo II Isometric 2.5D ARPG
            </div>
            <h1 className="font-diablo text-xl sm:text-3xl font-extrabold tracking-wider text-transparent bg-clip-text bg-gradient-to-b from-[#ffe699] via-[#d9a453] to-[#8c5a20] truncate">
              Huyết Ấn Sanctuary
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {hasSavedGame && savedSummary && (
              <button
                type="button"
                onClick={onContinue}
                className="hidden lg:inline-flex items-center px-4 py-2 rounded border border-[#b8924a] bg-gradient-to-b from-[#7a231d] to-[#4a120f] text-xs font-bold text-[#ffe8b5] hover:brightness-110 transition cursor-pointer whitespace-nowrap"
              >
                Tiếp Tục: {savedSummary.name} · Cấp {savedSummary.level} (Tầng {savedSummary.floor})
              </button>
            )}

            <button
              type="button"
              onClick={onToggleMinimize}
              title={isMinimized ? 'Phóng to toàn màn hình' : 'Thu nhỏ màn hình'}
              className="inline-flex items-center gap-1.5 rounded border border-[#6e522d] bg-[#171315] min-h-[38px] px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-semibold text-[#f3dba0] hover:border-[#d4af5f] cursor-pointer whitespace-nowrap"
            >
              {isMinimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
              <span>{isMinimized ? 'Toàn màn' : 'Thu nhỏ'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Scrollable Middle Area (clean top-to-bottom scroll, no clipping trap) */}
      <div className="relative z-10 flex-1 min-h-0 overflow-y-auto px-3 sm:px-6 py-3 sm:py-5">
        <div className="mx-auto w-full max-w-6xl rounded-lg border border-[#4c3a23]/80 bg-[#100e12]/90 p-3 sm:p-5 lg:p-6 shadow-[0_24px_80px_rgba(0,0,0,0.92)]">
          {/* Mobile Compact Selected Spotlight (Visible immediately at top on phones) */}
          <div className="lg:hidden mb-4 rounded-md border border-[#4c3a23] bg-[#141115] p-3">
            <div className="flex items-center gap-3">
              <div className="w-24 h-28 rounded border border-[#8c6838] bg-[#09080c] p-1 shrink-0 flex items-center justify-center overflow-hidden">
                <img
                  src={selectedSkin.portraitUrl}
                  alt={selectedSkin.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[10px] text-[#b8924a] font-medium truncate">{selectedSkin.title}</div>
                <h2 className="font-diablo text-base font-bold text-[#f4da9c] leading-tight truncate">
                  {selectedSkin.name}
                </h2>
                <p className="mt-1 text-[11px] text-[#b8ae99] leading-snug line-clamp-2">
                  {selectedSkin.description}
                </p>
                <div className="mt-2 grid grid-cols-4 gap-1 rounded border border-[#2f2518] bg-[#0b090c] px-2 py-1 text-center font-mono-num text-[10px]">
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

            <div className="mt-2.5 flex items-center gap-2">
              <label htmlFor="hero-name-mobile" className="text-[11px] font-medium text-[#b8ae99] shrink-0">
                Tên:
              </label>
              <input
                id="hero-name-mobile"
                type="text"
                maxLength={18}
                value={heroName}
                onChange={(e) => setHeroName(e.target.value)}
                placeholder="Nhập tên nhân vật..."
                className="flex-1 min-w-0 rounded border border-[#4c3a23] bg-[#0a090c] px-2.5 py-1.5 text-xs text-[#f3dba0] focus:outline-none focus:border-[#d4af5f]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-stretch">
            {/* Left 7 cols: Class Filter + Full-Art Character Cards */}
            <div className="lg:col-span-7 flex flex-col">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="text-xs font-semibold text-[#d8c89e]">
                  Chọn Nhân Vật ({visibleSkins.length} Mẫu 2.5D)
                </div>
                <div className="flex items-center gap-1 overflow-x-auto max-w-full rounded border border-[#3a2d1d] bg-[#0b090c] p-1">
                  <button
                    type="button"
                    onClick={() => setFilterClass('all')}
                    className={`px-2 sm:px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer whitespace-nowrap ${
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
                      className={`px-2 sm:px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer whitespace-nowrap ${
                        filterClass === c ? 'bg-[#362819] text-[#ffe596]' : 'text-[#9e927a] hover:text-[#e6dac0]'
                      }`}
                    >
                      {CLASS_METADATA[c].title}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-3 gap-2 sm:gap-3">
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
                      className={`group relative overflow-hidden rounded-md border text-left transition cursor-pointer flex flex-col bg-[#141115] ${
                        active
                          ? 'border-[#f4cf6e] shadow-[0_0_20px_rgba(244,207,110,0.24)]'
                          : 'border-[#352b20] hover:border-[#7c5d32]'
                      }`}
                    >
                      <div className="relative aspect-[4/5] w-full overflow-hidden bg-gradient-to-b from-[#1e1815] to-[#0a090c] flex items-center justify-center p-1">
                        <img
                          src={skin.portraitUrl}
                          alt={skin.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-contain transition duration-300 group-hover:scale-105"
                        />
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#09080b] via-[#09080b]/80 to-transparent" />
                        <div className="absolute bottom-1.5 left-2 right-2">
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-diablo text-[10px] sm:text-xs font-bold text-[#ffe596] truncate">
                              {skin.name}
                            </span>
                            <Icon
                              className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0"
                              style={{ color: CLASS_METADATA[skin.heroClass].accentColor }}
                            />
                          </div>
                          <div className="hidden sm:block text-[10px] text-[#b8ae99] truncate">{skin.title}</div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right 5 cols (Desktop): Selected Hero Spotlight + Name & Start */}
            <div className="hidden lg:flex lg:col-span-5 rounded-md border border-[#4c3a23] bg-[#141115] p-4 flex-col justify-between">
              <div>
                <div className="flex items-start gap-4 mb-4">
                  <div className="w-32 h-40 rounded border border-[#8c6838] overflow-hidden shrink-0 bg-[#0a090c] p-1 flex items-center justify-center">
                    <img
                      src={selectedSkin.portraitUrl}
                      alt={selectedSkin.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] text-[#b8924a] font-medium">{selectedSkin.title}</div>
                    <h2 className="font-diablo text-xl font-bold text-[#f4da9c] leading-tight mt-0.5">
                      {selectedSkin.name}
                    </h2>
                    <p className="mt-1.5 text-xs text-[#b8ae99] leading-relaxed">
                      {selectedSkin.description}
                    </p>
                  </div>
                </div>

                <div className="rounded border border-[#2f2518] bg-[#0e0c10] p-3 mb-4">
                  <div className="text-[11px] font-semibold text-[#d8c89e] mb-1">
                    Phong Cách Chiến Đấu ({meta.title})
                  </div>
                  <p className="text-xs text-[#a79c84] leading-relaxed mb-3">{meta.description}</p>
                  <div className="grid grid-cols-4 gap-2 text-center font-mono-num text-xs pt-2 border-t border-white/[0.06]">
                    <div>
                      <div className="text-[10px] text-[#847964]">STR</div>
                      <div className="text-[#e6dac0] font-semibold">{meta.baseAttrs.str}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#847964]">DEX</div>
                      <div className="text-[#e6dac0] font-semibold">{meta.baseAttrs.dex}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#847964]">VIT</div>
                      <div className="text-[#e6dac0] font-semibold">{meta.baseAttrs.vit}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#847964]">ENE</div>
                      <div className="text-[#e6dac0] font-semibold">{meta.baseAttrs.ene}</div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-3 pt-2 border-t border-[#3a2d1d]">
                <div>
                  <label htmlFor="hero-name" className="block text-xs font-medium text-[#b8ae99] mb-1">
                    Tên Anh Hùng
                  </label>
                  <input
                    id="hero-name"
                    type="text"
                    maxLength={18}
                    value={heroName}
                    onChange={(e) => setHeroName(e.target.value)}
                    placeholder="Nhập tên nhân vật..."
                    className="w-full rounded border border-[#4c3a23] bg-[#0a090c] px-3 py-2 text-sm text-[#f3dba0] focus:outline-none focus:border-[#d4af5f]"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleStart}
                  className="w-full py-3 rounded border border-[#d4af5f] bg-gradient-to-b from-[#8f2d22] to-[#521410] font-diablo text-sm font-bold tracking-wider text-[#ffe8b5] hover:brightness-115 transition cursor-pointer"
                >
                  Bước Vào Sanctuary
                </button>

                <div className="flex items-center justify-between text-[11px] text-[#8c816a]">
                  <span className="flex items-center gap-1">
                    <Sword className="w-3 h-3 text-[#d4af5f]" /> Click-to-Move 2.5D
                  </span>
                  <span className="flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-[#60a5fa]" /> Đổi mẫu được bất kỳ lúc nào [C]
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Sticky Bottom CTA Bar: "Bước Vào Sanctuary" always immediately visible & tappable */}
      <div className="lg:hidden relative z-20 shrink-0 border-t border-[#4c3a23] bg-[#0e0c10]/96 px-3 py-2.5 flex items-center gap-2">
        {hasSavedGame && savedSummary && (
          <button
            type="button"
            onClick={onContinue}
            className="min-h-[46px] px-3 rounded border border-[#8c6838] bg-[#2a1a17] text-[11px] font-bold text-[#f4da9c] hover:brightness-110 transition cursor-pointer whitespace-nowrap shrink-0"
          >
            Tiếp Tục (Lv.{savedSummary.level})
          </button>
        )}
        <button
          type="button"
          onClick={handleStart}
          className="flex-1 min-h-[46px] px-4 rounded border border-[#d4af5f] bg-gradient-to-b from-[#8f2d22] to-[#521410] font-diablo text-sm font-bold tracking-wider text-[#ffe8b5] hover:brightness-115 transition cursor-pointer whitespace-nowrap"
        >
          Bước Vào Sanctuary
        </button>
      </div>
    </div>
  );
};
