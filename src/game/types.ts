export type Language = 'es' | 'en' | 'fr' | 'it' | 'de' | 'pt';

export type RegionId =
  | 'forest'
  | 'city'
  | 'desert'
  | 'snow'
  | 'industrial'
  | 'contaminated';

export type TimePhase = 'morning' | 'noon' | 'sunset' | 'night';

export type WeatherType =
  | 'clear'
  | 'rain'
  | 'storm'
  | 'fog'
  | 'snow'
  | 'wind'
  | 'heatwave';

export type ItemCategory = 'resource' | 'consumable' | 'tool' | 'equipment' | 'building_kit';

export type EquipSlot = 'tool' | 'clothing' | 'backpack' | 'accessory';

export interface ItemDef {
  id: string;
  category: ItemCategory;
  stackable: boolean;
  maxStack: number;
  equipSlot?: EquipSlot;
  tier?: number;
  toolKind?: 'axe' | 'pickaxe' | 'hammer' | 'flashlight' | 'weapon' | 'ranged' | 'throwable';
  power?: number;
  range?: number;
  cooldown?: number;
  pellets?: number;
  spread?: number;
  pierce?: boolean;
  ammoItemId?: string;
  warmth?: number;
  cooling?: number;
  armor?: number;
  radiationResist?: number;
  extraSlots?: number;
  restoreHealth?: number;
  restoreHunger?: number;
  restoreThirst?: number;
  restoreEnergy?: number;
  color: string;
  accent: string;
}

export interface InventorySlot {
  itemId: string;
  quantity: number;
}

export interface RecipeDef {
  id: string;
  outputItemId: string;
  outputQty: number;
  ingredients: { itemId: string; qty: number }[];
  unlockLevel: number;
  requiresWorkbench?: boolean;
  requiresCampfire?: boolean;
  requiresGenerator?: boolean;
  category: 'tools' | 'survival' | 'construction' | 'equipment';
  xpReward: number;
}

export type BuildingType =
  | 'wall'
  | 'door'
  | 'window'
  | 'floor'
  | 'roof'
  | 'chest'
  | 'bed'
  | 'campfire'
  | 'workbench'
  | 'garden'
  | 'water_tank'
  | 'generator'
  | 'watchtower'
  | 'barbed_wire';

export type BaseStyle = 'rustic' | 'fortified' | 'scrap_modern';
export type BaseTrimColor = 'amber' | 'olive' | 'slate' | 'crimson';

export interface BuildingDef {
  type: BuildingType;
  cost: { itemId: string; qty: number }[];
  maxHp: number;
  size: number;
  passable: boolean;
  unlockLevel: number;
  lightRadius?: number;
  blocksRain?: boolean;
  damageOnTouch?: number;
  xpReward: number;
}

export interface PlacedBuilding {
  id: string;
  type: BuildingType;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  level: number;
  isOpen?: boolean;
  fuel?: number;
  waterStored?: number;
  growthProgress?: number;
  chestItems?: InventorySlot[];
  style: BaseStyle;
  trimColor: BaseTrimColor;
}

export type ResourceNodeKind =
  | 'tree_pine'
  | 'tree_oak'
  | 'dead_tree'
  | 'rock'
  | 'iron_vein'
  | 'metal_scrap'
  | 'car_wreck'
  | 'crate'
  | 'electronics_rack'
  | 'glass_ruin'
  | 'herb_patch'
  | 'berry_bush'
  | 'water_pond'
  | 'contaminated_pool'
  | 'cactus'
  | 'ice_crystal'
  | 'supply_chest';

export interface ResourceNode {
  id: string;
  kind: ResourceNodeKind;
  region: RegionId;
  x: number;
  y: number;
  radius: number;
  hp: number;
  maxHp: number;
  rotation: number;
  scale: number;
  respawnTimer: number;
  looted?: boolean;
}

