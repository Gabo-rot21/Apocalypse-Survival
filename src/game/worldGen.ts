import {
  FOG_GRID_SIZE,
  INITIAL_CHALLENGES,
  INITIAL_QUESTS,
  REGIONS,
  WORLD_SIZE,
} from './data';
import {
  EnemyKind,
  GameWorldState,
  InventorySlot,
  NpcRole,
  PlayerCustomization,
  PointOfInterest,
  PoiKind,
  RegionId,
  ResourceNode,
  ResourceNodeKind,
  WorldEntity,
  WorldNpc,
} from './types';

function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createNewWorld(seedInput?: number, custom?: PlayerCustomization): GameWorldState {
  const seed = seedInput ?? Math.floor(Math.random() * 999999) + 1;
  const rng = mulberry32(seed);

  const customization: PlayerCustomization = custom ?? {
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
  };

  const startX = 1120;
  const startY = 1650;

  const nodes: ResourceNode[] = [];
  const pois: PointOfInterest[] = [];
  const entities: WorldEntity[] = [];
  const npcs: WorldNpc[] = [];

  let idCounter = 1;
  const nextId = (prefix: string) => `${prefix}_${idCounter++}`;

  const addNodesInRegion = (
    region: RegionId,
    count: number,
    kinds: { kind: ResourceNodeKind; weight: number; radius: number; hp: number }[]
  ) => {
    const b = REGIONS[region].bounds;
    const totalWeight = kinds.reduce((s, k) => s + k.weight, 0);

    for (let i = 0; i < count; i++) {
      const x = b.x1 + 70 + rng() * (b.x2 - b.x1 - 140);
      const y = b.y1 + 70 + rng() * (b.y2 - b.y1 - 140);
      if (Math.hypot(x - startX, y - startY) < 130) continue;

      let pick = rng() * totalWeight;
      let chosen = kinds[0];
      for (const k of kinds) {
        pick -= k.weight;
        if (pick <= 0) {
          chosen = k;
          break;
        }
      }

      nodes.push({
        id: nextId('node'),
        kind: chosen.kind,
        region,
        x,
        y,
        radius: chosen.radius,
        hp: chosen.hp,
        maxHp: chosen.hp,
        rotation: rng() * Math.PI * 2,
        scale: 0.88 + rng() * 0.28,
        respawnTimer: 0,
      });
    }
  };

  addNodesInRegion('forest', 260, [
    { kind: 'tree_pine', weight: 32, radius: 24, hp: 50 },
    { kind: 'tree_oak', weight: 24, radius: 26, hp: 55 },
    { kind: 'berry_bush', weight: 16, radius: 18, hp: 25 },
    { kind: 'herb_patch', weight: 12, radius: 15, hp: 20 },
    { kind: 'rock', weight: 14, radius: 22, hp: 60 },
    { kind: 'water_pond', weight: 6, radius: 42, hp: 9999 },
    { kind: 'supply_chest', weight: 3, radius: 18, hp: 30 },
  ]);

  addNodesInRegion('city', 250, [
    { kind: 'car_wreck', weight: 24, radius: 30, hp: 70 },
    { kind: 'crate', weight: 22, radius: 18, hp: 35 },
    { kind: 'glass_ruin', weight: 14, radius: 20, hp: 40 },
    { kind: 'electronics_rack', weight: 13, radius: 20, hp: 55 },
    { kind: 'metal_scrap', weight: 16, radius: 22, hp: 60 },
    { kind: 'dead_tree', weight: 9, radius: 20, hp: 40 },
    { kind: 'supply_chest', weight: 4, radius: 18, hp: 30 },
  ]);

  addNodesInRegion('desert', 210, [
    { kind: 'cactus', weight: 32, radius: 18, hp: 35 },
    { kind: 'rock', weight: 28, radius: 24, hp: 65 },
    { kind: 'metal_scrap', weight: 16, radius: 22, hp: 60 },
    { kind: 'car_wreck', weight: 12, radius: 30, hp: 75 },
    { kind: 'iron_vein', weight: 8, radius: 22, hp: 80 },
    { kind: 'supply_chest', weight: 4, radius: 18, hp: 30 },
  ]);

  addNodesInRegion('snow', 220, [
    { kind: 'tree_pine', weight: 30, radius: 24, hp: 50 },
    { kind: 'ice_crystal', weight: 24, radius: 20, hp: 45 },
    { kind: 'iron_vein', weight: 20, radius: 22, hp: 85 },
    { kind: 'rock', weight: 16, radius: 22, hp: 65 },
    { kind: 'crate', weight: 6, radius: 18, hp: 35 },
    { kind: 'supply_chest', weight: 4, radius: 18, hp: 30 },
  ]);

  addNodesInRegion('industrial', 235, [
    { kind: 'metal_scrap', weight: 28, radius: 24, hp: 70 },
    { kind: 'electronics_rack', weight: 21, radius: 22, hp: 65 },
    { kind: 'iron_vein', weight: 20, radius: 22, hp: 85 },
    { kind: 'crate', weight: 17, radius: 18, hp: 35 },
    { kind: 'glass_ruin', weight: 10, radius: 20, hp: 40 },
    { kind: 'supply_chest', weight: 4, radius: 18, hp: 30 },
  ]);

  addNodesInRegion('contaminated', 205, [
    { kind: 'contaminated_pool', weight: 21, radius: 36, hp: 9999 },
    { kind: 'electronics_rack', weight: 24, radius: 22, hp: 70 },
    { kind: 'iron_vein', weight: 20, radius: 22, hp: 90 },
    { kind: 'herb_patch', weight: 19, radius: 16, hp: 25 },
    { kind: 'metal_scrap', weight: 12, radius: 22, hp: 70 },
    { kind: 'supply_chest', weight: 6, radius: 18, hp: 35 },
  ]);

  const starterResources: { kind: ResourceNodeKind; dx: number; dy: number; r: number; hp: number }[] = [
    { kind: 'tree_pine', dx: -165, dy: -80, r: 24, hp: 45 },
    { kind: 'tree_oak', dx: 175, dy: -90, r: 25, hp: 50 },
    { kind: 'rock', dx: -150, dy: 120, r: 22, hp: 50 },
    { kind: 'berry_bush', dx: 135, dy: 105, r: 18, hp: 20 },
    { kind: 'herb_patch', dx: 40, dy: -165, r: 15, hp: 18 },
    { kind: 'water_pond', dx: -260, dy: 20, r: 44, hp: 9999 },
    { kind: 'crate', dx: 220, dy: 30, r: 18, hp: 30 },
  ];
  for (const s of starterResources) {
    nodes.push({
      id: nextId('node'),
      kind: s.kind,
      region: 'forest',
      x: startX + s.dx,
      y: startY + s.dy,
      radius: s.r,
      hp: s.hp,
      maxHp: s.hp,
      rotation: rng() * Math.PI * 2,
      scale: 1,
      respawnTimer: 0,
    });
  }

  // Explorable World Buildings & Extraction/Ending Landmarks across all 6 Regions
  const poiSpecs: { region: RegionId; kind: PoiKind; rx: number; ry: number; radius?: number; secret?: boolean }[] = [
    // Forest
    { region: 'forest', kind: 'abandoned_house', rx: 0.62, ry: 0.34, radius: 90 },
    { region: 'forest', kind: 'gas_station', rx: 0.84, ry: 0.56, radius: 105 },
    { region: 'forest', kind: 'abandoned_shelter', rx: 0.28, ry: 0.24, radius: 85 },
    { region: 'forest', kind: 'cave', rx: 0.72, ry: 0.78, radius: 75 },
    { region: 'forest', kind: 'abandoned_house', rx: 0.38, ry: 0.68, radius: 90 },
    { region: 'forest', kind: 'secret_bunker', rx: 0.16, ry: 0.84, radius: 80, secret: true },
    // City
    { region: 'city', kind: 'gas_station', rx: 0.20, ry: 0.24, radius: 105 },
    { region: 'city', kind: 'supermarket', rx: 0.52, ry: 0.22, radius: 115 },
    { region: 'city', kind: 'police_station', rx: 0.32, ry: 0.52, radius: 105 },
    { region: 'city', kind: 'abandoned_house', rx: 0.68, ry: 0.44, radius: 90 },
    { region: 'city', kind: 'hospital_ruin', rx: 0.34, ry: 0.78, radius: 105 },
    { region: 'city', kind: 'warehouse', rx: 0.72, ry: 0.66, radius: 115 },
    { region: 'city', kind: 'radio_tower', rx: 0.54, ry: 0.56, radius: 80 },
    { region: 'city', kind: 'helipad', rx: 0.84, ry: 0.84, radius: 110 },
    // Desert
    { region: 'desert', kind: 'gas_station', rx: 0.32, ry: 0.24, radius: 105 },
    { region: 'desert', kind: 'oasis', rx: 0.52, ry: 0.52, radius: 85 },
    { region: 'desert', kind: 'abandoned_house', rx: 0.74, ry: 0.30, radius: 90 },
    { region: 'desert', kind: 'warehouse', rx: 0.24, ry: 0.74, radius: 115 },
    { region: 'desert', kind: 'radio_tower', rx: 0.76, ry: 0.78, radius: 80 },
    // Snow
    { region: 'snow', kind: 'abandoned_house', rx: 0.28, ry: 0.32, radius: 90 },
    { region: 'snow', kind: 'cave', rx: 0.44, ry: 0.52, radius: 75 },
    { region: 'snow', kind: 'research_station', rx: 0.72, ry: 0.58, radius: 105 },
    { region: 'snow', kind: 'helipad', rx: 0.78, ry: 0.24, radius: 110 },
    // Industrial
    { region: 'industrial', kind: 'warehouse', rx: 0.26, ry: 0.30, radius: 115 },
    { region: 'industrial', kind: 'gas_station', rx: 0.68, ry: 0.24, radius: 105 },
    { region: 'industrial', kind: 'factory_core', rx: 0.50, ry: 0.54, radius: 115 },
    { region: 'industrial', kind: 'radio_tower', rx: 0.24, ry: 0.78, radius: 80 },
    { region: 'industrial', kind: 'abandoned_house', rx: 0.78, ry: 0.76, radius: 90 },
    // Contaminated
    { region: 'contaminated', kind: 'police_station', rx: 0.32, ry: 0.28, radius: 105 },
    { region: 'contaminated', kind: 'research_station', rx: 0.52, ry: 0.52, radius: 105 },
    { region: 'contaminated', kind: 'warehouse', rx: 0.24, ry: 0.74, radius: 115 },
    { region: 'contaminated', kind: 'secret_bunker', rx: 0.78, ry: 0.78, radius: 80, secret: true },
  ];

  for (const p of poiSpecs) {
    const b = REGIONS[p.region].bounds;
    const x = b.x1 + p.rx * (b.x2 - b.x1);
    const y = b.y1 + p.ry * (b.y2 - b.y1);
    pois.push({
      id: nextId('poi'),
      kind: p.kind,
      region: p.region,
      x,
      y,
      radius: p.radius || 85,
      discovered: false,
      secret: p.secret,
      looted: false,
    });
    if (p.kind === 'oasis') {
      nodes.push({
        id: nextId('node'),
        kind: 'water_pond',
        region: p.region,
        x,
        y,
        radius: 54,
        hp: 9999,
        maxHp: 9999,
        rotation: 0,
        scale: 1.2,
        respawnTimer: 0,
      });
    }
  }

  // Zombie-heavy apocalypse spawns
  const spawnEnemies = (region: RegionId, count: number, list: { kind: EnemyKind; hp: number; dmg: number; spd: number }[]) => {
    const b = REGIONS[region].bounds;
    for (let i = 0; i < count; i++) {
      const x = b.x1 + 120 + rng() * (b.x2 - b.x1 - 240);
      const y = b.y1 + 120 + rng() * (b.y2 - b.y1 - 240);
      if (Math.hypot(x - startX, y - startY) < 360) continue;
      const spec = list[Math.floor(rng() * list.length)];
      entities.push({
        id: nextId('enemy'),
        kind: spec.kind,
        region,
        x,
        y,
        vx: 0,
        vy: 0,
        hp: spec.hp,
        maxHp: spec.hp,
        damage: spec.dmg,
        speed: spec.spd,
        facing: rng() * Math.PI * 2,
        state: 'patrol',
        attackCooldown: 0,
        homeX: x,
        homeY: y,
        animPhase: rng() * 6.28,
      });
    }
  };

  spawnEnemies('forest', 28, [
    { kind: 'zombie_walker', hp: 50, dmg: 7, spd: 82 },
    { kind: 'zombie_walker', hp: 58, dmg: 8, spd: 88 },
    { kind: 'wolf', hp: 52, dmg: 7, spd: 118 },
  ]);
  spawnEnemies('city', 46, [
    { kind: 'zombie_walker', hp: 65, dmg: 10, spd: 92 },
    { kind: 'zombie_runner', hp: 52, dmg: 11, spd: 134 },
    { kind: 'zombie_brute', hp: 135, dmg: 17, spd: 76 },
  ]);
  spawnEnemies('desert', 32, [
    { kind: 'zombie_walker', hp: 70, dmg: 11, spd: 94 },
    { kind: 'scorpion', hp: 75, dmg: 13, spd: 116 },
    { kind: 'zombie_runner', hp: 55, dmg: 12, spd: 134 },
  ]);
  spawnEnemies('snow', 32, [
    { kind: 'zombie_walker', hp: 75, dmg: 12, spd: 90 },
    { kind: 'frost_beast', hp: 120, dmg: 18, spd: 114 },
    { kind: 'zombie_brute', hp: 140, dmg: 18, spd: 78 },
  ]);
  spawnEnemies('industrial', 42, [
    { kind: 'zombie_runner', hp: 68, dmg: 14, spd: 138 },
    { kind: 'zombie_brute', hp: 155, dmg: 20, spd: 80 },
    { kind: 'zombie_bloater', hp: 115, dmg: 16, spd: 86 },
  ]);
  spawnEnemies('contaminated', 44, [
    { kind: 'zombie_bloater', hp: 140, dmg: 21, spd: 92 },
    { kind: 'mutant', hp: 160, dmg: 23, spd: 118 },
  ]);

  // Seed Alpha Boss threats in Snow, Industrial & Contaminated for late-game hunting & Cure ending
  entities.push(
    {
      id: nextId('alpha'),
      kind: 'frost_beast',
      region: 'snow',
      x: 6150,
      y: 1600,
      vx: 0,
      vy: 0,
      hp: 300,
      maxHp: 300,
      damage: 22,
      speed: 104,
      facing: 0,
      state: 'patrol',
      attackCooldown: 0,
      homeX: 6150,
      homeY: 1600,
      animPhase: 0.7,
      isAlpha: true,
    },
    {
      id: nextId('alpha'),
      kind: 'zombie_brute',
      region: 'industrial',
      x: 3650,
      y: 5550,
      vx: 0,
      vy: 0,
      hp: 350,
      maxHp: 350,
      damage: 25,
      speed: 92,
      facing: 0,
      state: 'patrol',
      attackCooldown: 0,
      homeX: 3650,
      homeY: 5550,
      animPhase: 0,
      isAlpha: true,
    },
    {
      id: nextId('alpha'),
      kind: 'mutant',
      region: 'contaminated',
      x: 6050,
      y: 5500,
      vx: 0,
      vy: 0,
      hp: 420,
      maxHp: 420,
      damage: 28,
      speed: 112,
      facing: 0,
      state: 'patrol',
      attackCooldown: 0,
      homeX: 6050,
      homeY: 5500,
      animPhase: 1.5,
      isAlpha: true,
    }
  );

  const npcSpecs: {
    name: string;
    role: NpcRole;
    region: RegionId;
    x: number;
    y: number;
    jacket: string;
    hair: string;
  }[] = [
    { name: 'Mateo', role: 'survivor', region: 'forest', x: startX + 310, y: startY - 220, jacket: '#7c5338', hair: '#231f20' },
    { name: 'Nora', role: 'injured', region: 'forest', x: 1640, y: 2450, jacket: '#9e4747', hair: '#5a3525' },
    { name: 'Kael', role: 'merchant', region: 'city', x: 2880, y: 1450, jacket: '#3b5978', hair: '#d6c3a5' },
    { name: 'Soren', role: 'explorer', region: 'city', x: 3880, y: 2540, jacket: '#4d6a4c', hair: '#3b2820' },
    { name: 'Valeria', role: 'group_leader', region: 'desert', x: 1260, y: 4920, jacket: '#a67b4b', hair: '#1c1917' },
    { name: 'Viktor', role: 'merchant', region: 'snow', x: 5650, y: 1720, jacket: '#4b5563', hair: '#e5e7eb' },
    { name: 'Aria', role: 'explorer', region: 'industrial', x: 3520, y: 4950, jacket: '#78350f', hair: '#991b1b' },
    { name: 'Dr. Vance', role: 'survivor', region: 'city', x: 4280, y: 1260, jacket: '#0f766e', hair: '#cbd5e1' },
  ];

  for (const n of npcSpecs) {
    npcs.push({
      id: nextId('npc'),
      name: n.name,
      role: n.role,
      region: n.region,
      x: n.x,
      y: n.y,
      homeX: n.x,
      homeY: n.y,
      facing: rng() * Math.PI * 2,
      trust: n.role === 'injured' ? 15 : 30,
      recruited: false,
      helped: false,
      jacketColor: n.jacket,
      hairColor: n.hair,
      skinColor: '#deb394',
      gatherTimer: 20,
      trades:
        n.role === 'merchant'
          ? [
              { id: 't1', giveItemId: 'wood', giveQty: 6, receiveItemId: 'metal', receiveQty: 3 },
              { id: 't2', giveItemId: 'stone', giveQty: 6, receiveItemId: 'iron', receiveQty: 3 },
              { id: 't3', giveItemId: 'herb', giveQty: 4, receiveItemId: 'medkit', receiveQty: 1 },
              { id: 't4', giveItemId: 'metal', giveQty: 4, receiveItemId: 'ammo', receiveQty: 12 },
            ]
          : [
              { id: 't5', giveItemId: 'fruit', giveQty: 3, receiveItemId: 'water', receiveQty: 2 },
              { id: 't6', giveItemId: 'cloth', giveQty: 3, receiveItemId: 'herb', receiveQty: 3 },
            ],
    });
  }

  // Starter loadout tailored to Survivor Class (canonical: equipped weapon in Equipment Slot, no duplicates!)
  const baseInventorySlots = 23;
  const inventory: (InventorySlot | null)[] = Array(baseInventorySlots).fill(null);
  inventory[0] = { itemId: 'water', quantity: 3 };
  inventory[1] = { itemId: 'fruit', quantity: 4 };
  inventory[2] = { itemId: 'medkit', quantity: 1 };
  inventory[3] = { itemId: 'wood', quantity: 6 };
  inventory[4] = { itemId: 'stone', quantity: 4 };

  let equippedTool: string | null = 'axe_1';
  if (customization.survivorClass === 'scavenger') {
    equippedTool = 'spiked_bat';
    inventory[5] = { itemId: 'axe_1', quantity: 1 };
    inventory[6] = { itemId: 'metal', quantity: 3 };
  } else if (customization.survivorClass === 'hunter') {
    equippedTool = 'crossbow';
    inventory[5] = { itemId: 'axe_1', quantity: 1 };
    inventory[6] = { itemId: 'ammo', quantity: 18 };
  } else if (customization.survivorClass === 'medic') {
    inventory[2] = { itemId: 'medkit', quantity: 3 };
    inventory[5] = { itemId: 'herb', quantity: 4 };
  } else if (customization.survivorClass === 'engineer') {
    inventory[5] = { itemId: 'hammer', quantity: 1 };
    inventory[6] = { itemId: 'metal', quantity: 4 };
  }

  const fogExplored = new Array(FOG_GRID_SIZE * FOG_GRID_SIZE).fill(0);

  return {
    runId: `run_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    seed,
    day: 1,
    timeOfDay: 0.28,
    weather: 'clear',
    weatherTimer: 95,
    ambientTemp: 20,
    lightningFlash: 0,
    tutorialStep: 0,
    player: {
      x: startX,
      y: startY,
      vx: 0,
      vy: 0,
      facing: 0,
      health: 100,
      maxHealth: 100,
      hunger: 92,
      maxHunger: 100,
      thirst: 90,
      maxThirst: 100,
      energy: 100,
      maxEnergy: 100,
      temperature: 36.6,
      xp: 0,
      level: 1,
      skillPoints: 1,
      skills: {
        forager: 0,
        metabolism: 0,
        vitality: 0,
        architect: 0,
        combat: 0,
      },
      inventory,
      baseInventorySlots,
      equipped: {
        tool: equippedTool,
        clothing: null,
        backpack: null,
        accessory: null,
      },
      hotbarIndex: 0,
      flashlightOn: false,
      swingTimer: 0,
      shootCooldown: 0,
      dashTimer: 0,
      dashCooldown: 0,
      hurtTimer: 0,
      walkCycle: 0,
      unlockedRegions: ['forest', 'city'],
      stats: {
        daysSurvived: 1,
        resourcesGathered: 0,
        itemsCrafted: 0,
        structuresBuilt: 0,
        enemiesDefeated: 0,
        zombiesKilled: 0,
        poisDiscovered: 0,
        questsCompleted: 0,
        npcsRecruited: 0,
        alphasKilled: 0,
        challengesCompleted: 0,
      },
    },
    customization,
    nodes,
    buildings: [],
    entities,
    npcs,
    pois,
    quests: INITIAL_QUESTS.map((q) => ({ ...q })),
    challenges: INITIAL_CHALLENGES.map((c) => ({ ...c, rewardItems: c.rewardItems.map((r) => ({ ...r })) })),
    fogExplored,
    activeEvent: null,
    lastSavedAt: Date.now(),
    rescueReady: false,
    completedEndings: [],
    activeEnding: null,
    zombieRespawnTimer: 14,
  };
}

export function revealFogAround(world: GameWorldState, wx: number, wy: number, radiusWorld: number) {
  const cellSize = WORLD_SIZE / FOG_GRID_SIZE;
  const minCx = Math.max(0, Math.floor((wx - radiusWorld) / cellSize));
  const maxCx = Math.min(FOG_GRID_SIZE - 1, Math.floor((wx + radiusWorld) / cellSize));
  const minCy = Math.max(0, Math.floor((wy - radiusWorld) / cellSize));
  const maxCy = Math.min(FOG_GRID_SIZE - 1, Math.floor((wy + radiusWorld) / cellSize));

  for (let cy = minCy; cy <= maxCy; cy++) {
    for (let cx = minCx; cx <= maxCx; cx++) {
      const centerX = (cx + 0.5) * cellSize;
      const centerY = (cy + 0.5) * cellSize;
      if (Math.hypot(centerX - wx, centerY - wy) <= radiusWorld) {
        world.fogExplored[cy * FOG_GRID_SIZE + cx] = 1;
      }
    }
  }
}
