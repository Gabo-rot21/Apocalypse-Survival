import {
  BUILDINGS,
  FOG_GRID_SIZE,
  ITEMS,
  REGIONS,
  WORLD_SIZE,
  getRegionAt,
} from './data';
import {
  BaseStyle,
  BaseTrimColor,
  BuildingType,
  FloatingText,
  GameWorldState,
  GroundDecal,
  Particle,
  PlacedBuilding,
  PointOfInterest,
  Projectile,
  RemotePlayer,
  ResourceNode,
  SlashEffect,
  WorldEntity,
  WorldNpc,
} from './types';

let lightCanvas: HTMLCanvasElement | null = null;

function getTrimHex(trim: BaseTrimColor): string {
  switch (trim) {
    case 'amber':
      return '#d97706';
    case 'olive':
      return '#65a30d';
    case 'slate':
      return '#64748b';
    case 'crimson':
      return '#b91c1c';
  }
}

function getStyleColors(style: BaseStyle): { main: string; dark: string; accent: string } {
  switch (style) {
    case 'rustic':
      return { main: '#784e2d', dark: '#4a2e18', accent: '#a87449' };
    case 'fortified':
      return { main: '#64748b', dark: '#334155', accent: '#94a3b8' };
    case 'scrap_modern':
      return { main: '#52525b', dark: '#27272a', accent: '#a1a1aa' };
  }
}

