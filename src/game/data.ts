import {
  BuildingDef,
  BuildingType,
  ChallengeDef,
  ItemDef,
  QuestDef,
  RecipeDef,
  RegionId,
  SkillDef,
} from './types';

export const WORLD_SIZE = 7200;
export const FOG_GRID_SIZE = 72;

export interface RegionConfig {
  id: RegionId;
  bounds: { x1: number; y1: number; x2: number; y2: number };
  groundColor: string;
  groundAccent: string;
  baseTemp: number;
  unlockLevel: number;
  requiredItem?: string;
  dangerLevel: number;
  radiation?: boolean;
}

export const REGIONS: Record<RegionId, RegionConfig> = {
  forest: {
    id: 'forest',
    bounds: { x1: 0, y1: 0, x2: 2400, y2: 3600 },
    groundColor: '#233322',
    groundAccent: '#182418',
    baseTemp: 19,
    unlockLevel: 1,
    dangerLevel: 1,
  },
  city: {
    id: 'city',
    bounds: { x1: 2400, y1: 0, x2: 4800, y2: 3600 },
    groundColor: '#292d33',
    groundAccent: '#1f2227',
    baseTemp: 21,
    unlockLevel: 1,
    dangerLevel: 2,
  },
  snow: {
    id: 'snow',
    bounds: { x1: 4800, y1: 0, x2: 7200, y2: 3600 },
    groundColor: '#bdcbd4',
    groundAccent: '#99acb9',
    baseTemp: -6,
    unlockLevel: 2,
    dangerLevel: 3,
  },
  desert: {
    id: 'desert',
    bounds: { x1: 0, y1: 3600, x2: 2400, y2: 7200 },
    groundColor: '#b38b55',
    groundAccent: '#946e3c',
    baseTemp: 39,
    unlockLevel: 2,
    dangerLevel: 3,
  },
  industrial: {
    id: 'industrial',
    bounds: { x1: 2400, y1: 3600, x2: 4800, y2: 7200 },
    groundColor: '#342f2b',
    groundAccent: '#25201d',
    baseTemp: 24,
    unlockLevel: 4,
    dangerLevel: 4,
  },
  contaminated: {
    id: 'contaminated',
    bounds: { x1: 4800, y1: 3600, x2: 7200, y2: 7200 },
    groundColor: '#26301e',
    groundAccent: '#384c1b',
    baseTemp: 26,
    unlockLevel: 5,
    requiredItem: 'clothes_hazmat',
    dangerLevel: 5,
    radiation: true,
  },
};

export function getRegionAt(x: number, y: number): RegionConfig {
  for (const reg of Object.values(REGIONS)) {
    if (x >= reg.bounds.x1 && x < reg.bounds.x2 && y >= reg.bounds.y1 && y < reg.bounds.y2) {
      return reg;
    }
  }
  return REGIONS.forest;
}

