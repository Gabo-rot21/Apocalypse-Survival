import {
  BUILDINGS,
  FOG_GRID_SIZE,
  INITIAL_CHALLENGES,
  INITIAL_QUESTS,
  ITEMS,
  RECIPES,
  REGIONS,
  WORLD_SIZE,
  getRegionAt,
  xpForNextLevel,
} from './data';
import { soundEngine } from './audio';
import {
  BuildingType,
  EndingId,
  FloatingText,
  GameWorldState,
  GroundDecal,
  Particle,
  PlacedBuilding,
  Projectile,
  RegionId,
  ResourceNode,
  SlashEffect,
  TimePhase,
  WeatherType,
  WorldEntity,
  WorldNpc,
} from './types';
import { revealFogAround } from './worldGen';

const SAVE_KEY = 'apocalypse_survival_save_v2';

export function saveWorld(world: GameWorldState): boolean {
  try {
    world.lastSavedAt = Date.now();
    localStorage.setItem(SAVE_KEY, JSON.stringify(world));
    return true;
  } catch {
    return false;
  }
}

export function loadWorld(): GameWorldState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameWorldState;
    if (parsed?.player) {
      parsed.player.baseInventorySlots = Math.max(parsed.player.baseInventorySlots || 0, 23);
      ensureInventorySize(parsed);
      parsed.player.stats.alphasKilled = parsed.player.stats.alphasKilled || 0;
      parsed.player.stats.challengesCompleted = parsed.player.stats.challengesCompleted || 0;
      parsed.completedEndings = parsed.completedEndings || [];
      parsed.rescueReady = Boolean(parsed.rescueReady);
      parsed.zombieRespawnTimer = parsed.zombieRespawnTimer ?? 12;

      if (!Array.isArray(parsed.fogExplored) || parsed.fogExplored.length !== FOG_GRID_SIZE * FOG_GRID_SIZE) {
        parsed.fogExplored = new Array(FOG_GRID_SIZE * FOG_GRID_SIZE).fill(0);
        revealFogAround(parsed, parsed.player.x, parsed.player.y, 400);
      }

      if (!parsed.pois.some((p) => p.kind === 'helipad')) {
        const bCity = REGIONS.city.bounds;
        parsed.pois.push({
          id: `poi_helipad_mig`,
          kind: 'helipad',
          region: 'city',
          x: bCity.x1 + 0.84 * (bCity.x2 - bCity.x1),
          y: bCity.y1 + 0.84 * (bCity.y2 - bCity.y1),
          radius: 110,
          discovered: false,
          looted: false,
        });
      }

      const existingIds = new Set((parsed.quests || []).map((q) => q.id));
      for (const q of INITIAL_QUESTS) {
        if (!existingIds.has(q.id)) {
          parsed.quests.push({ ...q, rewardItems: q.rewardItems.map((it) => ({ ...it })) });
        }
      }
      for (const q of parsed.quests) {
        if (q.type === 'survive_days' && !q.completed) {
          q.progress = Math.max(q.progress, parsed.day || 1);
          if (q.progress >= q.targetCount) q.completed = true;
        }
      }

      parsed.challenges = parsed.challenges || [];
      const chIds = new Set(parsed.challenges.map((c) => c.id));
      for (const ch of INITIAL_CHALLENGES) {
        if (!chIds.has(ch.id)) {
          parsed.challenges.push({ ...ch, rewardItems: ch.rewardItems.map((it) => ({ ...it })) });
        }
      }
      syncChallenges(parsed);
    }
    return parsed;
  } catch {
    return null;
  }
}

export function hasSavedWorld(): boolean {
  return Boolean(localStorage.getItem(SAVE_KEY));
}

export function getTimePhase(timeOfDay: number): TimePhase {
  if (timeOfDay >= 0.22 && timeOfDay < 0.45) return 'morning';
  if (timeOfDay >= 0.45 && timeOfDay < 0.72) return 'noon';
  if (timeOfDay >= 0.72 && timeOfDay < 0.86) return 'sunset';
  return 'night';
}

export function getMaxSlots(world: GameWorldState): number {
  const bpId = world.player.equipped.backpack;
  const extra = bpId && ITEMS[bpId]?.extraSlots ? ITEMS[bpId].extraSlots! : 0;
  return world.player.baseInventorySlots + extra;
}

export function ensureInventorySize(world: GameWorldState) {
  const target = getMaxSlots(world);
  while (world.player.inventory.length < target) {
    world.player.inventory.push(null);
  }
  while (world.player.inventory.length > target && world.player.inventory[world.player.inventory.length - 1] === null) {
    world.player.inventory.pop();
  }
}

export function countItem(world: GameWorldState, itemId: string): number {
  let total = 0;
  for (const s of world.player.inventory) {
    if (s && s.itemId === itemId) total += s.quantity;
  }
  return total;
}

export function addItem(world: GameWorldState, itemId: string, qty: number): number {
  ensureInventorySize(world);
  const def = ITEMS[itemId];
  if (!def || qty <= 0) return qty;
  let remaining = qty;

  if (def.stackable) {
    for (let i = 0; i < world.player.inventory.length && remaining > 0; i++) {
      const slot = world.player.inventory[i];
      if (slot && slot.itemId === itemId && slot.quantity < def.maxStack) {
        const add = Math.min(remaining, def.maxStack - slot.quantity);
        slot.quantity += add;
        remaining -= add;
      }
    }
  }

  for (let i = 0; i < world.player.inventory.length && remaining > 0; i++) {
    if (!world.player.inventory[i]) {
      const add = def.stackable ? Math.min(remaining, def.maxStack) : 1;
      world.player.inventory[i] = { itemId, quantity: add };
      remaining -= add;
    }
  }
  return remaining;
}

export function removeItem(world: GameWorldState, itemId: string, qty: number): boolean {
  if (countItem(world, itemId) < qty) return false;
  let remaining = qty;
  for (let i = 0; i < world.player.inventory.length && remaining > 0; i++) {
    const slot = world.player.inventory[i];
    if (slot && slot.itemId === itemId) {
      const take = Math.min(remaining, slot.quantity);
      slot.quantity -= take;
      remaining -= take;
      if (slot.quantity <= 0) {
        world.player.inventory[i] = null;
      }
    }
  }
  return true;
}

export function grantXp(
  world: GameWorldState,
  amount: number,
  onFloat?: (x: number, y: number, text: string, color: string) => void
) {
  const p = world.player;
  p.xp += amount;
  let need = xpForNextLevel(p.level);
  while (p.xp >= need) {
    p.xp -= need;
    p.level += 1;
    p.skillPoints += 1;
    p.health = Math.min(p.maxHealth, p.health + 25);
    p.energy = p.maxEnergy;
    soundEngine.playUi('level');
    onFloat?.(p.x, p.y - 35, `LVL ${p.level}!`, '#fbbf24');
    for (const reg of Object.values(REGIONS)) {
      if (p.level >= reg.unlockLevel && !reg.requiredItem && !p.unlockedRegions.includes(reg.id)) {
        p.unlockedRegions.push(reg.id);
      }
    }
    need = xpForNextLevel(p.level);
  }
}

export function advanceTutorial(world: GameWorldState, expectedStep: number) {
  if (world.tutorialStep === expectedStep) {
    world.tutorialStep += 1;
    if (world.tutorialStep === 5) {
      grantXp(world, 50);
    }
    soundEngine.playUi('level');
  }
}

export function advanceQuest(
  world: GameWorldState,
  type: GameWorldState['quests'][number]['type'],
  amount = 1
) {
  for (const q of world.quests) {
    if (q.completed) continue;
    if (q.type === type) {
      q.progress = Math.min(q.targetCount, q.progress + amount);
      if (q.progress >= q.targetCount) {
        q.completed = true;
      }
    }
  }
  syncChallenges(world);
}

export function syncChallenges(world: GameWorldState) {
  if (!world.challenges) return;
  const s = world.player.stats;
  for (const ch of world.challenges) {
    if (ch.completed) continue;
    switch (ch.metric) {
      case 'days':
        ch.progress = Math.min(ch.targetCount, world.day);
        if (world.day >= ch.targetCount) ch.completed = true;
        break;
      case 'zombies':
        ch.progress = Math.min(ch.targetCount, s.zombiesKilled);
        if (s.zombiesKilled >= ch.targetCount) ch.completed = true;
        break;
      case 'alphas':
        ch.progress = Math.min(ch.targetCount, s.alphasKilled || 0);
        if ((s.alphasKilled || 0) >= ch.targetCount) ch.completed = true;
        break;
      case 'buildings':
        ch.progress = Math.min(ch.targetCount, s.structuresBuilt);
        if (s.structuresBuilt >= ch.targetCount) ch.completed = true;
        break;
      case 'pois':
        ch.progress = Math.min(ch.targetCount, s.poisDiscovered);
        if (s.poisDiscovered >= ch.targetCount) ch.completed = true;
        break;
      case 'npcs':
        ch.progress = Math.min(ch.targetCount, s.npcsRecruited);
        if (s.npcsRecruited >= ch.targetCount) ch.completed = true;
        break;
      case 'crafts':
        ch.progress = Math.min(ch.targetCount, s.itemsCrafted);
        if (s.itemsCrafted >= ch.targetCount) ch.completed = true;
        break;
      case 'legend':
        ch.progress = Math.min(ch.targetCount, world.day);
        if (world.day >= ch.targetCount && s.zombiesKilled >= (ch.secondaryTarget || 100)) {
          ch.completed = true;
        }
        break;
    }
  }
}

export function canTriggerFortressEnding(world: GameWorldState): boolean {
  const recruited = world.npcs.filter((n) => n.recruited).length;
  const hasTech = world.buildings.some((b) => b.type === 'watchtower' || b.type === 'generator');
  return world.day >= 6 && world.buildings.length >= 12 && recruited >= 3 && hasTech;
}

export function triggerEnding(
  world: GameWorldState,
  endingId: EndingId,
  onEnding?: (ending: EndingId) => void
) {
  world.completedEndings = world.completedEndings || [];
  const firstTime = !world.completedEndings.includes(endingId);
  if (firstTime) {
    world.completedEndings.push(endingId);
    grantXp(world, 500);
  }
  world.activeEnding = endingId;
  soundEngine.playUi('level');
  onEnding?.(endingId);
}

export function hasNearbyStation(world: GameWorldState, type: BuildingType, radius = 150): boolean {
  return world.buildings.some(
    (b) => b.type === type && Math.hypot(b.x - world.player.x, b.y - world.player.y) <= radius
  );
}

