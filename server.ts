import express from 'express';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const DATA_DIR = path.resolve(__dirname, 'data');
const RANKINGS_FILE = path.join(DATA_DIR, 'rankings.json');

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

interface OnlinePlayerState {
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

interface SharedBuilding {
  id: string;
  type: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  level: number;
  isOpen?: boolean;
  style: string;
  trimColor: string;
}

interface ServerZombie {
  id: string;
  kind: 'zombie_walker' | 'zombie_runner' | 'zombie_brute' | 'zombie_bloater';
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  facing: number;
  damage: number;
  speed: number;
}

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readRankings(): RankingEntry[] {
  try {
    ensureDataDir();
    if (!fs.existsSync(RANKINGS_FILE)) {
      const seed: RankingEntry[] = [
        { id: 'seed_1', name: 'Comandante Vance', score: 2450, days: 9, zombiesKilled: 64, level: 6, mode: 'online', updatedAt: Date.now() - 86400000 },
        { id: 'seed_2', name: 'Elena Mercer', score: 1780, days: 6, zombiesKilled: 48, level: 5, mode: 'solo', updatedAt: Date.now() - 43200000 },
        { id: 'seed_3', name: 'Kaelen', score: 1120, days: 4, zombiesKilled: 31, level: 4, mode: 'online', updatedAt: Date.now() - 18000000 },
      ];
      fs.writeFileSync(RANKINGS_FILE, JSON.stringify(seed, null, 2));
      return seed;
    }
    const parsed = JSON.parse(fs.readFileSync(RANKINGS_FILE, 'utf-8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeRankings(list: RankingEntry[]) {
  try {
    ensureDataDir();
    const sorted = [...list].sort((a, b) => b.score - a.score).slice(0, 50);
    fs.writeFileSync(RANKINGS_FILE, JSON.stringify(sorted, null, 2));
  } catch {
    // ignore disk errors
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Rankings REST API
  app.get('/api/rankings', (_req, res) => {
    const rankings = readRankings().sort((a, b) => b.score - a.score).slice(0, 30);
    res.json({ rankings });
  });

  app.post('/api/rankings', (req, res) => {
    const body = req.body || {};
    const name = String(body.name || 'Survivor').trim().slice(0, 24) || 'Survivor';
    const days = Math.max(1, Number(body.days) || 1);
    const zombiesKilled = Math.max(0, Number(body.zombiesKilled) || 0);
    const level = Math.max(1, Number(body.level) || 1);
    const structuresBuilt = Math.max(0, Number(body.structuresBuilt) || 0);
    const mode = body.mode === 'online' ? 'online' : 'solo';
    const id = String(body.id || `run_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);

    const score = days * 150 + zombiesKilled * 25 + level * 120 + structuresBuilt * 15;
    const list = readRankings();
    const existingIdx = list.findIndex((r) => r.id === id);
    const entry: RankingEntry = {
      id,
      name,
      score,
      days,
      zombiesKilled,
      level,
      mode,
      updatedAt: Date.now(),
    };

    if (existingIdx >= 0) {
      if (score >= list[existingIdx].score) {
        list[existingIdx] = entry;
      }
    } else {
      list.push(entry);
    }

    writeRankings(list);
    res.json({ ok: true, entry, rankings: readRankings().sort((a, b) => b.score - a.score).slice(0, 30) });
  });

  app.get('/api/online/status', (_req, res) => {
    res.json({
      onlinePlayers: onlinePlayers.size,
      activeZombies: serverZombies.length,
      sharedBuildings: sharedBuildings.length,
    });
  });

  // Create HTTP server & attach WebSocket Server on same port 3000
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  const onlinePlayers = new Map<string, OnlinePlayerState>();
  const socketsByPlayerId = new Map<string, WebSocket>();
  const sharedBuildings: SharedBuilding[] = [];
  let serverZombies: ServerZombie[] = [];

  function spawnServerZombies() {
    const kinds: ServerZombie['kind'][] = ['zombie_walker', 'zombie_walker', 'zombie_runner', 'zombie_brute', 'zombie_bloater'];
    while (serverZombies.length < 34) {
      const kind = kinds[Math.floor(Math.random() * kinds.length)];
      const hp = kind === 'zombie_brute' ? 140 : kind === 'zombie_bloater' ? 110 : kind === 'zombie_runner' ? 55 : 75;
      const speed = kind === 'zombie_runner' ? 132 : kind === 'zombie_brute' ? 78 : 96;
      const damage = kind === 'zombie_brute' ? 18 : kind === 'zombie_bloater' ? 16 : 11;
      serverZombies.push({
        id: `sz_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        kind,
        x: 500 + Math.random() * 4400,
        y: 500 + Math.random() * 3400,
        hp,
        maxHp: hp,
        facing: Math.random() * Math.PI * 2,
        damage,
        speed,
      });
    }
  }
  spawnServerZombies();

  function broadcast(payload: unknown, excludeId?: string) {
    const msg = JSON.stringify(payload);
    for (const [pid, sock] of socketsByPlayerId.entries()) {
      if (pid === excludeId) continue;
      if (sock.readyState === WebSocket.OPEN) {
        sock.send(msg);
      }
    }
  }

  // Authoritative server tick for online co-op zombies (10Hz)
  setInterval(() => {
    if (onlinePlayers.size === 0) return;
    spawnServerZombies();
    const players = Array.from(onlinePlayers.values());

    for (const z of serverZombies) {
      let nearest: OnlinePlayerState | null = null;
      let bestDist = 460;
      for (const pl of players) {
        const d = Math.hypot(pl.x - z.x, pl.y - z.y);
        if (d < bestDist) {
          bestDist = d;
          nearest = pl;
        }
      }
      if (nearest && bestDist > 28) {
        const ang = Math.atan2(nearest.y - z.y, nearest.x - z.x);
        z.facing = ang;
        z.x += Math.cos(ang) * z.speed * 0.1;
        z.y += Math.sin(ang) * z.speed * 0.1;
      }
    }

    broadcast({
      type: 'zombies:sync',
      zombies: serverZombies,
    });
  }, 100);

  wss.on('connection', (ws) => {
    let playerId = '';

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(String(raw));

        if (msg.type === 'player:join') {
          playerId = String(msg.player?.id || `p_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
          const pState: OnlinePlayerState = {
            id: playerId,
            name: String(msg.player?.name || 'Survivor').slice(0, 18),
            x: Number(msg.player?.x) || 680,
            y: Number(msg.player?.y) || 980,
            facing: Number(msg.player?.facing) || 0,
            shirtColor: String(msg.player?.shirtColor || '#4b5e46'),
            skinTone: String(msg.player?.skinTone || '#e0b494'),
            hairStyle: String(msg.player?.hairStyle || 'short'),
            hairColor: String(msg.player?.hairColor || '#2b211a'),
            accessory: String(msg.player?.accessory || 'goggles'),
            equippedTool: msg.player?.equippedTool || null,
            health: Number(msg.player?.health) || 100,
            level: Number(msg.player?.level) || 1,
            swinging: false,
          };

          onlinePlayers.set(playerId, pState);
          socketsByPlayerId.set(playerId, ws);

          // Initial sync to joined player
          ws.send(
            JSON.stringify({
              type: 'world:init',
              playerId,
              players: Array.from(onlinePlayers.values()),
              buildings: sharedBuildings,
              zombies: serverZombies,
            })
          );

          broadcast({ type: 'player:joined', player: pState }, playerId);
        } else if (msg.type === 'player:update' && playerId) {
          const existing = onlinePlayers.get(playerId);
          if (existing && msg.patch) {
            Object.assign(existing, msg.patch);
            broadcast({ type: 'player:updated', id: playerId, patch: msg.patch }, playerId);
          }
        } else if (msg.type === 'building:place' && msg.building) {
          const b = msg.building as SharedBuilding;
          if (!sharedBuildings.some((it) => it.id === b.id)) {
            sharedBuildings.push(b);
            broadcast({ type: 'building:placed', building: b }, playerId);
          }
        } else if (msg.type === 'zombie:hit' && msg.zombieId) {
          const idx = serverZombies.findIndex((z) => z.id === msg.zombieId);
          if (idx >= 0) {
            serverZombies[idx].hp -= Math.max(1, Number(msg.damage) || 15);
            if (serverZombies[idx].hp <= 0) {
              const killedId = serverZombies[idx].id;
              const killerName = onlinePlayers.get(playerId)?.name || 'Survivor';
              serverZombies.splice(idx, 1);
              broadcast({ type: 'zombie:killed', zombieId: killedId, killerId: playerId, killerName });
            }
          }
        } else if (msg.type === 'chat:send' && playerId) {
          const sender = onlinePlayers.get(playerId);
          const text = String(msg.text || '').trim().slice(0, 140);
          if (sender && text) {
            broadcast({
              type: 'chat:message',
              id: `chat_${Date.now()}_${Math.random()}`,
              sender: sender.name,
              text,
              ts: Date.now(),
            });
          }
        }
      } catch {
        // ignore malformed packets
      }
    });

    ws.on('close', () => {
      if (playerId) {
        onlinePlayers.delete(playerId);
        socketsByPlayerId.delete(playerId);
        broadcast({ type: 'player:left', id: playerId });
      }
    });
  });

  // Mount Vite middleware in dev or serve dist in prod
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`APOCALYPSE SURVIVAL server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
