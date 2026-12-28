import React, { useMemo, useRef } from 'react';
import { Compass } from 'lucide-react';
import { EngineSnapshot } from '../game/GameEngine';
import { MASSIVE_WORLD_BOUNDS, QUICK_JUMP_DISTRICTS, WORLD_DISTRICTS } from '../game/WorldDistricts';
import { screenToWorld } from '../game/AirportMap';

interface MinimapProps {
  snap: EngineSnapshot;
  cameraRef: React.MutableRefObject<{ x: number; y: number; zoom: number }>;
  onJumpToWorld: (wx: number, wy: number, zoom?: number) => void;
}

const MAP_W = 188;
const MAP_H = 122;

export const Minimap: React.FC<MinimapProps> = React.memo(({ snap, cameraRef, onJumpToWorld }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const draggingRef = useRef(false);

  const worldW = MASSIVE_WORLD_BOUNDS.maxX - MASSIVE_WORLD_BOUNDS.minX;
  const worldH = MASSIVE_WORLD_BOUNDS.maxY - MASSIVE_WORLD_BOUNDS.minY;

  const toMapX = (wx: number) => ((wx - MASSIVE_WORLD_BOUNDS.minX) / worldW) * MAP_W;
  const toMapY = (wy: number) => ((wy - MASSIVE_WORLD_BOUNDS.minY) / worldH) * MAP_H;

  const handlePointerToWorld = (e: React.PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    const wx = MASSIVE_WORLD_BOUNDS.minX + nx * worldW;
    const wy = MASSIVE_WORLD_BOUNDS.minY + ny * worldH;
    onJumpToWorld(wx, wy);
  };

  const camWorld = useMemo(() => {
    const c = screenToWorld(cameraRef.current.x, cameraRef.current.y);
    return { x: c.x, y: c.y, zoom: cameraRef.current.zoom };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snap.simTime, cameraRef]);

  return (
    <div
      className="pointer-events-auto flex flex-col gap-1.5 rounded-2xl border border-[#20D4E6]/35 bg-[#081336]/82 p-2 shadow-2xl backdrop-blur-md"
      dir="rtl"
    >
      <div className="flex items-center justify-between px-0.5">
        <div className="flex items-center gap-1.5 text-[10px] font-bold text-[#67E8F9]">
          <Compass className="h-3.5 w-3.5 text-[#F7B928]" />
          <span>نقشه منطقه فرودگاه</span>
        </div>
        <span className="text-[9px] font-medium text-white/55 tabular-nums">
          ۱۹۲×۱۶۰ تایل
        </span>
      </div>

      <svg
        ref={svgRef}
        viewBox={`0 0 ${MAP_W} ${MAP_H}`}
        className="h-[108px] w-[176px] cursor-crosshair overflow-hidden rounded-xl border border-white/15 bg-[#0C211B] touch-none sm:h-[118px] sm:w-[188px]"
        onPointerDown={(e) => {
          e.stopPropagation();
          draggingRef.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          handlePointerToWorld(e);
        }}
        onPointerMove={(e) => {
          if (!draggingRef.current) return;
          e.stopPropagation();
          handlePointerToWorld(e);
        }}
        onPointerUp={(e) => {
          draggingRef.current = false;
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
        }}
      >
        {/* Subtle chunk grid */}
        <g opacity={0.14} stroke="#93C5FD" strokeWidth={0.5}>
          {[0.25, 0.5, 0.75].map((f) => (
            <React.Fragment key={f}>
              <line x1={MAP_W * f} y1={0} x2={MAP_W * f} y2={MAP_H} />
              <line x1={0} y1={MAP_H * f} x2={MAP_W} y2={MAP_H * f} />
            </React.Fragment>
          ))}
        </g>

        {/* All 9 World Districts */}
        {WORLD_DISTRICTS.map((d) => {
          const owned = d.ownedByDefault || snap.unlockedLand.includes(d.id);
          return (
            <rect
              key={d.id}
              x={toMapX(d.rect.x)}
              y={toMapY(d.rect.y)}
              width={Math.max(2, (d.rect.w / worldW) * MAP_W)}
              height={Math.max(2, (d.rect.h / worldH) * MAP_H)}
              rx={1.5}
              fill={owned ? 'rgba(56, 189, 248, 0.28)' : 'rgba(255, 255, 255, 0.06)'}
              stroke={owned ? '#20D4E6' : d.accent}
              strokeWidth={owned ? 1.0 : 0.65}
              strokeDasharray={owned ? undefined : '2 2'}
              opacity={owned ? 1 : 0.7}
            />
          );
        })}

        {/* Custom player-built taxiways */}
        {snap.customTaxiways.map((seg) => (
          <line
            key={seg.id}
            x1={toMapX(seg.from.x)}
            y1={toMapY(seg.from.y)}
            x2={toMapX(seg.to.x)}
            y2={toMapY(seg.to.y)}
            stroke="#F7B928"
            strokeWidth={1.3}
            strokeLinecap="round"
            opacity={0.9}
          />
        ))}

        {/* Unlocked Runways (EW & NS) */}
        {snap.runways
          .filter((r) => r.unlocked)
          .map((r) => {
            if (r.orientation === 'NS') {
              const xc = r.xCenter ?? r.xStart;
              const ys = r.yStart ?? r.y;
              const ye = r.yEnd ?? r.y + 18;
              return (
                <line
                  key={r.id}
                  x1={toMapX(xc)}
                  y1={toMapY(ys)}
                  x2={toMapX(xc)}
                  y2={toMapY(ye)}
                  stroke={r.closedForMaintenance ? '#EF4444' : '#F8FAFC'}
                  strokeWidth={2.8}
                  strokeLinecap="round"
                />
              );
            }
            return (
              <line
                key={r.id}
                x1={toMapX(r.xStart)}
                y1={toMapY(r.y)}
                x2={toMapX(r.xEnd)}
                y2={toMapY(r.y)}
                stroke={r.closedForMaintenance ? '#EF4444' : '#F8FAFC'}
                strokeWidth={2.8}
                strokeLinecap="round"
              />
            );
          })}

        {/* Active Aircraft Dots */}
        {snap.aircraft
          .filter((a) => a.state !== 'departed')
          .map((a) => (
            <circle
              key={a.id}
              cx={toMapX(a.position.x)}
              cy={toMapY(a.position.y)}
              r={a.id === snap.selectedAircraftId ? 2.6 : 1.7}
              fill={a.id === snap.selectedAircraftId ? '#FFD866' : '#34D399'}
            />
          ))}

        {/* Camera viewport focus marker */}
        <circle
          cx={Math.max(4, Math.min(MAP_W - 4, toMapX(camWorld.x)))}
          cy={Math.max(4, Math.min(MAP_H - 4, toMapY(camWorld.y)))}
          r={Math.max(4, Math.min(18, 8 / Math.max(0.25, camWorld.zoom)))}
          fill="rgba(247, 185, 40, 0.16)"
          stroke="#FFD866"
          strokeWidth={1.2}
        />
      </svg>

      {/* District Quick-Jump Bar */}
      <div className="flex flex-wrap items-center justify-between gap-1">
        {QUICK_JUMP_DISTRICTS.map((d) => (
          <button
            key={d.id}
            type="button"
            onClick={() => onJumpToWorld(d.pos.x, d.pos.y, d.id === 'core' ? 0.85 : 0.56)}
            className="flex-1 whitespace-nowrap rounded-lg border border-white/12 bg-white/8 px-1.5 py-0.5 text-[9.5px] font-bold text-white/85 transition hover:border-[#20D4E6]/60 hover:bg-[#20D4E6]/20 hover:text-white active:scale-95"
          >
            {d.labelFa}
          </button>
        ))}
      </div>
    </div>
  );
});