export function isPlayerUnderRoof(world: GameWorldState): boolean {
  return world.buildings.some(
    (b) => b.type === 'roof' && Math.hypot(b.x - world.player.x, b.y - world.player.y) <= 52
  );
}

export function useOrEquipSlot(world: GameWorldState, slotIndex: number): boolean {
  const slot = world.player.inventory[slotIndex];
  if (!slot) return false;
  const def = ITEMS[slot.itemId];
  if (!def) return false;

  if (def.category === 'consumable' || def.id === 'herb') {
    const p = world.player;
    if (def.restoreHealth) p.health = Math.max(0, Math.min(p.maxHealth, p.health + def.restoreHealth));
    if (def.restoreHunger) p.hunger = Math.min(p.maxHunger, p.hunger + def.restoreHunger);
    if (def.restoreThirst) p.thirst = Math.min(p.maxThirst, p.thirst + def.restoreThirst);
    if (def.restoreEnergy) p.energy = Math.min(p.maxEnergy, p.energy + def.restoreEnergy);
    slot.quantity -= 1;
    if (slot.quantity <= 0) world.player.inventory[slotIndex] = null;
    soundEngine.playUi('click');
    return true;
  }

  if (def.equipSlot) {
    const slotKey = def.equipSlot;
    const currentId = world.player.equipped[slotKey];

    // Stackable throwable (e.g. molotov): keep stack in bag, point equipped.tool to it
    if (def.stackable) {
      if (currentId && currentId !== def.id && !ITEMS[currentId]?.stackable) {
        const emptyIdx = world.player.inventory.findIndex((s) => s === null);
        if (emptyIdx === -1) return false;
        world.player.inventory[emptyIdx] = { itemId: currentId, quantity: 1 };
      }
      world.player.equipped[slotKey] = def.id;
      soundEngine.playUi('click');
      return true;
    }

    // Swapping backpacks: verify new capacity can hold existing items
    if (slotKey === 'backpack') {
      const nextExtra = def.extraSlots || 0;
      const nextCap = world.player.baseInventorySlots + nextExtra;
      const usedItems = world.player.inventory.filter((s, idx) => s !== null && idx !== slotIndex);
      if (usedItems.length + (currentId ? 1 : 0) > nextCap) {
        return false;
      }
      world.player.equipped.backpack = def.id;
      world.player.inventory[slotIndex] = null;
      // Compact items above nextCap if shrinking
      for (let i = nextCap; i < world.player.inventory.length; i++) {
        const extraItem = world.player.inventory[i];
        if (extraItem) {
          const freeIdx = world.player.inventory.findIndex((s, j) => s === null && j < nextCap);
          if (freeIdx !== -1) {
            world.player.inventory[freeIdx] = extraItem;
            world.player.inventory[i] = null;
          }
        }
      }
      if (currentId) {
        const targetIdx = slotIndex < nextCap ? slotIndex : world.player.inventory.findIndex((s, j) => s === null && j < nextCap);
        if (targetIdx !== -1) world.player.inventory[targetIdx] = { itemId: currentId, quantity: 1 };
      }
      ensureInventorySize(world);
      soundEngine.playUi('click');
      return true;
    }

    // Tool / Clothing swap
    world.player.equipped[slotKey] = def.id;
    if (currentId && !ITEMS[currentId]?.stackable && currentId !== def.id) {
      world.player.inventory[slotIndex] = { itemId: currentId, quantity: 1 };
    } else {
      world.player.inventory[slotIndex] = null;
    }

    if (def.id === 'clothes_hazmat' && world.player.level >= 4 && !world.player.unlockedRegions.includes('contaminated')) {
      world.player.unlockedRegions.push('contaminated');
    }
    soundEngine.playUi('click');
    return true;
  }
  return false;
}

export function unequipSlot(
  world: GameWorldState,
  slotKey: 'tool' | 'clothing' | 'backpack'
): { ok: boolean; reason?: 'empty' | 'no_space' } {
  const eqId = world.player.equipped[slotKey];
  if (!eqId) return { ok: false, reason: 'empty' };

  const def = ITEMS[eqId];
  if (def?.stackable) {
    world.player.equipped[slotKey] = null;
    soundEngine.playUi('click');
    return { ok: true };
  }

  if (slotKey === 'backpack') {
    const baseCap = world.player.baseInventorySlots;
    const occupied = world.player.inventory.filter((s) => s !== null);
    if (occupied.length + 1 > baseCap) {
      return { ok: false, reason: 'no_space' };
    }
    // Move any items above baseCap into free slots below baseCap
    for (let i = baseCap; i < world.player.inventory.length; i++) {
      const item = world.player.inventory[i];
      if (item) {
        const freeIdx = world.player.inventory.findIndex((s, j) => s === null && j < baseCap);
        if (freeIdx !== -1) {
          world.player.inventory[freeIdx] = item;
          world.player.inventory[i] = null;
        }
      }
    }
    const bagDest = world.player.inventory.findIndex((s, j) => s === null && j < baseCap);
    if (bagDest === -1) return { ok: false, reason: 'no_space' };
    world.player.inventory[bagDest] = { itemId: eqId, quantity: 1 };
    world.player.equipped.backpack = null;
    world.player.inventory.length = baseCap;
    soundEngine.playUi('click');
    return { ok: true };
  }

  const emptyIdx = world.player.inventory.findIndex((s) => s === null);
  if (emptyIdx === -1) {
    return { ok: false, reason: 'no_space' };
  }
  world.player.inventory[emptyIdx] = { itemId: eqId, quantity: 1 };
  world.player.equipped[slotKey] = null;
  soundEngine.playUi('click');
  return { ok: true };
}

export function moveInventorySlot(world: GameWorldState, fromIdx: number, toIdx: number): boolean {
  const inv = world.player.inventory;
  if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || fromIdx >= inv.length || toIdx >= inv.length) {
    return false;
  }
  const from = inv[fromIdx];
  const to = inv[toIdx];
  if (!from) return false;

  if (to && to.itemId === from.itemId) {
    const def = ITEMS[from.itemId];
    if (def?.stackable && to.quantity < def.maxStack) {
      const move = Math.min(from.quantity, def.maxStack - to.quantity);
      to.quantity += move;
      from.quantity -= move;
      if (from.quantity <= 0) inv[fromIdx] = null;
      soundEngine.playUi('click');
      return true;
    }
  }

  inv[toIdx] = from;
  inv[fromIdx] = to;
  soundEngine.playUi('click');
  return true;
}

export function splitInventorySlot(world: GameWorldState, idx: number): boolean {
  const inv = world.player.inventory;
  const slot = inv[idx];
  if (!slot || slot.quantity < 2) return false;
  const emptyIdx = inv.findIndex((s) => s === null);
  if (emptyIdx === -1) return false;
  const half = Math.floor(slot.quantity / 2);
  slot.quantity -= half;
  inv[emptyIdx] = { itemId: slot.itemId, quantity: half };
  soundEngine.playUi('click');
  return true;
}

export function sortInventory(world: GameWorldState) {
  const cap = getMaxSlots(world);
  const nonEmpty = world.player.inventory.filter((s): s is NonNullable<typeof s> => s !== null);
  const merged: NonNullable<(typeof world.player.inventory)[number]>[] = [];

  for (const s of nonEmpty) {
    const def = ITEMS[s.itemId];
    if (def?.stackable) {
      let rem = s.quantity;
      for (const m of merged) {
        if (m.itemId === s.itemId && m.quantity < def.maxStack) {
          const add = Math.min(rem, def.maxStack - m.quantity);
          m.quantity += add;
          rem -= add;
        }
      }
      if (rem > 0) merged.push({ itemId: s.itemId, quantity: rem });
    } else {
      merged.push({ ...s });
    }
  }

  const order: Record<string, number> = { tool: 0, equipment: 1, consumable: 2, resource: 3, building_kit: 4 };
  merged.sort((a, b) => {
    const ca = order[ITEMS[a.itemId]?.category || 'resource'] ?? 9;
    const cb = order[ITEMS[b.itemId]?.category || 'resource'] ?? 9;
    if (ca !== cb) return ca - cb;
    return a.itemId.localeCompare(b.itemId);
  });

  const next = Array(cap).fill(null) as (typeof world.player.inventory);
  for (let i = 0; i < Math.min(cap, merged.length); i++) {
    next[i] = merged[i];
  }
  world.player.inventory = next;
  soundEngine.playUi('click');
}

export function canFitCraftedRecipe(world: GameWorldState, recipeId: string): boolean {
  const rec = RECIPES.find((r) => r.id === recipeId);
  if (!rec) return false;
  const outDef = ITEMS[rec.outputItemId];
  if (!outDef) return false;
  ensureInventorySize(world);

  const sim = world.player.inventory.map((s) => (s ? { ...s } : null));
  for (const ing of rec.ingredients) {
    let rem = ing.qty;
    for (let i = 0; i < sim.length && rem > 0; i++) {
      const sl = sim[i];
      if (sl && sl.itemId === ing.itemId) {
        const take = Math.min(rem, sl.quantity);
        sl.quantity -= take;
        rem -= take;
        if (sl.quantity <= 0) sim[i] = null;
      }
    }
    if (rem > 0) return false;
  }

  let remOut = rec.outputQty;
  if (outDef.stackable) {
    for (let i = 0; i < sim.length && remOut > 0; i++) {
      const sl = sim[i];
      if (sl && sl.itemId === rec.outputItemId && sl.quantity < outDef.maxStack) {
        const add = Math.min(remOut, outDef.maxStack - sl.quantity);
        sl.quantity += add;
        remOut -= add;
      }
    }
  }
  for (let i = 0; i < sim.length && remOut > 0; i++) {
    if (!sim[i]) {
      const add = outDef.stackable ? Math.min(remOut, outDef.maxStack) : 1;
      sim[i] = { itemId: rec.outputItemId, quantity: add };
      remOut -= add;
    }
  }
  return remOut === 0;
}

export function craftRecipe(
  world: GameWorldState,
  recipeId: string,
  onFloat?: (x: number, y: number, text: string, color: string) => void
): boolean {
  const rec = RECIPES.find((r) => r.id === recipeId);
  if (!rec) return false;
  if (world.player.level < rec.unlockLevel) return false;
  if (rec.requiresWorkbench && !hasNearbyStation(world, 'workbench', 160)) return false;
  if (rec.requiresCampfire && !hasNearbyStation(world, 'campfire', 150)) return false;
  if (rec.requiresGenerator && !hasNearbyStation(world, 'generator', 200)) return false;

  for (const ing of rec.ingredients) {
    if (countItem(world, ing.itemId) < ing.qty) return false;
  }
  if (!canFitCraftedRecipe(world, recipeId)) return false;

  for (const ing of rec.ingredients) {
    removeItem(world, ing.itemId, ing.qty);
  }

  addItem(world, rec.outputItemId, rec.outputQty);
  world.player.stats.itemsCrafted += 1;
  grantXp(world, rec.xpReward, onFloat);
  advanceQuest(world, 'craft', 1);
  advanceTutorial(world, 2);
  soundEngine.playUi('craft');
  return true;
}

