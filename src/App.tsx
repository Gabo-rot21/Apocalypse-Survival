import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Backpack,
  Compass,
  Droplets,
  Flame,
  Flashlight,
  FlaskConical,
  Hammer,
  Heart,
  Map as MapIcon,
  Menu,
  MoreHorizontal,
  PlaneTakeoff,
  Play,
  RotateCcw,
  Save,
  Send,
  Shield,
  ShieldAlert,
  Sword,
  Thermometer,
  Trash2,
  Trophy,
  Users,
  Utensils,
  Wrench,
  X,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { GamePanels } from './components/GamePanels';
import { ItemIcon } from './components/ItemIcon';
import { Minimap } from './components/Minimap';
import { MainMenu } from './components/MainMenu';
import { soundEngine } from './game/audio';
import { BUILDINGS, ITEMS, REGIONS, getRegionAt, xpForNextLevel } from './game/data';
import {
  addItem,
  countItem,
  craftRecipe,
  dismantleBuilding,
  getNearestInteractable,
  getTimePhase,
  grantXp,
  hasNearbyStation,
  hasSavedWorld,
  interactWithTarget,
  isPlayerUnderRoof,
  loadWorld,
  moveInventorySlot,
  performActionSwing,
  performDash,
  placeBuilding,
  repairBuilding,
  saveWorld,
  sortInventory,
  splitInventorySlot,
  stepWorldSimulation,
  syncChallenges,
  triggerEnding,
  triggerRandomEvent,
  unequipSlot,
  upgradeBuilding,
  useOrEquipSlot,
} from './game/engine';
import { t } from './game/i18n';
import { OnlineClient, submitRanking } from './game/online';
import { renderGameWorld } from './game/renderer';
import {
  ActivePanel,
  BuildingType,
  EndingId,
  FloatingText,
  GameSettings,
  GameWorldState,
  GroundDecal,
  Particle,
  PlayerCustomization,
  Projectile,
  RegionId,
  SlashEffect,
  WorldNpc,
} from './game/types';
import { createNewWorld } from './game/worldGen';

type ScreenState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER' | 'ENDING';

const SETTINGS_KEY = 'apocalypse_survival_settings_v2';

function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) return JSON.parse(raw) as GameSettings;
  } catch {
    // ignore
  }
  return {
    language: 'es',
    masterVolume: 0.45,
    musicEnabled: true,
    sfxEnabled: true,
    showMinimap: true,
    highQualityLighting: true,
    autoSaveEnabled: true,
    showTutorial: true,
  };
}

