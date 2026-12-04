import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUpDown,
  Award,
  Backpack,
  Check,
  Compass,
  FlaskConical,
  Lock,
  Move,
  PlaneTakeoff,
  Save,
  Scissors,
  Shield,
  Sword,
  Trash2,
  TrendingUp,
  Trophy,
  UserPlus,
  HeartHandshake,
  Wrench,
  X,
} from 'lucide-react';
import {
  BUILDINGS,
  FOG_GRID_SIZE,
  ITEMS,
  RECIPES,
  REGIONS,
  SKILLS,
  WORLD_SIZE,
  xpForNextLevel,
} from '../game/data';
import {
  addItem,
  advanceQuest,
  canFitCraftedRecipe,
  canTriggerFortressEnding,
  countItem,
  getEquippedToolPower,
  getMaxSlots,
  grantXp,
  hasNearbyStation,
  removeItem,
} from '../game/engine';
import { LANGUAGES, t } from '../game/i18n';
import { fetchRankings, submitRanking } from '../game/online';
import {
  ActivePanel,
  BaseStyle,
  BaseTrimColor,
  BuildingType,
  GameSettings,
  GameWorldState,
  Language,
  PlayerCustomization,
  RankingEntry,
  WorldNpc,
} from '../game/types';
import { ItemIcon } from './ItemIcon';
import { SurvivorPreview } from './SurvivorPreview';

interface GamePanelsProps {
  panel: ActivePanel;
  world: GameWorldState;
  settings: GameSettings;
  gameMode: 'solo' | 'online';
  activeNpc: WorldNpc | null;
  buildModeType: BuildingType | null;
  onSwitchPanel: (p: ActivePanel) => void;
  onClosePanel: () => void;
  onCloseNpc: () => void;
  onUseSlot: (idx: number) => void;
  onUnequipSlot: (slotKey: 'tool' | 'clothing' | 'backpack') => void;
  onMoveSlot: (fromIdx: number, toIdx: number) => void;
  onSplitSlot: (idx: number) => void;
  onSortInventory: () => void;
  onDropSlot: (idx: number) => void;
  onCraft: (recipeId: string) => void;
  onSelectBuildType: (type: BuildingType | null) => void;
  onUpdateCustomization: (patch: Partial<PlayerCustomization>) => void;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onSaveGame: () => void;
  onUpgradeSkill: (skillId: string) => void;
  onClaimQuest: (questId: string) => void;
  onClaimChallenge: (challengeId: string) => void;
  onTriggerFortressEnding: () => void;
  onForceRefresh: () => void;
}

const HUB_TABS: { id: ActivePanel; labelKey: string }[] = [
  { id: 'inventory', labelKey: 'tab_backpack' },
  { id: 'crafting', labelKey: 'tab_craft' },
  { id: 'building', labelKey: 'tab_build' },
  { id: 'map', labelKey: 'tab_map' },
  { id: 'missions', labelKey: 'panel_missions' },
  { id: 'challenges', labelKey: 'tab_challenges' },
  { id: 'skills', labelKey: 'panel_skills' },
  { id: 'rankings', labelKey: 'rankings' },
  { id: 'customization', labelKey: 'customize' },
  { id: 'settings', labelKey: 'settings' },
];