export type PoiKind =
  | 'abandoned_shelter'
  | 'abandoned_house'
  | 'gas_station'
  | 'warehouse'
  | 'police_station'
  | 'supermarket'
  | 'cave'
  | 'secret_bunker'
  | 'radio_tower'
  | 'hospital_ruin'
  | 'oasis'
  | 'research_station'
  | 'factory_core'
  | 'helipad';

export interface PointOfInterest {
  id: string;
  kind: PoiKind;
  region: RegionId;
  x: number;
  y: number;
  radius: number;
  discovered: boolean;
  secret?: boolean;
  looted: boolean;
  lootDay?: number;
}

export type EnemyKind =
  | 'zombie_walker'
  | 'zombie_runner'
  | 'zombie_brute'
  | 'zombie_bloater'
  | 'wolf'
  | 'boar'
  | 'raider'
  | 'scorpion'
  | 'frost_beast'
  | 'mutant';

export interface WorldEntity {
  id: string;
  kind: EnemyKind;
  region: RegionId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  damage: number;
  speed: number;
  facing: number;
  state: 'idle' | 'patrol' | 'chase' | 'attack' | 'flee';
  attackCooldown: number;
  homeX: number;
  homeY: number;
  animPhase: number;
  hurtFlash?: number;
  isServerSynced?: boolean;
  isAlpha?: boolean;
}

export type NpcRole = 'survivor' | 'merchant' | 'explorer' | 'injured' | 'group_leader';

export interface NpcTradeOffer {
  id: string;
  giveItemId: string;
  giveQty: number;
  receiveItemId: string;
  receiveQty: number;
}

export interface WorldNpc {
  id: string;
  name: string;
  role: NpcRole;
  region: RegionId;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  facing: number;
  trust: number;
  recruited: boolean;
  helped: boolean;
  jacketColor: string;
  hairColor: string;
  skinColor: string;
  trades: NpcTradeOffer[];
  questId?: string;
  gatherTimer: number;
}

export interface QuestDef {
  id: string;
  giverNpcId?: string;
  titleKey: string;
  descKey: string;
  type: 'collect' | 'build' | 'explore' | 'craft' | 'survive_days' | 'help_npc' | 'kill';
  targetId: string;
  targetCount: number;
  progress: number;
  completed: boolean;
  claimed: boolean;
  rewardXp: number;
  rewardItems: { itemId: string; qty: number }[];
}

export type EndingId = 'rescue' | 'cure' | 'fortress';

export interface ChallengeDef {
  id: string;
  titleKey: string;
  descKey: string;
  metric: 'days' | 'zombies' | 'alphas' | 'buildings' | 'pois' | 'npcs' | 'crafts' | 'legend';
  targetCount: number;
  secondaryTarget?: number;
  progress: number;
  completed: boolean;
  claimed: boolean;
  rewardXp: number;
  rewardItems: { itemId: string; qty: number }[];
}

export interface SkillDef {
  id: string;
  nameKey: string;
  descKey: string;
  maxLevel: number;
  costPerLevel: number;
  iconName: string;
}

export type SurvivorClass = 'scavenger' | 'hunter' | 'medic' | 'engineer';
export type JacketStyle = 'vest' | 'hoodie' | 'leather' | 'armor';
export type HairStyle = 'short' | 'mohawk' | 'long' | 'buzz' | 'ponytail' | 'spiky';
export type BeardStyle = 'none' | 'stubble' | 'full';
export type AccessoryStyle = 'none' | 'cap' | 'bandana' | 'goggles' | 'gas_mask' | 'helmet' | 'eyepatch';