export function renderGameWorld(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  world: GameWorldState,
  particles: Particle[],
  floats: FloatingText[],
  projectiles: Projectile[],
  slashes: SlashEffect[],
  decals: GroundDecal[],
  remotePlayers: RemotePlayer[],
  shakeOffset: { x: number; y: number },
  camLead: { x: number; y: number },
  buildPreview: { type: BuildingType; worldX: number; worldY: number } | null,
  selectedBuildingId: string | null,
  highQualityLighting: boolean,
  nowSec: number,
  zoom = 1.42
) {
  const p = world.player;
  const viewCenterX = p.x + camLead.x + shakeOffset.x;
  const viewCenterY = p.y + camLead.y + shakeOffset.y;
  const halfW = width / 2 / zoom;
  const halfH = height / 2 / zoom;

  ctx.save();
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#090b0d';
  ctx.fillRect(0, 0, width, height);

  ctx.translate(width / 2, height / 2);
  ctx.scale(zoom, zoom);
  ctx.translate(-viewCenterX, -viewCenterY);

  const viewMinX = Math.max(0, viewCenterX - halfW - 160);
  const viewMaxX = Math.min(WORLD_SIZE, viewCenterX + halfW + 160);
  const viewMinY = Math.max(0, viewCenterY - halfH - 160);
  const viewMaxY = Math.min(WORLD_SIZE, viewCenterY + halfH + 160);

  // 1. Detailed Terrain & Apocalypse Environmental Props
  for (const reg of Object.values(REGIONS)) {
    const b = reg.bounds;
    if (b.x2 < viewMinX || b.x1 > viewMaxX || b.y2 < viewMinY || b.y1 > viewMaxY) continue;
    const rx1 = Math.max(b.x1, viewMinX);
    const ry1 = Math.max(b.y1, viewMinY);
    const rx2 = Math.min(b.x2, viewMaxX);
    const ry2 = Math.min(b.y2, viewMaxY);

    ctx.fillStyle = reg.groundColor;
    ctx.fillRect(rx1, ry1, rx2 - rx1, ry2 - ry1);

    const step = 140;
    const gxStart = Math.floor(rx1 / step) * step;
    const gyStart = Math.floor(ry1 / step) * step;

    for (let gx = gxStart; gx < rx2; gx += step) {
      for (let gy = gyStart; gy < ry2; gy += step) {
        const h = Math.sin(gx * 0.017 + gy * 0.031) * 43758.5453;
        const frac = h - Math.floor(h);
        const px = gx + frac * 90;
        const py = gy + ((frac * 17) % 1) * 90;

        if (reg.id === 'forest') {
          ctx.fillStyle = reg.groundAccent;
          ctx.beginPath();
          ctx.ellipse(px, py, 32 + frac * 20, 20 + frac * 14, frac * Math.PI, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#3f5f3b';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(px - 6, py);
          ctx.lineTo(px - 10, py - 8);
          ctx.moveTo(px, py);
          ctx.lineTo(px + 3, py - 9);
          ctx.stroke();
        } else if (reg.id === 'city') {
          if (gx % 280 === 0) {
            ctx.fillStyle = '#1b1d21';
            ctx.fillRect(gx, gy, 78, step);
            // Road markings & apocalypse debris stains
            ctx.fillStyle = 'rgba(234, 179, 8, 0.35)';
            ctx.fillRect(gx + 37, gy + 18, 4, 34);
            ctx.fillRect(gx + 37, gy + 86, 4, 34);
            if (frac > 0.65) {
              // Rusted roadblock stripes
              ctx.fillStyle = '#7f1d1d';
              ctx.fillRect(gx + 10, gy + 60, 56, 7);
              ctx.fillStyle = '#eab308';
              ctx.fillRect(gx + 20, gy + 60, 12, 7);
              ctx.fillRect(gx + 44, gy + 60, 12, 7);
            }
          }
          ctx.strokeStyle = 'rgba(10, 12, 14, 0.55)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(px + 18, py + 12);
          ctx.lineTo(px + 28, py + 4);
          ctx.stroke();
        } else if (reg.id === 'desert') {
          ctx.strokeStyle = reg.groundAccent;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(gx + 10, gy + 45);
          ctx.quadraticCurveTo(gx + 70, gy + 25 + frac * 18, gx + 130, gy + 48);
          ctx.stroke();
        } else if (reg.id === 'snow') {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
          ctx.beginPath();
          ctx.ellipse(px, py, 38, 22, frac * 2, 0, Math.PI * 2);
          ctx.fill();
        } else if (reg.id === 'industrial') {
          ctx.fillStyle = '#221e1a';
          ctx.fillRect(gx + 12, gy + 12, 56, 56);
          ctx.strokeStyle = 'rgba(120, 113, 108, 0.25)';
          ctx.strokeRect(gx + 12, gy + 12, 56, 56);
        } else if (reg.id === 'contaminated') {
          ctx.fillStyle = 'rgba(132, 204, 22, 0.1)';
          ctx.beginPath();
          ctx.arc(px, py, 26 + frac * 18, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    if (!p.unlockedRegions.includes(reg.id)) {
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.6)';
      ctx.lineWidth = 4;
      ctx.setLineDash([14, 10]);
      ctx.strokeRect(b.x1 + 2, b.y1 + 2, b.x2 - b.x1 - 4, b.y2 - b.y1 - 4);
      ctx.setLineDash([]);
    }
  }

  // 2. Ground Decals (Zombie blood splatters & Molotov scorch craters)
  for (const dec of decals) {
    if (dec.x < viewMinX || dec.x > viewMaxX || dec.y < viewMinY || dec.y > viewMaxY) continue;
    ctx.save();
    ctx.translate(dec.x, dec.y);
    ctx.rotate(dec.rotation);
    ctx.globalAlpha = dec.alpha;
    if (dec.kind === 'scorch') {
      const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, dec.radius);
      grad.addColorStop(0, 'rgba(234, 88, 12, 0.7)');
      grad.addColorStop(0.45, 'rgba(28, 25, 23, 0.88)');
      grad.addColorStop(1, 'rgba(12, 10, 9, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, dec.radius, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#7f1d1d';
      ctx.beginPath();
      ctx.ellipse(0, 0, dec.radius, dec.radius * 0.68, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(dec.radius * 0.7, dec.radius * 0.4, dec.radius * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 3. Points of Interest
  for (const poi of world.pois) {
    if (poi.x < viewMinX || poi.x > viewMaxX || poi.y < viewMinY || poi.y > viewMaxY) continue;
    drawPoi(ctx, poi, nowSec, Boolean(world.rescueReady));
  }

  // 4. Floor, Garden & Barbed Wire Traps
  for (const b of world.buildings) {
    if (b.type === 'floor' || b.type === 'garden' || b.type === 'barbed_wire') {
      drawBuilding(ctx, b, b.id === selectedBuildingId, nowSec);
    }
  }

  // 5. Water Ponds
  for (const n of world.nodes) {
    if (n.respawnTimer > 0) continue;
    if (n.kind !== 'water_pond' && n.kind !== 'contaminated_pool') continue;
    if (n.x < viewMinX || n.x > viewMaxX || n.y < viewMinY || n.y > viewMaxY) continue;
    drawResourceNode(ctx, n, nowSec);
  }

  // 6. Standing Buildings
  for (const b of world.buildings) {
    if (['floor', 'garden', 'roof', 'barbed_wire'].includes(b.type)) continue;
    if (b.x < viewMinX || b.x > viewMaxX || b.y < viewMinY || b.y > viewMaxY) continue;
    drawBuilding(ctx, b, b.id === selectedBuildingId, nowSec);
  }

  // 7. Solid Resource Nodes
  for (const n of world.nodes) {
    if (n.respawnTimer > 0) continue;
    if (n.kind === 'water_pond' || n.kind === 'contaminated_pool') continue;
    if (n.x < viewMinX || n.x > viewMaxX || n.y < viewMinY || n.y > viewMaxY) continue;
    drawResourceNode(ctx, n, nowSec);
  }

  // 8. NPCs
  for (const npc of world.npcs) {
    if (npc.x < viewMinX || npc.x > viewMaxX || npc.y < viewMinY || npc.y > viewMaxY) continue;
    drawNpc(ctx, npc, nowSec);
  }

  // 9. Zombies & Enemies
  for (const ent of world.entities) {
    if (ent.x < viewMinX || ent.x > viewMaxX || ent.y < viewMinY || ent.y > viewMaxY) continue;
    drawEntity(ctx, ent, nowSec);
  }

  // 10. Remote Online Players
  for (const rp of remotePlayers) {
    if (rp.x < viewMinX || rp.x > viewMaxX || rp.y < viewMinY || rp.y > viewMaxY) continue;
    drawRemotePlayer(ctx, rp, nowSec);
  }

  // 11. Local Player + Tactical Ranged Aim Sightline
  const activeToolDef = p.equipped.tool ? ITEMS[p.equipped.tool] : null;
  if (activeToolDef && (activeToolDef.toolKind === 'ranged' || activeToolDef.toolKind === 'throwable') && !buildPreview) {
    const sightLen = Math.min(240, (activeToolDef.range || 320) * 0.45);
    ctx.save();
    ctx.strokeStyle = activeToolDef.toolKind === 'throwable' ? 'rgba(251, 146, 60, 0.35)' : 'rgba(251, 191, 36, 0.28)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(p.x + Math.cos(p.facing) * 24, p.y + Math.sin(p.facing) * 24);
    ctx.lineTo(p.x + Math.cos(p.facing) * sightLen, p.y + Math.sin(p.facing) * sightLen);
    ctx.stroke();
    ctx.restore();
  }
  drawPlayer(ctx, world, nowSec);

  // 12. Slash Arcs & Ranged Projectiles
  for (const sl of slashes) {
    const t = sl.life / sl.maxLife;
    ctx.save();
    ctx.translate(sl.x, sl.y);
    ctx.rotate(sl.angle);
    ctx.globalAlpha = t * 0.85;
    ctx.strokeStyle = sl.color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 42, -0.75, 0.75);
    ctx.stroke();
    ctx.restore();
  }

  for (const pr of projectiles) {
    ctx.save();
    if (pr.kind === 'molotov') {
      ctx.translate(pr.x, pr.y);
      ctx.rotate(nowSec * 14);
      ctx.fillStyle = 'rgba(249, 115, 22, 0.35)';
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ea580c';
      ctx.beginPath();
      ctx.roundRect(-4, -7, 8, 14, 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(0, -8, 4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = pr.color;
      ctx.lineWidth = pr.kind === 'pellet' ? 2.2 : pr.pierce ? 4 : pr.kind === 'bullet' ? 3 : 2.5;
      ctx.beginPath();
      ctx.moveTo(pr.x, pr.y);
      const trail = pr.kind === 'pellet' ? 0.018 : pr.pierce ? 0.04 : 0.028;
      ctx.lineTo(pr.x - pr.vx * trail, pr.y - pr.vy * trail);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 13. Roofs
  for (const b of world.buildings) {
    if (b.type !== 'roof') continue;
    if (b.x < viewMinX || b.x > viewMaxX || b.y < viewMinY || b.y > viewMaxY) continue;
    const under = Math.hypot(b.x - p.x, b.y - p.y) < 55;
    ctx.save();
    if (under) ctx.globalAlpha = 0.35;
    drawBuilding(ctx, b, b.id === selectedBuildingId, nowSec);
    ctx.restore();
  }

  // 14. Build Mode Preview
  if (buildPreview) {
    const def = BUILDINGS[buildPreview.type];
    const gx = Math.round(buildPreview.worldX / 48) * 48;
    const gy = Math.round(buildPreview.worldY / 48) * 48;
    ctx.save();
    ctx.translate(gx, gy);
    ctx.fillStyle = 'rgba(245, 158, 11, 0.25)';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.roundRect(-def.size / 2, -def.size / 2, def.size, def.size, 6);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 15. Particles
  for (const pt of particles) {
    const t = pt.life / pt.maxLife;
    ctx.save();
    ctx.globalAlpha = pt.alpha * t;
    if (pt.kind === 'rain') {
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y);
      ctx.lineTo(pt.x - 4, pt.y + 14);
      ctx.stroke();
    } else {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 16. Fog of War Veil
  const cellSize = WORLD_SIZE / FOG_GRID_SIZE;
  const minCx = Math.max(0, Math.floor(viewMinX / cellSize));
  const maxCx = Math.min(FOG_GRID_SIZE - 1, Math.floor(viewMaxX / cellSize));
  const minCy = Math.max(0, Math.floor(viewMinY / cellSize));
  const maxCy = Math.min(FOG_GRID_SIZE - 1, Math.floor(viewMaxY / cellSize));
  ctx.fillStyle = 'rgba(8, 10, 12, 0.86)';
  for (let cy = minCy; cy <= maxCy; cy++) {
    for (let cx = minCx; cx <= maxCx; cx++) {
      if (world.fogExplored[cy * FOG_GRID_SIZE + cx] === 0) {
        ctx.fillRect(cx * cellSize, cy * cellSize, cellSize + 1, cellSize + 1);
      }
    }
  }

  // 17. Floating Combat / Loot Texts
  ctx.font = '600 13px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  for (const fl of floats) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, (fl.life / fl.maxLife) * 1.4);
    ctx.fillStyle = 'rgba(0,0,0,0.75)';
    ctx.fillText(fl.text, fl.x + 1, fl.y + 1);
    ctx.fillStyle = fl.color;
    ctx.fillText(fl.text, fl.x, fl.y);
    ctx.restore();
  }

  ctx.restore();

  // 18. Dynamic Lighting & Darkness Mask
  if (highQualityLighting) {
    const darkness = renderDynamicLighting(ctx, width, height, viewCenterX, viewCenterY, zoom, world, nowSec);
    // Zombie glowing eyes visible through darkness at night!
    if (darkness > 0.35) {
      ctx.save();
      ctx.translate(width / 2, height / 2);
      ctx.scale(zoom, zoom);
      ctx.translate(-viewCenterX, -viewCenterY);
      for (const e of world.entities) {
        if (!e.kind.startsWith('zombie_')) continue;
        if (e.x < viewMinX || e.x > viewMaxX || e.y < viewMinY || e.y > viewMaxY) continue;
        ctx.save();
        ctx.translate(e.x, e.y);
        ctx.rotate(e.facing);
        ctx.fillStyle = e.isAlpha ? '#fbbf24' : e.kind === 'zombie_bloater' ? '#a3e635' : '#ef4444';
        ctx.beginPath();
        ctx.arc(8, -3, e.isAlpha ? 2.6 : 2, 0, Math.PI * 2);
        ctx.arc(8, 3, e.isAlpha ? 2.6 : 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }
  }

  // 19. Weather, Radiation & Low-Health Vignette Overlays
  if (world.weather === 'fog') {
    const grad = ctx.createRadialGradient(width / 2, height / 2, 140, width / 2, height / 2, Math.max(width, height) * 0.65);
    grad.addColorStop(0, 'rgba(180, 195, 205, 0.04)');
    grad.addColorStop(1, 'rgba(170, 185, 195, 0.45)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  } else if (world.weather === 'heatwave') {
    ctx.fillStyle = 'rgba(217, 119, 6, 0.08)';
    ctx.fillRect(0, 0, width, height);
  }
  if (world.lightningFlash > 0.02) {
    ctx.fillStyle = `rgba(226, 232, 240, ${world.lightningFlash * 0.5})`;
    ctx.fillRect(0, 0, width, height);
  }

  const currReg = getRegionAt(p.x, p.y);
  if (currReg.radiation) {
    const pulse = 0.06 + Math.sin(nowSec * 3) * 0.025;
    ctx.fillStyle = `rgba(132, 204, 22, ${pulse})`;
    ctx.fillRect(0, 0, width, height);
  }

  const hpRatio = p.health / Math.max(1, p.maxHealth);
  if (hpRatio < 0.35) {
    const intensity = (0.35 - hpRatio) / 0.35;
    const pulse = 0.25 + Math.sin(nowSec * 6) * 0.1;
    const vig = ctx.createRadialGradient(
      width / 2,
      height / 2,
      Math.min(width, height) * 0.28,
      width / 2,
      height / 2,
      Math.max(width, height) * 0.72
    );
    vig.addColorStop(0, 'rgba(153, 27, 27, 0)');
    vig.addColorStop(1, `rgba(153, 27, 27, ${(intensity * pulse).toFixed(3)})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);
  }
}

function renderDynamicLighting(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  viewCenterX: number,
  viewCenterY: number,
  zoom: number,
  world: GameWorldState,
  nowSec: number
): number {
  const t = world.timeOfDay;
  let darkness = 0;
  let tint = 'rgb(8, 12, 22)';

  if (t >= 0.72 && t < 0.86) {
    const f = (t - 0.72) / 0.14;
    darkness = f * 0.62;
    tint = 'rgb(30, 14, 20)';
  } else if (t >= 0.86 || t < 0.22) {
    darkness = 0.8;
    tint = 'rgb(6, 9, 18)';
  } else if (t >= 0.22 && t < 0.34) {
    const f = 1 - (t - 0.22) / 0.12;
    darkness = f * 0.65;
  }

  if (world.weather === 'storm') darkness = Math.max(darkness, 0.42);
  if (darkness < 0.04) return 0;

  if (!lightCanvas) lightCanvas = document.createElement('canvas');
  if (lightCanvas.width !== width || lightCanvas.height !== height) {
    lightCanvas.width = width;
    lightCanvas.height = height;
  }
  const lctx = lightCanvas.getContext('2d');
  if (!lctx) return darkness;

  lctx.clearRect(0, 0, width, height);
  lctx.fillStyle = tint;
  lctx.globalAlpha = darkness;
  lctx.fillRect(0, 0, width, height);

  lctx.save();
  lctx.translate(width / 2, height / 2);
  lctx.scale(zoom, zoom);
  lctx.translate(-viewCenterX, -viewCenterY);
  lctx.globalCompositeOperation = 'destination-out';
  lctx.globalAlpha = 1;

  const p = world.player;
  const pGrad = lctx.createRadialGradient(p.x, p.y, 20, p.x, p.y, 175);
  pGrad.addColorStop(0, 'rgba(0,0,0,0.92)');
  pGrad.addColorStop(1, 'rgba(0,0,0,0)');
  lctx.fillStyle = pGrad;
  lctx.beginPath();
  lctx.arc(p.x, p.y, 175, 0, Math.PI * 2);
  lctx.fill();

  if (p.flashlightOn || p.equipped.tool === 'flashlight') {
    lctx.save();
    lctx.translate(p.x, p.y);
    lctx.rotate(p.facing);
    const cone = lctx.createRadialGradient(10, 0, 10, 10, 0, 360);
    cone.addColorStop(0, 'rgba(0,0,0,1)');
    cone.addColorStop(1, 'rgba(0,0,0,0)');
    lctx.fillStyle = cone;
    lctx.beginPath();
    lctx.moveTo(0, 0);
    lctx.arc(0, 0, 360, -0.46, 0.46);
    lctx.closePath();
    lctx.fill();
    lctx.restore();
  }

  for (const b of world.buildings) {
    const def = BUILDINGS[b.type];
    if (!def.lightRadius) continue;
    const flicker = b.type === 'campfire' ? Math.sin(nowSec * 12 + b.x) * 8 : 0;
    const rad = def.lightRadius + flicker;
    const grad = lctx.createRadialGradient(b.x, b.y, 12, b.x, b.y, rad);
    grad.addColorStop(0, 'rgba(0,0,0,1)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    lctx.fillStyle = grad;
    lctx.beginPath();
    lctx.arc(b.x, b.y, rad, 0, Math.PI * 2);
    lctx.fill();
  }

  lctx.restore();
  lctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(lightCanvas, 0, 0);

  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.scale(zoom, zoom);
  ctx.translate(-viewCenterX, -viewCenterY);
  for (const b of world.buildings) {
    if (b.type !== 'campfire') continue;
    const glow = ctx.createRadialGradient(b.x, b.y, 4, b.x, b.y, 145);
    glow.addColorStop(0, 'rgba(245, 158, 11, 0.25)');
    glow.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(b.x, b.y, 145, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  return darkness;
}

function drawResourceNode(ctx: CanvasRenderingContext2D, n: ResourceNode, nowSec: number) {
  ctx.save();
  ctx.translate(n.x, n.y);
  ctx.scale(n.scale, n.scale);

  if (n.kind !== 'water_pond' && n.kind !== 'contaminated_pool') {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
    ctx.beginPath();
    ctx.ellipse(5, 7, n.radius * 0.92, n.radius * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  switch (n.kind) {
    case 'tree_pine': {
      const sway = Math.sin(nowSec * 1.6 + n.x * 0.05) * 1.5;
      ctx.fillStyle = '#4a3220';
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      const drawTier = (r: number, color: string, ox: number) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        const spikes = 9;
        for (let i = 0; i < spikes * 2; i++) {
          const ang = (i * Math.PI) / spikes + n.rotation;
          const rad = i % 2 === 0 ? r : r * 0.58;
          const px = ox + Math.cos(ang) * rad;
          const py = Math.sin(ang) * rad;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
      };
      drawTier(28, n.region === 'snow' ? '#2c4c47' : '#1b3d26', sway * 0.5);
      drawTier(20, n.region === 'snow' ? '#49736b' : '#285636', sway * 0.8);
      drawTier(11, n.region === 'snow' ? '#d9e8ec' : '#397349', sway);
      break;
    }
    case 'tree_oak': {
      const sway = Math.sin(nowSec * 1.3 + n.y * 0.04) * 1.5;
      ctx.fillStyle = '#5a3b24';
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.fill();
      const blobs = [
        { dx: -10, dy: -8, r: 16, c: '#2e592d' },
        { dx: 11, dy: -6, r: 15, c: '#356633' },
        { dx: -6, dy: 11, r: 15, c: '#274d26' },
        { dx: 9, dy: 9, r: 14, c: '#3d733a' },
        { dx: 0, dy: 0, r: 17, c: '#488244' },
      ];
      for (const bl of blobs) {
        ctx.fillStyle = bl.c;
        ctx.beginPath();
        ctx.arc(bl.dx + sway, bl.dy, bl.r, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'dead_tree': {
      ctx.strokeStyle = '#4a3d33';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-14, -14);
      ctx.moveTo(0, 0);
      ctx.lineTo(16, -9);
      ctx.moveTo(0, 0);
      ctx.lineTo(-8, 16);
      ctx.stroke();
      ctx.fillStyle = '#3c3128';
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'rock':
    case 'iron_vein': {
      ctx.rotate(n.rotation);
      ctx.fillStyle = n.kind === 'iron_vein' ? '#475569' : '#6b7280';
      ctx.beginPath();
      ctx.moveTo(-18, -8);
      ctx.lineTo(-4, -20);
      ctx.lineTo(16, -12);
      ctx.lineTo(20, 6);
      ctx.lineTo(4, 18);
      ctx.lineTo(-16, 12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = n.kind === 'iron_vein' ? '#94a3b8' : '#9ca3af';
      ctx.beginPath();
      ctx.moveTo(-10, -6);
      ctx.lineTo(-2, -14);
      ctx.lineTo(10, -8);
      ctx.lineTo(2, 4);
      ctx.closePath();
      ctx.fill();
      if (n.kind === 'iron_vein') {
        ctx.fillStyle = '#d97706';
        ctx.beginPath();
        ctx.arc(-5, 5, 4, 0, Math.PI * 2);
        ctx.arc(8, -2, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'berry_bush': {
      ctx.fillStyle = '#2d5a2e';
      ctx.beginPath();
      ctx.arc(-6, -4, 11, 0, Math.PI * 2);
      ctx.arc(7, -3, 10, 0, Math.PI * 2);
      ctx.arc(0, 6, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e11d48';
      for (const [bx, by] of [[-7, -5], [6, -6], [2, 5], [-4, 6], [8, 3]]) {
        ctx.beginPath();
        ctx.arc(bx, by, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'herb_patch': {
      for (let i = 0; i < 5; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI * 2) / 5 + n.rotation);
        ctx.fillStyle = i % 2 === 0 ? '#22c55e' : '#4ade80';
        ctx.beginPath();
        ctx.ellipse(8, 0, 7, 3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(0, 0, 3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'car_wreck': {
      ctx.rotate(n.rotation);
      ctx.fillStyle = '#5c493e';
      ctx.beginPath();
      ctx.roundRect(-29, -15, 58, 30, 7);
      ctx.fill();
      ctx.strokeStyle = '#1c1917';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-14, -11, 24, 22);
      ctx.fillStyle = '#78716c';
      ctx.fillRect(-8, -9, 14, 18);
      ctx.fillStyle = '#92400e';
      ctx.fillRect(14, -10, 10, 20);
      // Cracked glass highlight
      ctx.strokeStyle = 'rgba(186,230,253,0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(10, -8);
      ctx.lineTo(15, 4);
      ctx.stroke();
      break;
    }
    case 'metal_scrap': {
      ctx.rotate(n.rotation);
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.moveTo(-20, -10);
      ctx.lineTo(14, -16);
      ctx.lineTo(20, 10);
      ctx.lineTo(-10, 16);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-14, 4);
      ctx.lineTo(16, -6);
      ctx.stroke();
      break;
    }
    case 'electronics_rack': {
      ctx.rotate(n.rotation);
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(-16, -12, 32, 24, 3);
      ctx.fill();
      ctx.fillStyle = '#15803d';
      ctx.fillRect(-12, -8, 24, 16);
      ctx.fillStyle = Math.sin(nowSec * 5 + n.x) > 0 ? '#fbbf24' : '#ef4444';
      ctx.beginPath();
      ctx.arc(-6, 0, 2.5, 0, Math.PI * 2);
      ctx.arc(6, 0, 2.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'glass_ruin': {
      ctx.rotate(n.rotation);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.55)';
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-14, -8);
      ctx.lineTo(4, -18);
      ctx.lineTo(16, 4);
      ctx.lineTo(-6, 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'crate':
    case 'supply_chest': {
      ctx.rotate(n.rotation * 0.2);
      ctx.fillStyle = n.kind === 'supply_chest' ? '#b45309' : '#78502b';
      ctx.beginPath();
      ctx.roundRect(-15, -13, 30, 26, 4);
      ctx.fill();
      ctx.strokeStyle = n.kind === 'supply_chest' ? '#fbbf24' : '#452b14';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-15, 0);
      ctx.lineTo(15, 0);
      ctx.stroke();
      if (n.kind === 'supply_chest') {
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(-4, -4, 8, 8);
      }
      break;
    }
    case 'cactus': {
      ctx.fillStyle = '#3f7d3a';
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.arc(-10, -2, 6, 0, Math.PI * 2);
      ctx.arc(10, 3, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#bef264';
      ctx.beginPath();
      ctx.arc(0, 0, 3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'ice_crystal': {
      ctx.rotate(n.rotation);
      ctx.fillStyle = '#7dd3fc';
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -20);
      ctx.lineTo(14, -4);
      ctx.lineTo(8, 16);
      ctx.lineTo(-10, 14);
      ctx.lineTo(-15, -4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'water_pond':
    case 'contaminated_pool': {
      const ripple = Math.sin(nowSec * 2 + n.x) * 3;
      ctx.fillStyle = n.kind === 'contaminated_pool' ? '#4d7c0f' : '#0369a1';
      ctx.beginPath();
      ctx.ellipse(0, 0, n.radius, n.radius * 0.78, n.rotation, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = n.kind === 'contaminated_pool' ? '#a3e635' : '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, n.radius * 0.65 + ripple, n.radius * 0.48 + ripple * 0.6, n.rotation, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
  }

  if (n.hp < n.maxHp && n.maxHp < 1000) {
    ctx.rotate(0);
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillRect(-18, -n.radius - 10, 36, 5);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(-17, -n.radius - 9, 34 * Math.max(0, n.hp / n.maxHp), 3);
  }
  ctx.restore();
}

function drawPoi(ctx: CanvasRenderingContext2D, poi: PointOfInterest, nowSec: number, rescueReady = false) {
  ctx.save();
  ctx.translate(poi.x, poi.y);

  // Outer perimeter ring
  ctx.strokeStyle = poi.discovered ? 'rgba(245, 158, 11, 0.32)' : 'rgba(148, 163, 184, 0.2)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.arc(0, 0, poi.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  switch (poi.kind) {
    case 'gas_station': {
      // Cracked asphalt forecourt
      ctx.fillStyle = 'rgba(24, 26, 31, 0.9)';
      ctx.beginPath();
      ctx.roundRect(-78, -56, 156, 112, 8);
      ctx.fill();
      // Canopy shadow & roof
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fillRect(-52, -32, 108, 48);
      ctx.fillStyle = '#991b1b';
      ctx.beginPath();
      ctx.roundRect(-56, -38, 108, 46, 5);
      ctx.fill();
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(-56, -18, 108, 6);
      // Fuel pump islands
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(-34, 14, 14, 18);
      ctx.fillRect(16, 14, 14, 18);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-31, 16, 8, 8);
      ctx.fillRect(19, 16, 8, 8);
      // Corner booth & fuel tank
      ctx.fillStyle = '#334155';
      ctx.fillRect(-70, -48, 36, 26);
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.roundRect(46, 18, 22, 30, 6);
      ctx.fill();
      break;
    }
    case 'warehouse': {
      // Concrete loading apron
      ctx.fillStyle = 'rgba(30, 32, 36, 0.88)';
      ctx.fillRect(-84, -64, 168, 128);
      // Corrugated steel roof
      ctx.fillStyle = '#3f4752';
      ctx.beginPath();
      ctx.roundRect(-72, -52, 144, 96, 4);
      ctx.fill();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2;
      for (let rx = -60; rx <= 60; rx += 15) {
        ctx.beginPath();
        ctx.moveTo(rx, -52);
        ctx.lineTo(rx, 44);
        ctx.stroke();
      }
      // Skylights
      ctx.fillStyle = 'rgba(125, 211, 252, 0.32)';
      ctx.fillRect(-44, -28, 32, 18);
      ctx.fillRect(12, -28, 32, 18);
      // Hazard loading bay stripes
      ctx.fillStyle = '#eab308';
      ctx.fillRect(-28, 44, 56, 8);
      ctx.fillStyle = '#18181b';
      for (let hx = -24; hx <= 18; hx += 12) {
        ctx.fillRect(hx, 44, 6, 8);
      }
      break;
    }
    case 'abandoned_house': {
      // Garden & cracked foundation
      ctx.fillStyle = 'rgba(36, 33, 30, 0.85)';
      ctx.beginPath();
      ctx.roundRect(-62, -52, 124, 104, 6);
      ctx.fill();
      // Porch planks
      ctx.fillStyle = '#5c4028';
      ctx.fillRect(-26, 32, 52, 16);
      // Shingled pitched roof
      ctx.fillStyle = '#6b4228';
      ctx.beginPath();
      ctx.roundRect(-52, -44, 104, 78, 4);
      ctx.fill();
      // Roof ridge
      ctx.strokeStyle = '#925e3c';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-52, -5);
      ctx.lineTo(52, -5);
      ctx.stroke();
      // Collapsed roof hole showing interior dark floor
      ctx.fillStyle = '#1c1917';
      ctx.beginPath();
      ctx.moveTo(8, -28);
      ctx.lineTo(36, -20);
      ctx.lineTo(30, 6);
      ctx.lineTo(4, -2);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'police_station': {
      // Precinct asphalt lot
      ctx.fillStyle = 'rgba(26, 31, 40, 0.9)';
      ctx.beginPath();
      ctx.roundRect(-78, -58, 156, 116, 6);
      ctx.fill();
      // Heavy concrete precinct roof
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.roundRect(-64, -46, 128, 80, 5);
      ctx.fill();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      // Blue stripe & shield emblem
      ctx.fillStyle = '#1d4ed8';
      ctx.fillRect(-64, -10, 128, 10);
      // Patrol parking bays
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-48, 38, 22, 16);
      ctx.strokeRect(-18, 38, 22, 16);
      ctx.strokeRect(12, 38, 22, 16);
      // Alternating siren light if not looted
      if (!poi.looted) {
        const redOn = Math.sin(nowSec * 6) > 0;
        ctx.fillStyle = redOn ? '#ef4444' : '#3b82f6';
        ctx.beginPath();
        ctx.arc(0, -28, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'supermarket': {
      // Parking lot
      ctx.fillStyle = 'rgba(28, 30, 35, 0.9)';
      ctx.beginPath();
      ctx.roundRect(-84, -62, 168, 124, 6);
      ctx.fill();
      // Parking lines
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.35)';
      ctx.lineWidth = 1.5;
      for (let px = -64; px <= 56; px += 24) {
        ctx.beginPath();
        ctx.moveTo(px, 38);
        ctx.lineTo(px, 58);
        ctx.stroke();
      }
      // Storefront roof
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.roundRect(-72, -50, 144, 84, 5);
      ctx.fill();
      // Teal/green grocery roof band & awning
      ctx.fillStyle = '#0f766e';
      ctx.fillRect(-72, 22, 144, 12);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(-56, 22, 24, 12);
      ctx.fillRect(0, 22, 24, 12);
      break;
    }
    case 'hospital_ruin': {
      ctx.fillStyle = '#3f444e';
      ctx.beginPath();
      ctx.roundRect(-64, -50, 128, 100, 6);
      ctx.fill();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-7, -20, 14, 40);
      ctx.fillRect(-20, -7, 40, 14);
      break;
    }
    case 'cave': {
      ctx.fillStyle = '#18181b';
      ctx.beginPath();
      ctx.ellipse(0, 0, 42, 30, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#52525b';
      ctx.lineWidth = 8;
      ctx.stroke();
      break;
    }
    case 'radio_tower': {
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-24, 24);
      ctx.lineTo(0, -28);
      ctx.lineTo(24, 24);
      ctx.moveTo(-16, 8);
      ctx.lineTo(16, 8);
      ctx.stroke();
      const blink = Math.sin(nowSec * 4) > 0;
      ctx.fillStyle = blink ? '#ef4444' : '#7f1d1d';
      ctx.beginPath();
      ctx.arc(0, -28, 4.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'secret_bunker': {
      ctx.fillStyle = '#27272a';
      ctx.beginPath();
      ctx.arc(0, 0, 38, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#eab308';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.strokeStyle = '#71717a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-22, 0);
      ctx.lineTo(22, 0);
      ctx.moveTo(0, -22);
      ctx.lineTo(0, 22);
      ctx.stroke();
      break;
    }
    case 'factory_core': {
      ctx.fillStyle = '#292524';
      ctx.beginPath();
      ctx.roundRect(-68, -50, 136, 100, 6);
      ctx.fill();
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#57534e';
      ctx.beginPath();
      ctx.arc(-28, -14, 16, 0, Math.PI * 2);
      ctx.arc(28, 14, 16, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'research_station': {
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(-58, -42, 116, 84, 10);
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = '#0ea5e9';
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'helipad': {
      // Concrete evac apron
      ctx.fillStyle = '#1e2229';
      ctx.beginPath();
      ctx.roundRect(-78, -78, 156, 156, 14);
      ctx.fill();
      ctx.strokeStyle = rescueReady ? '#22c55e' : '#f59e0b';
      ctx.lineWidth = 3;
      ctx.stroke();
      // Landing circle
      ctx.strokeStyle = '#eab308';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, 52, 0, Math.PI * 2);
      ctx.stroke();
      // Big H
      ctx.fillStyle = '#eab308';
      ctx.fillRect(-24, -28, 10, 56);
      ctx.fillRect(14, -28, 10, 56);
      ctx.fillRect(-24, -5, 48, 10);
      // 4 corner flare lights
      const blinkOn = Math.sin(nowSec * (rescueReady ? 7 : 3)) > 0;
      const flareCol = rescueReady ? (blinkOn ? '#4ade80' : '#166534') : blinkOn ? '#fbbf24' : '#78350f';
      for (const [bx, by] of [
        [-64, -64],
        [64, -64],
        [-64, 64],
        [64, 64],
      ]) {
        ctx.fillStyle = flareCol;
        ctx.beginPath();
        ctx.arc(bx, by, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }
      if (rescueReady) {
        const ringR = 58 + ((nowSec * 30) % 24);
        ctx.strokeStyle = 'rgba(74, 222, 128, 0.45)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, ringR, 0, Math.PI * 2);
        ctx.stroke();
      }
      break;
    }
    default: {
      ctx.fillStyle = 'rgba(41, 37, 36, 0.88)';
      ctx.beginPath();
      ctx.roundRect(-42, -32, 84, 64, 6);
      ctx.fill();
      ctx.strokeStyle = poi.secret ? '#eab308' : '#78716c';
      ctx.lineWidth = 3;
      ctx.stroke();
      break;
    }
  }

  // Pulsing loot beacon if unlooted
  if (!poi.looted) {
    const pulse = 8 + Math.sin(nowSec * 4) * 2;
    ctx.fillStyle = 'rgba(245, 158, 11, 0.25)';
    ctx.beginPath();
    ctx.arc(0, 0, pulse + 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawBuilding(ctx: CanvasRenderingContext2D, b: PlacedBuilding, selected: boolean, nowSec: number) {
  const def = BUILDINGS[b.type];
  const s = def.size;
  const pal = getStyleColors(b.style);
  const trim = getTrimHex(b.trimColor);

  ctx.save();
  ctx.translate(b.x, b.y);

  if (selected) {
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-s / 2 - 4, -s / 2 - 4, s + 8, s + 8, 8);
    ctx.stroke();
  }

  switch (b.type) {
    case 'floor':
      ctx.fillStyle = pal.dark;
      ctx.fillRect(-s / 2, -s / 2, s, s);
      ctx.strokeStyle = pal.main;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-s / 2 + 2, -s / 2 + 2, s - 4, s - 4);
      break;
    case 'barbed_wire':
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2;
      for (let r = -14; r <= 14; r += 14) {
        ctx.beginPath();
        ctx.arc(r, 0, 9, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.strokeStyle = '#d97706';
      ctx.beginPath();
      ctx.moveTo(-20, -10);
      ctx.lineTo(20, 10);
      ctx.moveTo(-20, 10);
      ctx.lineTo(20, -10);
      ctx.stroke();
      break;
    case 'roof':
      ctx.fillStyle = pal.main;
      ctx.beginPath();
      ctx.roundRect(-s / 2, -s / 2, s, s, 4);
      ctx.fill();
      ctx.strokeStyle = trim;
      ctx.lineWidth = 2;
      ctx.stroke();
      break;
    case 'wall':
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(-s / 2 + 4, -s / 2 + 4, s, s);
      ctx.fillStyle = pal.main;
      ctx.beginPath();
      ctx.roundRect(-s / 2, -s / 2, s, s, 4);
      ctx.fill();
      ctx.fillStyle = trim;
      ctx.fillRect(-s / 2, -4, s, 8);
      break;
    case 'window':
      ctx.fillStyle = pal.main;
      ctx.fillRect(-s / 2, -s / 2, s, s);
      ctx.fillStyle = '#7dd3fc';
      ctx.fillRect(-s / 2 + 8, -8, s - 16, 16);
      break;
    case 'door':
      ctx.fillStyle = pal.dark;
      ctx.fillRect(-s / 2, -s / 2, 8, s);
      ctx.fillRect(s / 2 - 8, -s / 2, 8, s);
      ctx.save();
      if (b.isOpen) {
        ctx.translate(-s / 2 + 8, -6);
        ctx.rotate(-Math.PI / 2.2);
        ctx.fillStyle = trim;
        ctx.fillRect(0, 0, s - 16, 10);
      } else {
        ctx.fillStyle = trim;
        ctx.fillRect(-s / 2 + 8, -5, s - 16, 10);
      }
      ctx.restore();
      break;
    case 'campfire': {
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI * 2) / 8;
        ctx.fillStyle = '#6b7280';
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 14, Math.sin(a) * 14, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-10, -8);
      ctx.lineTo(10, 8);
      ctx.moveTo(10, -8);
      ctx.lineTo(-10, 8);
      ctx.stroke();
      const fl = 9 + Math.sin(nowSec * 14) * 2.5;
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.arc(0, 0, fl, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(0, 0, fl * 0.55, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'chest':
      ctx.fillStyle = '#78350f';
      ctx.beginPath();
      ctx.roundRect(-16, -12, 32, 24, 4);
      ctx.fill();
      ctx.strokeStyle = trim;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(-3, -3, 6, 6);
      break;
    case 'bed':
      ctx.fillStyle = '#5c3c24';
      ctx.beginPath();
      ctx.roundRect(-20, -14, 40, 28, 4);
      ctx.fill();
      ctx.fillStyle = trim;
      ctx.fillRect(-8, -11, 25, 22);
      ctx.fillStyle = '#e7e5e4';
      ctx.fillRect(-17, -9, 8, 18);
      break;
    case 'workbench':
      ctx.fillStyle = pal.main;
      ctx.beginPath();
      ctx.roundRect(-22, -16, 44, 32, 4);
      ctx.fill();
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(-14, -10, 12, 8);
      ctx.fillStyle = trim;
      ctx.fillRect(4, -8, 10, 14);
      break;
    case 'garden': {
      ctx.fillStyle = '#422c1d';
      ctx.beginPath();
      ctx.roundRect(-24, -24, 48, 48, 5);
      ctx.fill();
      ctx.strokeStyle = '#78502b';
      ctx.lineWidth = 3;
      ctx.stroke();
      const prog = (b.growthProgress || 0) / 100;
      ctx.fillStyle = '#22c55e';
      for (const gx of [-11, 11]) {
        for (const gy of [-11, 11]) {
          ctx.beginPath();
          ctx.arc(gx, gy, 3 + prog * 5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }
    case 'water_tank':
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0ea5e9';
      ctx.beginPath();
      ctx.arc(0, 0, 13 * Math.max(0.2, (b.waterStored || 10) / 100), 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'generator':
      ctx.fillStyle = '#3f3f46';
      ctx.beginPath();
      ctx.roundRect(-20, -16, 40, 32, 4);
      ctx.fill();
      ctx.fillStyle = '#eab308';
      ctx.fillRect(-14, -10, 16, 20);
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(10, 0, 4, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'watchtower':
      ctx.fillStyle = pal.dark;
      ctx.beginPath();
      ctx.roundRect(-24, -24, 48, 48, 6);
      ctx.fill();
      ctx.strokeStyle = trim;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.fill();
      break;
  }

  if (b.level > 1) {
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`★${b.level}`, 0, s / 2 - 4);
  }
  ctx.restore();
}

function drawEntity(ctx: CanvasRenderingContext2D, e: WorldEntity, nowSec: number) {
  ctx.save();
  ctx.translate(e.x, e.y);

  if (e.isAlpha) {
    const pulse = 24 + Math.sin(nowSec * 5) * 3;
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.72)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, pulse, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(3, 6, e.isAlpha ? 21 : 16, e.isAlpha ? 15 : 11, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.rotate(e.facing);
  if (e.isAlpha) ctx.scale(1.3, 1.3);
  const bob = Math.sin(e.animPhase) * 3;
  const flash = e.hurtFlash && e.hurtFlash > 0;

  if (e.kind.startsWith('zombie_')) {
    const isBrute = e.kind === 'zombie_brute';
    const isBloater = e.kind === 'zombie_bloater';
    const isRunner = e.kind === 'zombie_runner';
    const scale = isBrute ? 1.32 : isBloater ? 1.2 : 1;
    ctx.scale(scale, scale);

    // Outstretched grasping zombie arms
    const armSkin = flash ? '#fca5a5' : isBloater ? '#84cc16' : '#658354';
    ctx.strokeStyle = armSkin;
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(2, -10);
    ctx.lineTo(17 + bob * 0.4, -7);
    ctx.moveTo(2, 10);
    ctx.lineTo(17 - bob * 0.4, 7);
    ctx.stroke();

    // Tattered clothes torso
    ctx.fillStyle = flash
      ? '#ef4444'
      : isBrute
      ? '#3f3f46'
      : isBloater
      ? '#4d7c0f'
      : isRunner
      ? '#7f1d1d'
      : '#3b4d3b';
    ctx.beginPath();
    ctx.ellipse(0, 0, 11, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    // Bloodstain on torso
    ctx.fillStyle = 'rgba(153, 27, 27, 0.7)';
    ctx.beginPath();
    ctx.arc(3, 4, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Head
    ctx.fillStyle = armSkin;
    ctx.beginPath();
    ctx.arc(4, 0, 8.2, 0, Math.PI * 2);
    ctx.fill();

    // Glowing infected eyes
    ctx.fillStyle = isBloater ? '#d9f99d' : '#ef4444';
    ctx.beginPath();
    ctx.arc(9, -3, 1.8, 0, Math.PI * 2);
    ctx.arc(9, 3, 1.8, 0, Math.PI * 2);
    ctx.fill();

    // Bloater toxic pustules
    if (isBloater) {
      ctx.fillStyle = `rgba(163, 230, 53, ${0.65 + Math.sin(nowSec * 6) * 0.25})`;
      ctx.beginPath();
      ctx.arc(-5, -6, 4, 0, Math.PI * 2);
      ctx.arc(-4, 7, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (e.kind === 'wolf' || e.kind === 'frost_beast') {
    const col = flash ? '#ef4444' : e.kind === 'frost_beast' ? '#bae6fd' : '#64748b';
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(12, -6);
    ctx.lineTo(22, 0);
    ctx.lineTo(12, 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(13, -3, 1.8, 0, Math.PI * 2);
    ctx.arc(13, 3, 1.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.kind === 'scorpion') {
    ctx.fillStyle = flash ? '#ef4444' : '#92400e';
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(10, -6);
    ctx.lineTo(19, -10);
    ctx.moveTo(10, 6);
    ctx.lineTo(19, 10);
    ctx.stroke();
  } else {
    ctx.fillStyle = flash ? '#ef4444' : '#4d7c0f';
    ctx.beginPath();
    ctx.ellipse(0, 0, 12, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a3e635';
    ctx.beginPath();
    ctx.arc(4, 0, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  if (e.hp < e.maxHp) {
    ctx.fillStyle = 'rgba(0,0,0,0.75)';
    ctx.fillRect(-16, -26, 32, 4);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-15, -25, 30 * Math.max(0, e.hp / e.maxHp), 2);
  }
  ctx.restore();
}

function drawNpc(ctx: CanvasRenderingContext2D, npc: WorldNpc, nowSec: number) {
  ctx.save();
  ctx.translate(npc.x, npc.y);

  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(2, 5, 13, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  const breath = Math.sin(nowSec * 3 + npc.x) * 0.6;
  ctx.save();
  ctx.rotate(npc.facing);
  ctx.fillStyle = npc.jacketColor;
  ctx.beginPath();
  ctx.ellipse(0, 0, 11 + breath, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = npc.skinColor;
  ctx.beginPath();
  ctx.arc(2, 0, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = npc.hairColor;
  ctx.beginPath();
  ctx.arc(-1, 0, 8, Math.PI * 0.45, Math.PI * 1.55);
  ctx.fill();
  ctx.restore();

  ctx.font = '600 11px "DM Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = npc.recruited ? '#34d399' : npc.role === 'injured' && !npc.helped ? '#f87171' : '#fde68a';
  ctx.fillText(npc.name, 0, -22);
  ctx.restore();
}

function drawRemotePlayer(ctx: CanvasRenderingContext2D, rp: RemotePlayer, nowSec: number) {
  ctx.save();
  ctx.translate(rp.x, rp.y);

  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(3, 6, 15, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.rotate(rp.facing);
  const breath = Math.sin(nowSec * 3.5) * 0.5;
  ctx.fillStyle = rp.shirtColor;
  ctx.beginPath();
  ctx.ellipse(0, 0, 11 + breath, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = rp.skinTone;
  ctx.beginPath();
  ctx.arc(2, 0, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = rp.hairColor;
  ctx.beginPath();
  ctx.arc(0, 0, 8.6, Math.PI * 0.45, Math.PI * 1.55);
  ctx.fill();
  ctx.restore();

  ctx.font = '600 11px "DM Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#38bdf8';
  ctx.fillText(`${rp.name} (Lv ${rp.level})`, 0, -24);
  ctx.restore();
}

function drawPlayer(ctx: CanvasRenderingContext2D, world: GameWorldState, nowSec: number) {
  const p = world.player;
  const cust = world.customization;

  ctx.save();
  ctx.translate(p.x, p.y);

  ctx.fillStyle = 'rgba(0, 0, 0, 0.44)';
  ctx.beginPath();
  ctx.ellipse(3, 6, 15, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(p.facing);

  const stride = Math.sin(p.walkCycle) * 5;
  ctx.fillStyle = cust.pantsColor;
  ctx.beginPath();
  ctx.arc(stride, -7, 4.5, 0, Math.PI * 2);
  ctx.arc(-stride, 7, 4.5, 0, Math.PI * 2);
  ctx.fill();

  if (p.equipped.backpack) {
    const bpDef = ITEMS[p.equipped.backpack];
    ctx.fillStyle = bpDef?.color || '#57534e';
    ctx.beginPath();
    ctx.roundRect(-15, -10, 9, 20, 3);
    ctx.fill();
  }

  const clothColor =
    p.equipped.clothing && ITEMS[p.equipped.clothing]
      ? ITEMS[p.equipped.clothing].color
      : cust.shirtColor;
  const breath = Math.sin(nowSec * 3.5) * 0.5;
  ctx.fillStyle = p.hurtTimer > 0 ? '#ef4444' : clothColor;
  ctx.beginPath();
  ctx.ellipse(0, 0, 11 + breath, 15, 0, 0, Math.PI * 2);
  ctx.fill();

  // Jacket style accents
  if (cust.jacketStyle === 'vest') {
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-4, -12);
    ctx.lineTo(4, -12);
    ctx.moveTo(-4, 12);
    ctx.lineTo(4, 12);
    ctx.stroke();
  } else if (cust.jacketStyle === 'armor') {
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 14, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (cust.jacketStyle === 'leather') {
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 12, -1.2, 1.2);
    ctx.stroke();
  } else if (cust.jacketStyle === 'hoodie') {
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath();
    ctx.arc(-8, 0, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Weapon & Hand
  const swingAng = p.swingTimer > 0 ? Math.sin((p.swingTimer / 0.24) * Math.PI) * 1.15 : 0;
  ctx.save();
  ctx.translate(4, 10);
  ctx.rotate(-0.35 + swingAng);
  ctx.fillStyle = cust.skinTone;
  ctx.beginPath();
  ctx.arc(8, 0, 4, 0, Math.PI * 2);
  ctx.fill();

  if (p.equipped.tool) {
    const toolId = p.equipped.tool;
    const toolDef = ITEMS[toolId];
    if (toolId === 'chainsaw') {
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(6, -4, 10, 8);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(16, -2, 15, 4);
    } else if (toolId === 'katana' || toolId === 'machete') {
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = toolId === 'katana' ? 2.8 : 3.5;
      ctx.beginPath();
      ctx.moveTo(6, 0);
      ctx.lineTo(toolId === 'katana' ? 30 : 24, 0);
      ctx.stroke();
    } else if (toolId === 'sniper' || toolId === 'rifle' || toolId === 'shotgun') {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(6, -2.5, toolId === 'sniper' ? 25 : 20, 5);
      if (toolId === 'sniper') {
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(12, -4, 7, 2);
      }
    } else if (toolId === 'molotov') {
      ctx.fillStyle = '#ea580c';
      ctx.beginPath();
      ctx.arc(12, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(15, 0, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = toolDef?.toolKind === 'ranged' ? '#334155' : '#78350f';
      ctx.lineWidth = toolDef?.toolKind === 'ranged' ? 4 : 3;
      ctx.beginPath();
      ctx.moveTo(6, 0);
      ctx.lineTo(23, 0);
      ctx.stroke();
      ctx.fillStyle = toolDef?.color || '#cbd5e1';
      ctx.beginPath();
      ctx.arc(23, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Head
  ctx.fillStyle = cust.skinTone;
  ctx.beginPath();
  ctx.arc(2, 0, 8.5, 0, Math.PI * 2);
  ctx.fill();

  // Beard
  if (cust.beard === 'full' || cust.beard === 'stubble') {
    ctx.fillStyle = cust.hairColor;
    ctx.globalAlpha = cust.beard === 'stubble' ? 0.45 : 0.9;
    ctx.beginPath();
    ctx.arc(4, 0, 7.5, -0.95, 0.95);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Hairstyles
  ctx.fillStyle = cust.hairColor;
  if (cust.hairStyle === 'mohawk') {
    ctx.fillRect(-6, -2.5, 13, 5);
  } else if (cust.hairStyle === 'long') {
    ctx.beginPath();
    ctx.arc(-2, 0, 9, Math.PI * 0.35, Math.PI * 1.65);
    ctx.fill();
  } else if (cust.hairStyle === 'ponytail') {
    ctx.beginPath();
    ctx.arc(0, 0, 8.6, Math.PI * 0.45, Math.PI * 1.55);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-10, 0, 4.5, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (cust.hairStyle === 'spiky') {
    ctx.beginPath();
    ctx.arc(0, 0, 9.2, Math.PI * 0.35, Math.PI * 1.65);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, 8.6, Math.PI * 0.45, Math.PI * 1.55);
    ctx.fill();
  }

  // Accessories
  if (cust.accessory === 'goggles') {
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(6, -5, 3, 4);
    ctx.fillRect(6, 1, 3, 4);
  } else if (cust.accessory === 'cap') {
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.arc(3, 0, 8.5, -0.7, 0.7);
    ctx.fill();
  } else if (cust.accessory === 'helmet') {
    ctx.fillStyle = '#3f6212';
    ctx.beginPath();
    ctx.arc(1, 0, 9.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (cust.accessory === 'eyepatch') {
    ctx.fillStyle = '#18181b';
    ctx.fillRect(6, -5, 3, 4);
  } else if (cust.accessory === 'gas_mask' || p.equipped.clothing === 'clothes_hazmat') {
    ctx.fillStyle = '#1f2937';
    ctx.beginPath();
    ctx.arc(8, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (cust.accessory === 'bandana') {
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(5, -5, 4, 10);
  }

  ctx.restore();
}
