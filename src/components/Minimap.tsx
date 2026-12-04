import React, { useEffect, useRef } from 'react';
import { FOG_GRID_SIZE, REGIONS, WORLD_SIZE } from '../game/data';
import { GameWorldState } from '../game/types';

export const Minimap: React.FC<{ world: GameWorldState; onOpenFullMap: () => void }> = ({
  world,
  onOpenFullMap,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => {
      const c = canvasRef.current;
      if (!c) return;
      const ctx = c.getContext('2d');
      if (!ctx) return;

      const size = c.width;
      const scale = size / WORLD_SIZE;

      ctx.clearRect(0, 0, size, size);
      // Draw regions
      for (const reg of Object.values(REGIONS)) {
        const b = reg.bounds;
        ctx.fillStyle = reg.groundColor;
        ctx.fillRect(b.x1 * scale, b.y1 * scale, (b.x2 - b.x1) * scale, (b.y2 - b.y1) * scale);
      }

      // Draw fog cells
      const cellPx = size / FOG_GRID_SIZE;
      ctx.fillStyle = 'rgba(10, 12, 15, 0.88)';
      for (let cy = 0; cy < FOG_GRID_SIZE; cy++) {
        for (let cx = 0; cx < FOG_GRID_SIZE; cx++) {
          if (world.fogExplored[cy * FOG_GRID_SIZE + cx] === 0) {
            ctx.fillRect(cx * cellPx, cy * cellPx, cellPx + 0.5, cellPx + 0.5);
          }
        }
      }

      // Draw buildings
      ctx.fillStyle = '#f59e0b';
      for (const b of world.buildings) {
        ctx.fillRect(b.x * scale - 1.5, b.y * scale - 1.5, 3, 3);
      }

      // Draw discovered POIs (and always draw helipad once rescue signal is active)
      for (const poi of world.pois) {
        if (!poi.discovered && !(world.rescueReady && poi.kind === 'helipad')) continue;
        ctx.fillStyle =
          poi.kind === 'helipad'
            ? '#22c55e'
            : poi.kind === 'radio_tower'
            ? '#fbbf24'
            : poi.looted
            ? '#64748b'
            : '#38bdf8';
        ctx.beginPath();
        ctx.arc(poi.x * scale, poi.y * scale, poi.kind === 'helipad' ? 3.2 : 2.4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw NPCs
      for (const npc of world.npcs) {
        ctx.fillStyle = npc.recruited ? '#34d399' : '#fde047';
        ctx.beginPath();
        ctx.arc(npc.x * scale, npc.y * scale, 2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Player marker
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(world.player.x * scale, world.player.y * scale, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }, 250);

    return () => window.clearInterval(id);
  }, [world]);

  return (
    <button
      onClick={onOpenFullMap}
      title="World Map (M)"
      className="group relative border border-white/15 bg-[#111418]/90 p-1 rounded-md shadow-lg hover:border-amber-500/60 transition-colors cursor-pointer"
    >
      <canvas ref={canvasRef} width={144} height={144} className="block rounded-sm" />
      <span className="absolute bottom-2 right-2 text-[10px] font-mono-num text-stone-200 bg-black/70 px-1.5 py-0.5 rounded">
        M
      </span>
    </button>
  );
};