export function placeBuilding(
  world: GameWorldState,
  type: BuildingType,
  x: number,
  y: number,
  onFloat?: (x: number, y: number, text: string, color: string) => void
): PlacedBuilding | null {
  const def = BUILDINGS[type];
  if (!def) return null;
  if (world.player.level < def.unlockLevel) return null;

  for (const c of def.cost) {
    if (countItem(world, c.itemId) < c.qty) return null;
  }

  const gx = Math.round(x / 48) * 48;
  const gy = Math.round(y / 48) * 48;

  const overlap = world.buildings.some(
    (b) =>
      Math.hypot(b.x - gx, b.y - gy) < 28 &&
      b.type !== 'floor' &&
      b.type !== 'roof' &&
      type !== 'floor' &&
      type !== 'roof'
  );
  if (overlap) return null;

  for (const c of def.cost) {
    removeItem(world, c.itemId, c.qty);
  }

  const archBonus = 1 + (world.player.skills.architect || 0) * 0.3;
  const maxHp = Math.round(def.maxHp * archBonus);
  const bld: PlacedBuilding = {
    id: `bld_${Date.now()}_${Math.floor(Math.random() * 9999)}`,
    type,
    x: gx,
    y: gy,
    hp: maxHp,
    maxHp,
    level: 1,
    isOpen: type === 'door' ? false : undefined,
    fuel: type === 'campfire' || type === 'generator' ? 100 : undefined,
    waterStored: type === 'water_tank' ? 20 : undefined,
    growthProgress: type === 'garden' ? 0 : undefined,
    chestItems: type === 'chest' ? [] : undefined,
    style: world.customization.baseStyle,
    trimColor: world.customization.baseTrim,
  };

  world.buildings.push(bld);
  world.player.stats.structuresBuilt += 1;
  grantXp(world, def.xpReward, onFloat);
  advanceQuest(world, 'build', 1);
  advanceTutorial(world, 3);

  if (type === 'watchtower') {
    revealFogAround(world, gx, gy, 520);
  }

  soundEngine.playUi('build');
  return bld;
}

export function upgradeBuilding(world: GameWorldState, buildingId: string): boolean {
  const b = world.buildings.find((it) => it.id === buildingId);
  if (!b || b.level >= 3) return false;
  const woodCost = 2 * b.level;
  const metalCost = b.level;
  if (countItem(world, 'wood') < woodCost || countItem(world, 'metal') < metalCost) return false;
  removeItem(world, 'wood', woodCost);
  removeItem(world, 'metal', metalCost);
  b.level += 1;
  b.maxHp = Math.round(b.maxHp * 1.45);
  b.hp = b.maxHp;
  b.style = world.customization.baseStyle;
  b.trimColor = world.customization.baseTrim;
  grantXp(world, 25);
  soundEngine.playUi('build');
  return true;
}

export function repairBuilding(world: GameWorldState, buildingId: string): boolean {
  const b = world.buildings.find((it) => it.id === buildingId);
  if (!b || b.hp >= b.maxHp) return false;
  if (countItem(world, 'wood') < 1) return false;
  removeItem(world, 'wood', 1);
  b.hp = b.maxHp;
  soundEngine.playUi('build');
  return true;
}

export function dismantleBuilding(world: GameWorldState, buildingId: string): boolean {
  const idx = world.buildings.findIndex((it) => it.id === buildingId);
  if (idx === -1) return false;
  const b = world.buildings[idx];
  const def = BUILDINGS[b.type];
  for (const c of def.cost) {
    addItem(world, c.itemId, Math.max(1, Math.floor(c.qty * 0.5)));
  }
  world.buildings.splice(idx, 1);
  soundEngine.playUi('click');
  return true;
}

export function getEquippedToolPower(world: GameWorldState): {
  kind: string;
  power: number;
  tier: number;
  cooldown: number;
  pellets: number;
  spread: number;
  pierce: boolean;
  range: number;
  ammoItemId?: string;
} {
  const toolId = world.player.equipped.tool;
  const combatSkill = 1 + (world.player.skills.combat || 0) * 0.25;
  if (!toolId || !ITEMS[toolId]) {
    return {
      kind: 'hand',
      power: 12 * combatSkill,
      tier: 0,
      cooldown: 0.26,
      pellets: 1,
      spread: 0,
      pierce: false,
      range: 66,
    };
  }
  const def = ITEMS[toolId];
  return {
    kind: def.toolKind || 'hand',
    power: (def.power || 14) * combatSkill,
    tier: def.tier || 1,
    cooldown: def.cooldown ?? (def.toolKind === 'ranged' ? 0.35 : 0.26),
    pellets: def.pellets ?? 1,
    spread: def.spread ?? 0,
    pierce: Boolean(def.pierce),
    range: def.range ?? 520,
    ammoItemId: def.ammoItemId,
  };
}

export function performDash(world: GameWorldState, particles: Particle[]): boolean {
  const p = world.player;
  if (p.dashCooldown > 0 || p.energy < 14) return false;
  p.energy -= 14;
  p.dashTimer = 0.18;
  p.dashCooldown = 0.85;
  soundEngine.playUi('click');
  for (let i = 0; i < 8; i++) {
    particles.push({
      x: p.x + (Math.random() - 0.5) * 14,
      y: p.y + (Math.random() - 0.5) * 14,
      vx: -Math.cos(p.facing) * (40 + Math.random() * 50),
      vy: -Math.sin(p.facing) * (40 + Math.random() * 50),
      size: 4 + Math.random() * 3,
      life: 0.35,
      maxLife: 0.35,
      color: '#cbd5e1',
      alpha: 0.65,
      kind: 'dust',
    });
  }
  return true;
}

