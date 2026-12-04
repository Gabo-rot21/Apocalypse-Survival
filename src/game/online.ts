import {
  ChatMessage,
  GameWorldState,
  PlacedBuilding,
  RankingEntry,
  RemotePlayer,
  WorldEntity,
} from './types';

export async function fetchRankings(): Promise<RankingEntry[]> {
  try {
    const res = await fetch('/api/rankings');
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data.rankings) ? data.rankings : [];
  } catch {
    return [];
  }
}

export async function submitRanking(
  world: GameWorldState,
  mode: 'solo' | 'online'
): Promise<RankingEntry[]> {
  try {
    const res = await fetch('/api/rankings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: world.runId,
        name: world.customization.name,
        days: world.day,
        zombiesKilled: world.player.stats.zombiesKilled,
        level: world.player.level,
        structuresBuilt: world.player.stats.structuresBuilt,
        mode,
      }),
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data.rankings) ? data.rankings : [];
  } catch {
    return [];
  }
}

export class OnlineClient {
  private ws: WebSocket | null = null;
  private localId = `surv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  private reconnectTimer: number | null = null;
  private closedManually = false;

  public connected = false;
  public remotePlayers = new Map<string, RemotePlayer>();
  public chatMessages: ChatMessage[] = [];
  private worldRef: GameWorldState | null = null;
  private onUpdateCb: (() => void) | null = null;
  private onZombieKillCb: ((killerName: string) => void) | null = null;

  connect(
    world: GameWorldState,
    onUpdate: () => void,
    onZombieKill?: (killerName: string) => void
  ) {
    this.closedManually = false;
    this.worldRef = world;
    this.onUpdateCb = onUpdate;
    this.onZombieKillCb = onZombieKill || null;

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${proto}//${window.location.host}/ws`;