export const ITEMS: Record<string, ItemDef> = {
  // Resources
  wood: { id: 'wood', category: 'resource', stackable: true, maxStack: 99, color: '#8d5b32', accent: '#c08752' },
  stone: { id: 'stone', category: 'resource', stackable: true, maxStack: 99, color: '#7d848b', accent: '#aeb5bc' },
  iron: { id: 'iron', category: 'resource', stackable: true, maxStack: 99, color: '#586675', accent: '#9bb0c4' },
  metal: { id: 'metal', category: 'resource', stackable: true, maxStack: 99, color: '#6b7280', accent: '#d1d5db' },
  cloth: { id: 'cloth', category: 'resource', stackable: true, maxStack: 99, color: '#a89f91', accent: '#dfd7ca' },
  plastic: { id: 'plastic', category: 'resource', stackable: true, maxStack: 99, color: '#3b82f6', accent: '#93c5fd' },
  glass: { id: 'glass', category: 'resource', stackable: true, maxStack: 99, color: '#38bdf8', accent: '#e0f2fe' },
  electronics: { id: 'electronics', category: 'resource', stackable: true, maxStack: 99, color: '#15803d', accent: '#fbbf24' },
  herb: { id: 'herb', category: 'resource', stackable: true, maxStack: 99, restoreHealth: 8, color: '#22c55e', accent: '#86efac' },
  ammo: { id: 'ammo', category: 'resource', stackable: true, maxStack: 99, color: '#d97706', accent: '#fde047' },

  // Consumables
  fruit: { id: 'fruit', category: 'consumable', stackable: true, maxStack: 40, restoreHunger: 16, restoreThirst: 9, restoreHealth: 4, color: '#e11d48', accent: '#fda4af' },
  meat: { id: 'meat', category: 'consumable', stackable: true, maxStack: 30, restoreHunger: 12, restoreHealth: -8, color: '#991b1b', accent: '#fca5a5' },
  cooked_meat: { id: 'cooked_meat', category: 'consumable', stackable: true, maxStack: 30, restoreHunger: 45, restoreHealth: 18, restoreEnergy: 12, color: '#92400e', accent: '#f59e0b' },
  dirty_water: { id: 'dirty_water', category: 'consumable', stackable: true, maxStack: 20, restoreThirst: 20, restoreHealth: -6, color: '#65734b', accent: '#a3b18a' },
  water: { id: 'water', category: 'consumable', stackable: true, maxStack: 25, restoreThirst: 44, restoreEnergy: 8, color: '#0284c7', accent: '#7dd3fc' },
  bottle: { id: 'bottle', category: 'consumable', stackable: true, maxStack: 10, restoreThirst: 70, restoreEnergy: 12, color: '#0ea5e9', accent: '#bae6fd' },
  medkit: { id: 'medkit', category: 'consumable', stackable: true, maxStack: 10, restoreHealth: 60, color: '#dc2626', accent: '#ffffff' },
  antidote: { id: 'antidote', category: 'consumable', stackable: true, maxStack: 10, restoreHealth: 40, restoreEnergy: 25, color: '#10b981', accent: '#a7f3d0' },

  // Tools & Melee Weapons
  axe_1: { id: 'axe_1', category: 'tool', stackable: false, maxStack: 1, equipSlot: 'tool', tier: 1, toolKind: 'axe', power: 20, color: '#9ca3af', accent: '#78350f' },
  axe_2: { id: 'axe_2', category: 'tool', stackable: false, maxStack: 1, equipSlot: 'tool', tier: 2, toolKind: 'axe', power: 36, color: '#e5e7eb', accent: '#b45309' },
  pickaxe_1: { id: 'pickaxe_1', category: 'tool', stackable: false, maxStack: 1, equipSlot: 'tool', tier: 1, toolKind: 'pickaxe', power: 20, color: '#94a3b8', accent: '#78350f' },
  pickaxe_2: { id: 'pickaxe_2', category: 'tool', stackable: false, maxStack: 1, equipSlot: 'tool', tier: 2, toolKind: 'pickaxe', power: 38, color: '#38bdf8', accent: '#475569' },
  hammer: { id: 'hammer', category: 'tool', stackable: false, maxStack: 1, equipSlot: 'tool', tier: 1, toolKind: 'hammer', power: 18, color: '#64748b', accent: '#d97706' },
  flashlight: { id: 'flashlight', category: 'tool', stackable: false, maxStack: 1, equipSlot: 'tool', tier: 1, toolKind: 'flashlight', power: 12, color: '#eab308', accent: '#fef08a' },

  // Expanded Anti-Zombie Arsenal
  spiked_bat: { id: 'spiked_bat', category: 'tool', stackable: false, maxStack: 1, equipSlot: 'tool', tier: 1, toolKind: 'weapon', power: 34, cooldown: 0.28, color: '#92400e', accent: '#cbd5e1' },
  machete: { id: 'machete', category: 'tool', stackable: false, maxStack: 1, equipSlot: 'tool', tier: 2, toolKind: 'weapon', power: 40, cooldown: 0.2, color: '#cbd5e1', accent: '#ef4444' },
  spear: { id: 'spear', category: 'tool', stackable: false, maxStack: 1, equipSlot: 'tool', tier: 2, toolKind: 'weapon', power: 44, cooldown: 0.26, color: '#a16207', accent: '#e2e8f0' },
  katana: { id: 'katana', category: 'tool', stackable: false, maxStack: 1, equipSlot: 'tool', tier: 3, toolKind: 'weapon', power: 62, cooldown: 0.17, color: '#e2e8f0', accent: '#f59e0b' },
  chainsaw: { id: 'chainsaw', category: 'tool', stackable: false, maxStack: 1, equipSlot: 'tool', tier: 4, toolKind: 'weapon', power: 46, cooldown: 0.11, color: '#ea580c', accent: '#facc15' },

  crossbow: { id: 'crossbow', category: 'tool', stackable: false, maxStack: 1, equipSlot: 'tool', tier: 2, toolKind: 'ranged', power: 48, range: 460, cooldown: 0.45, pellets: 1, spread: 0, ammoItemId: 'ammo', color: '#78350f', accent: '#fbbf24' },
  pistol: { id: 'pistol', category: 'tool', stackable: false, maxStack: 1, equipSlot: 'tool', tier: 2, toolKind: 'ranged', power: 58, range: 520, cooldown: 0.28, pellets: 1, spread: 0.04, ammoItemId: 'ammo', color: '#334155', accent: '#ef4444' },
  shotgun: { id: 'shotgun', category: 'tool', stackable: false, maxStack: 1, equipSlot: 'tool', tier: 3, toolKind: 'ranged', power: 28, range: 360, cooldown: 0.62, pellets: 5, spread: 0.34, ammoItemId: 'ammo', color: '#475569', accent: '#f97316' },
  rifle: { id: 'rifle', category: 'tool', stackable: false, maxStack: 1, equipSlot: 'tool', tier: 3, toolKind: 'ranged', power: 44, range: 600, cooldown: 0.14, pellets: 1, spread: 0.06, ammoItemId: 'ammo', color: '#1e293b', accent: '#22c55e' },
  sniper: { id: 'sniper', category: 'tool', stackable: false, maxStack: 1, equipSlot: 'tool', tier: 4, toolKind: 'ranged', power: 130, range: 820, cooldown: 0.8, pellets: 1, spread: 0, pierce: true, ammoItemId: 'ammo', color: '#3f6212', accent: '#38bdf8' },
  molotov: { id: 'molotov', category: 'tool', stackable: true, maxStack: 12, equipSlot: 'tool', tier: 2, toolKind: 'throwable', power: 95, range: 340, cooldown: 0.5, color: '#ea580c', accent: '#fde047' },

  // Equipment
  clothes_light: { id: 'clothes_light', category: 'equipment', stackable: false, maxStack: 1, equipSlot: 'clothing', cooling: 12, armor: 6, color: '#d6d3d1', accent: '#a8a29e' },
  clothes_warm: { id: 'clothes_warm', category: 'equipment', stackable: false, maxStack: 1, equipSlot: 'clothing', warmth: 18, armor: 12, color: '#b45309', accent: '#fef3c7' },
  clothes_hazmat: { id: 'clothes_hazmat', category: 'equipment', stackable: false, maxStack: 1, equipSlot: 'clothing', warmth: 6, cooling: 6, armor: 18, radiationResist: 100, color: '#eab308', accent: '#1f2937' },
  backpack_small: { id: 'backpack_small', category: 'equipment', stackable: false, maxStack: 1, equipSlot: 'backpack', extraSlots: 6, color: '#6b705c', accent: '#a5a58d' },
  backpack_large: { id: 'backpack_large', category: 'equipment', stackable: false, maxStack: 1, equipSlot: 'backpack', extraSlots: 12, color: '#3f4238', accent: '#d97706' },
};