export function performActionSwing(
  world: GameWorldState,
  particles: Particle[],
  floats: FloatingText[],
  projectiles: Projectile[],
  slashes: SlashEffect[],
  decals: GroundDecal[],
  onShake?: (amt: number) => void,
  onHitServerZombie?: (zombieId: string, damage: number) => void
) {
  const p = world.player;
  const tool = getEquippedToolPower(world);
  const toolId = p.equipped.tool;

  // Molotov Throwable Handling
  if (tool.kind === 'throwable' && toolId) {
    if (p.shootCooldown > 0) return;
    if (countItem(world, toolId) > 0) {
      removeItem(world, toolId, 1);
      if (countItem(world, toolId) <= 0) {
        p.equipped.tool = null;
      }
      p.shootCooldown = tool.cooldown;
      p.swingTimer = 0.2;
      const spd = 370;
      projectiles.push({
        id: `proj_${Date.now()}_${Math.random()}`,
        x: p.x + Math.cos(p.facing) * 20,
        y: p.y + Math.sin(p.facing) * 20,
        vx: Math.cos(p.facing) * spd,
        vy: Math.sin(p.facing) * spd,
        damage: Math.round(tool.power),
        life: 0.72,
        color: '#f97316',
        kind: 'molotov',
      });
      soundEngine.playHit('leaf');
      return;
    }
  }

  // Ranged Weapon Handling (Crossbow, Pistol, Shotgun, Rifle, Sniper)
  if (tool.kind === 'ranged' && tool.ammoItemId) {
    if (p.shootCooldown > 0) return;
    if (countItem(world, tool.ammoItemId) > 0) {
      removeItem(world, tool.ammoItemId, 1);
      p.shootCooldown = tool.cooldown;
      p.swingTimer = Math.min(0.16, tool.cooldown * 0.7);
      const spd =
        toolId === 'sniper'
          ? 960
          : toolId === 'rifle'
          ? 780
          : toolId === 'pistol'
          ? 700
          : toolId === 'shotgun'
          ? 620
          : 560;
      const projLife = Math.max(0.45, Math.min(1.15, tool.range / spd));

      for (let k = 0; k < tool.pellets; k++) {
        const offset =
          tool.pellets > 1
            ? (k / (tool.pellets - 1) - 0.5) * tool.spread + (Math.random() - 0.5) * 0.05
            : (Math.random() - 0.5) * tool.spread;
        const ang = p.facing + offset;
        projectiles.push({
          id: `proj_${Date.now()}_${k}_${Math.random()}`,
          x: p.x + Math.cos(p.facing) * 20,
          y: p.y + Math.sin(p.facing) * 20,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          damage: Math.round(tool.power),
          life: projLife,
          color:
            toolId === 'sniper'
              ? '#38bdf8'
              : toolId === 'shotgun'
              ? '#fb923c'
              : toolId === 'rifle'
              ? '#fde047'
              : toolId === 'pistol'
              ? '#fbbf24'
              : '#e2e8f0',
          kind: toolId === 'crossbow' ? 'bolt' : tool.pellets > 1 ? 'pellet' : 'bullet',
          pierce: tool.pierce,
          hitIds: tool.pierce ? [] : undefined,
        });
      }

      soundEngine.playHit(toolId === 'crossbow' ? 'wood' : 'metal');
      onShake?.(toolId === 'shotgun' || toolId === 'sniper' ? 5.5 : toolId === 'crossbow' ? 2 : 3.2);
      const muzzleCount = toolId === 'shotgun' ? 8 : 4;
      for (let i = 0; i < muzzleCount; i++) {
        particles.push({
          x: p.x + Math.cos(p.facing) * 24,
          y: p.y + Math.sin(p.facing) * 24,
          vx: Math.cos(p.facing + (Math.random() - 0.5) * 0.7) * (95 + Math.random() * 60),
          vy: Math.sin(p.facing + (Math.random() - 0.5) * 0.7) * (95 + Math.random() * 60),
          size: toolId === 'shotgun' ? 3.5 : 2.8,
          life: 0.18,
          maxLife: 0.18,
          color: toolId === 'sniper' ? '#bae6fd' : '#fde047',
          alpha: 0.9,
          kind: 'spark',
        });
      }
      return;
    } else {
      floats.push({ id: `fl_${Math.random()}`, x: p.x, y: p.y - 28, text: 'No Ammo!', color: '#f87171', life: 0.7, maxLife: 0.7 });
      p.shootCooldown = 0.25;
      return;
    }
  }

  if (p.swingTimer > 0) return;
  p.swingTimer = tool.cooldown;
  p.energy = Math.max(0, p.energy - (toolId === 'chainsaw' ? 0.6 : 1.4));

  slashes.push({
    x: p.x,
    y: p.y,
    angle: p.facing,
    life: Math.min(0.16, tool.cooldown * 0.8),
    maxLife: Math.min(0.16, tool.cooldown * 0.8),
    color:
      toolId === 'chainsaw'
        ? '#fb923c'
        : toolId === 'katana'
        ? '#fde047'
        : tool.kind === 'weapon'
        ? '#f87171'
        : '#fde68a',
  });

  const reach =
    toolId === 'spear' || toolId === 'katana'
      ? 88
      : tool.kind === 'weapon'
      ? 78
      : 66;
  const hitX = p.x + Math.cos(p.facing) * 34;
  const hitY = p.y + Math.sin(p.facing) * 34;
  const yieldMult = 1 + (p.skills.forager || 0) * 0.25;
  const multiHitMax = toolId === 'katana' || toolId === 'chainsaw' ? 3 : 1;

  // 1. Check Enemies & Zombies
  let hitsLanded = 0;
  for (let i = world.entities.length - 1; i >= 0; i--) {
    const e = world.entities[i];
    if (Math.hypot(e.x - hitX, e.y - hitY) <= reach * 0.82) {
      hitsLanded += 1;
      const dmg = Math.round(tool.power * (tool.kind === 'weapon' ? 1.25 : 1.0));
      if (e.isServerSynced && onHitServerZombie) {
        onHitServerZombie(e.id, dmg);
      } else {
        e.hp -= dmg;
      }
      const knockback = toolId === 'spiked_bat' ? 300 : toolId === 'chainsaw' ? 90 : 200;
      e.vx += Math.cos(p.facing) * knockback;
      e.vy += Math.sin(p.facing) * knockback;
      e.hurtFlash = 0.18;
      e.state = 'chase';
      soundEngine.playHit('flesh');
      onShake?.(toolId === 'chainsaw' ? 2.5 : 3.8);

      floats.push({
        id: `fl_${Math.random()}`,
        x: e.x,
        y: e.y - 18,
        text: `-${dmg}`,
        color: '#ef4444',
        life: 0.7,
        maxLife: 0.7,
      });
      for (let k = 0; k < 7; k++) {
        particles.push({
          x: e.x,
          y: e.y,
          vx: (Math.random() - 0.5) * 110,
          vy: (Math.random() - 0.5) * 110,
          size: 3 + Math.random() * 3.5,
          life: 0.4,
          maxLife: 0.4,
          color: e.kind === 'zombie_bloater' ? '#84cc16' : '#dc2626',
          alpha: 1,
          kind: 'blood',
        });
      }

      if (!e.isServerSynced && e.hp <= 0) {
        handleEntityDeath(world, i, e, decals, floats);
      }
      if (hitsLanded >= multiHitMax) break;
    }
  }
  if (hitsLanded > 0) return;

  // 2. Check Resource Nodes
  let closestNode: ResourceNode | null = null;
  let bestDist = reach;
  for (const n of world.nodes) {
    if (n.respawnTimer > 0) continue;
    const d = Math.hypot(n.x - hitX, n.y - hitY) - n.radius * 0.65;
    if (d < bestDist) {
      bestDist = d;
      closestNode = n;
    }
  }

  if (!closestNode) {
    soundEngine.playHit('leaf');
    return;
  }

  if (closestNode.kind === 'water_pond') {
    addItem(world, 'dirty_water', 1);
    soundEngine.playHit('leaf');
    floats.push({ id: `fl_${Math.random()}`, x: p.x, y: p.y - 25, text: '+1 Water', color: '#38bdf8', life: 0.9, maxLife: 0.9 });
    return;
  }
  if (closestNode.kind === 'contaminated_pool') {
    addItem(world, 'dirty_water', 1);
    p.health = Math.max(0, p.health - 4);
    floats.push({ id: `fl_${Math.random()}`, x: p.x, y: p.y - 25, text: 'Toxic!', color: '#a3e635', life: 0.9, maxLife: 0.9 });
    return;
  }

  let mult = 1;
  let soundMat: 'wood' | 'stone' | 'metal' | 'leaf' = 'wood';
  if (closestNode.kind === 'tree_pine' || closestNode.kind === 'tree_oak' || closestNode.kind === 'dead_tree') {
    mult = tool.kind === 'axe' ? 1.5 : 0.75;
    soundMat = 'wood';
  } else if (closestNode.kind === 'rock' || closestNode.kind === 'iron_vein' || closestNode.kind === 'ice_crystal') {
    mult = tool.kind === 'pickaxe' ? 1.6 : 0.6;
    soundMat = 'stone';
  } else if (closestNode.kind === 'car_wreck' || closestNode.kind === 'metal_scrap' || closestNode.kind === 'electronics_rack') {
    mult = tool.kind === 'pickaxe' || tool.kind === 'hammer' ? 1.5 : 0.75;
    soundMat = 'metal';
  } else {
    soundMat = 'leaf';
  }

  const dmg = Math.round(tool.power * mult);
  closestNode.hp -= dmg;
  soundEngine.playHit(soundMat);
  onShake?.(1.8);

  for (let k = 0; k < 7; k++) {
    particles.push({
      x: closestNode.x + (Math.random() - 0.5) * 16,
      y: closestNode.y + (Math.random() - 0.5) * 16,
      vx: (Math.random() - 0.5) * 110,
      vy: (Math.random() - 0.5) * 110,
      size: 2.5 + Math.random() * 3,
      life: 0.4,
      maxLife: 0.4,
      color: soundMat === 'wood' ? '#b47b44' : soundMat === 'stone' ? '#94a3b8' : soundMat === 'metal' ? '#cbd5e1' : '#4ade80',
      alpha: 1,
      kind: 'spark',
    });
  }

  if (closestNode.hp <= 0) {
    closestNode.respawnTimer = closestNode.kind === 'supply_chest' ? 300 : 120;
    closestNode.hp = closestNode.maxHp;

    const drops: { id: string; qty: number }[] = [];
    const qty = (base: number) => Math.max(1, Math.round(base * yieldMult));

    switch (closestNode.kind) {
      case 'tree_pine':
      case 'tree_oak':
        drops.push({ id: 'wood', qty: qty(3) });
        if (Math.random() < 0.35) drops.push({ id: 'fruit', qty: 1 });
        break;
      case 'dead_tree':
        drops.push({ id: 'wood', qty: qty(2) });
        break;
      case 'berry_bush':
        drops.push({ id: 'fruit', qty: qty(2) }, { id: 'wood', qty: 1 });
        break;
      case 'herb_patch':
        drops.push({ id: 'herb', qty: qty(2) });
        break;
      case 'rock':
        drops.push({ id: 'stone', qty: qty(3) });
        if (Math.random() < 0.35) drops.push({ id: 'iron', qty: 1 });
        break;
      case 'iron_vein':
        drops.push({ id: 'iron', qty: qty(3) }, { id: 'stone', qty: 1 });
        break;
      case 'metal_scrap':
        drops.push({ id: 'metal', qty: qty(3) }, { id: 'iron', qty: 1 });
        break;
      case 'car_wreck':
        drops.push({ id: 'metal', qty: qty(2) }, { id: 'plastic', qty: qty(2) }, { id: 'cloth', qty: 1 });
        if (Math.random() < 0.45) drops.push({ id: 'ammo', qty: 3 });
        break;
      case 'crate':
        drops.push({ id: 'wood', qty: 2 }, { id: 'cloth', qty: qty(2) }, { id: 'plastic', qty: 1 });
        if (Math.random() < 0.35) drops.push({ id: 'water', qty: 1 });
        break;
      case 'glass_ruin':
        drops.push({ id: 'glass', qty: qty(3) }, { id: 'stone', qty: 1 });
        break;
      case 'electronics_rack':
        drops.push({ id: 'electronics', qty: qty(2) }, { id: 'plastic', qty: 2 }, { id: 'metal', qty: 1 });
        break;
      case 'cactus':
        drops.push({ id: 'fruit', qty: qty(2) }, { id: 'water', qty: 1 });
        break;
      case 'ice_crystal':
        drops.push({ id: 'water', qty: qty(2) }, { id: 'glass', qty: 1 });
        break;
      case 'supply_chest':
        drops.push(
          { id: 'medkit', qty: 1 },
          { id: 'water', qty: 2 },
          { id: 'ammo', qty: 8 },
          { id: 'metal', qty: 3 }
        );
        break;
    }

    let totalDropped = 0;
    drops.forEach((d, idx) => {
      addItem(world, d.id, d.qty);
      totalDropped += d.qty;
      floats.push({
        id: `fl_${Math.random()}`,
        x: closestNode!.x,
        y: closestNode!.y - 16 - idx * 16,
        text: `+${d.qty} ${d.id.toUpperCase()}`,
        color: '#fde68a',
        life: 1.0,
        maxLife: 1.0,
      });
    });

    p.stats.resourcesGathered += totalDropped;
    advanceQuest(world, 'collect', totalDropped);
    advanceTutorial(world, 1);
    grantXp(world, 12, (fx, fy, t, c) =>
      floats.push({ id: `fl_${Math.random()}`, x: fx, y: fy, text: t, color: c, life: 1, maxLife: 1 })
    );
  }
}

