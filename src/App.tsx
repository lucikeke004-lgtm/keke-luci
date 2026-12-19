import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { HelpCircle, RotateCcw, Skull, X } from 'lucide-react';
import { CharacterPanel } from './components/CharacterPanel';
import { HudOverlay } from './components/HudOverlay';
import { InventoryPanel } from './components/InventoryPanel';
import { MobileControls } from './components/MobileControls';
import { PartnerPanel } from './components/PartnerPanel';
import { SkillTreePanel } from './components/SkillTreePanel';
import { SmugglerModal } from './components/SmugglerModal';
import { TitleScreen } from './components/TitleScreen';
import { VendorModal } from './components/VendorModal';
import { getClassSkills } from './data/skills';
import { audioFX } from './engine/audio';
import { startDiablo2CanvasLoop } from './engine/d2Loop';
import { findPathAStar } from './engine/dungeon';
import { LootHitbox, screenToWorld } from './engine/renderer';
import { computeDerivedStats } from './engine/stats';
import { castSkillAt, castTownPortal, enterDungeonFloor } from './logic/combatLogic';
import { D2_CLICK_MARKER_SECONDS } from './logic/d2Clock';
import {
  buildVendorStock,
  createInitialHero,
  createTownSimWorld,
  loadSavedHero,
  loadSavedSummary,
  saveHeroToStorage,
} from './logic/heroFactory';
import {
  allocateAttrAction,
  buyPotionAction,
  buyVendorItemAction,
  dropItemAction,
  equipItemAction,
  gambleGearAction,
  healFreeAction,
  moveToStashAction,
  sellItemAction,
  sellItemsAction,
  socketItemAction,
  sortInventoryAction,
  takeFromStashAction,
  unequipSlotAction,
  upgradeSkillAction,
  useBeltSlotAction,
  useConsumableAction,
  usePotionByTypeAction,
} from './logic/inventoryActions';
import {
  buyPartnerAction,
  equipPartnerItemAction,
  revivePartnerAction,
  unequipPartnerSlotAction,
} from './logic/partnerLogic';
import { LogicCallbacks, SimWorld } from './logic/types';
import {
  ActivePanel,
  EquipSlot,
  GameItem,
  GameScreen,
  HeroAttributes,
  HeroClass,
  HeroState,
  MonsterEntity,
  PotionType,
} from './types/game';