export const RECIPES: RecipeDef[] = [
  // Early Tools & Anti-Zombie Weapons
  { id: 'rec_axe_1', outputItemId: 'axe_1', outputQty: 1, ingredients: [{ itemId: 'wood', qty: 3 }, { itemId: 'stone', qty: 2 }], unlockLevel: 1, category: 'tools', xpReward: 15 },
  { id: 'rec_pickaxe_1', outputItemId: 'pickaxe_1', outputQty: 1, ingredients: [{ itemId: 'wood', qty: 3 }, { itemId: 'stone', qty: 3 }], unlockLevel: 1, category: 'tools', xpReward: 15 },
  { id: 'rec_hammer', outputItemId: 'hammer', outputQty: 1, ingredients: [{ itemId: 'wood', qty: 2 }, { itemId: 'stone', qty: 2 }, { itemId: 'metal', qty: 1 }], unlockLevel: 1, category: 'tools', xpReward: 18 },
  { id: 'rec_spiked_bat', outputItemId: 'spiked_bat', outputQty: 1, ingredients: [{ itemId: 'wood', qty: 4 }, { itemId: 'metal', qty: 2 }], unlockLevel: 1, category: 'tools', xpReward: 22 },
  { id: 'rec_ammo', outputItemId: 'ammo', outputQty: 10, ingredients: [{ itemId: 'wood', qty: 2 }, { itemId: 'metal', qty: 1 }], unlockLevel: 1, category: 'tools', xpReward: 12 },
  { id: 'rec_crossbow', outputItemId: 'crossbow', outputQty: 1, ingredients: [{ itemId: 'wood', qty: 4 }, { itemId: 'metal', qty: 2 }, { itemId: 'cloth', qty: 2 }], unlockLevel: 1, category: 'tools', xpReward: 34 },
  { id: 'rec_molotov', outputItemId: 'molotov', outputQty: 2, ingredients: [{ itemId: 'glass', qty: 2 }, { itemId: 'cloth', qty: 2 }, { itemId: 'wood', qty: 2 }], unlockLevel: 1, category: 'tools', xpReward: 24 },
  { id: 'rec_machete', outputItemId: 'machete', outputQty: 1, ingredients: [{ itemId: 'metal', qty: 3 }, { itemId: 'iron', qty: 2 }, { itemId: 'cloth', qty: 1 }], unlockLevel: 2, requiresWorkbench: true, category: 'tools', xpReward: 32 },
  { id: 'rec_spear', outputItemId: 'spear', outputQty: 1, ingredients: [{ itemId: 'wood', qty: 3 }, { itemId: 'iron', qty: 2 }, { itemId: 'cloth', qty: 1 }], unlockLevel: 2, requiresWorkbench: true, category: 'tools', xpReward: 28 },
  { id: 'rec_pistol', outputItemId: 'pistol', outputQty: 1, ingredients: [{ itemId: 'metal', qty: 4 }, { itemId: 'iron', qty: 3 }, { itemId: 'electronics', qty: 1 }], unlockLevel: 2, requiresWorkbench: true, category: 'tools', xpReward: 50 },
  { id: 'rec_shotgun', outputItemId: 'shotgun', outputQty: 1, ingredients: [{ itemId: 'wood', qty: 3 }, { itemId: 'metal', qty: 5 }, { itemId: 'iron', qty: 4 }], unlockLevel: 3, requiresWorkbench: true, category: 'tools', xpReward: 65 },
  { id: 'rec_ammo_pack', outputItemId: 'ammo', outputQty: 25, ingredients: [{ itemId: 'metal', qty: 3 }, { itemId: 'iron', qty: 2 }, { itemId: 'electronics', qty: 1 }], unlockLevel: 3, requiresWorkbench: true, category: 'tools', xpReward: 30 },
  { id: 'rec_katana', outputItemId: 'katana', outputQty: 1, ingredients: [{ itemId: 'iron', qty: 6 }, { itemId: 'metal', qty: 3 }, { itemId: 'cloth', qty: 2 }], unlockLevel: 4, requiresWorkbench: true, category: 'tools', xpReward: 80 },
  { id: 'rec_rifle', outputItemId: 'rifle', outputQty: 1, ingredients: [{ itemId: 'metal', qty: 6 }, { itemId: 'iron', qty: 5 }, { itemId: 'electronics', qty: 2 }], unlockLevel: 4, requiresWorkbench: true, category: 'tools', xpReward: 90 },
  { id: 'rec_sniper', outputItemId: 'sniper', outputQty: 1, ingredients: [{ itemId: 'metal', qty: 6 }, { itemId: 'iron', qty: 6 }, { itemId: 'glass', qty: 3 }, { itemId: 'electronics', qty: 2 }], unlockLevel: 5, requiresWorkbench: true, category: 'tools', xpReward: 115 },
  { id: 'rec_chainsaw', outputItemId: 'chainsaw', outputQty: 1, ingredients: [{ itemId: 'metal', qty: 7 }, { itemId: 'iron', qty: 5 }, { itemId: 'electronics', qty: 3 }], unlockLevel: 6, requiresWorkbench: true, category: 'tools', xpReward: 120 },
  { id: 'rec_flashlight', outputItemId: 'flashlight', outputQty: 1, ingredients: [{ itemId: 'plastic', qty: 2 }, { itemId: 'glass', qty: 1 }, { itemId: 'electronics', qty: 2 }], unlockLevel: 2, requiresWorkbench: true, category: 'tools', xpReward: 32 },
  { id: 'rec_axe_2', outputItemId: 'axe_2', outputQty: 1, ingredients: [{ itemId: 'wood', qty: 3 }, { itemId: 'iron', qty: 4 }, { itemId: 'metal', qty: 2 }], unlockLevel: 2, requiresWorkbench: true, category: 'tools', xpReward: 40 },
  { id: 'rec_pickaxe_2', outputItemId: 'pickaxe_2', outputQty: 1, ingredients: [{ itemId: 'wood', qty: 3 }, { itemId: 'iron', qty: 5 }, { itemId: 'metal', qty: 3 }], unlockLevel: 3, requiresWorkbench: true, category: 'tools', xpReward: 45 },

  // Survival
  { id: 'rec_cooked_meat', outputItemId: 'cooked_meat', outputQty: 1, ingredients: [{ itemId: 'meat', qty: 1 }, { itemId: 'wood', qty: 1 }], unlockLevel: 1, requiresCampfire: true, category: 'survival', xpReward: 12 },
  { id: 'rec_purify_water', outputItemId: 'water', outputQty: 1, ingredients: [{ itemId: 'dirty_water', qty: 1 }, { itemId: 'wood', qty: 1 }], unlockLevel: 1, requiresCampfire: true, category: 'survival', xpReward: 10 },
  { id: 'rec_bottle', outputItemId: 'bottle', outputQty: 1, ingredients: [{ itemId: 'plastic', qty: 2 }, { itemId: 'water', qty: 1 }], unlockLevel: 1, category: 'survival', xpReward: 16 },
  { id: 'rec_medkit', outputItemId: 'medkit', outputQty: 1, ingredients: [{ itemId: 'herb', qty: 3 }, { itemId: 'cloth', qty: 2 }, { itemId: 'water', qty: 1 }], unlockLevel: 1, category: 'survival', xpReward: 22 },
  { id: 'rec_medkit_bundle', outputItemId: 'medkit', outputQty: 3, ingredients: [{ itemId: 'herb', qty: 7 }, { itemId: 'cloth', qty: 5 }, { itemId: 'water', qty: 2 }], unlockLevel: 3, requiresWorkbench: true, category: 'survival', xpReward: 55 },
  { id: 'rec_antidote', outputItemId: 'antidote', outputQty: 1, ingredients: [{ itemId: 'herb', qty: 4 }, { itemId: 'water', qty: 1 }, { itemId: 'glass', qty: 1 }], unlockLevel: 2, category: 'survival', xpReward: 28 },

  // Equipment
  { id: 'rec_backpack_small', outputItemId: 'backpack_small', outputQty: 1, ingredients: [{ itemId: 'cloth', qty: 4 }, { itemId: 'plastic', qty: 2 }], unlockLevel: 1, category: 'equipment', xpReward: 25 },
  { id: 'rec_backpack_large', outputItemId: 'backpack_large', outputQty: 1, ingredients: [{ itemId: 'cloth', qty: 6 }, { itemId: 'plastic', qty: 4 }, { itemId: 'metal', qty: 2 }], unlockLevel: 3, requiresWorkbench: true, category: 'equipment', xpReward: 50 },
  { id: 'rec_clothes_light', outputItemId: 'clothes_light', outputQty: 1, ingredients: [{ itemId: 'cloth', qty: 5 }, { itemId: 'plastic', qty: 1 }], unlockLevel: 2, category: 'equipment', xpReward: 25 },
  { id: 'rec_clothes_warm', outputItemId: 'clothes_warm', outputQty: 1, ingredients: [{ itemId: 'cloth', qty: 6 }, { itemId: 'meat', qty: 2 }, { itemId: 'wood', qty: 1 }], unlockLevel: 2, requiresWorkbench: true, category: 'equipment', xpReward: 35 },
  { id: 'rec_clothes_hazmat', outputItemId: 'clothes_hazmat', outputQty: 1, ingredients: [{ itemId: 'plastic', qty: 6 }, { itemId: 'glass', qty: 2 }, { itemId: 'electronics', qty: 3 }, { itemId: 'cloth', qty: 4 }], unlockLevel: 5, requiresWorkbench: true, category: 'equipment', xpReward: 85 },
];