export function handleEntityDeath(
  world: GameWorldState,
  index: number,
  e: WorldEntity,
  decals: GroundDecal[],
  floats: FloatingText[]
) {
  const p = world.player;
  if (index >= 0) world.entities.splice(index, 1);
  p.stats.enemiesDefeated += 1;
  if (e.kind.startsWith('zombie_')) {
    p.stats.zombiesKilled += 1;
    advanceQuest(world, 'kill', 1);
    advanceTutorial(world, 4);
  }
  if (e.isAlpha) {
    p.stats.alphasKilled = (p.stats.alphasKilled || 0) + 1;
  }
  syncChallenges(world);

  decals.push({
    id: `dec_${Date.now()}_${Math.random()}`,
    x: e.x,
    y: e.y,
    radius: 14 + Math.random() * 10,
    rotation: Math.random() * Math.PI * 2,
    kind: 'blood',
    alpha: 0.72,
  });
  if (decals.length > 90) decals.shift();

  grantXp(world, e.isAlpha ? 95 : 30, (fx, fy, t, c) =>
    floats.push({ id: `fl_${Math.random()}`, x: fx, y: fy, text: t, color: c, life: 1, maxLife: 1 })
  );

  if (e.isAlpha) {
    addItem(world, 'medkit', 1);
    addItem(world, 'ammo', 10);
    addItem(world, 'electronics', 2);
  }

  if (e.kind === 'zombie_walker' || e.kind === 'zombie_runner') {
    addItem(world, 'cloth', 1);
    if (Math.random() < 0.45) addItem(world, 'ammo', 2);
    if (Math.random() < 0.25) addItem(world, 'herb', 1);
  } else if (e.kind === 'zombie_brute') {
    addItem(world, 'metal', 2);
    addItem(world, 'ammo', 4);
    if (Math.random() < 0.35) addItem(world, 'medkit', 1);
  } else if (e.kind === 'zombie_bloater') {
    addItem(world, 'herb', 2);
    addItem(world, 'antidote', 1);
  } else if (e.kind === 'wolf' || e.kind === 'boar' || e.kind === 'frost_beast') {
    addItem(world, 'meat', 2);
    addItem(world, 'cloth', 1);
  } else if (e.kind === 'mutant') {
    addItem(world, 'electronics', 2);
    addItem(world, 'antidote', 1);
  } else if (e.kind === 'scorpion') {
    addItem(world, 'meat', 1);
    addItem(world, 'herb', 1);
  }
}

const REGION_RESPAWN_POOLS: Record<RegionId, { kind: WorldEntity['kind']; hp: number; dmg: number; spd: number }[]> = {
  forest: [
    { kind: 'zombie_walker', hp: 52, dmg: 7, spd: 84 },
    { kind: 'wolf', hp: 54, dmg: 8, spd: 118 },
  ],
  city: [
    { kind: 'zombie_walker', hp: 66, dmg: 10, spd: 92 },
    { kind: 'zombie_runner', hp: 54, dmg: 11, spd: 134 },
    { kind: 'zombie_brute', hp: 135, dmg: 17, spd: 76 },
  ],
  desert: [
    { kind: 'zombie_walker', hp: 70, dmg: 11, spd: 94 },
    { kind: 'scorpion', hp: 75, dmg: 13, spd: 116 },
    { kind: 'zombie_runner', hp: 58, dmg: 12, spd: 132 },
  ],
  snow: [
    { kind: 'zombie_walker', hp: 75, dmg: 12, spd: 90 },
    { kind: 'frost_beast', hp: 120, dmg: 18, spd: 114 },
  ],
  industrial: [
    { kind: 'zombie_runner', hp: 68, dmg: 14, spd: 138 },
    { kind: 'zombie_brute', hp: 155, dmg: 20, spd: 80 },
    { kind: 'zombie_bloater', hp: 118, dmg: 16, spd: 88 },
  ],
  contaminated: [
    { kind: 'zombie_bloater', hp: 140, dmg: 21, spd: 92 },
    { kind: 'mutant', hp: 160, dmg: 23, spd: 118 },
  ],
};