export const GamePanels: React.FC<GamePanelsProps> = ({
  panel,
  world,
  settings,
  gameMode,
  activeNpc,
  buildModeType,
  onSwitchPanel,
  onClosePanel,
  onCloseNpc,
  onUseSlot,
  onUnequipSlot,
  onMoveSlot,
  onSplitSlot,
  onSortInventory,
  onDropSlot,
  onCraft,
  onSelectBuildType,
  onUpdateCustomization,
  onUpdateSettings,
  onSaveGame,
  onUpgradeSkill,
  onClaimQuest,
  onClaimChallenge,
  onTriggerFortressEnding,
  onForceRefresh,
}) => {
  const lang = settings.language;
  const [selectedInvIdx, setSelectedInvIdx] = useState<number | null>(null);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [moveFromIdx, setMoveFromIdx] = useState<number | null>(null);
  const [invFilter, setInvFilter] = useState<string>('all');
  const [craftFilter, setCraftFilter] = useState<string>('all');
  const [rankings, setRankings] = useState<RankingEntry[]>([]);
  const fullMapRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (panel === 'rankings') {
      submitRanking(world, gameMode).then((list) => {
        if (list.length > 0) setRankings(list);
        else fetchRankings().then(setRankings);
      });
    }
  }, [panel, world, gameMode]);

  useEffect(() => {
    if (panel !== 'map') return;
    const c = fullMapRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    const w = c.width;
    const h = c.height;
    const scale = w / WORLD_SIZE;

    ctx.clearRect(0, 0, w, h);
    for (const reg of Object.values(REGIONS)) {
      const b = reg.bounds;
      ctx.fillStyle = reg.groundColor;
      ctx.fillRect(b.x1 * scale, b.y1 * scale, (b.x2 - b.x1) * scale, (b.y2 - b.y1) * scale);
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 1;
      ctx.strokeRect(b.x1 * scale, b.y1 * scale, (b.x2 - b.x1) * scale, (b.y2 - b.y1) * scale);
    }

    const cellW = w / FOG_GRID_SIZE;
    const cellH = h / FOG_GRID_SIZE;
    ctx.fillStyle = 'rgba(9, 11, 14, 0.85)';
    for (let cy = 0; cy < FOG_GRID_SIZE; cy++) {
      for (let cx = 0; cx < FOG_GRID_SIZE; cx++) {
        if (world.fogExplored[cy * FOG_GRID_SIZE + cx] === 0) {
          ctx.fillRect(cx * cellW, cy * cellH, cellW + 0.5, cellH + 0.5);
        }
      }
    }

    ctx.font = '600 12px "DM Sans", sans-serif';
    ctx.textAlign = 'center';
    for (const reg of Object.values(REGIONS)) {
      const b = reg.bounds;
      const cx = ((b.x1 + b.x2) / 2) * scale;
      const cy = (b.y1 + 140) * scale;
      const unlocked = world.player.unlockedRegions.includes(reg.id);
      ctx.fillStyle = unlocked ? 'rgba(255,255,255,0.88)' : 'rgba(248,113,113,0.9)';
      ctx.fillText(
        `${t(lang, `region_${reg.id}`)}${unlocked ? '' : ` (Lv ${reg.unlockLevel})`}`,
        cx,
        cy
      );
    }

    ctx.fillStyle = '#f59e0b';
    for (const b of world.buildings) {
      ctx.fillRect(b.x * scale - 2, b.y * scale - 2, 4, 4);
    }

    for (const poi of world.pois) {
      if (!poi.discovered && !(world.rescueReady && poi.kind === 'helipad')) continue;
      const isHeli = poi.kind === 'helipad';
      const isRadio = poi.kind === 'radio_tower';
      ctx.fillStyle = isHeli ? '#22c55e' : isRadio ? '#fbbf24' : poi.looted ? '#94a3b8' : '#38bdf8';
      ctx.beginPath();
      ctx.arc(poi.x * scale, poi.y * scale, isHeli ? 5.5 : 4, 0, Math.PI * 2);
      ctx.fill();
      if (isHeli) {
        ctx.strokeStyle = '#bbf7d0';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(poi.x * scale, poi.y * scale, 8.5, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    for (const npc of world.npcs) {
      ctx.fillStyle = npc.recruited ? '#34d399' : '#fde047';
      ctx.beginPath();
      ctx.arc(npc.x * scale, npc.y * scale, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(world.player.x * scale, world.player.y * scale, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2;
    ctx.stroke();
  }, [panel, world, lang]);

  if (activeNpc) {
    const canHelp =
      activeNpc.role === 'injured' &&
      !activeNpc.helped &&
      (countItem(world, 'medkit') > 0 || countItem(world, 'herb') >= 2);
    const canRecruit = !activeNpc.recruited && (activeNpc.trust >= 50 || activeNpc.helped);

    const handleHelp = () => {
      if (countItem(world, 'medkit') > 0) removeItem(world, 'medkit', 1);
      else if (countItem(world, 'herb') >= 2) removeItem(world, 'herb', 2);
      else return;
      activeNpc.helped = true;
      activeNpc.trust = Math.min(100, activeNpc.trust + 45);
      grantXp(world, 45);
      advanceQuest(world, 'help_npc', 1);
      onForceRefresh();
    };

    const handleTrade = (tradeId: string) => {
      const tr = activeNpc.trades.find((x) => x.id === tradeId);
      if (!tr) return;
      if (countItem(world, tr.giveItemId) < tr.giveQty) return;
      removeItem(world, tr.giveItemId, tr.giveQty);
      addItem(world, tr.receiveItemId, tr.receiveQty);
      activeNpc.trust = Math.min(100, activeNpc.trust + 12);
      grantXp(world, 15);
      onForceRefresh();
    };

    const handleRecruit = () => {
      if (!canRecruit) return;
      activeNpc.recruited = true;
      world.player.stats.npcsRecruited += 1;
      advanceQuest(world, 'help_npc', 1);
      grantXp(world, 55);
      onForceRefresh();
    };

    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-4">
        <div className="w-full max-w-lg bg-[#14181f] border border-white/15 rounded-lg p-6 shadow-2xl space-y-4">
          <div className="flex items-start justify-between border-b border-white/10 pb-3">
            <div>
              <h3 className="font-display text-2xl font-bold text-stone-100">{activeNpc.name}</h3>
              <p className="text-xs text-stone-400">
                {t(lang, `npc_role_${activeNpc.role}`)} · {t(lang, 'npc_trust')}:{' '}
                <span className="font-mono-num text-amber-400">{activeNpc.trust}/100</span>
                {activeNpc.recruited && ` · ${t(lang, 'npc_recruited')}`}
              </p>
            </div>
            <button onClick={onCloseNpc} className="p-1.5 text-stone-400 hover:text-white cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>

          <p className="text-sm text-stone-200 leading-relaxed bg-[#0e1116] p-3.5 rounded border border-white/10">
            “{t(lang, `npc_greet_${activeNpc.role}`)}”
          </p>

          {activeNpc.role === 'injured' && !activeNpc.helped && (
            <div className="flex items-center justify-between bg-red-950/30 border border-red-500/30 p-3 rounded">
              <span className="text-xs text-red-200">1× {t(lang, 'item_medkit')} / 2× {t(lang, 'item_herb')}</span>
              <button
                onClick={handleHelp}
                disabled={!canHelp}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-red-600 hover:bg-red-500 disabled:opacity-40 text-white text-xs font-medium rounded cursor-pointer"
              >
                <HeartHandshake className="w-4 h-4" />
                {t(lang, 'helpNpc')}
              </button>
            </div>
          )}

          <div className="space-y-2">
            <h4 className="text-xs font-semibold text-stone-400 uppercase tracking-wider">{t(lang, 'trade')}</h4>
            {activeNpc.trades.map((tr) => {
              const hasQty = countItem(world, tr.giveItemId) >= tr.giveQty;
              return (
                <div key={tr.id} className="flex items-center justify-between bg-[#0e1116] border border-white/10 px-3 py-2 rounded">
                  <div className="flex items-center gap-3 text-xs text-stone-200">
                    <span className="flex items-center gap-1.5">
                      <ItemIcon id={tr.giveItemId} className="w-4 h-4" />
                      <span className="font-mono-num">{tr.giveQty}×</span> {t(lang, `item_${tr.giveItemId}`)}
                    </span>
                    <span className="text-stone-500">→</span>
                    <span className="flex items-center gap-1.5 text-emerald-300">
                      <ItemIcon id={tr.receiveItemId} className="w-4 h-4" />
                      <span className="font-mono-num">{tr.receiveQty}×</span> {t(lang, `item_${tr.receiveItemId}`)}
                    </span>
                  </div>
                  <button
                    onClick={() => handleTrade(tr.id)}
                    disabled={!hasQty}
                    className="px-3 py-1 bg-amber-600 hover:bg-amber-500 disabled:opacity-35 text-white text-xs font-medium rounded cursor-pointer"
                  >
                    {t(lang, 'trade')}
                  </button>
                </div>
              );
            })}
          </div>

          {!activeNpc.recruited && (
            <div className="pt-2 border-t border-white/10 flex justify-end">
              <button
                onClick={handleRecruit}
                disabled={!canRecruit}
                className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-sm font-medium rounded cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                {t(lang, 'recruit')} {!canRecruit && `(${t(lang, 'npc_trust')} 50+)`}
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (panel === 'none') return null;

  const exploredPct = Math.round(
    (world.fogExplored.reduce((a, b) => a + b, 0) / world.fogExplored.length) * 100
  );
  const selectedSlot = selectedInvIdx !== null ? world.player.inventory[selectedInvIdx] : null;
  const selectedItemDef = selectedSlot ? ITEMS[selectedSlot.itemId] : null;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/60 p-3 md:p-6 pointer-events-auto">
      <div className="w-full max-w-5xl max-h-[88vh] flex flex-col bg-[#14181f] border border-amber-500/25 rounded-xl shadow-2xl overflow-hidden">
        {/* Unified Hub Navigation Tabs */}
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-white/10 bg-[#0f1318]">
          <div className="flex items-center gap-1 overflow-x-auto">
            {HUB_TABS.map((tab) => {
              const active = panel === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => onSwitchPanel(tab.id)}
                  className={`px-3 py-1.5 rounded text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-amber-600 text-white'
                      : 'text-stone-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {t(lang, tab.labelKey)}
                  {tab.id === 'skills' && world.player.skillPoints > 0 && ` (+${world.player.skillPoints})`}
                </button>
              );
            })}
          </div>

          <button
            onClick={onClosePanel}
            className="p-1.5 text-stone-400 hover:text-white rounded hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 md:p-6">
          {/* INVENTORY */}
          {panel === 'inventory' && (() => {
            const maxSlots = getMaxSlots(world);
            const usedSlots = world.player.inventory.filter((s) => s !== null).length;
            const activeTool = getEquippedToolPower(world);
            const armorPct = Math.round(((world.player.equipped.clothing && ITEMS[world.player.equipped.clothing]?.armor) || 0) * 2.5);
            const draggedItemDef =
              dragIdx !== null && world.player.inventory[dragIdx]
                ? ITEMS[world.player.inventory[dragIdx]!.itemId]
                : null;

            const renderSlotButton = (idx: number, isHotbar: boolean) => {
              const slot = world.player.inventory[idx];
              const def = slot ? ITEMS[slot.itemId] : null;
              const dimmed = invFilter !== 'all' && def && def.category !== invFilter;
              const isSelected = selectedInvIdx === idx;
              const isMoveSource = moveFromIdx === idx;
              const isActiveThrowable =
                slot && def?.stackable && world.player.equipped.tool === slot.itemId;

              return (
                <button
                  key={idx}
                  type="button"
                  draggable={Boolean(slot)}
                  onDragStart={() => setDragIdx(idx)}
                  onDragEnd={() => setDragIdx(null)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (dragIdx !== null && dragIdx !== idx) {
                      onMoveSlot(dragIdx, idx);
                      setSelectedInvIdx(idx);
                    }
                    setDragIdx(null);
                  }}
                  onClick={() => {
                    if (moveFromIdx !== null) {
                      if (moveFromIdx !== idx) {
                        onMoveSlot(moveFromIdx, idx);
                        setSelectedInvIdx(idx);
                      }
                      setMoveFromIdx(null);
                    } else {
                      setSelectedInvIdx(idx);
                    }
                  }}
                  onDoubleClick={() => {
                    if (slot) {
                      onUseSlot(idx);
                    }
                  }}
                  title={slot ? t(lang, `item_${slot.itemId}`) : t(lang, 'emptySlot')}
                  className={`relative aspect-square rounded-lg border flex flex-col items-center justify-center p-1.5 transition-all cursor-pointer select-none ${
                    isMoveSource
                      ? 'border-sky-400 bg-sky-500/20 ring-1 ring-sky-400'
                      : isSelected
                      ? 'border-amber-500 bg-amber-500/15'
                      : isActiveThrowable
                      ? 'border-emerald-500/70 bg-emerald-950/30'
                      : 'border-white/10 bg-[#0e1116] hover:border-white/30'
                  } ${dimmed ? 'opacity-25' : ''}`}
                >
                  {isHotbar && (
                    <span className="absolute top-1 left-1.5 text-[10px] font-mono-num text-stone-500">
                      {idx + 1}
                    </span>
                  )}
                  {slot && (
                    <>
                      <ItemIcon id={slot.itemId} className={isHotbar ? 'w-9 h-9' : 'w-8 h-8'} />
                      <span className="absolute bottom-1 right-1.5 text-[11px] font-mono-num font-semibold text-stone-100 leading-none">
                        {slot.quantity > 1 ? `×${slot.quantity}` : ''}
                      </span>
                    </>
                  )}
                </button>
              );
            };

            const getEquipStatSummary = (itemId: string) => {
              const d = ITEMS[itemId];
              if (!d) return '';
              const parts: string[] = [];
              if (d.power) parts.push(`${t(lang, 'statsAttack')} ${d.power}`);
              if (d.armor) parts.push(`${t(lang, 'statsArmor')} ${Math.round(d.armor * 2.5)}%`);
              if (d.extraSlots) parts.push(`+${d.extraSlots} ${t(lang, 'statsSlots')}`);
              return parts.join(' · ');
            };

            const statChips: { label: string; value: string; tone?: string }[] = [];
            if (selectedItemDef) {
              if (selectedItemDef.power) {
                statChips.push({ label: t(lang, 'statsAttack'), value: `${selectedItemDef.power}`, tone: 'text-amber-400' });
              }
              if (selectedItemDef.armor) {
                statChips.push({
                  label: t(lang, 'statsArmor'),
                  value: `${Math.round(selectedItemDef.armor * 2.5)}%`,
                  tone: 'text-sky-400',
                });
              }
              if (selectedItemDef.warmth) {
                statChips.push({ label: t(lang, 'statsWarmth'), value: `+${selectedItemDef.warmth}°C`, tone: 'text-orange-300' });
              }
              if (selectedItemDef.cooling) {
                statChips.push({ label: t(lang, 'statsCooling'), value: `-${selectedItemDef.cooling}°C`, tone: 'text-cyan-300' });
              }
              if (selectedItemDef.extraSlots) {
                statChips.push({ label: t(lang, 'statsSlots'), value: `+${selectedItemDef.extraSlots}`, tone: 'text-emerald-400' });
              }
              if (selectedItemDef.restoreHealth) {
                statChips.push({
                  label: t(lang, 'statsHealthRestore'),
                  value: `${selectedItemDef.restoreHealth > 0 ? '+' : ''}${selectedItemDef.restoreHealth}`,
                  tone: selectedItemDef.restoreHealth > 0 ? 'text-emerald-400' : 'text-red-400',
                });
              }
              if (selectedItemDef.restoreHunger) {
                statChips.push({ label: t(lang, 'statsHungerRestore'), value: `+${selectedItemDef.restoreHunger}`, tone: 'text-amber-300' });
              }
              if (selectedItemDef.restoreThirst) {
                statChips.push({ label: t(lang, 'statsThirstRestore'), value: `+${selectedItemDef.restoreThirst}`, tone: 'text-sky-300' });
              }
              if (selectedItemDef.restoreEnergy) {
                statChips.push({ label: t(lang, 'statsEnergyRestore'), value: `+${selectedItemDef.restoreEnergy}`, tone: 'text-lime-300' });
              }
            }

            return (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* LEFT COLUMN: Equipped Gear + Live Combat/Capacity Summary */}
                <div className="lg:col-span-4 space-y-3">
                  <div className="bg-[#0e1116] border border-white/10 rounded-lg p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-semibold text-stone-300 uppercase tracking-wider">
                        {t(lang, 'equippedSlot')}
                      </h3>
                      <span className="text-xs font-mono-num text-stone-400">
                        {t(lang, 'bagCapacity')}: <strong className="text-amber-400">{usedSlots}/{maxSlots}</strong>
                      </span>
                    </div>

                    {(['tool', 'clothing', 'backpack'] as const).map((eq) => {
                      const eqId = world.player.equipped[eq];
                      const canDropHere = Boolean(draggedItemDef && draggedItemDef.equipSlot === eq);
                      const EmptyIcon = eq === 'tool' ? Sword : eq === 'clothing' ? Shield : Backpack;

                      return (
                        <div
                          key={eq}
                          onDragOver={(e) => {
                            if (canDropHere) e.preventDefault();
                          }}
                          onDrop={(e) => {
                            e.preventDefault();
                            if (dragIdx !== null && canDropHere) {
                              onUseSlot(dragIdx);
                            }
                            setDragIdx(null);
                          }}
                          className={`flex items-center gap-3 p-2.5 rounded-lg border transition-colors ${
                            canDropHere
                              ? 'border-amber-400 bg-amber-500/15'
                              : eqId
                              ? 'border-white/12 bg-[#141921]'
                              : 'border-white/5 bg-[#0b0e13]'
                          }`}
                        >
                          <div className="w-12 h-12 rounded-md bg-[#19202a] border border-white/10 flex items-center justify-center shrink-0">
                            {eqId ? (
                              <ItemIcon id={eqId} className="w-9 h-9" />
                            ) : (
                              <EmptyIcon className="w-5 h-5 text-stone-600" />
                            )}
                          </div>

                          <div className="flex-1 min-w-0">
                            <p className="text-[11px] text-stone-400">{t(lang, `slot_${eq}`)}</p>
                            {eqId ? (
                              <>
                                <p className="text-xs font-semibold text-stone-100 truncate">
                                  {t(lang, `item_${eqId}`)}
                                </p>
                                <p className="text-[11px] font-mono-num text-amber-300/90 truncate">
                                  {getEquipStatSummary(eqId)}
                                </p>
                              </>
                            ) : (
                              <p className="text-xs text-stone-500 italic">{t(lang, 'emptySlot')}</p>
                            )}
                          </div>

                          {eqId && (
                            <button
                              type="button"
                              onClick={() => onUnequipSlot(eq)}
                              className="px-2.5 py-1.5 bg-white/8 hover:bg-red-900/50 border border-white/10 hover:border-red-500/40 text-stone-200 hover:text-red-200 text-[11px] font-medium rounded cursor-pointer whitespace-nowrap shrink-0"
                            >
                              {t(lang, 'unequip')}
                            </button>
                          )}
                        </div>
                      );
                    })}

                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/10 text-xs">
                      <div className="bg-[#141921] rounded p-2.5 border border-white/5">
                        <span className="text-[11px] text-stone-400 block">{t(lang, 'combatPower')}</span>
                        <span className="font-mono-num text-base font-bold text-amber-400">
                          {Math.round(activeTool.power)}
                        </span>
                      </div>
                      <div className="bg-[#141921] rounded p-2.5 border border-white/5">
                        <span className="text-[11px] text-stone-400 block">{t(lang, 'defenseArmor')}</span>
                        <span className="font-mono-num text-base font-bold text-sky-400">{armorPct}%</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* CENTER COLUMN: Hotbar (1–5) + Backpack Grid + Sort & Filter */}
                <div className="lg:col-span-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1 p-1 bg-[#0e1116] rounded-md border border-white/10">
                      {(['all', 'tool', 'equipment', 'consumable', 'resource'] as const).map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setInvFilter(cat)}
                          className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                            invFilter === cat ? 'bg-amber-600 text-white' : 'text-stone-400 hover:text-white'
                          }`}
                        >
                          {t(lang, cat === 'all' ? 'cat_all' : cat === 'tool' ? 'cat_tools' : `cat_${cat}`)}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onSortInventory();
                        setSelectedInvIdx(null);
                        setMoveFromIdx(null);
                      }}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-[#0e1116] hover:bg-white/10 border border-white/15 rounded-md text-xs font-medium text-stone-200 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <ArrowUpDown className="w-3.5 h-3.5 text-amber-400" />
                      {t(lang, 'sortBag')}
                    </button>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-stone-400">
                    <span>{t(lang, 'dragDropHint')}</span>
                    {moveFromIdx !== null && (
                      <button
                        type="button"
                        onClick={() => setMoveFromIdx(null)}
                        className="text-sky-300 hover:text-sky-200 font-medium cursor-pointer whitespace-nowrap"
                      >
                        {t(lang, 'cancelMove')}
                      </button>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-[11px] font-semibold text-amber-400/90 uppercase tracking-wider">
                      {t(lang, 'hotbarSlots')}
                    </p>
                    <div className="grid grid-cols-5 gap-2">
                      {[0, 1, 2, 3, 4].map((idx) => renderSlotButton(idx, true))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-[11px] font-semibold text-stone-400 uppercase tracking-wider">
                      {t(lang, 'backpackSlots')}
                    </p>
                    <div className="grid grid-cols-5 sm:grid-cols-6 gap-2">
                      {world.player.inventory.slice(5).map((_, offset) => renderSlotButton(offset + 5, false))}
                    </div>
                  </div>
                </div>

                {/* RIGHT COLUMN: Detailed Item Inspector & Actions */}
                <div className="lg:col-span-3">
                  {selectedSlot && selectedItemDef && selectedInvIdx !== null ? (
                    <div className="bg-[#0e1116] border border-white/10 rounded-lg p-4 space-y-3.5">
                      <div className="w-20 h-20 rounded-xl bg-[#161c24] border border-amber-500/25 flex items-center justify-center mx-auto">
                        <ItemIcon id={selectedSlot.itemId} className="w-16 h-16" />
                      </div>

                      <div className="text-center space-y-1">
                        <h4 className="text-sm font-bold text-stone-100">
                          {t(lang, `item_${selectedSlot.itemId}`)}
                        </h4>
                        <p className="text-xs text-stone-400 font-mono-num">
                          ×{selectedSlot.quantity}
                        </p>
                      </div>

                      <p className="text-xs text-stone-300 leading-relaxed">
                        {t(lang, `item_${selectedSlot.itemId}_desc`)}
                      </p>

                      {statChips.length > 0 && (
                        <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-white/10">
                          {statChips.map((st) => (
                            <div key={st.label} className="bg-[#141921] px-2.5 py-1.5 rounded border border-white/5 text-xs">
                              <span className="text-[10px] text-stone-400 block">{st.label}</span>
                              <span className={`font-mono-num font-semibold ${st.tone || 'text-stone-100'}`}>
                                {st.value}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="space-y-2 pt-1">
                        {(selectedItemDef.category === 'consumable' ||
                          selectedItemDef.id === 'herb' ||
                          selectedItemDef.equipSlot) && (
                          <button
                            type="button"
                            onClick={() => onUseSlot(selectedInvIdx)}
                            className="w-full px-3 py-2 bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold rounded cursor-pointer whitespace-nowrap"
                          >
                            {selectedItemDef.equipSlot ? t(lang, 'equip') : t(lang, 'use')}
                          </button>
                        )}

                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setMoveFromIdx(moveFromIdx === selectedInvIdx ? null : selectedInvIdx)
                            }
                            className={`flex-1 flex items-center justify-center gap-1 px-2.5 py-2 text-xs rounded border cursor-pointer whitespace-nowrap ${
                              moveFromIdx === selectedInvIdx
                                ? 'bg-sky-600 border-sky-400 text-white'
                                : 'bg-white/5 hover:bg-white/10 border-white/10 text-stone-200'
                            }`}
                          >
                            <Move className="w-3.5 h-3.5" />
                            {moveFromIdx === selectedInvIdx ? t(lang, 'cancelMove') : t(lang, 'moveSlot')}
                          </button>

                          {selectedSlot.quantity >= 2 && (
                            <button
                              type="button"
                              onClick={() => onSplitSlot(selectedInvIdx)}
                              className="flex items-center justify-center gap-1 px-2.5 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-stone-200 text-xs rounded cursor-pointer whitespace-nowrap"
                              title={t(lang, 'splitStack')}
                            >
                              <Scissors className="w-3.5 h-3.5" />
                              {t(lang, 'splitStack')}
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              onDropSlot(selectedInvIdx);
                              setSelectedInvIdx(null);
                              setMoveFromIdx(null);
                            }}
                            className="px-2.5 py-2 bg-white/5 hover:bg-red-900/50 border border-white/10 text-stone-300 hover:text-red-200 text-xs rounded cursor-pointer"
                            title={t(lang, 'drop')}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-[#0e1116] border border-white/10 rounded-lg p-5 text-center space-y-2 text-xs text-stone-400">
                      <Backpack className="w-8 h-8 text-stone-600 mx-auto" />
                      <p>{t(lang, 'dragDropHint')}</p>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {/* CRAFTING */}
          {panel === 'crafting' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex gap-1 p-1 bg-[#0e1116] rounded-md border border-white/10">
                  {(['all', 'tools', 'survival', 'equipment'] as const).map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setCraftFilter(cat)}
                      className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        craftFilter === cat ? 'bg-amber-600 text-white' : 'text-stone-400 hover:text-white'
                      }`}
                    >
                      {t(lang, `cat_${cat}`)}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-3 text-xs text-stone-400">
                  <span className={hasNearbyStation(world, 'campfire', 150) ? 'text-amber-400' : 'text-stone-500'}>
                    {t(lang, 'bld_campfire')}
                  </span>
                  <span>·</span>
                  <span className={hasNearbyStation(world, 'workbench', 160) ? 'text-emerald-400' : 'text-stone-500'}>
                    {t(lang, 'bld_workbench')}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {RECIPES.filter((r) => craftFilter === 'all' || r.category === craftFilter).map((rec) => {
                  const outDef = ITEMS[rec.outputItemId];
                  const unlocked = world.player.level >= rec.unlockLevel;
                  const stationOk =
                    (!rec.requiresCampfire || hasNearbyStation(world, 'campfire', 150)) &&
                    (!rec.requiresWorkbench || hasNearbyStation(world, 'workbench', 160));
                  const hasIng = rec.ingredients.every((i) => countItem(world, i.itemId) >= i.qty);
                  const hasSpace = canFitCraftedRecipe(world, rec.id);
                  const canCraft = unlocked && stationOk && hasIng && hasSpace;

                  const outStats: string[] = [];
                  if (outDef?.power) outStats.push(`${t(lang, 'statsAttack')} ${outDef.power}`);
                  if (outDef?.armor) outStats.push(`${t(lang, 'statsArmor')} ${Math.round(outDef.armor * 2.5)}%`);
                  if (outDef?.extraSlots) outStats.push(`+${outDef.extraSlots} ${t(lang, 'statsSlots')}`);
                  if (outDef?.restoreHealth) outStats.push(`${t(lang, 'statsHealthRestore')} +${outDef.restoreHealth}`);
                  if (outDef?.restoreHunger) outStats.push(`${t(lang, 'statsHungerRestore')} +${outDef.restoreHunger}`);
                  if (outDef?.restoreThirst) outStats.push(`${t(lang, 'statsThirstRestore')} +${outDef.restoreThirst}`);

                  return (
                    <div
                      key={rec.id}
                      className="flex flex-col justify-between bg-[#0e1116] border border-white/10 rounded-lg p-4 gap-3"
                    >
                      <div className="flex items-start gap-3.5">
                        <div className="w-16 h-16 rounded-lg bg-[#171c25] border border-white/12 flex items-center justify-center shrink-0">
                          <ItemIcon id={rec.outputItemId} className="w-12 h-12" />
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <h4 className="text-sm font-bold text-stone-100 truncate">
                              {t(lang, `item_${rec.outputItemId}`)} {rec.outputQty > 1 && `×${rec.outputQty}`}
                            </h4>
                            {outStats.length > 0 && (
                              <span className="text-[11px] font-mono-num text-amber-300 shrink-0">
                                {outStats.join(' · ')}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-stone-400 leading-snug">
                            {t(lang, `item_${rec.outputItemId}_desc`)}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-white/8">
                        <div className="flex flex-wrap gap-x-3.5 gap-y-1.5">
                          {rec.ingredients.map((ing) => {
                            const have = countItem(world, ing.itemId);
                            const ok = have >= ing.qty;
                            return (
                              <div
                                key={ing.itemId}
                                className={`flex items-center gap-1.5 text-xs ${
                                  ok ? 'text-stone-200' : 'text-red-400'
                                }`}
                              >
                                <ItemIcon id={ing.itemId} className="w-5 h-5 shrink-0" />
                                <span className="text-[11px] truncate max-w-[96px]">
                                  {t(lang, `item_${ing.itemId}`)}
                                </span>
                                <span className="font-mono-num font-semibold">
                                  {have}/{ing.qty}
                                </span>
                              </div>
                            );
                          })}
                        </div>

                        <button
                          onClick={() => onCraft(rec.id)}
                          disabled={!canCraft}
                          className="flex items-center gap-1.5 px-3.5 py-2 bg-amber-600 hover:bg-amber-500 disabled:opacity-35 text-white text-xs font-semibold rounded cursor-pointer whitespace-nowrap shrink-0"
                        >
                          {!unlocked ? (
                            <>
                              <Lock className="w-3.5 h-3.5" /> Lv {rec.unlockLevel}
                            </>
                          ) : !stationOk ? (
                            rec.requiresCampfire ? t(lang, 'station_campfire') : t(lang, 'station_workbench')
                          ) : hasIng && !hasSpace ? (
                            <>
                              <Lock className="w-3.5 h-3.5" /> {t(lang, 'bagFullCraft')}
                            </>
                          ) : (
                            <>
                              <Wrench className="w-3.5 h-3.5" /> {t(lang, 'craft')}
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* BUILDING */}
          {panel === 'building' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 bg-[#0e1116] border border-white/10 p-3.5 rounded-md">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-stone-400">{t(lang, 'cust_baseStyle')}:</span>
                  {(['rustic', 'fortified', 'scrap_modern'] as BaseStyle[]).map((st) => (
                    <button
                      key={st}
                      onClick={() => onUpdateCustomization({ baseStyle: st })}
                      className={`px-2.5 py-1 text-xs rounded border cursor-pointer whitespace-nowrap shrink-0 ${
                        world.customization.baseStyle === st
                          ? 'bg-amber-600/25 border-amber-500 text-amber-200'
                          : 'border-white/10 text-stone-300'
                      }`}
                    >
                      {t(lang, `style_${st}`)}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-stone-400">{t(lang, 'cust_baseTrim')}:</span>
                  {(
                    [
                      ['amber', '#d97706'],
                      ['olive', '#65a30d'],
                      ['slate', '#64748b'],
                      ['crimson', '#b91c1c'],
                    ] as [BaseTrimColor, string][]
                  ).map(([colKey, hex]) => (
                    <button
                      key={colKey}
                      onClick={() => onUpdateCustomization({ baseTrim: colKey })}
                      style={{ backgroundColor: hex }}
                      className={`w-5 h-5 rounded-sm border-2 cursor-pointer ${
                        world.customization.baseTrim === colKey ? 'border-white scale-110' : 'border-transparent'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {(Object.keys(BUILDINGS) as BuildingType[]).map((type) => {
                  const def = BUILDINGS[type];
                  const unlocked = world.player.level >= def.unlockLevel;
                  const canAfford = def.cost.every((c) => countItem(world, c.itemId) >= c.qty);
                  const active = buildModeType === type;

                  return (
                    <div
                      key={type}
                      className={`flex flex-col justify-between gap-3 bg-[#0e1116] border rounded-lg p-4 ${
                        active ? 'border-amber-500' : 'border-white/10'
                      }`}
                    >
                      <div className="flex items-start gap-3.5">
                        <div className="w-16 h-16 rounded-lg bg-[#171c25] border border-white/12 flex items-center justify-center shrink-0">
                          <ItemIcon id={type} className="w-12 h-12" />
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <h4 className="text-sm font-bold text-stone-100 truncate">{t(lang, `bld_${type}`)}</h4>
                            <span className="text-[11px] font-mono-num text-emerald-300 shrink-0">
                              {def.maxHp} HP
                            </span>
                          </div>
                          <p className="text-xs text-stone-400 leading-snug">{t(lang, `bld_${type}_desc`)}</p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-white/8">
                        <div className="flex flex-wrap gap-x-3.5 gap-y-1.5">
                          {def.cost.map((c) => {
                            const have = countItem(world, c.itemId);
                            const ok = have >= c.qty;
                            return (
                              <div
                                key={c.itemId}
                                className={`flex items-center gap-1.5 text-xs ${
                                  ok ? 'text-stone-200' : 'text-red-400'
                                }`}
                              >
                                <ItemIcon id={c.itemId} className="w-5 h-5 shrink-0" />
                                <span className="text-[11px] truncate max-w-[96px]">
                                  {t(lang, `item_${c.itemId}`)}
                                </span>
                                <span className="font-mono-num font-semibold">
                                  {have}/{c.qty}
                                </span>
                              </div>
                            );
                          })}
                        </div>

                        <button
                          onClick={() => {
                            onSelectBuildType(active ? null : type);
                            onClosePanel();
                          }}
                          disabled={!unlocked || !canAfford}
                          className="px-3.5 py-2 bg-amber-600 hover:bg-amber-500 disabled:opacity-35 text-white text-xs font-semibold rounded cursor-pointer whitespace-nowrap shrink-0"
                        >
                          {!unlocked ? `Lv ${def.unlockLevel}` : t(lang, 'place')}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* WORLD MAP */}
          {panel === 'map' && (
            <div className="flex flex-col md:flex-row gap-6 items-start">
              <canvas
                ref={fullMapRef}
                width={500}
                height={500}
                className="w-full max-w-[480px] aspect-square rounded border border-white/15 bg-[#090b0d]"
              />
              <div className="flex-1 space-y-4 w-full">
                <div className="bg-[#0e1116] border border-white/10 p-4 rounded-md space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-stone-400">{t(lang, 'exploredPct')}</span>
                    <span className="font-mono-num text-amber-400 font-semibold">{exploredPct}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-400">{t(lang, 'discoveredPois')}</span>
                    <span className="font-mono-num text-stone-100">
                      {world.pois.filter((p) => p.discovered).length} / {world.pois.length}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-400">{t(lang, 'zombiesKilled')}</span>
                    <span className="font-mono-num text-red-400 font-semibold">{world.player.stats.zombiesKilled}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-400">{t(lang, 'alphasKilled')}</span>
                    <span className="font-mono-num text-amber-300 font-semibold">{world.player.stats.alphasKilled || 0}</span>
                  </div>
                </div>

                <div className="space-y-2">
                  {Object.values(REGIONS).map((r) => {
                    const unlocked = world.player.unlockedRegions.includes(r.id);
                    return (
                      <div
                        key={r.id}
                        className="flex items-center justify-between px-3.5 py-2.5 bg-[#0e1116] border border-white/10 rounded text-xs"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="w-3 h-3 rounded-sm border border-white/20" style={{ backgroundColor: r.groundColor }} />
                          <span className="font-medium text-stone-200">{t(lang, `region_${r.id}`)}</span>
                        </div>
                        <span className={unlocked ? 'text-emerald-400' : 'text-red-400'}>
                          {unlocked ? '✓' : `Lv ${r.unlockLevel}${r.requiredItem ? ` + ${t(lang, `item_${r.requiredItem}`)}` : ''}`}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* MISSIONS & SETTLEMENT */}
          {panel === 'missions' && (
            <div className="space-y-6">
              <div className="space-y-3">
                {world.quests.map((q) => (
                  <div
                    key={q.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#0e1116] border border-white/10 p-4 rounded-md"
                  >
                    <div className="space-y-1">
                      <h4 className="text-sm font-semibold text-stone-100">{t(lang, q.titleKey)}</h4>
                      <p className="text-xs text-stone-400">{t(lang, q.descKey)}</p>
                      <div className="flex items-center gap-3 text-xs font-mono-num pt-1">
                        <span className="text-amber-400">
                          {q.progress} / {q.targetCount}
                        </span>
                        <span className="text-stone-500">·</span>
                        <span className="text-emerald-400">+{q.rewardXp} XP</span>
                      </div>
                    </div>

                    {q.claimed ? (
                      <span className="flex items-center gap-1 text-xs text-emerald-400 font-medium">
                        <Check className="w-4 h-4" /> ✓
                      </span>
                    ) : q.completed ? (
                      <button
                        onClick={() => onClaimQuest(q.id)}
                        className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded cursor-pointer whitespace-nowrap"
                      >
                        {t(lang, 'claimReward')}
                      </button>
                    ) : null}
                  </div>
                ))}
              </div>

              <div className="border-t border-white/10 pt-4">
                <h3 className="text-xs font-semibold text-stone-400 uppercase tracking-wider mb-3">
                  {t(lang, 'settlementCount')}: {world.npcs.filter((n) => n.recruited).length}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {world.npcs.map((n) => (
                    <div key={n.id} className="flex items-center justify-between bg-[#0e1116] border border-white/10 px-3.5 py-2.5 rounded text-xs">
                      <div>
                        <span className="font-semibold text-stone-100">{n.name}</span>
                        <span className="text-stone-500 mx-1.5">·</span>
                        <span className="text-stone-400">{t(lang, `npc_role_${n.role}`)}</span>
                      </div>
                      <span className={n.recruited ? 'text-emerald-400 font-medium' : 'text-amber-400 font-mono-num'}>
                        {n.recruited ? t(lang, 'npc_recruited') : `${t(lang, 'npc_trust')} ${n.trust}`}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* CHALLENGES & ENDINGS */}
          {panel === 'challenges' && (() => {
            const endingsDone = world.completedEndings || [];
            const fortressReady = canTriggerFortressEnding(world);
            const recruitedCount = world.npcs.filter((n) => n.recruited).length;
            const alphas = world.player.stats.alphasKilled || 0;

            return (
              <div className="space-y-6">
                {/* 3 Solo Mode Endings */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-amber-400 uppercase tracking-wider flex items-center gap-2">
                      <Compass className="w-4 h-4" />
                      {t(lang, 'endingsSection')}
                    </h3>
                    <span className="text-xs font-mono-num text-stone-400">
                      {t(lang, 'endingsUnlocked')}: <strong className="text-emerald-400">{endingsDone.length}/3</strong>
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                    {/* Ending 1: Rescue */}
                    <div className={`flex flex-col justify-between gap-3 rounded-lg border p-4 ${endingsDone.includes('rescue') ? 'bg-emerald-950/25 border-emerald-500/45' : 'bg-[#0e1116] border-white/10'}`}>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="p-2 rounded-md bg-emerald-500/15 text-emerald-400">
                            <PlaneTakeoff className="w-5 h-5" />
                          </span>
                          {endingsDone.includes('rescue') && (
                            <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1">
                              <Check className="w-4 h-4" /> ✓
                            </span>
                          )}
                        </div>
                        <h4 className="text-sm font-bold text-stone-100">{t(lang, 'ending_rescue_title')}</h4>
                        <p className="text-xs text-stone-400 leading-relaxed">{t(lang, 'ending_rescue_req')}</p>
                      </div>
                      <div className="pt-2 border-t border-white/10 text-[11px] font-mono-num text-stone-300">
                        {world.rescueReady ? (
                          <span className="text-emerald-400 font-semibold">● {t(lang, 'rescueReadyBanner')}</span>
                        ) : (
                          <span>{t(lang, 'day')} {world.day}/5 · {countItem(world, 'electronics')}/2 ⚡ · {countItem(world, 'metal')}/2</span>
                        )}
                      </div>
                    </div>

                    {/* Ending 2: Cure */}
                    <div className={`flex flex-col justify-between gap-3 rounded-lg border p-4 ${endingsDone.includes('cure') ? 'bg-sky-950/25 border-sky-500/45' : 'bg-[#0e1116] border-white/10'}`}>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="p-2 rounded-md bg-sky-500/15 text-sky-400">
                            <FlaskConical className="w-5 h-5" />
                          </span>
                          {endingsDone.includes('cure') && (
                            <span className="text-xs font-semibold text-sky-400 flex items-center gap-1">
                              <Check className="w-4 h-4" /> ✓
                            </span>
                          )}
                        </div>
                        <h4 className="text-sm font-bold text-stone-100">{t(lang, 'ending_cure_title')}</h4>
                        <p className="text-xs text-stone-400 leading-relaxed">{t(lang, 'ending_cure_req')}</p>
                      </div>
                      <div className="pt-2 border-t border-white/10 text-[11px] font-mono-num text-stone-300">
                        Alpha: {alphas}/1 · {t(lang, 'item_antidote')}: {countItem(world, 'antidote')}/2 · ⚡ {countItem(world, 'electronics')}/2
                      </div>
                    </div>

                    {/* Ending 3: Fortress */}
                    <div className={`flex flex-col justify-between gap-3 rounded-lg border p-4 ${endingsDone.includes('fortress') ? 'bg-amber-950/25 border-amber-500/45' : 'bg-[#0e1116] border-white/10'}`}>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="p-2 rounded-md bg-amber-500/15 text-amber-400">
                            <Shield className="w-5 h-5" />
                          </span>
                          {endingsDone.includes('fortress') && (
                            <span className="text-xs font-semibold text-amber-400 flex items-center gap-1">
                              <Check className="w-4 h-4" /> ✓
                            </span>
                          )}
                        </div>
                        <h4 className="text-sm font-bold text-stone-100">{t(lang, 'ending_fortress_title')}</h4>
                        <p className="text-xs text-stone-400 leading-relaxed">{t(lang, 'ending_fortress_req')}</p>
                      </div>
                      <div className="pt-2 border-t border-white/10 flex flex-col gap-2">
                        <span className="text-[11px] font-mono-num text-stone-300">
                          {t(lang, 'day')} {world.day}/6 · {world.buildings.length}/12 · NPC {recruitedCount}/3
                        </span>
                        {fortressReady && (
                          <button
                            type="button"
                            onClick={onTriggerFortressEnding}
                            className="w-full py-1.5 px-3 bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold rounded cursor-pointer"
                          >
                            {t(lang, 'activateEndingFortress')}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* 8 Survival Challenges */}
                <div className="space-y-3 border-t border-white/10 pt-5">
                  <h3 className="text-xs font-semibold text-stone-300 uppercase tracking-wider flex items-center gap-2">
                    <Award className="w-4 h-4 text-yellow-400" />
                    {t(lang, 'challengesSection')}
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {(world.challenges || []).map((ch) => {
                      const pct = Math.min(100, Math.round((ch.progress / ch.targetCount) * 100));
                      return (
                        <div
                          key={ch.id}
                          className={`flex flex-col justify-between gap-3 rounded-lg border p-4 ${
                            ch.claimed
                              ? 'bg-[#0c1110] border-emerald-500/30'
                              : ch.completed
                              ? 'bg-amber-950/20 border-amber-500/50'
                              : 'bg-[#0e1116] border-white/10'
                          }`}
                        >
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <h4 className="text-sm font-bold text-stone-100">{t(lang, ch.titleKey)}</h4>
                              <span className="text-xs font-mono-num text-amber-400 font-semibold">
                                {ch.progress}/{ch.targetCount}
                                {ch.secondaryTarget ? ` · ${world.player.stats.zombiesKilled}/${ch.secondaryTarget}` : ''}
                              </span>
                            </div>
                            <p className="text-xs text-stone-400">{t(lang, ch.descKey)}</p>
                            <div className="h-1.5 bg-white/10 rounded-full overflow-hidden mt-1">
                              <div
                                className={`h-full transition-all ${ch.completed ? 'bg-emerald-500' : 'bg-amber-500'}`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/8">
                            <div className="flex items-center gap-2 text-xs text-stone-300">
                              <span className="font-mono-num text-emerald-400 font-semibold">+{ch.rewardXp} XP</span>
                              {ch.rewardItems.map((ri) => (
                                <span key={ri.itemId} className="flex items-center gap-1 bg-white/5 px-1.5 py-0.5 rounded" title={t(lang, `item_${ri.itemId}`)}>
                                  <ItemIcon id={ri.itemId} className="w-4 h-4" />
                                  <span className="font-mono-num text-[11px]">×{ri.qty}</span>
                                </span>
                              ))}
                            </div>

                            {ch.claimed ? (
                              <span className="flex items-center gap-1 text-xs text-emerald-400 font-semibold">
                                <Check className="w-4 h-4" /> ✓
                              </span>
                            ) : ch.completed ? (
                              <button
                                type="button"
                                onClick={() => onClaimChallenge(ch.id)}
                                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded cursor-pointer whitespace-nowrap"
                              >
                                {t(lang, 'claimReward')}
                              </button>
                            ) : null}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })()}

          {/* SKILLS */}
          {panel === 'skills' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between bg-[#0e1116] border border-white/10 p-4 rounded-md">
                <div>
                  <p className="text-sm font-semibold text-stone-100">
                    {t(lang, 'level')} <span className="font-mono-num text-amber-400">{world.player.level}</span>
                  </p>
                  <p className="text-xs text-stone-400 font-mono-num">
                    {t(lang, 'xp')}: {world.player.xp} / {xpForNextLevel(world.player.level)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-stone-400">{t(lang, 'skillPoints')}</p>
                  <p className="text-xl font-bold font-mono-num text-amber-400">{world.player.skillPoints}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {SKILLS.map((sk) => {
                  const cur = world.player.skills[sk.id] || 0;
                  const maxed = cur >= sk.maxLevel;
                  const canBuy = !maxed && world.player.skillPoints >= sk.costPerLevel;
                  return (
                    <div key={sk.id} className="flex items-center justify-between gap-3 bg-[#0e1116] border border-white/10 p-4 rounded-md">
                      <div>
                        <h4 className="text-sm font-semibold text-stone-100">
                          {t(lang, sk.nameKey)}{' '}
                          <span className="font-mono-num text-amber-400 text-xs">
                            ({cur}/{sk.maxLevel})
                          </span>
                        </h4>
                        <p className="text-xs text-stone-400 mt-1">{t(lang, sk.descKey)}</p>
                      </div>
                      <button
                        onClick={() => onUpgradeSkill(sk.id)}
                        disabled={!canBuy}
                        className="flex items-center gap-1 px-3 py-2 bg-amber-600 hover:bg-amber-500 disabled:opacity-35 text-white text-xs font-semibold rounded cursor-pointer whitespace-nowrap"
                      >
                        <TrendingUp className="w-3.5 h-3.5" />
                        {maxed ? 'MAX' : t(lang, 'unlockSkill')}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* RANKINGS */}
          {panel === 'rankings' && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-yellow-400">
                <Trophy className="w-5 h-5" />
                <h3 className="font-display text-xl font-bold">{t(lang, 'panel_rankings')}</h3>
              </div>

              <div className="bg-[#0e1116] border border-white/10 rounded-md overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#181d25] text-stone-400 border-b border-white/10">
                    <tr>
                      <th className="py-2.5 px-3">{t(lang, 'rankPos')}</th>
                      <th className="py-2.5 px-3">{t(lang, 'rankPlayer')}</th>
                      <th className="py-2.5 px-3">{t(lang, 'rankScore')}</th>
                      <th className="py-2.5 px-3">{t(lang, 'rankDays')}</th>
                      <th className="py-2.5 px-3">{t(lang, 'rankKills')}</th>
                      <th className="py-2.5 px-3">{t(lang, 'rankMode')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 font-mono-num">
                    {rankings.map((r, i) => (
                      <tr key={r.id} className={r.id === world.runId ? 'bg-amber-500/10 text-amber-200' : 'text-stone-200'}>
                        <td className="py-2.5 px-3 text-amber-400 font-bold">{i + 1}</td>
                        <td className="py-2.5 px-3 font-sans font-semibold">{r.name}</td>
                        <td className="py-2.5 px-3 text-emerald-400 font-bold">{r.score}</td>
                        <td className="py-2.5 px-3">{r.days}</td>
                        <td className="py-2.5 px-3 text-red-400">{r.zombiesKilled}</td>
                        <td className="py-2.5 px-3 font-sans text-stone-400">{t(lang, `mode_${r.mode}`)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* CUSTOMIZATION */}
          {panel === 'customization' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
              <div className="space-y-3">
                <SurvivorPreview custom={world.customization} size={156} />
                <div className="bg-[#0e1116] border border-white/10 p-3 rounded text-xs">
                  <span className="text-stone-400 block">{t(lang, 'cust_class')}</span>
                  <span className="font-semibold text-emerald-300">
                    {t(lang, `class_${world.customization.survivorClass}`)}
                  </span>
                </div>
              </div>

              <div className="md:col-span-2 space-y-4">
                <div>
                  <label className="block text-xs text-stone-400 mb-1">{t(lang, 'cust_name')}</label>
                  <input
                    type="text"
                    maxLength={18}
                    value={world.customization.name}
                    onChange={(e) => onUpdateCustomization({ name: e.target.value })}
                    className="w-full px-3 py-2 bg-[#0e1116] border border-white/15 rounded text-sm text-stone-100"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-stone-400 mb-1.5">{t(lang, 'cust_shirt')}</label>
                    <div className="flex flex-wrap gap-2">
                      {['#4b5e46', '#78350f', '#334155', '#991b1b', '#0f766e', '#581c87'].map((col) => (
                        <button
                          key={col}
                          onClick={() => onUpdateCustomization({ shirtColor: col })}
                          style={{ backgroundColor: col }}
                          className={`w-7 h-7 rounded border-2 cursor-pointer ${
                            world.customization.shirtColor === col ? 'border-amber-400 scale-110' : 'border-white/20'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-stone-400 mb-1.5">{t(lang, 'cust_skin')}</label>
                    <div className="flex gap-2">
                      {['#f1c6a8', '#e0b494', '#b8835e', '#7c4f31'].map((col) => (
                        <button
                          key={col}
                          onClick={() => onUpdateCustomization({ skinTone: col })}
                          style={{ backgroundColor: col }}
                          className={`w-7 h-7 rounded border-2 cursor-pointer ${
                            world.customization.skinTone === col ? 'border-amber-400 scale-110' : 'border-white/20'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-stone-400 mb-1.5">{t(lang, 'cust_jacketStyle')}</label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {(['vest', 'hoodie', 'leather', 'armor'] as const).map((jk) => (
                      <button
                        key={jk}
                        onClick={() => onUpdateCustomization({ jacketStyle: jk })}
                        className={`px-2 py-2 text-xs rounded border cursor-pointer ${
                          world.customization.jacketStyle === jk
                            ? 'bg-amber-600/25 border-amber-500 text-amber-200'
                            : 'bg-[#0e1116] border-white/10 text-stone-300'
                        }`}
                      >
                        {t(lang, `jacket_${jk}`)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-stone-400 mb-1.5">{t(lang, 'cust_pants')}</label>
                    <div className="flex gap-2">
                      {['#2d3540', '#1c1917', '#3f3f46', '#4a3b2c', '#1e3a5f'].map((col) => (
                        <button
                          key={col}
                          onClick={() => onUpdateCustomization({ pantsColor: col })}
                          style={{ backgroundColor: col }}
                          className={`w-7 h-7 rounded border-2 cursor-pointer ${
                            world.customization.pantsColor === col ? 'border-amber-400 scale-110' : 'border-white/20'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-stone-400 mb-1.5">{t(lang, 'cust_hairColor')}</label>
                    <div className="flex gap-2">
                      {['#2b211a', '#78350f', '#d97706', '#e2e8f0', '#991b1b', '#0f172a'].map((hc) => (
                        <button
                          key={hc}
                          onClick={() => onUpdateCustomization({ hairColor: hc })}
                          style={{ backgroundColor: hc }}
                          className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                            world.customization.hairColor === hc ? 'border-amber-400 scale-110' : 'border-white/20'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs text-stone-400 mb-1">{t(lang, 'cust_hair')}</label>
                    <select
                      value={world.customization.hairStyle}
                      onChange={(e) =>
                        onUpdateCustomization({ hairStyle: e.target.value as PlayerCustomization['hairStyle'] })
                      }
                      className="w-full px-2.5 py-2 bg-[#0e1116] border border-white/15 rounded text-xs text-stone-100"
                    >
                      {(['short', 'mohawk', 'long', 'buzz', 'ponytail', 'spiky'] as const).map((hs) => (
                        <option key={hs} value={hs}>
                          {hs.charAt(0).toUpperCase() + hs.slice(1)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-stone-400 mb-1">{t(lang, 'cust_beard')}</label>
                    <select
                      value={world.customization.beard}
                      onChange={(e) =>
                        onUpdateCustomization({ beard: e.target.value as PlayerCustomization['beard'] })
                      }
                      className="w-full px-2.5 py-2 bg-[#0e1116] border border-white/15 rounded text-xs text-stone-100"
                    >
                      {(['none', 'stubble', 'full'] as const).map((b) => (
                        <option key={b} value={b}>
                          {t(lang, `beard_${b}`)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-stone-400 mb-1">{t(lang, 'cust_accessory')}</label>
                    <select
                      value={world.customization.accessory}
                      onChange={(e) =>
                        onUpdateCustomization({ accessory: e.target.value as PlayerCustomization['accessory'] })
                      }
                      className="w-full px-2.5 py-2 bg-[#0e1116] border border-white/15 rounded text-xs text-stone-100"
                    >
                      {(['none', 'goggles', 'cap', 'bandana', 'gas_mask', 'helmet', 'eyepatch'] as const).map((acc) => (
                        <option key={acc} value={acc}>
                          {t(lang, `acc_${acc}`)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-stone-400 mb-1.5">{t(lang, 'cust_baseStyle')}</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['rustic', 'fortified', 'scrap_modern'] as BaseStyle[]).map((st) => (
                      <button
                        key={st}
                        onClick={() => onUpdateCustomization({ baseStyle: st })}
                        className={`px-3 py-2 text-xs rounded border cursor-pointer ${
                          world.customization.baseStyle === st
                            ? 'bg-amber-600/25 border-amber-500 text-amber-200'
                            : 'bg-[#0e1116] border-white/10 text-stone-300'
                        }`}
                      >
                        {t(lang, `style_${st}`)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SETTINGS */}
          {panel === 'settings' && (
            <div className="max-w-md space-y-5">
              <div>
                <label className="block text-xs text-stone-400 mb-1.5">{t(lang, 'language')}</label>
                <div className="grid grid-cols-3 gap-2">
                  {LANGUAGES.map((l) => (
                    <button
                      key={l.code}
                      onClick={() => onUpdateSettings({ language: l.code as Language })}
                      className={`px-3 py-2 rounded text-xs font-medium border cursor-pointer ${
                        lang === l.code
                          ? 'bg-amber-600 border-amber-500 text-white'
                          : 'bg-[#0e1116] border-white/10 text-stone-300'
                      }`}
                    >
                      {l.native}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs text-stone-300 mb-1">
                  <span>{t(lang, 'volMaster')}</span>
                  <span className="font-mono-num">{Math.round(settings.masterVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.masterVolume}
                  onChange={(e) => onUpdateSettings({ masterVolume: parseFloat(e.target.value) })}
                  className="w-full accent-amber-500"
                />
              </div>

              {(
                [
                  ['musicEnabled', 'musicToggle'],
                  ['sfxEnabled', 'sfxToggle'],
                  ['showMinimap', 'minimapToggle'],
                  ['highQualityLighting', 'lightingToggle'],
                  ['autoSaveEnabled', 'autosaveToggle'],
                  ['showTutorial', 'tutorialToggle'],
                ] as const
              ).map(([field, labelKey]) => (
                <label key={field} className="flex items-center justify-between text-sm text-stone-200 cursor-pointer">
                  <span>{t(lang, labelKey)}</span>
                  <input
                    type="checkbox"
                    checked={settings[field]}
                    onChange={(e) => onUpdateSettings({ [field]: e.target.checked })}
                    className="w-4 h-4 accent-amber-500"
                  />
                </label>
              ))}

              <button
                onClick={onSaveGame}
                className="flex items-center gap-2 px-4 py-2.5 bg-amber-600 hover:bg-amber-500 text-white text-sm font-semibold rounded cursor-pointer"
              >
                <Save className="w-4 h-4" />
                {t(lang, 'saveGame')}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