export const BUILDINGS: Record<BuildingType, BuildingDef> = {
  campfire: { type: 'campfire', cost: [{ itemId: 'wood', qty: 4 }, { itemId: 'stone', qty: 3 }], maxHp: 80, size: 40, passable: false, unlockLevel: 1, lightRadius: 230, xpReward: 20 },
  wall: { type: 'wall', cost: [{ itemId: 'wood', qty: 3 }, { itemId: 'stone', qty: 2 }], maxHp: 175, size: 48, passable: false, unlockLevel: 1, xpReward: 12 },
  barbed_wire: { type: 'barbed_wire', cost: [{ itemId: 'wood', qty: 2 }, { itemId: 'metal', qty: 2 }], maxHp: 120, size: 46, passable: true, damageOnTouch: 14, unlockLevel: 1, xpReward: 16 },
  door: { type: 'door', cost: [{ itemId: 'wood', qty: 4 }, { itemId: 'metal', qty: 1 }], maxHp: 140, size: 48, passable: false, unlockLevel: 1, xpReward: 15 },
  window: { type: 'window', cost: [{ itemId: 'wood', qty: 3 }, { itemId: 'glass', qty: 2 }], maxHp: 115, size: 48, passable: false, unlockLevel: 1, xpReward: 16 },
  floor: { type: 'floor', cost: [{ itemId: 'wood', qty: 2 }, { itemId: 'stone', qty: 1 }], maxHp: 100, size: 48, passable: true, unlockLevel: 1, xpReward: 8 },
  roof: { type: 'roof', cost: [{ itemId: 'wood', qty: 4 }, { itemId: 'cloth', qty: 2 }], maxHp: 100, size: 56, passable: true, blocksRain: true, unlockLevel: 1, xpReward: 14 },
  chest: { type: 'chest', cost: [{ itemId: 'wood', qty: 5 }, { itemId: 'iron', qty: 1 }], maxHp: 120, size: 38, passable: false, unlockLevel: 1, xpReward: 18 },
  bed: { type: 'bed', cost: [{ itemId: 'wood', qty: 5 }, { itemId: 'cloth', qty: 4 }], maxHp: 100, size: 46, passable: false, unlockLevel: 1, xpReward: 22 },
  workbench: { type: 'workbench', cost: [{ itemId: 'wood', qty: 6 }, { itemId: 'stone', qty: 4 }, { itemId: 'metal', qty: 2 }], maxHp: 160, size: 48, passable: false, unlockLevel: 1, xpReward: 30 },
  garden: { type: 'garden', cost: [{ itemId: 'wood', qty: 4 }, { itemId: 'herb', qty: 2 }, { itemId: 'water', qty: 1 }], maxHp: 90, size: 52, passable: true, unlockLevel: 2, xpReward: 26 },
  water_tank: { type: 'water_tank', cost: [{ itemId: 'metal', qty: 4 }, { itemId: 'plastic', qty: 4 }], maxHp: 180, size: 46, passable: false, unlockLevel: 2, xpReward: 32 },
  generator: { type: 'generator', cost: [{ itemId: 'metal', qty: 5 }, { itemId: 'iron', qty: 4 }, { itemId: 'electronics', qty: 3 }], maxHp: 210, size: 48, passable: false, unlockLevel: 3, lightRadius: 290, xpReward: 48 },
  watchtower: { type: 'watchtower', cost: [{ itemId: 'wood', qty: 8 }, { itemId: 'metal', qty: 5 }, { itemId: 'electronics', qty: 2 }], maxHp: 280, size: 56, passable: false, unlockLevel: 3, lightRadius: 360, xpReward: 60 },
};