    try {
      const ws = new WebSocket(wsUrl);
      this.ws = ws;

      ws.onopen = () => {
        this.connected = true;
        const p = world.player;
        const c = world.customization;
        ws.send(
          JSON.stringify({
            type: 'player:join',
            player: {
              id: this.localId,
              name: c.name,
              x: p.x,
              y: p.y,
              facing: p.facing,
              shirtColor: c.shirtColor,
              skinTone: c.skinTone,
              hairStyle: c.hairStyle,
              hairColor: c.hairColor,
              accessory: c.accessory,
              equippedTool: p.equipped.tool,
              health: p.health,
              level: p.level,
            },
          })
        );
        this.onUpdateCb?.();
      };

      ws.onmessage = (evt) => {
        try {
          const msg = JSON.parse(evt.data);
          if (!this.worldRef) return;

          if (msg.type === 'world:init') {
            this.remotePlayers.clear();
            for (const rp of (msg.players || []) as RemotePlayer[]) {
              if (rp.id !== this.localId) this.remotePlayers.set(rp.id, rp);
            }
            for (const sb of (msg.buildings || []) as PlacedBuilding[]) {
              if (!this.worldRef.buildings.some((b) => b.id === sb.id)) {
                this.worldRef.buildings.push(sb);
              }
            }
            this.syncServerZombies(msg.zombies || []);
            this.onUpdateCb?.();
          } else if (msg.type === 'player:joined' && msg.player) {
            const rp = msg.player as RemotePlayer;
            if (rp.id !== this.localId) {
              this.remotePlayers.set(rp.id, rp);
              this.onUpdateCb?.();
            }
          } else if (msg.type === 'player:updated' && msg.id && msg.patch) {
            if (msg.id !== this.localId) {
              const cur = this.remotePlayers.get(msg.id);
              if (cur) Object.assign(cur, msg.patch);
            }
          } else if (msg.type === 'player:left' && msg.id) {
            this.remotePlayers.delete(msg.id);
            this.onUpdateCb?.();
          } else if (msg.type === 'building:placed' && msg.building) {
            const sb = msg.building as PlacedBuilding;
            if (!this.worldRef.buildings.some((b) => b.id === sb.id)) {
              this.worldRef.buildings.push(sb);
            }
          } else if (msg.type === 'zombies:sync' && Array.isArray(msg.zombies)) {
            this.syncServerZombies(msg.zombies);
          } else if (msg.type === 'zombie:killed' && msg.zombieId) {
            const idx = this.worldRef.entities.findIndex((e) => e.id === msg.zombieId);
            if (idx >= 0) this.worldRef.entities.splice(idx, 1);
            if (msg.killerId === this.localId) {
              this.worldRef.player.stats.zombiesKilled += 1;
              this.worldRef.player.stats.enemiesDefeated += 1;
            }
            this.onZombieKillCb?.(msg.killerName || 'Survivor');
          } else if (msg.type === 'chat:message') {
            if (!this.chatMessages.some((m) => m.id === msg.id)) {
              this.chatMessages = [...this.chatMessages.slice(-24), msg as ChatMessage];
              this.onUpdateCb?.();
            }
          }
        } catch {
          // ignore
        }
      };

      ws.onclose = () => {
        this.connected = false;
        if (!this.closedManually && this.worldRef) {
          this.reconnectTimer = window.setTimeout(() => {
            if (!this.closedManually && this.worldRef && this.onUpdateCb) {
              this.connect(this.worldRef, this.onUpdateCb, this.onZombieKillCb || undefined);
            }
          }, 2500);
        }
        this.onUpdateCb?.();
      };
    } catch {
      this.connected = false;
    }
  }

  private syncServerZombies(serverList: {
    id: string;
    kind: WorldEntity['kind'];
    x: number;
    y: number;
    hp: number;
    maxHp: number;
    facing: number;
    damage: number;
    speed: number;
  }[]) {
    if (!this.worldRef) return;
    const serverIds = new Set(serverList.map((z) => z.id));

    // Remove stale server zombies
    for (let i = this.worldRef.entities.length - 1; i >= 0; i--) {
      const e = this.worldRef.entities[i];
      if (e.isServerSynced && !serverIds.has(e.id)) {
        this.worldRef.entities.splice(i, 1);
      }
    }

    // Upsert server zombies
    for (const sz of serverList) {
      const existing = this.worldRef.entities.find((e) => e.id === sz.id);
      if (existing) {
        existing.x += (sz.x - existing.x) * 0.45;
        existing.y += (sz.y - existing.y) * 0.45;
        existing.hp = sz.hp;
        existing.facing = sz.facing;
      } else {
        this.worldRef.entities.push({
          id: sz.id,
          kind: sz.kind,
          region: 'forest',
          x: sz.x,
          y: sz.y,
          vx: 0,
          vy: 0,
          hp: sz.hp,
          maxHp: sz.maxHp,
          damage: sz.damage,
          speed: sz.speed,
          facing: sz.facing,
          state: 'chase',
          attackCooldown: 0,
          homeX: sz.x,
          homeY: sz.y,
          animPhase: 0,
          isServerSynced: true,
        });
      }
    }
  }

  sendPlayerState(world: GameWorldState) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    const p = world.player;
    this.ws.send(
      JSON.stringify({
        type: 'player:update',
        patch: {
          name: world.customization.name,
          x: p.x,
          y: p.y,
          facing: p.facing,
          shirtColor: world.customization.shirtColor,
          skinTone: world.customization.skinTone,
          hairStyle: world.customization.hairStyle,
          hairColor: world.customization.hairColor,
          accessory: world.customization.accessory,
          equippedTool: p.equipped.tool,
          health: p.health,
          level: p.level,
          swinging: p.swingTimer > 0,
        },
      })
    );
  }

  sendBuilding(building: PlacedBuilding) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ type: 'building:place', building }));
  }

  sendHitZombie(zombieId: string, damage: number) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ type: 'zombie:hit', zombieId, damage }));
  }

  sendChat(text: string) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ type: 'chat:send', text }));
  }

  disconnect() {
    this.closedManually = true;
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.ws?.close();
    this.ws = null;
    this.connected = false;
    this.remotePlayers.clear();
  }
}