export function spawnEnemyInRegion(
  world: GameWorldState,
  regId: RegionId,
  x: number,
  y: number,
  scale: number,
  initialState: 'patrol' | 'chase' = 'patrol'
) {
  const specs = REGION_RESPAWN_POOLS[regId];
  const spec = specs[Math.floor(Math.random() * specs.length)];
  world.entities.push({
    id: `resp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    kind: spec.kind,
    region: regId,
    x,
    y,
    vx: 0,
    vy: 0,
    hp: Math.round(spec.hp * scale),
    maxHp: Math.round(spec.hp * scale),
    damage: Math.round(spec.dmg * scale),
    speed: spec.spd,
    facing: Math.random() * Math.PI * 2,
    state: initialState,
    attackCooldown: 0,
    homeX: x,
    homeY: y,
    animPhase: Math.random() * 6.28,
  });
}

export function advanceNewDay(world: GameWorldState, floats?: FloatingText[]) {
  world.day += 1;
  world.player.stats.daysSurvived = world.day;
  grantXp(world, 30 + Math.min(60, world.day * 5), (fx, fy, t, c) =>
    floats?.push({ id: `fl_${Math.random()}`, x: fx, y: fy, text: t, color: c, life: 1.2, maxLife: 1.2 })
  );

  for (const q of world.quests) {
    if (q.type === 'survive_days' && !q.completed) {
      q.progress = Math.max(q.progress, world.day);
      if (q.progress >= q.targetCount) q.completed = true;
    }
  }
  syncChallenges(world);

  // Replenish looted POIs every 3 in-game days so long campaigns stay rewarding
  for (const poi of world.pois) {
    if (poi.looted && world.day - (poi.lootDay || 1) >= 3) {
      poi.looted = false;
      poi.lootDay = undefined;
    }
  }

  // Dynamic zombie/creature repopulation scaled gently by day across the 7200x7200 world
  const cap = 220 + Math.min(80, world.day * 8);
  const scale = 1 + Math.min(0.95, (world.day - 1) * 0.05);
  const regionsList = Object.keys(REGIONS) as RegionId[];
  let spawns = Math.min(28, Math.max(0, cap - world.entities.length));
  while (spawns > 0) {
    spawns -= 1;
    const regId = regionsList[Math.floor(Math.random() * regionsList.length)];
    const b = REGIONS[regId].bounds;
    const sx = b.x1 + 140 + Math.random() * (b.x2 - b.x1 - 280);
    const sy = b.y1 + 140 + Math.random() * (b.y2 - b.y1 - 280);
    if (Math.hypot(sx - world.player.x, sy - world.player.y) < 520) continue;
    spawnEnemyInRegion(world, regId, sx, sy, scale, 'patrol');
  }

  // Spawn an Alpha elite every 2 days starting Day 3 if fewer than 2 exist
  const alphaCount = world.entities.filter((e) => e.isAlpha).length;
  if (world.day >= 3 && world.day % 2 === 1 && alphaCount < 2) {
    const regId: RegionId = Math.random() < 0.5 ? 'industrial' : 'contaminated';
    const b = REGIONS[regId].bounds;
    const sx = b.x1 + 250 + Math.random() * (b.x2 - b.x1 - 500);
    const sy = b.y1 + 250 + Math.random() * (b.y2 - b.y1 - 500);
    world.entities.push({
      id: `alpha_${Date.now()}`,
      kind: regId === 'contaminated' ? 'mutant' : 'zombie_brute',
      region: regId,
      x: sx,
      y: sy,
      vx: 0,
      vy: 0,
      hp: Math.round(350 * scale),
      maxHp: Math.round(350 * scale),
      damage: Math.round(25 * scale),
      speed: 98,
      facing: 0,
      state: 'patrol',
      attackCooldown: 0,
      homeX: sx,
      homeY: sy,
      animPhase: 0,
      isAlpha: true,
    });
  }
}

export function triggerRandomEvent(world: GameWorldState, floats: FloatingText[]) {
  const reg = getRegionAt(world.player.x, world.player.y).id;
  const roll = Math.random();
  let eventKey = 'event_supplies';

  if (roll < 0.18) {
    eventKey = 'event_supplies';
    const ang = Math.random() * Math.PI * 2;
    const dist = 160 + Math.random() * 140;
    world.nodes.push({
      id: `drop_${Date.now()}`,
      kind: 'supply_chest',
      region: reg,
      x: Math.max(80, Math.min(WORLD_SIZE - 80, world.player.x + Math.cos(ang) * dist)),
      y: Math.max(80, Math.min(WORLD_SIZE - 80, world.player.y + Math.sin(ang) * dist)),
      radius: 18,
      hp: 25,
      maxHp: 25,
      rotation: 0,
      scale: 1.1,
      respawnTimer: 0,
    });
  } else if (roll < 0.32) {
    eventKey = 'event_storm';
    world.weather = 'storm';
    world.weatherTimer = 65;
  } else if (roll < 0.52) {
    eventKey = 'event_animals';
    // Spawn mini zombie pack around player
    for (let k = 0; k < 2; k++) {
      const ang = Math.random() * Math.PI * 2;
      const sx = Math.max(100, Math.min(WORLD_SIZE - 100, world.player.x + Math.cos(ang) * 290));
      const sy = Math.max(100, Math.min(WORLD_SIZE - 100, world.player.y + Math.sin(ang) * 290));
      world.entities.push({
        id: `ev_zmb_${Date.now()}_${k}`,
        kind: k === 0 ? 'zombie_walker' : 'zombie_runner',
        region: reg,
        x: sx,
        y: sy,
        vx: 0,
        vy: 0,
        hp: 60,
        maxHp: 60,
        damage: 12,
        speed: k === 0 ? 96 : 132,
        facing: 0,
        state: 'chase',
        attackCooldown: 0,
        homeX: sx,
        homeY: sy,
        animPhase: 0,
      });
    }
    soundEngine.playAnimal('wolf');
  } else if (roll < 0.66) {
    eventKey = 'event_radio';
    const hidden = world.pois.find((p) => !p.discovered);
    if (hidden) revealFogAround(world, hidden.x, hidden.y, 180);
  } else if (roll < 0.82) {
    eventKey = 'event_trader';
    const ang = Math.random() * Math.PI * 2;
    const nx = Math.max(100, Math.min(WORLD_SIZE - 100, world.player.x + Math.cos(ang) * 210));
    const ny = Math.max(100, Math.min(WORLD_SIZE - 100, world.player.y + Math.sin(ang) * 210));
    world.npcs.push({
      id: `ev_npc_${Date.now()}`,
      name: 'Ronan',
      role: 'merchant',
      region: reg,
      x: nx,
      y: ny,
      homeX: nx,
      homeY: ny,
      facing: 0,
      trust: 45,
      recruited: false,
      helped: false,
      jacketColor: '#3f6212',
      hairColor: '#78350f',
      skinColor: '#e0b494',
      gatherTimer: 25,
      trades: [
        { id: 'et1', giveItemId: 'wood', giveQty: 5, receiveItemId: 'medkit', receiveQty: 1 },
        { id: 'et2', giveItemId: 'stone', giveQty: 5, receiveItemId: 'ammo', receiveQty: 10 },
        { id: 'et3', giveItemId: 'cloth', giveQty: 4, receiveItemId: 'water', receiveQty: 3 },
      ],
    });
  } else {
    eventKey = 'event_shelter';
    addItem(world, 'wood', 3);
    addItem(world, 'ammo', 4);
    floats.push({ id: `fl_${Math.random()}`, x: world.player.x, y: world.player.y - 30, text: '+3 WOOD +4 AMMO', color: '#fde68a', life: 1, maxLife: 1 });
  }

  world.activeEvent = {
    id: `evt_${Date.now()}`,
    eventKey,
    region: reg,
    timestamp: Date.now(),
  };
  soundEngine.playUi('event');
}

export function stepWorldSimulation(
  world: GameWorldState,
  dt: number,
  input: { moveX: number; moveY: number; sprint: boolean; aimAngle: number },
  particles: Particle[],
  floats: FloatingText[],
  projectiles: Projectile[],
  slashes: SlashEffect[],
  decals: GroundDecal[],
  onShake?: (amt: number) => void,
  onRegionUnlock?: (regId: RegionId) => void,
  onRegionBlocked?: (regId: RegionId, reqLevel: number) => void,
  onHitServerZombie?: (zombieId: string, damage: number) => void
) {
  const p = world.player;
  if (p.health <= 0) return;

  const prevTime = world.timeOfDay;
  world.timeOfDay = (world.timeOfDay + dt / 360) % 1;
  if (world.timeOfDay < prevTime) {
    advanceNewDay(world, floats);
  }

  const phase = getTimePhase(world.timeOfDay);
  const currentReg = getRegionAt(p.x, p.y);

  world.weatherTimer -= dt;
  if (world.weatherTimer <= 0) {
    world.weatherTimer = 65 + Math.random() * 75;
    const pool: WeatherType[] =
      currentReg.id === 'snow'
        ? ['snow', 'wind', 'fog', 'clear']
        : currentReg.id === 'desert'
        ? ['clear', 'heatwave', 'wind']
        : ['clear', 'rain', 'storm', 'fog', 'wind'];
    world.weather = pool[Math.floor(Math.random() * pool.length)];
  }

  if (world.weather === 'storm' && Math.random() < dt * 0.14) {
    world.lightningFlash = 1;
    soundEngine.playUi('thunder');
  }
  world.lightningFlash = Math.max(0, world.lightningFlash - dt * 2.4);
  soundEngine.setEnvironment(currentReg.id, phase, world.weather);

  let amb = currentReg.baseTemp;
  if (phase === 'night') amb -= 9;
  else if (phase === 'sunset') amb -= 4;
  else if (phase === 'noon') amb += 4;
  if (world.weather === 'rain' || world.weather === 'storm') amb -= 5;
  if (world.weather === 'snow') amb -= 8;
  if (world.weather === 'heatwave') amb += 11;

  const sheltered = isPlayerUnderRoof(world);
  const nearFire = hasNearbyStation(world, 'campfire', 150);
  if (sheltered) amb = amb * 0.65 + 18 * 0.35;
  if (nearFire) amb += 14;
  world.ambientTemp = Math.round(amb);

  const clothDef = p.equipped.clothing ? ITEMS[p.equipped.clothing] : null;
  const warmth = clothDef?.warmth || 0;
  const cooling = clothDef?.cooling || 0;
  const effectiveAmb = amb + (amb < 18 ? warmth : 0) - (amb > 28 ? cooling : 0);
  const targetBody = 36.6 + (effectiveAmb - 20) * 0.08;
  p.temperature += (targetBody - p.temperature) * Math.min(1, dt * 0.6);

  const metaMult = Math.max(0.32, 1 - (p.skills.metabolism || 0) * 0.12);
  const moving = Math.abs(input.moveX) > 0.05 || Math.abs(input.moveY) > 0.05;
  const sprinting = moving && input.sprint && p.energy > 6 && p.hunger > 10;

  p.hunger = Math.max(0, p.hunger - dt * (0.15 + (sprinting ? 0.12 : 0)) * metaMult);
  const thirstHeat = effectiveAmb > 30 ? 1.45 : 1.0;
  p.thirst = Math.max(0, p.thirst - dt * 0.20 * thirstHeat * metaMult);

  if (sprinting) {
    p.energy = Math.max(0, p.energy - dt * 7.0);
  } else if (!moving) {
    p.energy = Math.min(p.maxEnergy, p.energy + dt * (nearFire || sheltered ? 10.0 : 6.0));
  } else {
    p.energy = Math.min(p.maxEnergy, p.energy + dt * 2.2);
  }

  if (p.hunger <= 0) p.health = Math.max(0, p.health - dt * 1.3);
  if (p.thirst <= 0) p.health = Math.max(0, p.health - dt * 1.6);
  if (p.temperature < 34.4 || p.temperature > 39.2) p.health = Math.max(0, p.health - dt * 1.0);
  if (currentReg.radiation && (clothDef?.radiationResist || 0) < 80) p.health = Math.max(0, p.health - dt * 3.0);
  if (p.hunger > 55 && p.thirst > 55 && p.temperature >= 35.0 && p.temperature <= 38.4) {
    p.health = Math.min(p.maxHealth, p.health + dt * 1.1);
  }

  p.facing = input.aimAngle;
  p.swingTimer = Math.max(0, p.swingTimer - dt);
  p.shootCooldown = Math.max(0, p.shootCooldown - dt);
  p.dashTimer = Math.max(0, p.dashTimer - dt);
  p.dashCooldown = Math.max(0, p.dashCooldown - dt);
  p.hurtTimer = Math.max(0, p.hurtTimer - dt);

  const onFloor = world.buildings.some((b) => b.type === 'floor' && Math.hypot(b.x - p.x, b.y - p.y) < 34);
  const fatigueMult = p.hunger < 15 || p.energy < 10 ? 0.75 : 1;
  const dashMult = p.dashTimer > 0 ? 2.6 : 1;
  const speed = (sprinting ? 240 : 155) * (onFloor ? 1.15 : 1) * fatigueMult * dashMult;

  const dirX = p.dashTimer > 0 && !moving ? Math.cos(p.facing) : input.moveX;
  const dirY = p.dashTimer > 0 && !moving ? Math.sin(p.facing) : input.moveY;

  let nx = p.x + dirX * speed * dt;
  let ny = p.y + dirY * speed * dt;
  nx = Math.max(36, Math.min(WORLD_SIZE - 36, nx));
  ny = Math.max(36, Math.min(WORLD_SIZE - 36, ny));

  const nextReg = getRegionAt(nx, ny);
  if (!p.unlockedRegions.includes(nextReg.id)) {
    const hasReqItem = !nextReg.requiredItem || p.equipped.clothing === nextReg.requiredItem || countItem(world, nextReg.requiredItem) > 0;
    if (p.level >= nextReg.unlockLevel && hasReqItem) {
      p.unlockedRegions.push(nextReg.id);
      onRegionUnlock?.(nextReg.id);
      soundEngine.playUi('level');
    } else {
      onRegionBlocked?.(nextReg.id, nextReg.unlockLevel);
      nx = p.x;
      ny = p.y;
    }
  }

  for (const b of world.buildings) {
    const def = BUILDINGS[b.type];
    if (def.passable || (b.type === 'door' && b.isOpen)) continue;
    const dx = nx - b.x;
    const dy = ny - b.y;
    const minDist = def.size * 0.5 + 14;
    const dist = Math.hypot(dx, dy);
    if (dist < minDist && dist > 0.001) {
      nx = b.x + (dx / dist) * minDist;
      ny = b.y + (dy / dist) * minDist;
    }
  }

  for (const n of world.nodes) {
    if (n.respawnTimer > 0) continue;
    if (n.kind === 'herb_patch' || n.kind === 'berry_bush') continue;
    const minDist = n.radius * 0.65 + 13;
    const dx = nx - n.x;
    const dy = ny - n.y;
    const dist = Math.hypot(dx, dy);
    if (dist < minDist && dist > 0.001) {
      nx = n.x + (dx / dist) * minDist;
      ny = n.y + (dy / dist) * minDist;
    }
  }

  p.x = nx;
  p.y = ny;

  if (moving) {
    p.walkCycle += dt * (sprinting ? 14 : 9);
    soundEngine.playFootstep(dt, sprinting);
    advanceTutorial(world, 0);
  }

  const watchtowerBonus = world.buildings.some((b) => b.type === 'watchtower' && Math.hypot(b.x - p.x, b.y - p.y) < 350) ? 120 : 0;
  const fogSight = (world.weather === 'fog' ? 200 : 290) + watchtowerBonus;
  revealFogAround(world, p.x, p.y, fogSight);

  for (const poi of world.pois) {
    if (!poi.discovered && Math.hypot(poi.x - p.x, poi.y - p.y) <= poi.radius + 45) {
      poi.discovered = true;
      p.stats.poisDiscovered += 1;
      advanceQuest(world, 'explore', 1);
      advanceTutorial(world, 4);
      grantXp(world, 45, (fx, fy, t, c) =>
        floats.push({ id: `fl_${Math.random()}`, x: fx, y: fy, text: t, color: c, life: 1.2, maxLife: 1.2 })
      );
      soundEngine.playUi('event');
    }
  }

  // Update projectiles (bullets, pellets, bolts, sniper pierce, molotov firebombs)
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const pr = projectiles[i];
    pr.x += pr.vx * dt;
    pr.y += pr.vy * dt;
    pr.life -= dt;
    let removeProj = pr.life <= 0;

    if (pr.kind === 'molotov') {
      if (Math.random() < dt * 28) {
        particles.push({
          x: pr.x,
          y: pr.y,
          vx: (Math.random() - 0.5) * 35,
          vy: -20 - Math.random() * 25,
          size: 3,
          life: 0.28,
          maxLife: 0.28,
          color: '#fb923c',
          alpha: 0.9,
          kind: 'ember',
        });
      }
      const hitEnemy = world.entities.some((e) => Math.hypot(e.x - pr.x, e.y - pr.y) < 26);
      if (hitEnemy || removeProj) {
        removeProj = true;
        decals.push({
          id: `dec_${Date.now()}_${Math.random()}`,
          x: pr.x,
          y: pr.y,
          radius: 42,
          rotation: Math.random() * Math.PI * 2,
          kind: 'scorch',
          alpha: 0.72,
        });
        if (decals.length > 90) decals.shift();
        for (let f = 0; f < 22; f++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 40 + Math.random() * 140;
          particles.push({
            x: pr.x,
            y: pr.y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            size: 4 + Math.random() * 5,
            life: 0.55 + Math.random() * 0.25,
            maxLife: 0.8,
            color: f % 2 === 0 ? '#f97316' : '#fde047',
            alpha: 0.95,
            kind: 'ember',
          });
        }
        soundEngine.playHit('wood');
        onShake?.(7.5);
        for (let j = world.entities.length - 1; j >= 0; j--) {
          const e = world.entities[j];
          const dist = Math.hypot(e.x - pr.x, e.y - pr.y);
          if (dist < 105) {
            const dmg = Math.max(25, Math.round(pr.damage * (1 - dist / 160)));
            if (e.isServerSynced && onHitServerZombie) onHitServerZombie(e.id, dmg);
            else e.hp -= dmg;
            e.hurtFlash = 0.25;
            e.state = 'chase';
            floats.push({ id: `fl_${Math.random()}`, x: e.x, y: e.y - 20, text: `-${dmg}`, color: '#fb923c', life: 0.8, maxLife: 0.8 });
            if (!e.isServerSynced && e.hp <= 0) handleEntityDeath(world, j, e, decals, floats);
          }
        }
      }
      if (removeProj) projectiles.splice(i, 1);
      continue;
    }

    for (let j = world.entities.length - 1; j >= 0 && !removeProj; j--) {
      const e = world.entities[j];
      if (pr.hitIds?.includes(e.id)) continue;
      if (Math.hypot(e.x - pr.x, e.y - pr.y) < 23) {
        if (pr.pierce && pr.hitIds) {
          pr.hitIds.push(e.id);
          if (pr.hitIds.length >= 4) removeProj = true;
        } else {
          removeProj = true;
        }
        if (e.isServerSynced && onHitServerZombie) {
          onHitServerZombie(e.id, pr.damage);
        } else {
          e.hp -= pr.damage;
        }
        e.hurtFlash = 0.2;
        e.state = 'chase';
        soundEngine.playHit('flesh');
        floats.push({ id: `fl_${Math.random()}`, x: e.x, y: e.y - 20, text: `-${pr.damage}`, color: '#ef4444', life: 0.7, maxLife: 0.7 });
        for (let k = 0; k < 5; k++) {
          particles.push({
            x: e.x,
            y: e.y,
            vx: (Math.random() - 0.5) * 90,
            vy: (Math.random() - 0.5) * 90,
            size: 3,
            life: 0.35,
            maxLife: 0.35,
            color: e.kind === 'zombie_bloater' ? '#84cc16' : '#dc2626',
            alpha: 1,
            kind: 'blood',
          });
        }
        if (!e.isServerSynced && e.hp <= 0) {
          handleEntityDeath(world, j, e, decals, floats);
        }
      }
    }
    if (removeProj) projectiles.splice(i, 1);
  }

  for (const b of world.buildings) {
    if (b.type === 'garden') {
      b.growthProgress = (b.growthProgress || 0) + dt * (world.weather === 'rain' ? 4.5 : 2.5);
      if (b.growthProgress >= 100) {
        b.growthProgress = 0;
        addItem(world, Math.random() < 0.6 ? 'fruit' : 'herb', 1);
        floats.push({ id: `fl_${Math.random()}`, x: b.x, y: b.y - 20, text: '+1 Harvest', color: '#4ade80', life: 1, maxLife: 1 });
      }
    } else if (b.type === 'water_tank') {
      const rate = world.weather === 'rain' || world.weather === 'storm' ? 4.2 : 0.7;
      b.waterStored = Math.min(100, (b.waterStored || 0) + dt * rate);
    } else if (b.type === 'campfire' && Math.random() < dt * 9) {
      particles.push({
        x: b.x + (Math.random() - 0.5) * 10,
        y: b.y - 4,
        vx: (Math.random() - 0.5) * 18,
        vy: -24 - Math.random() * 24,
        size: 2.5 + Math.random() * 2.5,
        life: 0.7,
        maxLife: 0.7,
        color: Math.random() < 0.5 ? '#f59e0b' : '#fb7185',
        alpha: 0.9,
        kind: 'spark',
      });
    }
  }

  for (const n of world.nodes) {
    if (n.respawnTimer > 0) n.respawnTimer = Math.max(0, n.respawnTimer - dt);
  }

  // Zombie & Enemy AI
  const armorReduction = Math.min(0.6, (clothDef?.armor || 0) * 0.025);
  for (let idx = world.entities.length - 1; idx >= 0; idx--) {
    const e = world.entities[idx];
    e.animPhase += dt * 5;
    e.attackCooldown = Math.max(0, e.attackCooldown - dt);
    if (e.hurtFlash && e.hurtFlash > 0) e.hurtFlash = Math.max(0, e.hurtFlash - dt);

    // Server-synced zombies move smoothly via WebSocket updates
    if (e.isServerSynced) {
      const d = Math.hypot(p.x - e.x, p.y - e.y);
      if (d < 28 && e.attackCooldown <= 0 && p.dashTimer <= 0 && p.hurtTimer <= 0) {
        const dmg = Math.max(2, Math.round(e.damage * (1 - armorReduction)));
        p.health = Math.max(0, p.health - dmg);
        p.hurtTimer = 0.45;
        e.attackCooldown = 1.15;
        soundEngine.playUi('hurt');
        onShake?.(4.5);
        floats.push({ id: `fl_${Math.random()}`, x: p.x, y: p.y - 24, text: `-${dmg}`, color: '#ef4444', life: 0.75, maxLife: 0.75 });
      }
      continue;
    }

    const distToPlayer = Math.hypot(p.x - e.x, p.y - e.y);
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    e.vx *= Math.pow(0.05, dt);
    e.vy *= Math.pow(0.05, dt);

    // Barbed wire trap damage
    let wireSlow = 1;
    for (const b of world.buildings) {
      if (b.type === 'barbed_wire' && Math.hypot(e.x - b.x, e.y - b.y) < 28) {
        wireSlow = 0.45;
        if (e.attackCooldown <= 0) {
          e.hp -= 12;
          e.hurtFlash = 0.15;
          b.hp -= 5;
          e.attackCooldown = 0.75;
        }
      }
    }
    if (e.hp <= 0) {
      handleEntityDeath(world, idx, e, decals, floats);
      continue;
    }

    const aggroRange = phase === 'night' ? 320 : 230;
    if (distToPlayer < aggroRange) {
      e.state = 'chase';
      const ang = Math.atan2(p.y - e.y, p.x - e.x);
      e.facing = ang;

      if (distToPlayer > 30) {
        const ex = e.x + Math.cos(ang) * e.speed * wireSlow * dt;
        const ey = e.y + Math.sin(ang) * e.speed * wireSlow * dt;
        let blocked = false;
        for (const b of world.buildings) {
          const def = BUILDINGS[b.type];
          if (def.passable || (b.type === 'door' && b.isOpen)) continue;
          if (Math.hypot(ex - b.x, ey - b.y) < def.size * 0.5 + 14) {
            blocked = true;
            if (e.attackCooldown <= 0) {
              b.hp -= e.damage;
              e.attackCooldown = 1.25;
              soundEngine.playHit('wood');
            }
            break;
          }
        }
        if (!blocked) {
          e.x = ex;
          e.y = ey;
        }
      } else if (e.attackCooldown <= 0 && p.dashTimer <= 0 && p.hurtTimer <= 0) {
        const dmg = Math.max(2, Math.round(e.damage * (1 - armorReduction)));
        p.health = Math.max(0, p.health - dmg);
        p.hurtTimer = 0.45;
        e.attackCooldown = 1.15;
        soundEngine.playUi('hurt');
        onShake?.(4.5);
        floats.push({ id: `fl_${Math.random()}`, x: p.x, y: p.y - 24, text: `-${dmg}`, color: '#ef4444', life: 0.75, maxLife: 0.75 });
      }
    } else {
      e.state = 'patrol';
      const distHome = Math.hypot(e.homeX - e.x, e.homeY - e.y);
      if (distHome > 140) {
        const ang = Math.atan2(e.homeY - e.y, e.homeX - e.x);
        e.facing = ang;
        e.x += Math.cos(ang) * e.speed * 0.45 * dt;
        e.y += Math.sin(ang) * e.speed * 0.45 * dt;
      } else {
        e.facing += (Math.random() - 0.5) * dt * 2;
        e.x += Math.cos(e.facing) * e.speed * 0.25 * dt;
        e.y += Math.sin(e.facing) * e.speed * 0.25 * dt;
      }
    }
  }

  // Continuous off-screen zombie & horde respawning so sectors never stay permanently empty
  world.zombieRespawnTimer = (world.zombieRespawnTimer ?? 14) - dt;
  if (world.zombieRespawnTimer <= 0) {
    world.zombieRespawnTimer = phase === 'night' ? 9 : 15;
    const worldCap = 220 + Math.min(80, world.day * 8);
    if (world.entities.length < worldCap) {
      const waveCount = phase === 'night' ? 3 : 2;
      const scale = 1 + Math.min(0.95, (world.day - 1) * 0.05);
      for (let w = 0; w < waveCount; w++) {
        const ang = Math.random() * Math.PI * 2;
        const dist = (phase === 'night' ? 490 : 580) + Math.random() * 340;
        const sx = Math.max(110, Math.min(WORLD_SIZE - 110, p.x + Math.cos(ang) * dist));
        const sy = Math.max(110, Math.min(WORLD_SIZE - 110, p.y + Math.sin(ang) * dist));
        const targetReg = getRegionAt(sx, sy);
        if (p.unlockedRegions.includes(targetReg.id) || targetReg.id === currentReg.id) {
          spawnEnemyInRegion(world, targetReg.id, sx, sy, scale, phase === 'night' ? 'chase' : 'patrol');
        }
      }
    }
  }

  for (let i = world.buildings.length - 1; i >= 0; i--) {
    if (world.buildings[i].hp <= 0) world.buildings.splice(i, 1);
  }

  const baseAnchor = world.buildings.find((b) => b.type === 'campfire') || world.buildings[0];
  for (const npc of world.npcs) {
    if (npc.recruited && baseAnchor) {
      const targetX = baseAnchor.x + Math.cos(npc.id.length * 2.1) * 75;
      const targetY = baseAnchor.y + Math.sin(npc.id.length * 2.1) * 75;
      const dist = Math.hypot(targetX - npc.x, targetY - npc.y);
      if (dist > 35) {
        const ang = Math.atan2(targetY - npc.y, targetX - npc.x);
        npc.facing = ang;
        npc.x += Math.cos(ang) * 95 * dt;
        npc.y += Math.sin(ang) * 95 * dt;
      }
      npc.gatherTimer -= dt;
      if (npc.gatherTimer <= 0) {
        npc.gatherTimer = 32;
        addItem(world, Math.random() < 0.5 ? 'wood' : Math.random() < 0.5 ? 'fruit' : 'herb', 1);
      }
    }
  }

  // Atmospheric weather + drifting apocalypse ash embers
  if (Math.random() < dt * 3.5) {
    particles.push({
      x: p.x + (Math.random() - 0.5) * 900,
      y: p.y + (Math.random() - 0.5) * 600,
      vx: 14 + Math.random() * 14,
      vy: -8 - Math.random() * 10,
      size: 1.8,
      life: 2.5,
      maxLife: 2.5,
      color: phase === 'night' ? '#fb923c' : '#94a3b8',
      alpha: 0.35,
      kind: 'ember',
    });
  }

  if (world.weather === 'rain' || world.weather === 'storm') {
    const count = world.weather === 'storm' ? 7 : 4;
    for (let i = 0; i < count; i++) {
      particles.push({
        x: p.x + (Math.random() - 0.5) * 950,
        y: p.y - 380 + Math.random() * 520,
        vx: -85,
        vy: 420,
        size: 1.5,
        life: 0.65,
        maxLife: 0.65,
        color: '#93c5fd',
        alpha: 0.55,
        kind: 'rain',
      });
    }
  } else if (world.weather === 'snow') {
    for (let i = 0; i < 3; i++) {
      particles.push({
        x: p.x + (Math.random() - 0.5) * 950,
        y: p.y - 380 + Math.random() * 450,
        vx: -25 + (Math.random() - 0.5) * 30,
        vy: 65 + Math.random() * 35,
        size: 2.5 + Math.random() * 2,
        life: 2.2,
        maxLife: 2.2,
        color: '#f8fafc',
        alpha: 0.78,
        kind: 'snow',
      });
    }
  } else if (currentReg.radiation && Math.random() < dt * 8) {
    particles.push({
      x: p.x + (Math.random() - 0.5) * 600,
      y: p.y + (Math.random() - 0.5) * 450,
      vx: (Math.random() - 0.5) * 14,
      vy: -18,
      size: 3,
      life: 1.4,
      maxLife: 1.4,
      color: '#a3e635',
      alpha: 0.65,
      kind: 'toxic',
    });
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const pt = particles[i];
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.life -= dt;
    if (pt.life <= 0) particles.splice(i, 1);
  }

  for (let i = slashes.length - 1; i >= 0; i--) {
    slashes[i].life -= dt;
    if (slashes[i].life <= 0) slashes.splice(i, 1);
  }

  for (let i = floats.length - 1; i >= 0; i--) {
    const fl = floats[i];
    fl.y -= 26 * dt;
    fl.life -= dt;
    if (fl.life <= 0) floats.splice(i, 1);
  }
}

export function getNearestInteractable(world: GameWorldState): {
  type: 'npc' | 'poi' | 'building' | null;
  id: string;
  label: string;
  x: number;
  y: number;
} | null {
  const p = world.player;
  let bestDist = 78;
  let best: ReturnType<typeof getNearestInteractable> = null;

  for (const npc of world.npcs) {
    const d = Math.hypot(npc.x - p.x, npc.y - p.y);
    if (d < bestDist) {
      bestDist = d;
      best = { type: 'npc', id: npc.id, label: npc.name, x: npc.x, y: npc.y };
    }
  }
  for (const poi of world.pois) {
    const isEndingSite = poi.kind === 'radio_tower' || poi.kind === 'helipad' || poi.kind === 'research_station';
    if ((!poi.looted || isEndingSite) && Math.hypot(poi.x - p.x, poi.y - p.y) < Math.max(85, poi.radius * 0.92)) {
      best = { type: 'poi', id: poi.id, label: poi.kind, x: poi.x, y: poi.y };
    }
  }
  for (const b of world.buildings) {
    if (['door', 'bed', 'campfire', 'chest', 'water_tank', 'workbench'].includes(b.type)) {
      const d = Math.hypot(b.x - p.x, b.y - p.y);
      if (d < bestDist) {
        bestDist = d;
        best = { type: 'building', id: b.id, label: b.type, x: b.x, y: b.y };
      }
    }
  }
  return best;
}

export function interactWithTarget(
  world: GameWorldState,
  target: NonNullable<ReturnType<typeof getNearestInteractable>>,
  floats: FloatingText[],
  onOpenNpc: (npc: WorldNpc) => void,
  onOpenPanel: (panel: 'crafting' | 'inventory') => void,
  onEnding?: (ending: EndingId) => void,
  onNotice?: (key: string) => void
) {
  if (target.type === 'npc') {
    const npc = world.npcs.find((n) => n.id === target.id);
    if (npc) onOpenNpc(npc);
    return;
  }

  if (target.type === 'poi') {
    const poi = world.pois.find((it) => it.id === target.id);
    if (!poi) return;

    // Special Ending & Extraction Interactions
    if (poi.kind === 'radio_tower' && !world.rescueReady) {
      if ((countItem(world, 'electronics') >= 2 && countItem(world, 'metal') >= 2) || world.day >= 5) {
        if (countItem(world, 'electronics') >= 2 && countItem(world, 'metal') >= 2) {
          removeItem(world, 'electronics', 2);
          removeItem(world, 'metal', 2);
        }
        world.rescueReady = true;
        for (const h of world.pois) {
          if (h.kind === 'helipad') {
            revealFogAround(world, h.x, h.y, 260);
            h.discovered = true;
          }
        }
        soundEngine.playUi('level');
        floats.push({ id: `fl_${Math.random()}`, x: poi.x, y: poi.y - 32, text: 'RESCUE SIGNAL ON!', color: '#34d399', life: 1.8, maxLife: 1.8 });
        onNotice?.('rescueBeaconActivated');
      } else {
        onNotice?.('radioNeedParts');
      }
    } else if (poi.kind === 'helipad') {
      if (world.rescueReady || (world.day >= 5 && world.player.level >= 4)) {
        world.rescueReady = true;
        triggerEnding(world, 'rescue', onEnding);
        return;
      } else {
        onNotice?.('helipadNeedBeacon');
      }
    } else if (poi.kind === 'research_station') {
      const canCure =
        (world.player.stats.alphasKilled || 0) >= 1 &&
        countItem(world, 'antidote') >= 2 &&
        countItem(world, 'electronics') >= 2;
      if (canCure) {
        removeItem(world, 'antidote', 2);
        removeItem(world, 'electronics', 2);
        triggerEnding(world, 'cure', onEnding);
        return;
      } else if (poi.looted) {
        onNotice?.('cureNeedComponents');
        return;
      }
    }

    if (poi.looted) return;
    poi.looted = true;
    poi.lootDay = world.day;

    let loot: { id: string; qty: number }[];
    switch (poi.kind) {
      case 'gas_station':
        loot = [
          { id: 'molotov', qty: 2 },
          { id: 'ammo', qty: 10 },
          { id: 'metal', qty: 4 },
          { id: 'plastic', qty: 3 },
          { id: 'water', qty: 2 },
        ];
        break;
      case 'warehouse':
        loot = [
          { id: 'iron', qty: 5 },
          { id: 'metal', qty: 6 },
          { id: 'electronics', qty: 2 },
          { id: 'wood', qty: 5 },
          { id: Math.random() < 0.5 ? 'katana' : 'machete', qty: 1 },
        ];
        break;
      case 'abandoned_house':
        loot = [
          { id: 'cooked_meat', qty: 2 },
          { id: 'water', qty: 2 },
          { id: 'cloth', qty: 4 },
          { id: 'medkit', qty: 1 },
          { id: 'spiked_bat', qty: 1 },
        ];
        break;
      case 'police_station':
        loot = [
          { id: 'shotgun', qty: 1 },
          { id: 'ammo', qty: 16 },
          { id: 'medkit', qty: 1 },
          { id: 'antidote', qty: 1 },
        ];
        break;
      case 'supermarket':
        loot = [
          { id: 'fruit', qty: 5 },
          { id: 'water', qty: 4 },
          { id: 'bottle', qty: 1 },
          { id: 'cloth', qty: 3 },
          { id: 'herb', qty: 3 },
        ];
        break;
      case 'hospital_ruin':
        loot = [
          { id: 'medkit', qty: 2 },
          { id: 'antidote', qty: 2 },
          { id: 'herb', qty: 4 },
          { id: 'cloth', qty: 3 },
        ];
        break;
      case 'factory_core':
        loot = [
          { id: 'rifle', qty: 1 },
          { id: 'ammo', qty: 18 },
          { id: 'electronics', qty: 4 },
          { id: 'iron', qty: 5 },
        ];
        break;
      case 'secret_bunker':
        loot = [
          { id: 'sniper', qty: 1 },
          { id: 'ammo', qty: 14 },
          { id: 'antidote', qty: 2 },
          { id: 'medkit', qty: 2 },
        ];
        break;
      case 'research_station':
        loot = [
          { id: 'chainsaw', qty: 1 },
          { id: 'electronics', qty: 4 },
          { id: 'antidote', qty: 2 },
        ];
        break;
      default:
        loot = [
          { id: 'medkit', qty: 1 },
          { id: 'ammo', qty: 10 },
          { id: 'metal', qty: 4 },
          { id: 'water', qty: 2 },
        ];
        break;
    }

    loot.forEach((l, idx) => {
      addItem(world, l.id, l.qty);
      floats.push({
        id: `fl_${Math.random()}`,
        x: poi.x,
        y: poi.y - 20 - idx * 16,
        text: `+${l.qty} ${l.id.toUpperCase()}`,
        color: '#34d399',
        life: 1.2,
        maxLife: 1.2,
      });
    });
    grantXp(world, 60);
    soundEngine.playUi('craft');
    return;
  }

  if (target.type === 'building') {
    const b = world.buildings.find((it) => it.id === target.id);
    if (!b) return;
    if (b.type === 'door') {
      b.isOpen = !b.isOpen;
      soundEngine.playUi('click');
    } else if (b.type === 'bed') {
      world.player.energy = world.player.maxEnergy;
      world.player.health = Math.min(world.player.maxHealth, world.player.health + 24);
      world.timeOfDay = 0.27;
      advanceNewDay(world, floats);
      soundEngine.playUi('level');
      floats.push({ id: `fl_${Math.random()}`, x: b.x, y: b.y - 28, text: 'Rested +Energy', color: '#93c5fd', life: 1.2, maxLife: 1.2 });
    } else if (b.type === 'water_tank') {
      if ((b.waterStored || 0) >= 20) {
        b.waterStored = (b.waterStored || 0) - 20;
        addItem(world, 'water', 2);
        soundEngine.playUi('click');
        floats.push({ id: `fl_${Math.random()}`, x: b.x, y: b.y - 25, text: '+2 Clean Water', color: '#38bdf8', life: 1, maxLife: 1 });
      }
    } else if (b.type === 'campfire' || b.type === 'workbench') {
      onOpenPanel('crafting');
    } else if (b.type === 'chest') {
      onOpenPanel('inventory');
    }
  }
}