export const SKILLS: SkillDef[] = [
  { id: 'forager', nameKey: 'skill_forager', descKey: 'skill_forager_desc', maxLevel: 6, costPerLevel: 1, iconName: 'Axe' },
  { id: 'metabolism', nameKey: 'skill_metabolism', descKey: 'skill_metabolism_desc', maxLevel: 6, costPerLevel: 1, iconName: 'Droplets' },
  { id: 'vitality', nameKey: 'skill_vitality', descKey: 'skill_vitality_desc', maxLevel: 6, costPerLevel: 1, iconName: 'Heart' },
  { id: 'architect', nameKey: 'skill_architect', descKey: 'skill_architect_desc', maxLevel: 6, costPerLevel: 1, iconName: 'Hammer' },
  { id: 'combat', nameKey: 'skill_combat', descKey: 'skill_combat_desc', maxLevel: 6, costPerLevel: 1, iconName: 'Swords' },
];

export const INITIAL_QUESTS: QuestDef[] = [
  {
    id: 'q_shelter',
    titleKey: 'quest_first_shelter',
    descKey: 'quest_first_shelter_desc',
    type: 'build',
    targetId: 'any_structure',
    targetCount: 3,
    progress: 0,
    completed: false,
    claimed: false,
    rewardXp: 75,
    rewardItems: [{ itemId: 'cooked_meat', qty: 2 }, { itemId: 'water', qty: 2 }],
  },
  {
    id: 'q_gather',
    titleKey: 'quest_gather_supplies',
    descKey: 'quest_gather_supplies_desc',
    type: 'collect',
    targetId: 'any_resource',
    targetCount: 20,
    progress: 0,
    completed: false,
    claimed: false,
    rewardXp: 70,
    rewardItems: [{ itemId: 'cloth', qty: 4 }, { itemId: 'medkit', qty: 1 }],
  },
  {
    id: 'q_explore_city',
    titleKey: 'quest_explore_city',
    descKey: 'quest_explore_city_desc',
    type: 'explore',
    targetId: 'poi',
    targetCount: 2,
    progress: 0,
    completed: false,
    claimed: false,
    rewardXp: 100,
    rewardItems: [{ itemId: 'shotgun', qty: 1 }, { itemId: 'ammo', qty: 12 }],
  },
  {
    id: 'q_craft',
    titleKey: 'quest_craft_tools',
    descKey: 'quest_craft_tools_desc',
    type: 'craft',
    targetId: 'any_craft',
    targetCount: 4,
    progress: 0,
    completed: false,
    claimed: false,
    rewardXp: 95,
    rewardItems: [{ itemId: 'iron', qty: 5 }, { itemId: 'bottle', qty: 1 }],
  },
  {
    id: 'q_hunt_1',
    titleKey: 'quest_hunt_1',
    descKey: 'quest_hunt_1_desc',
    type: 'kill',
    targetId: 'zombie',
    targetCount: 10,
    progress: 0,
    completed: false,
    claimed: false,
    rewardXp: 110,
    rewardItems: [{ itemId: 'pistol', qty: 1 }, { itemId: 'ammo', qty: 16 }],
  },
  {
    id: 'q_survivors',
    titleKey: 'quest_help_survivors',
    descKey: 'quest_help_survivors_desc',
    type: 'help_npc',
    targetId: 'npc',
    targetCount: 2,
    progress: 0,
    completed: false,
    claimed: false,
    rewardXp: 135,
    rewardItems: [{ itemId: 'backpack_small', qty: 1 }, { itemId: 'antidote', qty: 2 }],
  },
  {
    id: 'q_survive_3',
    titleKey: 'quest_survive_3',
    descKey: 'quest_survive_3_desc',
    type: 'survive_days',
    targetId: 'days',
    targetCount: 3,
    progress: 1,
    completed: false,
    claimed: false,
    rewardXp: 150,
    rewardItems: [{ itemId: 'medkit', qty: 2 }, { itemId: 'cooked_meat', qty: 3 }],
  },
  {
    id: 'q_explore_deep',
    titleKey: 'quest_explore_deep',
    descKey: 'quest_explore_deep_desc',
    type: 'explore',
    targetId: 'poi',
    targetCount: 6,
    progress: 0,
    completed: false,
    claimed: false,
    rewardXp: 190,
    rewardItems: [{ itemId: 'backpack_large', qty: 1 }, { itemId: 'ammo', qty: 20 }],
  },
  {
    id: 'q_hunt_2',
    titleKey: 'quest_hunt_2',
    descKey: 'quest_hunt_2_desc',
    type: 'kill',
    targetId: 'zombie',
    targetCount: 35,
    progress: 0,
    completed: false,
    claimed: false,
    rewardXp: 260,
    rewardItems: [{ itemId: 'rifle', qty: 1 }, { itemId: 'ammo', qty: 30 }],
  },
  {
    id: 'q_survive_7',
    titleKey: 'quest_survive_7',
    descKey: 'quest_survive_7_desc',
    type: 'survive_days',
    targetId: 'days',
    targetCount: 7,
    progress: 1,
    completed: false,
    claimed: false,
    rewardXp: 360,
    rewardItems: [{ itemId: 'sniper', qty: 1 }, { itemId: 'antidote', qty: 3 }, { itemId: 'medkit', qty: 2 }],
  },
];