export default function App() {
  const [screen, setScreen] = useState<ScreenState>('TITLE_MENU');
  const [gameMode, setGameMode] = useState<'solo' | 'online'>('solo');
  const [settings, setSettings] = useState<GameSettings>(loadSettings);
  const [menuCustom, setMenuCustom] = useState<PlayerCustomization>({
    name: 'Elena',
    survivorClass: 'scavenger',
    skinTone: '#e0b494',
    shirtColor: '#4b5e46',
    jacketStyle: 'vest',
    pantsColor: '#2d3540',
    hairStyle: 'short',
    hairColor: '#2b211a',
    beard: 'none',
    accessory: 'goggles',
    baseStyle: 'rustic',
    baseTrim: 'amber',
  });

  const [hasSave, setHasSave] = useState<boolean>(hasSavedWorld);
  const [activePanel, setActivePanel] = useState<ActivePanel>('none');
  const [activeNpc, setActiveNpc] = useState<WorldNpc | null>(null);
  const [buildModeType, setBuildModeType] = useState<BuildingType | null>(null);
  const [selectedBuildingId, setSelectedBuildingId] = useState<string | null>(null);
  const [movingBuildingId, setMovingBuildingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [chatInput, setChatInput] = useState('');
  const [chatOpen, setChatOpen] = useState(false);
  const [cameraZoom, setCameraZoom] = useState<number>(1.42);
  const [, setHudTick] = useState(0);

  const worldRef = useRef<GameWorldState | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onlineRef = useRef<OnlineClient>(new OnlineClient());
  const particlesRef = useRef<Particle[]>([]);
  const floatsRef = useRef<FloatingText[]>([]);
  const projectilesRef = useRef<Projectile[]>([]);
  const slashesRef = useRef<SlashEffect[]>([]);
  const decalsRef = useRef<GroundDecal[]>([]);
  const shakeRef = useRef(0);

  const keysRef = useRef<Record<string, boolean>>({});
  const mouseRef = useRef<{ x: number; y: number; down: boolean }>({ x: 600, y: 400, down: false });
  const buildModeRef = useRef<BuildingType | null>(null);
  const movingBldRef = useRef<string | null>(null);
  const selectedBldRef = useRef<string | null>(null);
  const panelRef = useRef<ActivePanel>('none');
  const screenRef = useRef<ScreenState>('TITLE_MENU');
  const zoomRef = useRef<number>(1.42);

  buildModeRef.current = buildModeType;
  movingBldRef.current = movingBuildingId;
  selectedBldRef.current = selectedBuildingId;
  panelRef.current = activePanel;
  screenRef.current = screen;
  zoomRef.current = cameraZoom;

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const updateSettings = useCallback((patch: Partial<GameSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
      soundEngine.configure(next.masterVolume, next.musicEnabled, next.sfxEnabled);
      return next;
    });
  }, []);

  useEffect(() => {
    soundEngine.configure(settings.masterVolume, settings.musicEnabled, settings.sfxEnabled);
  }, [settings]);

  const triggerAutoSave = useCallback(() => {
    if (!worldRef.current) return;
    if (saveWorld(worldRef.current)) {
      setHasSave(true);
    }
  }, []);

  const connectIfOnline = useCallback(
    (world: GameWorldState, mode: 'solo' | 'online') => {
      onlineRef.current.disconnect();
      if (mode === 'online') {
        onlineRef.current.connect(
          world,
          () => setHudTick((v) => v + 1),
          (killerName) => showToast(`${killerName} eliminated an infected!`)
        );
      }
    },
    [showToast]
  );

  const startNewGame = useCallback(
    (mode: 'solo' | 'online') => {
      soundEngine.init();
      const fresh = createNewWorld(undefined, { ...menuCustom });
      worldRef.current = fresh;
      particlesRef.current = [];
      floatsRef.current = [];
      projectilesRef.current = [];
      slashesRef.current = [];
      decalsRef.current = [];
      setGameMode(mode);
      setActivePanel('none');
      setActiveNpc(null);
      setBuildModeType(null);
      setSelectedBuildingId(null);
      setScreen('PLAYING');
      saveWorld(fresh);
      setHasSave(true);
      connectIfOnline(fresh, mode);
    },
    [menuCustom, connectIfOnline]
  );

  const continueGame = useCallback(
    (mode: 'solo' | 'online') => {
      soundEngine.init();
      const loaded = loadWorld();
      if (!loaded) {
        startNewGame(mode);
        return;
      }
      loaded.customization = {
        ...loaded.customization,
        survivorClass: loaded.customization?.survivorClass || 'scavenger',
        jacketStyle: loaded.customization?.jacketStyle || 'vest',
        beard: loaded.customization?.beard || 'none',
      };
      worldRef.current = loaded;
      particlesRef.current = [];
      floatsRef.current = [];
      projectilesRef.current = [];
      slashesRef.current = [];
      decalsRef.current = [];
      setGameMode(mode);
      setActivePanel('none');
      setActiveNpc(null);
      setBuildModeType(null);
      setSelectedBuildingId(null);
      setScreen('PLAYING');
      connectIfOnline(loaded, mode);
    },
    [startNewGame, connectIfOnline]
  );

  const handleSaveGame = useCallback(() => {
    if (!worldRef.current) return;
    if (saveWorld(worldRef.current)) {
      setHasSave(true);
      submitRanking(worldRef.current, gameMode);
      showToast(t(settings.language, 'savedSuccess'));
    }
  }, [gameMode, settings.language, showToast]);

  // Continuous Auto-Save (15s), Online Sync (10Hz), & Random Events
  useEffect(() => {
    if (screen !== 'PLAYING') return;

    const saveTimer = window.setInterval(() => {
      if (settings.autoSaveEnabled && worldRef.current) {
        saveWorld(worldRef.current);
        setHasSave(true);
      }
    }, 15000);

    const netTimer = window.setInterval(() => {
      if (gameMode === 'online' && worldRef.current && onlineRef.current.connected) {
        onlineRef.current.sendPlayerState(worldRef.current);
      }
    }, 100);

    const eventTimer = window.setInterval(() => {
      if (worldRef.current && panelRef.current === 'none' && screenRef.current === 'PLAYING') {
        if (Math.random() < 0.72) {
          triggerRandomEvent(worldRef.current, floatsRef.current);
        }
      }
    }, 52000);

    return () => {
      window.clearInterval(saveTimer);
      window.clearInterval(netTimer);
      window.clearInterval(eventTimer);
    };
  }, [screen, gameMode, settings.autoSaveEnabled]);

  useEffect(() => {
    const onBeforeUnload = () => {
      if (worldRef.current) saveWorld(worldRef.current);
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, []);

  // Keyboard Listeners
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (screenRef.current !== 'PLAYING' && screenRef.current !== 'PAUSED') return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;

      const k = e.key.toLowerCase();
      keysRef.current[k] = true;

      if (k === 'escape') {
        if (buildModeRef.current) {
          setBuildModeType(null);
          return;
        }
        if (activeNpc) {
          setActiveNpc(null);
          return;
        }
        if (panelRef.current !== 'none') {
          setActivePanel('none');
          return;
        }
        setScreen((s) => {
          if (s === 'PLAYING') {
            triggerAutoSave();
            return 'PAUSED';
          }
          return 'PLAYING';
        });
        return;
      }

      if (screenRef.current !== 'PLAYING') return;

      if (k === 'i') setActivePanel((p) => (p === 'inventory' ? 'none' : 'inventory'));
      else if (k === 'c') setActivePanel((p) => (p === 'crafting' ? 'none' : 'crafting'));
      else if (k === 'b') setActivePanel((p) => (p === 'building' ? 'none' : 'building'));
      else if (k === 'm') setActivePanel((p) => (p === 'map' ? 'none' : 'map'));
      else if (k === 'q') setActivePanel((p) => (p === 'missions' ? 'none' : 'missions'));
      else if (k === 'k') setActivePanel((p) => (p === 'skills' ? 'none' : 'skills'));
      else if (k === ' ' && worldRef.current && panelRef.current === 'none') {
        e.preventDefault();
        performDash(worldRef.current, particlesRef.current);
      } else if (k === 'f' && worldRef.current) {
        worldRef.current.player.flashlightOn = !worldRef.current.player.flashlightOn;
        soundEngine.playUi('click');
      } else if (k === 'e' && worldRef.current && panelRef.current === 'none') {
        const target = getNearestInteractable(worldRef.current);
        if (target) {
          interactWithTarget(
            worldRef.current,
            target,
            floatsRef.current,
            (npc) => setActiveNpc(npc),
            (pan) => setActivePanel(pan),
            () => {
              if (worldRef.current) {
                submitRanking(worldRef.current, gameMode);
                triggerAutoSave();
                setScreen('ENDING');
              }
            },
            (msgKey) => showToast(t(settings.language, msgKey))
          );
          setHudTick((v) => v + 1);
        }
      } else if (['1', '2', '3', '4', '5'].includes(k) && worldRef.current) {
        const idx = parseInt(k, 10) - 1;
        worldRef.current.player.hotbarIndex = idx;
        useOrEquipSlot(worldRef.current, idx);
        setHudTick((v) => v + 1);
      } else if (k === 'enter' && gameMode === 'online') {
        setChatOpen((o) => !o);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [activeNpc, gameMode, settings.language, showToast, triggerAutoSave]);

  // Main 60fps Loop
  useEffect(() => {
    if (screen !== 'PLAYING') return;

    let rafId = 0;
    let lastTs = performance.now();
    let hudAcc = 0;
    let lastBlockedWarn = 0;

    const frame = (ts: number) => {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      const world = worldRef.current;
      const canvas = canvasRef.current;
      if (world && canvas) {
        if (canvas.width !== window.innerWidth || canvas.height !== window.innerHeight) {
          canvas.width = window.innerWidth;
          canvas.height = window.innerHeight;
        }

        const pausedByPanel = panelRef.current !== 'none' || Boolean(activeNpc);
        const keys = keysRef.current;

        let mx = 0;
        let my = 0;
        if (!pausedByPanel) {
          if (keys['w'] || keys['arrowup']) my -= 1;
          if (keys['s'] || keys['arrowdown']) my += 1;
          if (keys['a'] || keys['arrowleft']) mx -= 1;
          if (keys['d'] || keys['arrowright']) mx += 1;
          const mag = Math.hypot(mx, my);
          if (mag > 0) {
            mx /= mag;
            my /= mag;
          }
        }

        const aimAngle = Math.atan2(
          mouseRef.current.y - canvas.height / 2,
          mouseRef.current.x - canvas.width / 2
        );

        if (!pausedByPanel) {
          stepWorldSimulation(
            world,
            dt,
            {
              moveX: mx,
              moveY: my,
              sprint: Boolean(keys['shift']),
              aimAngle,
            },
            particlesRef.current,
            floatsRef.current,
            projectilesRef.current,
            slashesRef.current,
            decalsRef.current,
            (amt) => {
              shakeRef.current = Math.min(12, shakeRef.current + amt);
            },
            (regId: RegionId) => {
              showToast(
                t(settings.language, 'regionUnlockedMsg', {
                  region: t(settings.language, `region_${regId}`),
                })
              );
              triggerAutoSave();
            },
            (regId: RegionId, reqLevel: number) => {
              if (ts - lastBlockedWarn > 2500) {
                lastBlockedWarn = ts;
                showToast(
                  `${t(settings.language, `region_${regId}`)}: ${t(settings.language, 'regionUnlockHint', {
                    lvl: reqLevel,
                  })}`
                );
              }
            },
            (zombieId, damage) => onlineRef.current.sendHitZombie(zombieId, damage)
          );

          if (mouseRef.current.down && !buildModeRef.current && !movingBldRef.current) {
            performActionSwing(
              world,
              particlesRef.current,
              floatsRef.current,
              projectilesRef.current,
              slashesRef.current,
              decalsRef.current,
              (amt) => {
                shakeRef.current = Math.min(12, shakeRef.current + amt);
              },
              (zombieId, damage) => onlineRef.current.sendHitZombie(zombieId, damage)
            );
          }

          if (world.player.health <= 0) {
            submitRanking(world, gameMode);
            setScreen('GAME_OVER');
          }
        }

        shakeRef.current = Math.max(0, shakeRef.current - dt * 22);
        const shakeOffset = {
          x: (Math.random() - 0.5) * shakeRef.current * 2,
          y: (Math.random() - 0.5) * shakeRef.current * 2,
        };
        const camLead = {
          x: Math.cos(aimAngle) * 26,
          y: Math.sin(aimAngle) * 26,
        };

        const curZoom = zoomRef.current;
        const preview = buildModeRef.current
          ? {
              type: buildModeRef.current,
              worldX: (mouseRef.current.x - canvas.width / 2) / curZoom + world.player.x + camLead.x,
              worldY: (mouseRef.current.y - canvas.height / 2) / curZoom + world.player.y + camLead.y,
            }
          : null;

        const ctx = canvas.getContext('2d');
        if (ctx) {
          renderGameWorld(
            ctx,
            canvas.width,
            canvas.height,
            world,
            particlesRef.current,
            floatsRef.current,
            projectilesRef.current,
            slashesRef.current,
            decalsRef.current,
            Array.from(onlineRef.current.remotePlayers.values()),
            shakeOffset,
            camLead,
            preview,
            selectedBldRef.current,
            settings.highQualityLighting,
            ts / 1000,
            curZoom
          );
        }

        hudAcc += dt;
        if (hudAcc >= 0.16) {
          hudAcc = 0;
          setHudTick((v) => v + 1);
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [screen, activeNpc, gameMode, settings.highQualityLighting, settings.language, showToast, triggerAutoSave]);

  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    soundEngine.init();
    if (e.button === 2) {
      setBuildModeType(null);
      setMovingBuildingId(null);
      setSelectedBuildingId(null);
      return;
    }

    const world = worldRef.current;
    const canvas = canvasRef.current;
    if (!world || !canvas) return;

    const aimAngle = Math.atan2(
      e.clientY - canvas.height / 2,
      e.clientX - canvas.width / 2
    );
    const curZoom = zoomRef.current;
    const camLeadX = Math.cos(aimAngle) * 26;
    const camLeadY = Math.sin(aimAngle) * 26;
    const wx = (e.clientX - canvas.width / 2) / curZoom + world.player.x + camLeadX;
    const wy = (e.clientY - canvas.height / 2) / curZoom + world.player.y + camLeadY;

    if (movingBuildingId) {
      const b = world.buildings.find((it) => it.id === movingBuildingId);
      if (b) {
        b.x = Math.round(wx / 48) * 48;
        b.y = Math.round(wy / 48) * 48;
        soundEngine.playUi('build');
        triggerAutoSave();
      }
      setMovingBuildingId(null);
      return;
    }

    if (buildModeType) {
      const placed = placeBuilding(world, buildModeType, wx, wy, (fx, fy, txt, col) =>
        floatsRef.current.push({ id: `fl_${Math.random()}`, x: fx, y: fy, text: txt, color: col, life: 1, maxLife: 1 })
      );
      if (placed) {
        if (gameMode === 'online') onlineRef.current.sendBuilding(placed);
        triggerAutoSave();
        const def = BUILDINGS[buildModeType];
        const canMore = def.cost.every(
          (c) =>
            world.player.inventory.reduce((s, sl) => (sl && sl.itemId === c.itemId ? s + sl.quantity : s), 0) >=
            c.qty
        );
        if (!canMore) setBuildModeType(null);
      }
      setHudTick((v) => v + 1);
      return;
    }

    const clickedBld = world.buildings.find((b) => Math.hypot(b.x - wx, b.y - wy) < 26);
    if (clickedBld && (world.player.equipped.tool === 'hammer' || e.shiftKey)) {
      setSelectedBuildingId(clickedBld.id === selectedBuildingId ? null : clickedBld.id);
      return;
    }
    setSelectedBuildingId(null);
    mouseRef.current.down = true;
  };

  if (screen === 'TITLE_MENU') {
    return (
      <MainMenu
        hasSave={hasSave}
        settings={settings}
        customization={menuCustom}
        onUpdateSettings={updateSettings}
        onUpdateCustomization={(patch) => setMenuCustom((p) => ({ ...p, ...patch }))}
        onNewGame={startNewGame}
        onContinue={continueGame}
      />
    );
  }

  const world = worldRef.current;
  if (!world) return null;

  const lang = settings.language;
  const p = world.player;
  const currentRegion = getRegionAt(p.x, p.y);
  const timePhase = getTimePhase(world.timeOfDay);
  const interactTarget = activePanel === 'none' && !activeNpc ? getNearestInteractable(world) : null;
  const selectedBld = selectedBuildingId
    ? world.buildings.find((b) => b.id === selectedBuildingId) || null
    : null;

  return (
    <div
      className="relative w-full h-full overflow-hidden bg-[#090b0d]"
      onContextMenu={(e) => e.preventDefault()}
    >
      <canvas
        ref={canvasRef}
        onMouseMove={(e) => {
          mouseRef.current.x = e.clientX;
          mouseRef.current.y = e.clientY;
        }}
        onMouseDown={handleCanvasMouseDown}
        onMouseUp={() => {
          mouseRef.current.down = false;
        }}
        onWheel={(e) => {
          if (panelRef.current !== 'none' || activeNpc) return;
          const delta = e.deltaY < 0 ? 0.08 : -0.08;
          setCameraZoom((z) => Math.max(1.15, Math.min(1.85, Number((z + delta).toFixed(2)))));
        }}
        className="block w-full h-full cursor-crosshair"
      />

      {/* TOP-LEFT: Compact Survival Bars + Guided Tutorial */}
      <div className="fixed top-3 left-3 z-20 flex flex-col gap-2.5 w-60">
        <div className="bg-[#111418]/88 border border-white/12 rounded-md p-3 space-y-1.5 backdrop-blur-sm">
          <StatBar icon={<Heart className="w-3.5 h-3.5 text-red-400" />} label={t(lang, 'health')} val={p.health} max={p.maxHealth} barColor="bg-red-500" />
          <StatBar icon={<Utensils className="w-3.5 h-3.5 text-amber-400" />} label={t(lang, 'hunger')} val={p.hunger} max={p.maxHunger} barColor="bg-amber-500" />
          <StatBar icon={<Droplets className="w-3.5 h-3.5 text-sky-400" />} label={t(lang, 'thirst')} val={p.thirst} max={p.maxThirst} barColor="bg-sky-500" />
          <StatBar icon={<Zap className="w-3.5 h-3.5 text-emerald-400" />} label={t(lang, 'energy')} val={p.energy} max={p.maxEnergy} barColor="bg-emerald-500" />

          <div className="pt-1 border-t border-white/10 flex items-center justify-between text-[11px]">
            <span className="flex items-center gap-1 text-stone-300">
              <Thermometer className="w-3.5 h-3.5 text-orange-400" />
              {p.temperature.toFixed(1)}°C
            </span>
            <span className="font-mono-num text-stone-400">
              {isPlayerUnderRoof(world) ? t(lang, 'underShelter') : hasNearbyStation(world, 'campfire', 150) ? t(lang, 'nearFire') : `${world.ambientTemp}°C`}
            </span>
          </div>
        </div>

        {/* Guided Tutorial Card (non-intrusive, hides when done or skipped) */}
        {settings.showTutorial && world.tutorialStep < 5 && (
          <div className="bg-[#12171e]/92 border border-amber-500/40 rounded-md p-3 space-y-1.5 backdrop-blur-sm shadow-lg">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-amber-400">
                {t(lang, 'tutorialTitle')} ({world.tutorialStep + 1}/5)
              </span>
              <button
                onClick={() => updateSettings({ showTutorial: false })}
                className="text-stone-400 hover:text-white cursor-pointer"
                title={t(lang, 'tutorialSkip')}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="text-xs text-stone-200 leading-snug">
              {t(lang, `tut_step_${world.tutorialStep}`)}
            </p>
          </div>
        )}
      </div>

      {/* TOP-CENTER: World Clock, Weather, Region & Level */}
      <div className="fixed top-3 left-1/2 -translate-x-1/2 z-20 bg-[#111418]/88 border border-white/12 rounded-md px-4 py-2 flex items-center gap-3 text-xs backdrop-blur-sm">
        <span className="font-semibold text-stone-100 whitespace-nowrap">
          {t(lang, 'day')} <span className="font-mono-num text-amber-400">{world.day}</span>
        </span>
        <span className="text-stone-500">·</span>
        <span className="text-stone-200 whitespace-nowrap">{t(lang, `phase_${timePhase}`)}</span>
        <span className="text-stone-500">·</span>
        <span className="text-sky-300 whitespace-nowrap">{t(lang, `weather_${world.weather}`)}</span>
        <span className="text-stone-500">·</span>
        <span className="font-medium text-amber-300 whitespace-nowrap">
          {t(lang, `region_${currentRegion.id}`)}
        </span>
        <span className="text-stone-500">·</span>
        <span className="font-mono-num text-stone-200 whitespace-nowrap">
          Lv {p.level}
        </span>
      </div>

      {/* TOP-RIGHT: Minimap + Minimal Controls (Flashlight & Pause Menu) */}
      <div className="fixed top-3 right-3 z-20 flex flex-col items-end gap-2">
        <div className="flex items-center gap-1.5">
          {gameMode === 'online' && (
            <button
              onClick={() => setChatOpen((o) => !o)}
              className="flex items-center gap-1.5 px-2.5 py-2 rounded-md bg-emerald-950/90 border border-emerald-500/40 text-emerald-300 text-xs font-medium cursor-pointer"
            >
              <Users className="w-3.5 h-3.5" />
              <span className="font-mono-num">{onlineRef.current.remotePlayers.size + 1}</span>
            </button>
          )}
          <div
            className="flex items-center bg-[#111418]/90 border border-white/15 rounded-md overflow-hidden"
            title={t(lang, 'zoomLabel')}
          >
            <button
              type="button"
              onClick={() => setCameraZoom((z) => Math.max(1.15, Number((z - 0.1).toFixed(2))))}
              className="p-2 text-stone-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="px-1.5 text-[11px] font-mono-num text-stone-300 select-none">
              {cameraZoom.toFixed(1)}x
            </span>
            <button
              type="button"
              onClick={() => setCameraZoom((z) => Math.min(1.85, Number((z + 0.1).toFixed(2))))}
              className="p-2 text-stone-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
          <button
            onClick={() => {
              p.flashlightOn = !p.flashlightOn;
              soundEngine.playUi('click');
              setHudTick((v) => v + 1);
            }}
            title={t(lang, 'flashlight')}
            className={`p-2 rounded-md border transition-colors cursor-pointer ${
              p.flashlightOn
                ? 'bg-amber-600 border-amber-400 text-white'
                : 'bg-[#111418]/90 border-white/15 text-stone-300 hover:text-white'
            }`}
          >
            <Flashlight className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              triggerAutoSave();
              setScreen('PAUSED');
            }}
            title={t(lang, 'paused')}
            className="flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#111418]/90 border border-white/15 text-stone-200 hover:text-white text-xs font-medium cursor-pointer"
          >
            <Menu className="w-4 h-4" />
            <span>ESC</span>
          </button>
        </div>

        {settings.showMinimap && (
          <Minimap world={world} onOpenFullMap={() => setActivePanel('map')} />
        )}
      </div>

      {/* Online Co-op Squad Chat (toggleable) */}
      {gameMode === 'online' && chatOpen && (
        <div className="fixed bottom-24 right-3 z-20 w-72 bg-[#111418]/92 border border-white/15 rounded-lg p-3 space-y-2 backdrop-blur-sm">
          <div className="max-h-32 overflow-y-auto space-y-1 text-xs">
            {onlineRef.current.chatMessages.map((m) => (
              <p key={m.id} className="text-stone-200">
                <span className="font-semibold text-amber-400">{m.sender}: </span>
                {m.text}
              </p>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!chatInput.trim()) return;
              onlineRef.current.sendChat(chatInput);
              setChatInput('');
            }}
            className="flex gap-1.5"
          >
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder={t(lang, 'chatPlaceholder')}
              className="flex-1 px-2.5 py-1.5 bg-black/50 border border-white/15 rounded text-xs text-stone-100 focus:outline-none focus:border-amber-500"
            />
            <button type="submit" className="p-1.5 bg-amber-600 hover:bg-amber-500 text-white rounded cursor-pointer">
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}

      {/* Rescue Active Signal Banner (Solo Mode) */}
      {world.rescueReady && gameMode === 'solo' && activePanel === 'none' && !world.activeEnding && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-20 max-w-md bg-emerald-950/90 border border-emerald-400/60 rounded-md px-4 py-1.5 shadow-xl flex items-center gap-2.5 text-xs text-emerald-100">
          <PlaneTakeoff className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{t(lang, 'rescueReadyBanner')}</span>
        </div>
      )}

      {/* Random Event Banner */}
      {world.activeEvent && Date.now() - world.activeEvent.timestamp < 9000 && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-20 max-w-md bg-[#161b22]/95 border border-amber-500/50 rounded-md px-4 py-2 shadow-xl flex items-center gap-3 text-xs text-amber-100">
          <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
          <span>{t(lang, world.activeEvent.eventKey)}</span>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-30 bg-[#141920]/95 border border-white/20 rounded-md px-4 py-2 text-xs text-stone-100 shadow-lg">
          {toast}
        </div>
      )}

      {/* Build Mode Banner */}
      {(buildModeType || movingBuildingId) && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 bg-[#14181f]/95 border border-amber-500/60 px-4 py-2 rounded-md text-xs text-stone-100">
          <span>
            {movingBuildingId ? t(lang, 'move') : `${t(lang, 'place')}: ${t(lang, `bld_${buildModeType}`)}`}
          </span>
          <button
            onClick={() => {
              setBuildModeType(null);
              setMovingBuildingId(null);
            }}
            className="px-2.5 py-1 bg-white/10 hover:bg-white/20 rounded text-stone-200 cursor-pointer"
          >
            {t(lang, 'cancelBuild')} (ESC)
          </button>
        </div>
      )}

      {/* Selected Building Inspector */}
      {selectedBld && activePanel === 'none' && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 bg-[#14181f]/95 border border-sky-500/50 px-4 py-2.5 rounded-md text-xs shadow-xl">
          <span className="font-semibold text-stone-100 mr-2">
            {t(lang, `bld_${selectedBld.type}`)} (Lv {selectedBld.level} ·{' '}
            <span className="font-mono-num">
              {selectedBld.hp}/{selectedBld.maxHp}
            </span>
            )
          </span>
          <button
            onClick={() => {
              upgradeBuilding(world, selectedBld.id);
              triggerAutoSave();
              setHudTick((v) => v + 1);
            }}
            disabled={selectedBld.level >= 3}
            className="px-2.5 py-1 bg-amber-600 hover:bg-amber-500 disabled:opacity-35 text-white rounded cursor-pointer"
          >
            {t(lang, 'upgrade')}
          </button>
          <button
            onClick={() => {
              repairBuilding(world, selectedBld.id);
              triggerAutoSave();
              setHudTick((v) => v + 1);
            }}
            disabled={selectedBld.hp >= selectedBld.maxHp}
            className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-35 text-white rounded cursor-pointer"
          >
            {t(lang, 'repair')}
          </button>
          <button
            onClick={() => {
              setMovingBuildingId(selectedBld.id);
              setSelectedBuildingId(null);
            }}
            className="px-2.5 py-1 bg-sky-600 hover:bg-sky-500 text-white rounded cursor-pointer"
          >
            {t(lang, 'move')}
          </button>
          <button
            onClick={() => {
              dismantleBuilding(world, selectedBld.id);
              setSelectedBuildingId(null);
              triggerAutoSave();
              setHudTick((v) => v + 1);
            }}
            className="p-1.5 bg-red-900/60 hover:bg-red-700 text-red-100 rounded cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Interact Prompt */}
      {interactTarget && !buildModeType && (
        <button
          onClick={() => {
            interactWithTarget(
              world,
              interactTarget,
              floatsRef.current,
              (npc) => setActiveNpc(npc),
              (pan) => setActivePanel(pan),
              () => {
                submitRanking(world, gameMode);
                triggerAutoSave();
                setScreen('ENDING');
              },
              (msgKey) => showToast(t(lang, msgKey))
            );
            setHudTick((v) => v + 1);
          }}
          className="fixed bottom-24 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 bg-[#14181f]/95 border border-amber-500/70 px-4 py-2 rounded-md text-xs font-medium text-amber-200 shadow-lg hover:bg-amber-600/20 cursor-pointer"
        >
          <span className="font-mono-num bg-amber-600 text-white px-1.5 py-0.5 rounded text-[11px]">E</span>
          <span>
            {t(lang, 'interact')}:{' '}
            {interactTarget.type === 'building'
              ? t(lang, `bld_${interactTarget.label}`)
              : interactTarget.type === 'poi'
              ? t(lang, `poi_${interactTarget.label}`)
              : interactTarget.label}
          </span>
        </button>
      )}

      {/* STREAMLINED BOTTOM DOCK: Active Weapon + 5-slot Hotbar + 5 Clean Tabs */}
      <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 max-w-[96vw]">
        {/* Active Equipped Weapon / Tool */}
        <div className="relative bg-[#111418]/92 border border-amber-500/35 rounded-md p-1.5 backdrop-blur-sm shrink-0">
          <button
            type="button"
            onClick={() => setActivePanel(activePanel === 'inventory' ? 'none' : 'inventory')}
            title={
              p.equipped.tool
                ? `${t(lang, 'slot_tool')}: ${t(lang, `item_${p.equipped.tool}`)}`
                : t(lang, 'slot_tool')
            }
            className="relative w-12 h-12 rounded border border-amber-500/40 bg-[#0b0e12] hover:border-amber-400 flex flex-col items-center justify-center transition-colors cursor-pointer"
          >
            <span className="absolute top-0.5 left-1 text-[8px] font-mono-num uppercase text-amber-400/90">
              EQ
            </span>
            {p.equipped.tool ? (
              <>
                <ItemIcon id={p.equipped.tool} className="w-7 h-7 mt-1" />
                {ITEMS[p.equipped.tool]?.ammoItemId && (() => {
                  const ammoQty = countItem(world, ITEMS[p.equipped.tool]!.ammoItemId!);
                  return (
                    <span
                      className={`absolute bottom-0.5 right-1 text-[10px] font-mono-num font-bold leading-none ${
                        ammoQty > 0 ? 'text-amber-300' : 'text-red-400'
                      }`}
                    >
                      {ammoQty}
                    </span>
                  );
                })()}
              </>
            ) : (
              <Sword className="w-5 h-5 text-stone-600 mt-1" />
            )}
          </button>
          {p.equipped.tool && (
            <button
              type="button"
              onClick={() => {
                const res = unequipSlot(world, 'tool');
                if (!res.ok && res.reason === 'no_space') {
                  showToast(t(lang, 'unequipNoSpace'));
                } else if (res.ok) {
                  triggerAutoSave();
                }
                setHudTick((v) => v + 1);
              }}
              title={t(lang, 'unequip')}
              className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[#1a2029] hover:bg-red-700 border border-white/20 text-stone-300 hover:text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-2.5 h-2.5" />
            </button>
          )}
        </div>

        {/* 5-slot Hotbar */}
        <div className="flex items-center gap-1.5 bg-[#111418]/92 border border-white/15 rounded-md p-1.5 backdrop-blur-sm">
          {[0, 1, 2, 3, 4].map((idx) => {
            const slot = p.inventory[idx];
            const active = p.hotbarIndex === idx;
            return (
              <button
                key={idx}
                onClick={() => {
                  p.hotbarIndex = idx;
                  useOrEquipSlot(world, idx);
                  triggerAutoSave();
                  setHudTick((v) => v + 1);
                }}
                className={`relative w-12 h-12 rounded border flex flex-col items-center justify-center transition-colors cursor-pointer ${
                  active ? 'border-amber-500 bg-amber-500/15' : 'border-white/10 bg-[#0b0e12] hover:border-white/25'
                }`}
              >
                <span className="absolute top-0.5 left-1 text-[9px] font-mono-num text-stone-500">
                  {idx + 1}
                </span>
                {slot && (
                  <>
                    <ItemIcon id={slot.itemId} className="w-7 h-7" />
                    <span className="text-[10px] font-mono-num text-stone-200 leading-none">
                      {slot.quantity > 1 ? slot.quantity : ''}
                    </span>
                  </>
                )}
              </button>
            );
          })}
        </div>

        {/* 5 Clean Primary Action Buttons */}
        <div className="flex items-center gap-1.5 bg-[#111418]/92 border border-white/15 rounded-md p-1.5 backdrop-blur-sm">
          {(
            [
              ['inventory', Backpack, 'tab_backpack', 'I'],
              ['crafting', Wrench, 'tab_craft', 'C'],
              ['building', Hammer, 'tab_build', 'B'],
              ['map', MapIcon, 'tab_map', 'M'],
              ['missions', MoreHorizontal, 'tab_menu', ''],
            ] as [ActivePanel, React.ElementType, string, string][]
          ).map(([id, Icon, labelKey, shortcut]) => {
            const isOpen = activePanel === id;
            const claimableQuests = world.quests.filter((q) => q.completed && !q.claimed).length;
            const claimableChallenges = (world.challenges || []).filter((c) => c.completed && !c.claimed).length;
            const badge = id === 'missions' ? p.skillPoints + claimableQuests + claimableChallenges : 0;
            return (
              <button
                key={id}
                onClick={() => setActivePanel(isOpen ? 'none' : id)}
                className={`relative px-3 h-12 rounded border flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer whitespace-nowrap ${
                  isOpen
                    ? 'bg-amber-600 border-amber-400 text-white'
                    : 'bg-[#0b0e12] border-white/10 text-stone-300 hover:text-white hover:border-white/25'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="text-[10px] font-medium">
                  {t(lang, labelKey)}
                  {shortcut ? ` [${shortcut}]` : ''}
                </span>
                {badge > 0 && (
                  <span className="absolute -top-1 -right-1 text-[10px] font-mono-num bg-amber-500 text-black font-bold px-1 rounded-sm">
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Unified Tabbed Panels */}
      <GamePanels
        panel={activePanel}
        world={world}
        settings={settings}
        gameMode={gameMode}
        activeNpc={activeNpc}
        buildModeType={buildModeType}
        onSwitchPanel={(pNext) => setActivePanel(pNext)}
        onClosePanel={() => {
          triggerAutoSave();
          setActivePanel('none');
        }}
        onCloseNpc={() => {
          triggerAutoSave();
          setActiveNpc(null);
        }}
        onUseSlot={(idx) => {
          useOrEquipSlot(world, idx);
          triggerAutoSave();
          setHudTick((v) => v + 1);
        }}
        onUnequipSlot={(slotKey) => {
          const res = unequipSlot(world, slotKey);
          if (!res.ok && res.reason === 'no_space') {
            showToast(t(lang, 'unequipNoSpace'));
          } else if (res.ok) {
            triggerAutoSave();
          }
          setHudTick((v) => v + 1);
        }}
        onMoveSlot={(fromIdx, toIdx) => {
          moveInventorySlot(world, fromIdx, toIdx);
          triggerAutoSave();
          setHudTick((v) => v + 1);
        }}
        onSplitSlot={(idx) => {
          splitInventorySlot(world, idx);
          triggerAutoSave();
          setHudTick((v) => v + 1);
        }}
        onSortInventory={() => {
          sortInventory(world);
          triggerAutoSave();
          setHudTick((v) => v + 1);
        }}
        onDropSlot={(idx) => {
          world.player.inventory[idx] = null;
          triggerAutoSave();
          setHudTick((v) => v + 1);
        }}
        onCraft={(recipeId) => {
          const ok = craftRecipe(world, recipeId, (fx, fy, txt, col) =>
            floatsRef.current.push({ id: `fl_${Math.random()}`, x: fx, y: fy, text: txt, color: col, life: 1, maxLife: 1 })
          );
          if (!ok) {
            showToast(t(lang, 'bagFullCraftNotice'));
          } else {
            triggerAutoSave();
          }
          setHudTick((v) => v + 1);
        }}
        onSelectBuildType={(type) => setBuildModeType(type)}
        onUpdateCustomization={(patch) => {
          world.customization = { ...world.customization, ...patch };
          triggerAutoSave();
          setHudTick((v) => v + 1);
        }}
        onUpdateSettings={updateSettings}
        onSaveGame={handleSaveGame}
        onUpgradeSkill={(skillId) => {
          const cur = p.skills[skillId] || 0;
          if (p.skillPoints <= 0 || cur >= 6) return;
          p.skillPoints -= 1;
          p.skills[skillId] = cur + 1;
          if (skillId === 'vitality') {
            p.maxHealth += 20;
            p.health += 20;
            p.maxEnergy += 15;
            p.energy += 15;
          }
          soundEngine.playUi('level');
          triggerAutoSave();
          setHudTick((v) => v + 1);
        }}
        onClaimQuest={(questId) => {
          const q = world.quests.find((it) => it.id === questId);
          if (!q || !q.completed || q.claimed) return;
          q.claimed = true;
          p.stats.questsCompleted += 1;
          grantXp(world, q.rewardXp);
          for (const rew of q.rewardItems) addItem(world, rew.itemId, rew.qty);
          soundEngine.playUi('level');
          triggerAutoSave();
          setHudTick((v) => v + 1);
        }}
        onClaimChallenge={(challengeId) => {
          const ch = (world.challenges || []).find((it) => it.id === challengeId);
          if (!ch || !ch.completed || ch.claimed) return;
          ch.claimed = true;
          p.stats.challengesCompleted = (p.stats.challengesCompleted || 0) + 1;
          grantXp(world, ch.rewardXp);
          for (const rew of ch.rewardItems) addItem(world, rew.itemId, rew.qty);
          soundEngine.playUi('level');
          triggerAutoSave();
          setHudTick((v) => v + 1);
        }}
        onTriggerFortressEnding={() => {
          triggerEnding(world, 'fortress', () => {
            setActivePanel('none');
            submitRanking(world, gameMode);
            triggerAutoSave();
            setScreen('ENDING');
          });
        }}
        onForceRefresh={() => {
          syncChallenges(world);
          setHudTick((v) => v + 1);
        }}
      />

      {/* PAUSE MODAL */}
      {screen === 'PAUSED' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-xs bg-[#14181f] border border-amber-500/30 rounded-xl p-6 space-y-3 text-center shadow-2xl">
            <Compass className="w-8 h-8 text-amber-500 mx-auto" />
            <h2 className="font-display text-3xl font-bold text-stone-100">{t(lang, 'paused')}</h2>
            <p className="text-[11px] text-emerald-400">{t(lang, 'autosaveBadge')}</p>
            <div className="pt-2 space-y-2">
              <button
                onClick={() => setScreen('PLAYING')}
                className="w-full flex items-center justify-center gap-2 py-2.5 bg-amber-600 hover:bg-amber-500 text-white font-semibold rounded cursor-pointer"
              >
                <Play className="w-4 h-4" /> {t(lang, 'resume')}
              </button>
              <button
                onClick={() => {
                  handleSaveGame();
                  setScreen('PLAYING');
                }}
                className="w-full flex items-center justify-center gap-2 py-2.5 bg-[#1e242e] hover:bg-[#272f3c] text-stone-200 border border-white/10 rounded cursor-pointer"
              >
                <Save className="w-4 h-4" /> {t(lang, 'saveGame')}
              </button>
              <button
                onClick={() => {
                  setActivePanel('rankings');
                  setScreen('PLAYING');
                }}
                className="w-full flex items-center justify-center gap-2 py-2.5 bg-[#1e242e] hover:bg-[#272f3c] text-stone-200 border border-white/10 rounded cursor-pointer"
              >
                <Trophy className="w-4 h-4 text-yellow-400" /> {t(lang, 'rankings')}
              </button>
              <button
                onClick={() => {
                  handleSaveGame();
                  onlineRef.current.disconnect();
                  setScreen('TITLE_MENU');
                }}
                className="w-full py-2.5 bg-transparent hover:bg-white/5 text-stone-400 hover:text-white rounded cursor-pointer text-sm"
              >
                {t(lang, 'mainMenu')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SOLO ENDING EPILOGUE MODAL */}
      {screen === 'ENDING' && (() => {
        const endId: EndingId = world.activeEnding || 'rescue';
        const EndingIcon = endId === 'cure' ? FlaskConical : endId === 'fortress' ? Shield : PlaneTakeoff;
        const accentCls =
          endId === 'cure'
            ? 'border-sky-500/50 text-sky-400'
            : endId === 'fortress'
            ? 'border-amber-500/50 text-amber-400'
            : 'border-emerald-500/50 text-emerald-400';

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm">
            <div className={`w-full max-w-lg bg-[#14181f] border ${accentCls.split(' ')[0]} rounded-xl p-7 space-y-5 text-center shadow-2xl`}>
              <div className="mx-auto w-14 h-14 rounded-full bg-white/5 border border-white/10 flex items-center justify-center">
                <EndingIcon className={`w-7 h-7 ${accentCls.split(' ')[1]}`} />
              </div>
              <div className="space-y-1.5">
                <span className={`text-[11px] font-bold uppercase tracking-widest ${accentCls.split(' ')[1]}`}>
                  {t(lang, 'endingAchieved')}
                </span>
                <h2 className="font-display text-3xl font-bold text-stone-100">
                  {t(lang, `ending_${endId}_title`)}
                </h2>
              </div>
              <p className="text-sm text-stone-300 leading-relaxed">
                {t(lang, `ending_${endId}_desc`)}
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 py-3 text-xs font-mono-num text-stone-200 border-y border-white/10">
                <div className="bg-[#0e1116] rounded p-2">
                  <span className="text-[10px] text-stone-400 block">{t(lang, 'day')}</span>
                  <strong className="text-amber-400 text-sm">{world.day}</strong>
                </div>
                <div className="bg-[#0e1116] rounded p-2">
                  <span className="text-[10px] text-stone-400 block">{t(lang, 'zombiesKilled')}</span>
                  <strong className="text-red-400 text-sm">{p.stats.zombiesKilled}</strong>
                </div>
                <div className="bg-[#0e1116] rounded p-2">
                  <span className="text-[10px] text-stone-400 block">{t(lang, 'alphasKilled')}</span>
                  <strong className="text-orange-400 text-sm">{p.stats.alphasKilled || 0}</strong>
                </div>
                <div className="bg-[#0e1116] rounded p-2">
                  <span className="text-[10px] text-stone-400 block">{t(lang, 'endingsUnlocked')}</span>
                  <strong className="text-emerald-400 text-sm">{(world.completedEndings || []).length}/3</strong>
                </div>
              </div>

              <div className="space-y-2.5 pt-1">
                <button
                  onClick={() => setScreen('PLAYING')}
                  className="w-full flex items-center justify-center gap-2 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded cursor-pointer"
                >
                  <Play className="w-4 h-4" /> {t(lang, 'continueFreeRoam')}
                </button>
                <div className="flex gap-2.5">
                  <button
                    onClick={() => startNewGame(gameMode)}
                    className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-amber-600 hover:bg-amber-500 text-white font-semibold rounded cursor-pointer text-sm"
                  >
                    <RotateCcw className="w-4 h-4" /> {t(lang, 'restart')}
                  </button>
                  <button
                    onClick={() => {
                      onlineRef.current.disconnect();
                      setScreen('TITLE_MENU');
                    }}
                    className="flex-1 py-2.5 bg-[#1e242e] hover:bg-[#28303d] text-stone-200 rounded cursor-pointer text-sm"
                  >
                    {t(lang, 'mainMenu')}
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* GAME OVER MODAL */}
      {screen === 'GAME_OVER' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-md bg-[#14181f] border border-red-500/40 rounded-xl p-7 space-y-4 text-center shadow-2xl">
            <h2 className="font-display text-4xl font-bold text-red-400">{t(lang, 'gameOver')}</h2>
            <p className="text-sm text-stone-300 leading-relaxed">{t(lang, 'gameOverDesc')}</p>
            <div className="flex justify-center gap-6 py-2 text-xs font-mono-num text-stone-300 border-y border-white/10">
              <span>
                {t(lang, 'day')}: {world.day}
              </span>
              <span>
                {t(lang, 'zombiesKilled')}: {p.stats.zombiesKilled}
              </span>
              <span>
                {t(lang, 'level')}: {p.level}
              </span>
            </div>
            <div className="flex gap-3 pt-2">
              <button
                onClick={() => startNewGame(gameMode)}
                className="flex-1 flex items-center justify-center gap-2 py-3 bg-amber-600 hover:bg-amber-500 text-white font-semibold rounded cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" /> {t(lang, 'restart')}
              </button>
              <button
                onClick={() => {
                  onlineRef.current.disconnect();
                  setScreen('TITLE_MENU');
                }}
                className="px-4 py-3 bg-[#1e242e] hover:bg-[#28303d] text-stone-200 rounded cursor-pointer"
              >
                {t(lang, 'mainMenu')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatBar({
  icon,
  label,
  val,
  max,
  barColor,
}: {
  icon: React.ReactNode;
  label: string;
  val: number;
  max: number;
  barColor: string;
}) {
  const pct = Math.max(0, Math.min(100, (val / max) * 100));
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px]">
        <span className="flex items-center gap-1.5 text-stone-200">
          {icon}
          {label}
        </span>
        <span className="font-mono-num text-stone-300">
          {Math.round(val)}/{max}
        </span>
      </div>
      <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
        <div
          className={`h-full ${barColor} transition-all duration-150`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