export interface PlayerCustomization {
  name: string;
  survivorClass: SurvivorClass;
  skinTone: string;
  shirtColor: string;
  jacketStyle: JacketStyle;
  pantsColor: string;
  hairStyle: HairStyle;
  hairColor: string;
  beard: BeardStyle;
  accessory: AccessoryStyle;
  baseStyle: BaseStyle;
  baseTrim: BaseTrimColor;
}

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: number;
  health: number;
  maxHealth: number;
  hunger: number;
  maxHunger: number;
  thirst: number;
  maxThirst: number;
  energy: number;
  maxEnergy: number;
  temperature: number;
  xp: number;
  level: number;
  skillPoints: number;
  skills: Record<string, number>;
  inventory: (InventorySlot | null)[];
  baseInventorySlots: number;
  equipped: {
    tool: string | null;
    clothing: string | null;
    backpack: string | null;
    accessory: string | null;
  };
  hotbarIndex: number;
  flashlightOn: boolean;
  swingTimer: number;
  shootCooldown: number;
  dashTimer: number;
  dashCooldown: number;
  hurtTimer: number;
  walkCycle: number;
  unlockedRegions: RegionId[];
  stats: {
    daysSurvived: number;
    resourcesGathered: number;
    itemsCrafted: number;
    structuresBuilt: number;
    enemiesDefeated: number;
    zombiesKilled: number;
    poisDiscovered: number;
    questsCompleted: number;
    npcsRecruited: number;
    alphasKilled?: number;
    challengesCompleted?: number;
  };
}

export interface Projectile {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  life: number;
  color: string;
  kind: 'bolt' | 'bullet' | 'pellet' | 'molotov';
  pierce?: boolean;
  hitIds?: string[];
}

export interface GroundDecal {
  id: string;
  x: number;
  y: number;
  radius: number;
  rotation: number;
  kind: 'blood' | 'scorch' | 'crack';
  alpha: number;
}

export interface SlashEffect {
  x: number;
  y: number;
  angle: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  alpha: number;
  kind: 'dust' | 'spark' | 'blood' | 'leaf' | 'smoke' | 'rain' | 'snow' | 'toxic' | 'ring' | 'ember';
}

export interface FloatingText {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface RandomEventNotice {
  id: string;
  eventKey: string;
  region: RegionId;
  timestamp: number;
}

export interface RemotePlayer {
  id: string;
  name: string;
  x: number;
  y: number;
  facing: number;
  shirtColor: string;
  skinTone: string;
  hairStyle: string;
  hairColor: string;
  accessory: string;
  equippedTool: string | null;
  health: number;
  level: number;
  swinging: boolean;
}

export interface ChatMessage {
  id: string;
  sender: string;
  text: string;
  ts: number;
}

export interface RankingEntry {
  id: string;
  name: string;
  score: number;
  days: number;
  zombiesKilled: number;
  level: number;
  mode: 'solo' | 'online';
  updatedAt: number;
}

export interface GameSettings {
  language: Language;
  masterVolume: number;
  musicEnabled: boolean;
  sfxEnabled: boolean;
  showMinimap: boolean;
  highQualityLighting: boolean;
  autoSaveEnabled: boolean;
  showTutorial: boolean;
}

export interface GameWorldState {
  runId: string;
  seed: number;
  day: number;
  timeOfDay: number;
  weather: WeatherType;
  weatherTimer: number;
  ambientTemp: number;
  lightningFlash: number;
  tutorialStep: number;
  player: PlayerState;
  customization: PlayerCustomization;
  nodes: ResourceNode[];
  buildings: PlacedBuilding[];
  entities: WorldEntity[];
  npcs: WorldNpc[];
  pois: PointOfInterest[];
  quests: QuestDef[];
  fogExplored: number[];
  activeEvent: RandomEventNotice | null;
  lastSavedAt: number;
  rescueReady?: boolean;
  completedEndings?: EndingId[];
  activeEnding?: EndingId | null;
  challenges?: ChallengeDef[];
  zombieRespawnTimer?: number;
}

export type ActivePanel =
  | 'none'
  | 'inventory'
  | 'crafting'
  | 'building'
  | 'map'
  | 'missions'
  | 'challenges'
  | 'skills'
  | 'rankings'
  | 'stats'
  | 'customization'
  | 'settings';