export const INITIAL_CHALLENGES: ChallengeDef[] = [
  {
    id: 'ch_night_survivor',
    titleKey: 'ch_night_survivor_title',
    descKey: 'ch_night_survivor_desc',
    metric: 'days',
    targetCount: 5,
    progress: 1,
    completed: false,
    claimed: false,
    rewardXp: 240,
    rewardItems: [{ itemId: 'medkit', qty: 2 }, { itemId: 'cooked_meat', qty: 3 }],
  },
  {
    id: 'ch_horde_breaker',
    titleKey: 'ch_horde_breaker_title',
    descKey: 'ch_horde_breaker_desc',
    metric: 'zombies',
    targetCount: 50,
    progress: 0,
    completed: false,
    claimed: false,
    rewardXp: 320,
    rewardItems: [{ itemId: 'shotgun', qty: 1 }, { itemId: 'ammo', qty: 25 }],
  },
  {
    id: 'ch_alpha_slayer',
    titleKey: 'ch_alpha_slayer_title',
    descKey: 'ch_alpha_slayer_desc',
    metric: 'alphas',
    targetCount: 2,
    progress: 0,
    completed: false,
    claimed: false,
    rewardXp: 480,
    rewardItems: [{ itemId: 'sniper', qty: 1 }, { itemId: 'antidote', qty: 2 }],
  },
  {
    id: 'ch_master_builder',
    titleKey: 'ch_master_builder_title',
    descKey: 'ch_master_builder_desc',
    metric: 'buildings',
    targetCount: 15,
    progress: 0,
    completed: false,
    claimed: false,
    rewardXp: 280,
    rewardItems: [{ itemId: 'iron', qty: 10 }, { itemId: 'metal', qty: 10 }],
  },
  {
    id: 'ch_pathfinder',
    titleKey: 'ch_pathfinder_title',
    descKey: 'ch_pathfinder_desc',
    metric: 'pois',
    targetCount: 12,
    progress: 0,
    completed: false,
    claimed: false,
    rewardXp: 360,
    rewardItems: [{ itemId: 'backpack_large', qty: 1 }, { itemId: 'ammo', qty: 20 }],
  },
  {
    id: 'ch_savior',
    titleKey: 'ch_savior_title',
    descKey: 'ch_savior_desc',
    metric: 'npcs',
    targetCount: 4,
    progress: 0,
    completed: false,
    claimed: false,
    rewardXp: 340,
    rewardItems: [{ itemId: 'water', qty: 4 }, { itemId: 'cooked_meat', qty: 4 }],
  },
  {
    id: 'ch_arsenal',
    titleKey: 'ch_arsenal_title',
    descKey: 'ch_arsenal_desc',
    metric: 'crafts',
    targetCount: 12,
    progress: 0,
    completed: false,
    claimed: false,
    rewardXp: 290,
    rewardItems: [{ itemId: 'molotov', qty: 3 }, { itemId: 'ammo', qty: 20 }],
  },
  {
    id: 'ch_legend',
    titleKey: 'ch_legend_title',
    descKey: 'ch_legend_desc',
    metric: 'legend',
    targetCount: 10,
    secondaryTarget: 100,
    progress: 1,
    completed: false,
    claimed: false,
    rewardXp: 750,
    rewardItems: [{ itemId: 'chainsaw', qty: 1 }, { itemId: 'antidote', qty: 3 }, { itemId: 'medkit', qty: 3 }],
  },
];

export function xpForNextLevel(level: number): number {
  return Math.floor(110 * Math.pow(1.42, level - 1));
}