export default function App() {
  const [screen, setScreen] = useState<GameScreen>('title');
  const [activePanel, setActivePanel] = useState<ActivePanel>('none');
  const [selectedPartnerId, setSelectedPartnerId] = useState<string | null>(null);
  const [vendorInitialTab, setVendorInitialTab] = useState<'merchant' | 'stash' | 'waypoint'>('merchant');
  const [showAutomap, setShowAutomap] = useState<boolean>(false);
  const [muted, setMuted] = useState<boolean>(false);
  const [touchControlsEnabled, setTouchControlsEnabled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia?.('(pointer: coarse)').matches || window.innerWidth < 820;
  });
  const [autoAttackEnabled, setAutoAttackEnabled] = useState<boolean>(true);
  const [isMinimized, setIsMinimized] = useState<boolean>(false);
  const [viewportSize, setViewportSize] = useState<{ w: number; h: number }>(() =>
    typeof window === 'undefined'
      ? { w: 1024, h: 768 }
      : { w: window.innerWidth, h: window.innerHeight }
  );
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [vendorStock, setVendorStock] = useState<GameItem[]>(() => buildVendorStock(1));

  // React mirror of hero state for HUD & Panels
  const [heroUI, setHeroUI] = useState<HeroState>(() =>
    createInitialHero('paladin', 'pal_dread_knight', 'Kỵ Sĩ Hắc Ám')
  );
  const [floorUI, setFloorUI] = useState<{ name: string; floorNumber: number }>({
    name: 'Trại Rogue',
    floorNumber: 0,
  });
  const [hoveredMonsterUI, setHoveredMonsterUI] = useState<MonsterEntity | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const heroRef = useRef<HeroState>(heroUI);
  const worldRef = useRef<SimWorld | null>(null);
  const lootHitboxesRef = useRef<LootHitbox[]>([]);
  const bannerTimerRef = useRef<number>(0);
  const joystickVecRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const activePanelRef = useRef<ActivePanel>(activePanel);
  const autoAttackRef = useRef<boolean>(autoAttackEnabled);
  const showAutomapRef = useRef<boolean>(showAutomap);

  activePanelRef.current = activePanel;
  autoAttackRef.current = autoAttackEnabled;
  showAutomapRef.current = showAutomap;

  useEffect(() => {
    const syncViewport = () => {
      setViewportSize({ w: window.innerWidth, h: window.innerHeight });
    };
    window.addEventListener('resize', syncViewport);
    window.addEventListener('orientationchange', syncViewport);
    return () => {
      window.removeEventListener('resize', syncViewport);
      window.removeEventListener('orientationchange', syncViewport);
    };
  }, []);

  const savedSummary = useMemo(() => loadSavedSummary(), [screen]);

  const showNotice = useCallback((msg: string) => {
    setStatusBanner(msg);
    bannerTimerRef.current = 2.4;
  }, []);

  const syncUIToHero = useCallback(() => {
    const h = heroRef.current;
    setHeroUI({
      ...h,
      baseAttrs: { ...h.baseAttrs },
      skillRanks: { ...h.skillRanks },
      equipment: { ...h.equipment },
      inventory: [...h.inventory],
      stash: [...h.stash],
      belt: [...h.belt] as HeroState['belt'],
      skillCooldowns: { ...h.skillCooldowns },
      partners: h.partners?.map((pt) => ({
        ...pt,
        equipment: { ...pt.equipment },
        inventory: [...pt.inventory],
      })),
    });
  }, []);

  const saveHero = useCallback(() => {
    saveHeroToStorage(heroRef.current);
  }, []);

  const logicCallbacks = useMemo<LogicCallbacks>(
    () => ({
      showNotice,
      syncUI: syncUIToHero,
      saveHero,
      onLevelUp: (lvl) => setVendorStock(buildVendorStock(lvl)),
      onFloorEntered: (name, floorNumber) => setFloorUI({ name, floorNumber }),
      onOpenVendor: (tab) => {
        setVendorInitialTab(tab);
        setActivePanel('vendor');
      },
      onOpenSmuggler: () => setActivePanel('smuggler'),
      onVictory: () => setScreen('victory'),
      onHeroDeath: () => setScreen('dead'),
    }),
    [saveHero, showNotice, syncUIToHero]
  );

  const enterFloor = useCallback(
    (targetFloorNum: number, spawnAtStairsUp = true) => {
      if (!worldRef.current) return;
      enterDungeonFloor(worldRef.current, heroRef.current, targetFloorNum, spawnAtStairsUp, logicCallbacks);
    },
    [logicCallbacks]
  );

  const isCoarsePointer =
    typeof window !== 'undefined' &&
    (Boolean(window.matchMedia?.('(pointer: coarse)').matches) || (navigator.maxTouchPoints ?? 0) > 0);
  const isPhoneViewport = isCoarsePointer && Math.min(viewportSize.w, viewportSize.h) < 640;
  const isCssRotatedLandscape =
    screen !== 'title' && isPhoneViewport && !isMinimized && viewportSize.h > viewportSize.w;

  const lockLandscapeOrientation = useCallback(() => {
    try {
      const orientation = window.screen?.orientation as
        | (ScreenOrientation & { lock?: (mode: string) => Promise<void> })
        | undefined;
      if (orientation?.lock) {
        const lockRes = orientation.lock('landscape');
        if (lockRes && typeof lockRes.catch === 'function') {
          lockRes.catch(() => {});
        }
      }
    } catch {
      // Fallback CSS landscape stage handles browsers where orientation.lock is unsupported
    }
  }, []);

  const unlockScreenOrientation = useCallback(() => {
    try {
      const orientation = window.screen?.orientation as
        | (ScreenOrientation & { unlock?: () => void })
        | undefined;
      orientation?.unlock?.();
    } catch {
      // Ignore unlock errors
    }
  }, []);

  const tryEnterBrowserFullscreen = useCallback(
    (preferLandscape = false) => {
      try {
        const el = document.documentElement;
        if (!document.fullscreenElement && el.requestFullscreen) {
          const res = el.requestFullscreen();
          if (res && typeof res.then === 'function') {
            res
              .then(() => {
                if (preferLandscape) lockLandscapeOrientation();
              })
              .catch(() => {
                if (preferLandscape) lockLandscapeOrientation();
              });
            return;
          }
        }
      } catch {
        // Fallback to CSS full-viewport shell when native fullscreen is blocked
      }
      if (preferLandscape) lockLandscapeOrientation();
    },
    [lockLandscapeOrientation]
  );

  const handleToggleMinimize = useCallback(() => {
    setIsMinimized((prev) => {
      const next = !prev;
      if (next) {
        unlockScreenOrientation();
        try {
          if (document.fullscreenElement && document.exitFullscreen) {
            const res = document.exitFullscreen();
            if (res && typeof res.catch === 'function') res.catch(() => {});
          }
        } catch {
          // Ignore exitFullscreen errors
        }
      } else {
        tryEnterBrowserFullscreen(isPhoneViewport && screen !== 'title');
      }
      return next;
    });
  }, [isPhoneViewport, screen, tryEnterBrowserFullscreen, unlockScreenOrientation]);

  useEffect(() => {
    if (screen === 'title') {
      unlockScreenOrientation();
    } else if (isPhoneViewport && !isMinimized) {
      lockLandscapeOrientation();
    }
  }, [isMinimized, isPhoneViewport, lockLandscapeOrientation, screen, unlockScreenOrientation]);

  const bootGameWithHero = useCallback(
    (hero: HeroState) => {
      if (!isMinimized) {
        tryEnterBrowserFullscreen(isPhoneViewport);
      }
      heroRef.current = hero;
      const world = createTownSimWorld(hero);
      worldRef.current = world;
      setVendorStock(buildVendorStock(hero.level));
      setFloorUI({ name: world.floor.name, floorNumber: 0 });
      setActivePanel('none');
      setScreen('playing');
      syncUIToHero();
      showNotice('Chào mừng tới Trại Rogue! Đi tới Cổng Hầm Ngục phía Đông Bắc để chiến đấu.');
    },
    [isMinimized, isPhoneViewport, showNotice, syncUIToHero, tryEnterBrowserFullscreen]
  );

  const handleStartNew = useCallback(
    (heroClass: HeroClass, skinId: string, name: string) => {
      bootGameWithHero(createInitialHero(heroClass, skinId, name));
    },
    [bootGameWithHero]
  );

  const handleContinueSaved = useCallback(() => {
    const saved = loadSavedHero();
    if (!saved) {
      showNotice('Không thể tải bản lưu cũ.');
      return;
    }
    bootGameWithHero(saved);
  }, [bootGameWithHero, showNotice]);

  const handleUseBeltSlot = useCallback(
    (idx: number) => {
      useBeltSlotAction(worldRef.current, heroRef.current, idx, logicCallbacks);
    },
    [logicCallbacks]
  );

  const handleUsePotionType = useCallback(
    (potionType: 'hp' | 'mana') => {
      usePotionByTypeAction(worldRef.current, heroRef.current, potionType, logicCallbacks);
    },
    [logicCallbacks]
  );

  const handleCastTownPortal = useCallback(() => {
    if (!worldRef.current) return;
    castTownPortal(worldRef.current, heroRef.current, logicCallbacks);
  }, [logicCallbacks]);

  // Synchronized Diablo II 25Hz Logic + Interpolated Canvas Animation Loop
  useEffect(() => {
    if (screen !== 'playing') return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    return startDiablo2CanvasLoop({
      canvas,
      getWorld: () => worldRef.current,
      getHero: () => heroRef.current,
      getActivePanel: () => activePanelRef.current,
      getAutoAttackEnabled: () => autoAttackRef.current,
      getShowAutomap: () => showAutomapRef.current,
      getJoystickVec: () => joystickVecRef.current,
      callbacks: logicCallbacks,
      onFrameDelta: (dt) => {
        if (bannerTimerRef.current > 0) {
          bannerTimerRef.current -= dt;
          if (bannerTimerRef.current <= 0) setStatusBanner(null);
        }
      },
      onLootHitboxes: (boxes) => {
        lootHitboxesRef.current = boxes;
      },
      onUiSync: (hm) => {
        syncUIToHero();
        setHoveredMonsterUI(hm);
      },
    });
  }, [logicCallbacks, screen, syncUIToHero]);

  // Keyboard Listeners (Diablo 2 Hotkeys)
  useEffect(() => {
    if (screen !== 'playing') return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Tab') {
        e.preventDefault();
        setShowAutomap((v) => !v);
        return;
      }
      if (e.key === 'Alt' && worldRef.current) worldRef.current.altDown = true;
      if (e.key === 'Shift' && worldRef.current) worldRef.current.shiftDown = true;
      if (e.key === 'Escape') {
        setActivePanel('none');
        return;
      }
      if (e.key === 'Control') {
        heroRef.current.isRunning = !heroRef.current.isRunning;
        syncUIToHero();
        return;
      }

      const lower = e.key.toLowerCase();
      if (lower === 'c') setActivePanel((p) => (p === 'character' ? 'none' : 'character'));
      else if (lower === 'i') setActivePanel((p) => (p === 'inventory' ? 'none' : 'inventory'));
      else if (lower === 's') setActivePanel((p) => (p === 'skills' ? 'none' : 'skills'));
      else if (lower === 'p') setActivePanel((p) => (p === 'partner' ? 'none' : 'partner'));
      else if (lower === 'h') setActivePanel((p) => (p === 'help' ? 'none' : 'help'));
      else if (lower === 'a') {
        setAutoAttackEnabled((v) => {
          const next = !v;
          showNotice(next ? 'Đã bật Tự Đánh Khi Quái Vào Tầm' : 'Đã tắt Tự Đánh');
          return next;
        });
      } else if (lower === 't') handleCastTownPortal();
      else if (e.key === '1') handleUseBeltSlot(0);
      else if (e.key === '2') handleUseBeltSlot(1);
      else if (e.key === '3') handleUseBeltSlot(2);
      else if (e.key === '4') handleUseBeltSlot(3);
      else if (['q', 'w', 'e', 'r'].includes(lower)) {
        const idx = ['q', 'w', 'e', 'r'].indexOf(lower);
        const skills = getClassSkills(heroRef.current.heroClass).filter((s) => s.canRightClick);
        const chosen = skills[idx];
        if (chosen && (heroRef.current.skillRanks[chosen.id] ?? 0) > 0) {
          heroRef.current.rightSkillId = chosen.id;
          syncUIToHero();
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Alt' && worldRef.current) worldRef.current.altDown = false;
      if (e.key === 'Shift' && worldRef.current) worldRef.current.shiftDown = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [handleCastTownPortal, handleUseBeltSlot, screen, showNotice, syncUIToHero]);

  // Canvas Pointer Handlers (container-relative & supports rotated mobile landscape stage)
  const getCanvasLocalPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = e.currentTarget;
    const rect = canvas.getBoundingClientRect();
    if (isCssRotatedLandscape) {
      return {
        localX: e.clientY - rect.top,
        localY: rect.right - e.clientX,
        viewW: Math.max(1, canvas.clientWidth || rect.height),
        viewH: Math.max(1, canvas.clientHeight || rect.width),
      };
    }
    return {
      localX: e.clientX - rect.left,
      localY: e.clientY - rect.top,
      viewW: Math.max(1, rect.width || window.innerWidth),
      viewH: Math.max(1, rect.height || window.innerHeight),
    };
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const world = worldRef.current;
    if (!world) return;
    const { localX, localY, viewW, viewH } = getCanvasLocalPoint(e);

    world.mouseScreenX = localX;
    world.mouseScreenY = localY;
    const { wx, wy } = screenToWorld(
      localX,
      localY,
      heroRef.current.x,
      heroRef.current.y,
      viewW,
      viewH
    );

    let foundMon: string | null = null;
    for (const m of world.monsters) {
      if (m.dead) continue;
      const r = m.rank === 'boss' ? 1.25 : 0.78;
      if (Math.hypot(m.x - wx, m.y - wy) <= r) {
        foundMon = m.id;
        break;
      }
    }
    world.hoveredMonsterId = foundMon;

    let foundProp: string | null = null;
    if (!foundMon) {
      for (const p of world.floor.props) {
        if (p.destroyed) continue;
        if (p.kind === 'torch' || p.kind === 'campfire') continue;
        if (Math.hypot(p.x - wx, p.y - wy) <= 0.85) {
          foundProp = p.id;
          break;
        }
      }
    }
    world.hoveredPropId = foundProp;
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const world = worldRef.current;
    if (!world) return;
    const hero = heroRef.current;

    if (isPhoneViewport && !isMinimized) {
      lockLandscapeOrientation();
    }

    handleCanvasPointerMove(e);

    const { localX, localY, viewW, viewH } = getCanvasLocalPoint(e);

    const { wx, wy } = screenToWorld(
      localX,
      localY,
      hero.x,
      hero.y,
      viewW,
      viewH
    );

    if (e.button === 2) {
      e.preventDefault();
      const targetMon = world.hoveredMonsterId
        ? world.monsters.find((m) => m.id === world.hoveredMonsterId)
        : null;
      castSkillAt(world, hero, hero.rightSkillId, wx, wy, targetMon, logicCallbacks);
      return;
    }

    if (e.button !== 0) return;
    world.mouseLeftDown = true;

    for (const box of lootHitboxesRef.current) {
      if (
        localX >= box.x &&
        localX <= box.x + box.w &&
        localY >= box.y &&
        localY <= box.y + box.h
      ) {
        const targetLoot = world.loot.find((l) => l.id === box.lootId);
        if (targetLoot) {
          world.pendingLootId = targetLoot.id;
          world.pendingPropId = null;
          world.targetMonsterId = null;
          world.pendingStairs = null;
          hero.path = findPathAStar(world.floor, hero.x, hero.y, targetLoot.x, targetLoot.y);
          return;
        }
      }
    }

    if (e.shiftKey || world.shiftDown) {
      world.targetMonsterId = null;
      hero.path = [];
      castSkillAt(world, hero, hero.leftSkillId, wx, wy, null, logicCallbacks);
      return;
    }

    if (world.hoveredMonsterId) {
      world.targetMonsterId = world.hoveredMonsterId;
      world.pendingLootId = null;
      world.pendingPropId = null;
      world.pendingStairs = null;
      return;
    }

    if (world.hoveredPropId) {
      const prop = world.floor.props.find((p) => p.id === world.hoveredPropId);
      if (prop) {
        world.pendingPropId = prop.id;
        world.targetMonsterId = null;
        world.pendingLootId = null;
        world.pendingStairs = null;
        hero.path = findPathAStar(world.floor, hero.x, hero.y, prop.x, prop.y);
        return;
      }
    }

    if (Math.hypot(wx - world.floor.stairsDownX, wy - world.floor.stairsDownY) <= 1.25) {
      if (world.floor.floorNumber > 0) {
        const aliveBoss = world.monsters.find((m) => !m.dead && m.rank === 'boss');
        if (aliveBoss) {
          world.targetMonsterId = aliveBoss.id;
          world.pendingStairs = null;
          world.pendingLootId = null;
          world.pendingPropId = null;
          showNotice(`Chưa thể xuống tầng! Hãy hạ gục ${aliveBoss.name} đang trấn giữ cổng!`);
          return;
        }
      }
      world.pendingStairs = 'down';
      world.targetMonsterId = null;
      world.pendingLootId = null;
      world.pendingPropId = null;
      hero.path = findPathAStar(world.floor, hero.x, hero.y, world.floor.stairsDownX, world.floor.stairsDownY);
      return;
    }
    if (world.floor.floorNumber > 0 && Math.hypot(wx - world.floor.spawnX, wy - (world.floor.spawnY - 0.7)) <= 1.35) {
      world.pendingStairs = 'up';
      world.targetMonsterId = null;
      world.pendingLootId = null;
      world.pendingPropId = null;
      hero.path = findPathAStar(world.floor, hero.x, hero.y, world.floor.spawnX, world.floor.spawnY);
      return;
    }

    if (
      world.townPortal &&
      world.townPortal.active &&
      world.townPortal.floorNumber === world.floor.floorNumber &&
      Math.hypot(wx - world.townPortal.x, wy - world.townPortal.y) <= 1.15
    ) {
      enterFloor(0, true);
      return;
    }

    world.targetMonsterId = null;
    world.pendingLootId = null;
    world.pendingPropId = null;
    world.pendingStairs = null;
    hero.path = findPathAStar(world.floor, hero.x, hero.y, wx, wy);
    world.clickMarker = { x: wx, y: wy, timer: D2_CLICK_MARKER_SECONDS };
  };

  const handleCanvasPointerUp = () => {
    if (worldRef.current) worldRef.current.mouseLeftDown = false;
  };

  const handleMobileCastSkill = useCallback(
    (useRightSkill: boolean) => {
      const world = worldRef.current;
      if (!world) return;
      const hero = heroRef.current;
      const skillId = useRightSkill ? hero.rightSkillId : hero.leftSkillId;

      let nearest: MonsterEntity | null = null;
      let bestD = 8.0;
      for (const m of world.monsters) {
        if (m.dead) continue;
        const d = Math.hypot(m.x - hero.x, m.y - hero.y);
        if (d < bestD) {
          bestD = d;
          nearest = m;
        }
      }

      if (nearest) {
        castSkillAt(world, hero, skillId, nearest.x, nearest.y, nearest, logicCallbacks);
      } else {
        const dirAngles = [
          Math.PI * 0.25,
          Math.PI * 0.5,
          Math.PI * 0.75,
          Math.PI,
          -Math.PI * 0.75,
          -Math.PI * 0.5,
          -Math.PI * 0.25,
          0,
        ];
        const ang = dirAngles[hero.dir] ?? 0;
        castSkillAt(world, hero, skillId, hero.x + Math.cos(ang) * 4.2, hero.y + Math.sin(ang) * 4.2, null, logicCallbacks);
      }
    },
    [logicCallbacks]
  );

  const handleCycleSecondarySkill = useCallback(() => {
    const hero = heroRef.current;
    const unlocked = getClassSkills(hero.heroClass).filter(
      (s) => s.canRightClick && (hero.skillRanks[s.id] ?? 0) > 0
    );
    if (unlocked.length <= 1) return;
    const idx = unlocked.findIndex((s) => s.id === hero.rightSkillId);
    const next = unlocked[(idx + 1) % unlocked.length];
    hero.rightSkillId = next.id;
    showNotice(`Kỹ năng phụ: ${next.name}`);
    syncUIToHero();
  }, [showNotice, syncUIToHero]);

  const derivedUI = useMemo(() => computeDerivedStats(heroUI), [heroUI]);

  const stageW = isCssRotatedLandscape ? viewportSize.h : viewportSize.w;
  const stageH = isCssRotatedLandscape ? viewportSize.w : viewportSize.h;
  const effectiveW = isMinimized ? Math.min(stageW * 0.94, 920) : stageW;
  const effectiveH = isMinimized ? Math.min(stageH * 0.74, 680) : stageH;
  const isCompactHud = effectiveW < 960 || effectiveH < 560 || touchControlsEnabled || isMinimized;
  const isLandscapeMobile = isCompactHud && effectiveW >= 540 && effectiveH < 560;

  const shellOuterClass = isMinimized
    ? 'fixed inset-0 flex items-center justify-center bg-[#040306] p-2 sm:p-5 overflow-hidden'
    : 'fixed inset-0 overflow-hidden bg-[#070609]';

  const shellFrameClass = isMinimized
    ? 'relative w-[94vw] max-w-[920px] h-[74dvh] max-h-[680px] rounded-lg border-2 border-[#7c5d32] bg-[#070609] shadow-[0_24px_80px_rgba(0,0,0,0.95)] overflow-hidden transition-all duration-200'
    : isCssRotatedLandscape
      ? 'absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rotate-90 origin-center overflow-hidden bg-[#070609]'
      : 'relative w-full h-full overflow-hidden bg-[#070609] transition-all duration-200';

  const shellFrameStyle: React.CSSProperties | undefined = isCssRotatedLandscape
    ? { width: viewportSize.h, height: viewportSize.w }
    : undefined;

  if (screen === 'title') {
    return (
      <div className={shellOuterClass}>
        <div className={shellFrameClass}>
          <TitleScreen
            hasSavedGame={Boolean(savedSummary)}
            savedSummary={savedSummary}
            isMinimized={isMinimized}
            onToggleMinimize={handleToggleMinimize}
            onStartNew={handleStartNew}
            onContinue={handleContinueSaved}
          />
        </div>
      </div>
    );
  }

  return (
    <div className={shellOuterClass}>
      <div className={shellFrameClass} style={shellFrameStyle}>
        <canvas
          ref={canvasRef}
          onPointerMove={handleCanvasPointerMove}
          onPointerDown={handleCanvasPointerDown}
          onPointerUp={handleCanvasPointerUp}
          onPointerCancel={handleCanvasPointerUp}
          onContextMenu={(e) => e.preventDefault()}
          className="block h-full w-full cursor-crosshair touch-none"
        />

        {touchControlsEnabled && activePanel === 'none' && (
          <MobileControls
            hero={heroUI}
            isLandscapeMobile={isLandscapeMobile}
            isRotatedLandscape={isCssRotatedLandscape}
            onJoystickMove={(dx, dy) => {
              joystickVecRef.current = { x: dx, y: dy };
            }}
            onCastPrimary={() => handleMobileCastSkill(false)}
            onCastSecondary={() => handleMobileCastSkill(true)}
            onCycleSecondarySkill={handleCycleSecondarySkill}
          />
        )}

        <HudOverlay
          hero={heroUI}
          derived={derivedUI}
          floorName={floorUI.name}
          floorNumber={floorUI.floorNumber}
          hoveredMonster={hoveredMonsterUI}
          activePanel={activePanel}
          showAutomap={showAutomap}
          muted={muted}
          touchControlsEnabled={touchControlsEnabled}
          autoAttackEnabled={autoAttackEnabled}
          isMinimized={isMinimized}
          isCompactHud={isCompactHud}
          statusBanner={statusBanner}
          onTogglePanel={setActivePanel}
          onUseBeltSlot={handleUseBeltSlot}
          onUsePotionType={handleUsePotionType}
          onSelectLeftSkill={(id) => {
            heroRef.current.leftSkillId = id;
            syncUIToHero();
          }}
          onSelectRightSkill={(id) => {
            heroRef.current.rightSkillId = id;
            syncUIToHero();
          }}
          onToggleRun={() => {
            heroRef.current.isRunning = !heroRef.current.isRunning;
            syncUIToHero();
          }}
          onToggleAutomap={() => setShowAutomap((v) => !v)}
          onToggleMute={() => {
            audioFX.muted = !muted;
            setMuted(!muted);
          }}
          onToggleTouchControls={() => setTouchControlsEnabled((v) => !v)}
          onToggleAutoAttack={() => {
            setAutoAttackEnabled((v) => {
              const next = !v;
              showNotice(next ? 'Đã bật Tự Đánh Khi Quái Vào Tầm' : 'Đã tắt Tự Đánh');
              return next;
            });
          }}
          onToggleMinimize={handleToggleMinimize}
          onCastTownPortal={handleCastTownPortal}
          onOpenPartnerById={(partnerId) => {
            if (activePanel === 'partner' && selectedPartnerId === partnerId) {
              setActivePanel('none');
            } else {
              setSelectedPartnerId(partnerId);
              setActivePanel('partner');
            }
          }}
        />

      {activePanel === 'character' && (
        <CharacterPanel
          hero={heroUI}
          derived={derivedUI}
          onAllocateAttr={(attr: keyof HeroAttributes) =>
            allocateAttrAction(heroRef.current, attr, logicCallbacks)
          }
          onClose={() => setActivePanel('none')}
        />
      )}

      {activePanel === 'inventory' && (
        <InventoryPanel
          hero={heroUI}
          derived={derivedUI}
          inTown={floorUI.floorNumber === 0}
          minionsSummary={{
            skeletons: worldRef.current?.minions.filter((m) => m.kind === 'skeleton').length ?? 0,
            golems: worldRef.current?.minions.filter((m) => m.kind === 'golem').length ?? 0,
          }}
          onEquipItem={(uid) => equipItemAction(heroRef.current, uid, logicCallbacks)}
          onUnequipSlot={(slot: EquipSlot) => unequipSlotAction(heroRef.current, slot, logicCallbacks)}
          onEquipPartnerItem={(partnerId, itemUid) =>
            equipPartnerItemAction(heroRef.current, partnerId, itemUid, logicCallbacks)
          }
          onUnequipPartnerSlot={(partnerId, slot) =>
            unequipPartnerSlotAction(heroRef.current, partnerId, slot, logicCallbacks)
          }
          onRevivePartner={(partnerId, free) =>
            revivePartnerAction(heroRef.current, partnerId, free, logicCallbacks)
          }
          onUseConsumable={(uid) => useConsumableAction(heroRef.current, uid, logicCallbacks)}
          onUseBeltSlot={handleUseBeltSlot}
          onSocketItem={(sockUid, targetUid, isEq, slot) =>
            socketItemAction(heroRef.current, sockUid, targetUid, isEq, slot, logicCallbacks)
          }
          onDropItem={(uid) => dropItemAction(worldRef.current, heroRef.current, uid, logicCallbacks)}
          onSellItems={(uids) => sellItemsAction(heroRef.current, uids, logicCallbacks)}
          onSortInventory={() => sortInventoryAction(heroRef.current, logicCallbacks)}
          onSelectRightSkill={(id) => {
            heroRef.current.rightSkillId = id;
            showNotice('Đã chọn kỹ năng phụ!');
            syncUIToHero();
          }}
          onClose={() => setActivePanel('none')}
        />
      )}

      {activePanel === 'skills' && (
        <SkillTreePanel
          hero={heroUI}
          derived={derivedUI}
          onUpgradeSkill={(skillId) => upgradeSkillAction(heroRef.current, skillId, logicCallbacks)}
          onBindLeft={(id) => {
            heroRef.current.leftSkillId = id;
            syncUIToHero();
          }}
          onBindRight={(id) => {
            heroRef.current.rightSkillId = id;
            syncUIToHero();
          }}
          onClose={() => setActivePanel('none')}
        />
      )}

      {activePanel === 'vendor' && (
        <VendorModal
          hero={heroUI}
          vendorStock={vendorStock}
          initialTab={vendorInitialTab}
          currentFloor={floorUI.floorNumber}
          onBuyItem={(item) => {
            if (buyVendorItemAction(heroRef.current, item, logicCallbacks)) {
              setVendorStock((prev) => prev.filter((x) => x.uid !== item.uid));
            }
          }}
          onBuyPotion={(type: PotionType, cost: number) =>
            buyPotionAction(heroRef.current, type, cost, logicCallbacks)
          }
          onGambleGear={() => gambleGearAction(heroRef.current, derivedUI.magicFind, logicCallbacks)}
          onSellItem={(uid) => sellItemAction(heroRef.current, uid, logicCallbacks)}
          onHealFree={() => healFreeAction(heroRef.current, logicCallbacks)}
          onMoveToStash={(uid) => moveToStashAction(heroRef.current, uid, logicCallbacks)}
          onTakeFromStash={(uid) => takeFromStashAction(heroRef.current, uid, logicCallbacks)}
          onWarpFloor={(fNum) => enterFloor(fNum, true)}
          onClose={() => setActivePanel('none')}
        />
      )}

      {activePanel === 'smuggler' && (
        <SmugglerModal
          hero={heroUI}
          onBuyPartner={(heroClass) =>
            buyPartnerAction(worldRef.current, heroRef.current, heroClass, logicCallbacks)
          }
          onOpenPartnerPanel={() => setActivePanel('partner')}
          onClose={() => setActivePanel('none')}
        />
      )}

      {activePanel === 'partner' && (
        <PartnerPanel
          hero={heroUI}
          inTown={floorUI.floorNumber === 0}
          selectedPartnerId={selectedPartnerId}
          onSelectPartnerId={setSelectedPartnerId}
          onEquipPartnerItem={(partnerId, itemUid) =>
            equipPartnerItemAction(heroRef.current, partnerId, itemUid, logicCallbacks)
          }
          onUnequipPartnerSlot={(partnerId, slot) =>
            unequipPartnerSlotAction(heroRef.current, partnerId, slot, logicCallbacks)
          }
          onDropItem={(uid) => dropItemAction(worldRef.current, heroRef.current, uid, logicCallbacks)}
          onSortInventory={() => sortInventoryAction(heroRef.current, logicCallbacks)}
          onRevivePartner={(partnerId, free) =>
            revivePartnerAction(heroRef.current, partnerId, free, logicCallbacks)
          }
          onClose={() => setActivePanel('none')}
        />
      )}

      {activePanel === 'help' && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-lg max-h-[90%] overflow-y-auto rounded-md border border-[#7c5d32] bg-[#100e12] p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#3a2d1d] pb-2.5 mb-3">
              <div className="flex items-center gap-2 font-diablo text-base font-bold text-[#f4da9c]">
                <HelpCircle className="w-4 h-4" /> Hướng Dẫn Điều Khiển
              </div>
              <button
                type="button"
                onClick={() => setActivePanel('none')}
                className="rounded border border-[#4c3a23] p-1 text-[#cbb894] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ul className="space-y-2 text-xs text-[#cbb894] leading-relaxed">
              <li><strong className="text-[#f4cf6e]">Chuột Trái (Nhấn / Giữ):</strong> Di chuyển, tấn công quái vật, mở rương, nói chuyện với Akara/Charsi, nhặt đồ rơi trên đất.</li>
              <li><strong className="text-[#f4cf6e]">Shift + Chuột Trái:</strong> Đứng yên tại chỗ tung đòn / bắn phép về hướng con trỏ.</li>
              <li><strong className="text-[#f4cf6e]">Chuột Phải:</strong> Thi triển kỹ năng đặc biệt (Búa Thần, Cầu Lửa, Dịch Chuyển, Triệu Hồi Xương, Kích Nổ Xác...).</li>
              <li><strong className="text-[#f4cf6e]">Phím 1 – 4:</strong> Uống bình Máu / Mana / Tái tạo / Thể lực ở thắt lưng.</li>
              <li><strong className="text-[#f4cf6e]">Tab / Alt / T / Ctrl / A:</strong> Bản đồ (Tab) · Hiện đồ rơi (Alt) · Về Trại (T) · Chạy/Đi bộ (Ctrl) · Tự Đánh (A).</li>
              <li><strong className="text-[#f4cf6e]">Phím C / I / S / P:</strong> Chỉ số · Túi đồ &amp; Khảm Ngọc/Cổ Ngữ · Kỹ Năng · Đồng Hành (thuê tại Trùm Buôn Lậu - 1000 vàng).</li>
            </ul>
          </div>
        </div>
      )}

      {screen === 'dead' && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-md rounded-md border border-[#7c2222] bg-[#140a0b] p-6 text-center shadow-[0_0_60px_rgba(185,28,28,0.45)]">
            <Skull className="w-12 h-12 text-[#dc2626] mx-auto mb-3" />
            <h2 className="font-diablo text-2xl font-bold text-[#fca5a5] mb-2">Bạn Đã Gục Ngã</h2>
            <p className="text-xs text-[#cbb894] mb-5">
              Linh hồn của {heroUI.name} đã ngã xuống tại {floorUI.name}. Bạn có thể hồi sinh tại Trại Rogue và tiếp tục hành trình.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  const hero = heroRef.current;
                  const d = computeDerivedStats(hero);
                  hero.hp = d.maxHp;
                  hero.mana = d.maxMana;
                  hero.stamina = d.maxStamina;
                  setScreen('playing');
                  enterFloor(0, true);
                }}
                className="flex items-center gap-1.5 rounded border border-[#b8924a] bg-[#5c1c1c] px-5 py-2.5 text-xs font-bold text-[#ffe8b5] hover:brightness-115 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Hồi Sinh Tại Trại Rogue
              </button>
              <button
                type="button"
                onClick={() => setScreen('title')}
                className="rounded border border-[#4c3a23] bg-[#1a1618] px-4 py-2.5 text-xs font-semibold text-[#cbb894] cursor-pointer"
              >
                Về Menu Chính
              </button>
            </div>
          </div>
        </div>
      )}

      {screen === 'victory' && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-md rounded-md border border-[#d4af5f] bg-[#14110e] p-6 text-center shadow-[0_0_60px_rgba(212,175,95,0.35)]">
            <h2 className="font-diablo text-2xl font-bold text-[#ffe699] mb-2">
              Chúa Tể Kinh Hoàng Đã Bị Tiêu Diệt!
            </h2>
            <p className="text-xs text-[#cbb894] leading-relaxed mb-5">
              {heroUI.name} đã thanh tẩy Thánh Địa Hỗn Mang ở Cấp {heroUI.level}, hạ gục {heroUI.kills} quái vật. Bạn có thể tiếp tục săn đồ ở các tầng sâu hơn hoặc bắt đầu nhân vật mới!
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setScreen('playing')}
                className="rounded border border-[#d4af5f] bg-[#4a2e14] px-5 py-2.5 text-xs font-bold text-[#ffe8b5] hover:brightness-115 cursor-pointer"
              >
                Tiếp Tục Săn Đồ
              </button>
              <button
                type="button"
                onClick={() => setScreen('title')}
                className="rounded border border-[#4c3a23] bg-[#1a1618] px-4 py-2.5 text-xs font-semibold text-[#cbb894] cursor-pointer"
              >
                Menu Chính
              </button>
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
