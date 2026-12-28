import {
  APRON_LAMPS,
  HIGHWAY_OVERPASS_ZONES,
  MAP_BUILDINGS,
  MAP_TREES,
  SERVICE_ROAD_Y,
  TreeDeco,
  screenToWorld,
  worldToScreen,
} from './AirportMap';
import { GameEngine } from './GameEngine';
import {
  CHUNK_SIZE,
  MASSIVE_WORLD_BOUNDS,
  WORLD_DISTRICTS,
} from './WorldDistricts';
import {
  AIRCRAFT_SPECS,
  Aircraft,
  CLASH_BUILDING_DEFS,
  Gate,
  GraphicsQuality,
  ObstacleItem,
  PLACEABLE_BUILDING_DEFS,
  PlacedBuilding,
  PlacedBuildingKind,
  Runway,
  ServiceVehicle,
  TERMINAL_THEMES,
  TerminalThemeDef,
  Vec2,
  formatPersianNumber,
  formatTimerShort,
} from './types';

export interface CameraState {
  x: number; // world-screen offset in canvas logical px
  y: number;
  zoom: number;
}

interface DrawableItem {
  depth: number;
  draw: (ctx: CanvasRenderingContext2D) => void;
}

function drawIsoPoly(
  ctx: CanvasRenderingContext2D,
  pts: Vec2[],
  fill: string,
  stroke?: string,
  lineWidth = 1
): void {
  if (pts.length < 3) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function drawIsoRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  z: number,
  fill: string,
  stroke?: string,
  lineWidth = 1
): void {
  drawIsoPoly(
    ctx,
    [
      worldToScreen(x, y, z),
      worldToScreen(x + w, y, z),
      worldToScreen(x + w, y + h, z),
      worldToScreen(x, y + h, z),
    ],
    fill,
    stroke,
    lineWidth
  );
}

function drawIsoBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  z0: number,
  z1: number,
  topColor: string,
  leftColor: string,
  rightColor: string,
  strokeColor?: string
): void {
  const b0 = worldToScreen(x, y + h, z0);
  const b1 = worldToScreen(x + w, y + h, z0);
  const b2 = worldToScreen(x + w, y, z0);

  const t0 = worldToScreen(x, y + h, z1);
  const t1 = worldToScreen(x + w, y + h, z1);
  const t2 = worldToScreen(x + w, y, z1);
  const t3 = worldToScreen(x, y, z1);

  // Left-front face (y + h)
  drawIsoPoly(ctx, [b0, b1, t1, t0], leftColor, strokeColor, 0.8);
  // Right-front face (x + w)
  drawIsoPoly(ctx, [b1, b2, t2, t1], rightColor, strokeColor, 0.8);
  // Top face
  drawIsoPoly(ctx, [t3, t2, t1, t0], topColor, strokeColor, 0.8);
}

interface HighwayCarSpec {
  id: number;
  lane: 0 | 1; // 0 = westbound (-x, y=-1.64), 1 = eastbound (+x, y=-1.14)
  speed: number;
  offset: number;
  kind: 'sedan' | 'taxi' | 'van' | 'suv' | 'truck';
  body: string;
  roof: string;
  left: string;
  right: string;
}

const HIGHWAY_CARS: HighwayCarSpec[] = [
  { id: 0, lane: 1, speed: 3.1, offset: 0, kind: 'taxi', body: '#F7B928', roof: '#FFE082', left: '#D49A14', right: '#B87E08' },
  { id: 1, lane: 1, speed: 2.75, offset: 9.5, kind: 'van', body: '#F4F7FC', roof: '#FFFFFF', left: '#CBD5E1', right: '#94A3B8' },
  { id: 2, lane: 1, speed: 3.35, offset: 18.2, kind: 'sedan', body: '#223B9E', roof: '#3B5BDB', left: '#17296F', right: '#0F1C4F' },
  { id: 3, lane: 1, speed: 2.25, offset: 29.0, kind: 'truck', body: '#F57B20', roof: '#F8FAFC', left: '#C95A10', right: '#9A400A' },
  { id: 4, lane: 1, speed: 3.05, offset: 41.0, kind: 'suv', body: '#20D4E6', roof: '#67E8F9', left: '#0F9FB0', right: '#0B7285' },
  { id: 5, lane: 1, speed: 2.9, offset: 51.5, kind: 'sedan', body: '#E2E8F0', roof: '#FFFFFF', left: '#94A3B8', right: '#64748B' },

  { id: 6, lane: 0, speed: 3.25, offset: 4.0, kind: 'sedan', body: '#DC2626', roof: '#F87171', left: '#991B1B', right: '#7F1D1D' },
  { id: 7, lane: 0, speed: 2.8, offset: 14.5, kind: 'taxi', body: '#F7B928', roof: '#FFE082', left: '#D49A14', right: '#B87E08' },
  { id: 8, lane: 0, speed: 2.15, offset: 24.5, kind: 'truck', body: '#E2E8F0', roof: '#F8FAFC', left: '#94A3B8', right: '#64748B' },
  { id: 9, lane: 0, speed: 3.0, offset: 36.0, kind: 'van', body: '#1E3A8A', roof: '#2E52CC', left: '#172554', right: '#0F172A' },
  { id: 10, lane: 0, speed: 3.4, offset: 46.5, kind: 'suv', body: '#F57B20', roof: '#FDBA74', left: '#C2410C', right: '#9A3412' },
  { id: 11, lane: 0, speed: 2.95, offset: 55.8, kind: 'sedan', body: '#CBD5E1', roof: '#F1F5F9', left: '#94A3B8', right: '#64748B' },
];

export class IsometricRenderer {
  public camera: CameraState;
  private time = 0;
  private grassPattern: CanvasPattern | null = null;
  private asphaltPattern: CanvasPattern | null = null;
  private concretePattern: CanvasPattern | null = null;
  private patternsReady = false;
  private cachedGradKey = '';
  private cachedBgGrad: CanvasGradient | null = null;
  private cachedSunGlow: CanvasGradient | null = null;
  private cachedVigGrad: CanvasGradient | null = null;
  private cachedFogGrad: CanvasGradient | null = null;

  constructor() {
    const center = worldToScreen(13.8, 7.6, 0);
    this.camera = { x: center.x, y: center.y, zoom: 0.9 };
  }

  private ensurePatterns(ctx: CanvasRenderingContext2D): void {
    if (this.patternsReady) return;
    this.patternsReady = true;

    const makeGrain = (
      size: number,
      baseAlpha: number,
      lightRgb: string,
      darkRgb: string,
      seedStart: number
    ): CanvasPattern | null => {
      const off = document.createElement('canvas');
      off.width = size;
      off.height = size;
      const octx = off.getContext('2d');
      if (!octx) return null;
      let s = seedStart;
      const rand = () => {
        s = (s * 16807) % 2147483647;
        return (s - 1) / 2147483646;
      };
      for (let i = 0; i < size * 7; i++) {
        const x = rand() * size;
        const y = rand() * size;
        const r = 0.8 + rand() * 1.9;
        octx.fillStyle = rand() > 0.5
          ? `rgba(${lightRgb}, ${baseAlpha * (0.5 + rand())})`
          : `rgba(${darkRgb}, ${baseAlpha * (0.6 + rand())})`;
        octx.fillRect(x, y, r, r);
      }
      return ctx.createPattern(off, 'repeat');
    };

    this.grassPattern = makeGrain(128, 0.09, '168,230,130', '18,48,22', 1337);
    this.asphaltPattern = makeGrain(96, 0.11, '200,210,228', '8,12,20', 4242);
    this.concretePattern = makeGrain(96, 0.08, '248,250,255', '35,45,65', 9001);
  }

  private drawHorizonBackdrop(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    dusk: number,
    quality: GraphicsQuality
  ): void {
    // Distant layered mountain ridge for cinematic scale
    const mY = Math.max(95, height * 0.24);
    ctx.save();
    ctx.fillStyle = dusk > 0.4 ? 'rgba(17, 30, 68, 0.65)' : 'rgba(37, 68, 99, 0.42)';
    ctx.beginPath();
    ctx.moveTo(0, mY + 80);
    for (let x = 0; x <= width + 60; x += 65) {
      const h = Math.sin(x * 0.005 + 0.5) * 32 + Math.cos(x * 0.013) * 18;
      ctx.lineTo(x, mY - 12 + h);
    }
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();

    // Closer softer hills
    ctx.fillStyle = dusk > 0.4 ? 'rgba(20, 42, 54, 0.72)' : 'rgba(42, 86, 66, 0.36)';
    ctx.beginPath();
    ctx.moveTo(0, mY + 95);
    for (let x = 0; x <= width + 50; x += 55) {
      const h = Math.sin(x * 0.007 + 2.1) * 20 + Math.cos(x * 0.016) * 12;
      ctx.lineTo(x, mY + 26 + h);
    }
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();

    // Distant modern city skyline silhouette on upper horizon with glowing dusk windows
    if (quality !== 'performance') {
      const baseY = mY + 42;
      const bldgColor = dusk > 0.4 ? 'rgba(10, 18, 48, 0.68)' : 'rgba(29, 54, 92, 0.32)';
      const winColor = dusk > 0.25 ? 'rgba(255, 216, 102, 0.55)' : 'rgba(200, 240, 255, 0.28)';
      const towers = [
        [0.06, 22, 54], [0.09, 16, 38], [0.11, 24, 68], [0.15, 18, 44],
        [0.24, 20, 46], [0.27, 26, 74], [0.31, 18, 50],
        [0.68, 20, 42], [0.71, 26, 78], [0.75, 22, 60], [0.79, 18, 48],
        [0.86, 22, 56], [0.90, 28, 70], [0.94, 18, 40],
      ];
      for (const [fx, tw, th] of towers) {
        const bx = width * fx;
        const by = baseY - th;
        ctx.fillStyle = bldgColor;
        ctx.fillRect(bx, by, tw, th + 20);
        if (dusk > 0.15 || quality === 'high') {
          ctx.fillStyle = winColor;
          for (let wy = by + 6; wy < baseY - 4; wy += 8) {
            for (let wx = bx + 4; wx < bx + tw - 5; wx += 6) {
              if (((Math.floor(wx) + Math.floor(wy)) % 3) !== 0) {
                ctx.fillRect(wx, wy, 2.5, 3);
              }
            }
          }
        }
      }
    }
    ctx.restore();
  }

  public centerOnAirport(width: number, height: number): void {
    const center = worldToScreen(13.8, 7.0, 0);
    this.camera.x = center.x;
    this.camera.y = center.y;
    const targetZoom = Math.min(width / 1220, height / 660);
    this.camera.zoom = Math.max(0.5, Math.min(1.22, targetZoom * 1.03));
  }

  public panToWorld(wx: number, wy: number, zoom?: number): void {
    const pt = worldToScreen(wx, wy, 0);
    this.camera.x = pt.x;
    this.camera.y = pt.y;
    if (typeof zoom === 'number') {
      this.camera.zoom = zoom;
    }
    this.clampCamera();
  }

  public clampCamera(): void {
    this.camera.zoom = Math.max(0.18, Math.min(2.2, this.camera.zoom));
    const c1 = worldToScreen(MASSIVE_WORLD_BOUNDS.minX, MASSIVE_WORLD_BOUNDS.minY, 0);
    const c2 = worldToScreen(MASSIVE_WORLD_BOUNDS.maxX, MASSIVE_WORLD_BOUNDS.minY, 0);
    const c3 = worldToScreen(MASSIVE_WORLD_BOUNDS.maxX, MASSIVE_WORLD_BOUNDS.maxY, 0);
    const c4 = worldToScreen(MASSIVE_WORLD_BOUNDS.minX, MASSIVE_WORLD_BOUNDS.maxY, 0);
    const minX = Math.min(c1.x, c2.x, c3.x, c4.x) - 420;
    const maxX = Math.max(c1.x, c2.x, c3.x, c4.x) + 420;
    const minY = Math.min(c1.y, c2.y, c3.y, c4.y) - 280;
    const maxY = Math.max(c1.y, c2.y, c3.y, c4.y) + 280;
    this.camera.x = Math.max(minX, Math.min(maxX, this.camera.x));
    this.camera.y = Math.max(minY, Math.min(maxY, this.camera.y));
  }

  public screenToIsoWorld(
    clientX: number,
    clientY: number,
    rect: DOMRect
  ): Vec2 {
    const sx = (clientX - rect.left - rect.width / 2) / this.camera.zoom + this.camera.x;
    const sy = (clientY - rect.top - rect.height / 2) / this.camera.zoom + this.camera.y;
    return screenToWorld(sx, sy);
  }

  public hitTestAircraft(
    clientX: number,
    clientY: number,
    rect: DOMRect,
    engine: GameEngine
  ): Aircraft | null {
    const px = (clientX - rect.left - rect.width / 2) / this.camera.zoom + this.camera.x;
    const py = (clientY - rect.top - rect.height / 2) / this.camera.zoom + this.camera.y;
    let best: Aircraft | null = null;
    let bestDist = 48 / this.camera.zoom + 16;

    for (const ac of engine.aircraftSystem.aircraft) {
      if (ac.state === 'departed') continue;
      const pt = worldToScreen(ac.position.x, ac.position.y, ac.altitude);
      const d = Math.hypot(px - pt.x, py - pt.y);
      if (d < bestDist) {
        bestDist = d;
        best = ac;
      }
    }
    return best;
  }

  public hitTestGate(
    clientX: number,
    clientY: number,
    rect: DOMRect,
    engine: GameEngine
  ): Gate | null {
    const w = this.screenToIsoWorld(clientX, clientY, rect);
    for (const g of engine.gateManagement.getUnlockedGates()) {
      if (Math.abs(w.x - g.position.x) < 1.8 && Math.abs(w.y - g.position.y) < 1.6) {
        return g;
      }
    }
    return null;
  }

  public hitTestPlot(
    clientX: number,
    clientY: number,
    rect: DOMRect,
    engine: GameEngine
  ): 'build' | null {
    const w = this.screenToIsoWorld(clientX, clientY, rect);
    const inRect = (x: number, y: number, rw: number, rh: number) =>
      w.x >= x && w.x <= x + rw && w.y >= y && w.y <= y + rh;

    if (!engine.hasLand('land_west') && inRect(-7.0, 1.5, 5.4, 8.6)) return 'build';
    if (!engine.hasLand('land_east') && inRect(30.3, 1.5, 5.9, 8.7)) return 'build';
    if (!engine.hasLand('land_south') && inRect(1.8, 16.25, 24.4, 2.65)) return 'build';

    if (engine.upgradeSystem.getLevel('parking_garage') === 0) {
      const b = MAP_BUILDINGS.parkingGarage;
      if (inRect(b.x, b.y, b.w, b.h)) return 'build';
    }
    if (engine.upgradeSystem.getLevel('cargo_terminal') === 0) {
      const b = MAP_BUILDINGS.cargoTerminal;
      if (inRect(b.x, b.y, b.w, b.h)) return 'build';
    }
    if (engine.upgradeSystem.getLevel('hangar') === 0) {
      const b = MAP_BUILDINGS.hangar;
      if (inRect(b.x, b.y, b.w, b.h)) return 'build';
    }
    return null;
  }

  public hitTestCollector(
    clientX: number,
    clientY: number,
    rect: DOMRect,
    engine: GameEngine
  ): string | null {
    const px = (clientX - rect.left - rect.width / 2) / this.camera.zoom + this.camera.x;
    const py = (clientY - rect.top - rect.height / 2) / this.camera.zoom + this.camera.y;
    for (const def of CLASH_BUILDING_DEFS) {
      if (!def.collectorKind) continue;
      const stored = engine.collectorStates.find((c) => c.buildingId === def.id)?.stored ?? 0;
      if (stored < 12) continue;
      const bob = Math.sin(this.time * 3.1 + def.pos.x) * 4;
      const pt = worldToScreen(def.pos.x + def.pos.w / 2, def.pos.y + def.pos.h / 2, 3.0);
      if (Math.hypot(px - pt.x, py - (pt.y - 12 + bob)) < 26) {
        return def.id;
      }
    }
    return null;
  }

  public hitTestObstacle(
    clientX: number,
    clientY: number,
    rect: DOMRect,
    engine: GameEngine
  ): ObstacleItem | null {
    const px = (clientX - rect.left - rect.width / 2) / this.camera.zoom + this.camera.x;
    const py = (clientY - rect.top - rect.height / 2) / this.camera.zoom + this.camera.y;
    for (const obs of engine.obstacles) {
      if (obs.cleared) continue;
      const pt = worldToScreen(obs.x, obs.y, 0.25);
      if (Math.hypot(px - pt.x, py - pt.y) < 26) {
        return obs;
      }
    }
    return null;
  }

  public hitTestBuilding(
    clientX: number,
    clientY: number,
    rect: DOMRect,
    engine: GameEngine
  ): string | null {
    const w = this.screenToIsoWorld(clientX, clientY, rect);
    for (const def of CLASH_BUILDING_DEFS) {
      const p = def.pos;
      if (w.x >= p.x - 0.35 && w.x <= p.x + p.w + 0.35 && w.y >= p.y - 0.55 && w.y <= p.y + p.h + 0.55) {
        return def.id;
      }
    }
    // Check slightly elevated tower click zone
    const px = (clientX - rect.left - rect.width / 2) / this.camera.zoom + this.camera.x;
    const py = (clientY - rect.top - rect.height / 2) / this.camera.zoom + this.camera.y;
    for (const def of CLASH_BUILDING_DEFS) {
      const pt = worldToScreen(def.pos.x + def.pos.w / 2, def.pos.y + def.pos.h / 2, def.id === 'atc_tower' ? 3.2 : 1.3);
      if (Math.hypot(px - pt.x, py - pt.y) < 42) {
        return def.id;
      }
    }
    void engine;
    return null;
  }

  public hitTestPlacedCollector(
    clientX: number,
    clientY: number,
    rect: DOMRect,
    engine: GameEngine
  ): string | null {
    const px = (clientX - rect.left - rect.width / 2) / this.camera.zoom + this.camera.x;
    const py = (clientY - rect.top - rect.height / 2) / this.camera.zoom + this.camera.y;
    for (const pb of engine.placedBuildings) {
      if (pb.level <= 0 || pb.buildRemainingSec > 0) continue;
      const def = PLACEABLE_BUILDING_DEFS.find((d) => d.kind === pb.kind);
      if (!def?.collectorKind || pb.stored < 8) continue;
      const bob = Math.sin(this.time * 3.3 + pb.x * 1.3) * 4;
      const pt = worldToScreen(pb.x + pb.w / 2, pb.y + pb.h / 2, 2.5);
      if (Math.hypot(px - pt.x, py - (pt.y - 12 + bob)) < 26) {
        return pb.id;
      }
    }
    return null;
  }

  public hitTestSkyDrop(
    clientX: number,
    clientY: number,
    rect: DOMRect,
    engine: GameEngine
  ): string | null {
    if (!engine.skyDrops.length) return null;
    const px = (clientX - rect.left - rect.width / 2) / this.camera.zoom + this.camera.x;
    const py = (clientY - rect.top - rect.height / 2) / this.camera.zoom + this.camera.y;
    for (const drop of engine.skyDrops) {
      const swayX = drop.altitude > 0.1 ? Math.sin(drop.swayPhase) * 8 : 0;
      const bob = drop.altitude <= 0.1 ? Math.sin(this.time * 4.2 + drop.swayPhase) * 3 : 0;
      const pt = worldToScreen(drop.position.x, drop.position.y, drop.altitude);
      if (Math.hypot(px - (pt.x + swayX), py - (pt.y - 14 + bob)) < 36) {
        return drop.id;
      }
    }
    return null;
  }

  public hitTestPlacedBuilding(
    clientX: number,
    clientY: number,
    rect: DOMRect,
    engine: GameEngine
  ): string | null {
    const w = this.screenToIsoWorld(clientX, clientY, rect);
    for (let i = engine.placedBuildings.length - 1; i >= 0; i--) {
      const pb = engine.placedBuildings[i];
      if (
        w.x >= pb.x - 0.25 &&
        w.x <= pb.x + pb.w + 0.25 &&
        w.y >= pb.y - 0.45 &&
        w.y <= pb.y + pb.h + 0.45
      ) {
        return pb.id;
      }
    }
    const px = (clientX - rect.left - rect.width / 2) / this.camera.zoom + this.camera.x;
    const py = (clientY - rect.top - rect.height / 2) / this.camera.zoom + this.camera.y;
    for (let i = engine.placedBuildings.length - 1; i >= 0; i--) {
      const pb = engine.placedBuildings[i];
      const pt = worldToScreen(pb.x + pb.w / 2, pb.y + pb.h / 2, 1.3);
      if (Math.hypot(px - pt.x, py - pt.y) < 40) {
        return pb.id;
      }
    }
    return null;
  }

  private getDuskFactor(simTime: number): number {
    // 0 = bright day, 1 = rich twilight/dusk (never pitch black!)
    const hour = ((simTime / 3600) + 6) % 24;
    if (hour >= 8 && hour <= 17) return 0;
    if (hour > 17 && hour <= 20) return (hour - 17) / 3 * 0.72;
    if (hour > 20 || hour < 5) return 0.72;
    return (8 - hour) / 3 * 0.72;
  }

  public render(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    engine: GameEngine,
    dt: number
  ): void {
    this.time += dt;
    const quality = engine.settings.quality;
    const dusk = this.getDuskFactor(engine.simTime);

    const duskBucket = dusk < 0.25 ? 0 : dusk < 0.5 ? 1 : 2;
    const gradKey = `${width}x${height}x${duskBucket}`;
    if (this.cachedGradKey !== gradKey) {
      this.cachedGradKey = gradKey;
      const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
      if (duskBucket === 0) {
        bgGrad.addColorStop(0, '#1B3A6B');
        bgGrad.addColorStop(0.55, '#2A5573');
        bgGrad.addColorStop(1, '#315C4A');
      } else if (duskBucket === 1) {
        bgGrad.addColorStop(0, '#17285C');
        bgGrad.addColorStop(0.5, '#3E4371');
        bgGrad.addColorStop(1, '#364A4D');
      } else {
        bgGrad.addColorStop(0, '#0B163C');
        bgGrad.addColorStop(0.55, '#19295B');
        bgGrad.addColorStop(1, '#1E3640');
      }
      this.cachedBgGrad = bgGrad;

      const sunGlow = ctx.createRadialGradient(
        width * 0.82,
        height * 0.16,
        15,
        width * 0.82,
        height * 0.16,
        width * 0.42
      );
      sunGlow.addColorStop(0, 'rgba(255, 232, 165, 0.28)');
      sunGlow.addColorStop(1, 'rgba(255, 232, 165, 0)');
      this.cachedSunGlow = sunGlow;

      const vig = ctx.createRadialGradient(
        width / 2,
        height / 2,
        Math.min(width, height) * 0.32,
        width / 2,
        height / 2,
        Math.max(width, height) * 0.78
      );
      vig.addColorStop(0, 'rgba(8, 16, 43, 0)');
      vig.addColorStop(1, 'rgba(8, 16, 43, 0.42)');
      this.cachedVigGrad = vig;

      const fogGrad = ctx.createLinearGradient(0, 0, 0, height);
      fogGrad.addColorStop(0, 'rgba(215, 228, 240, 0.34)');
      fogGrad.addColorStop(0.5, 'rgba(200, 218, 234, 0.24)');
      fogGrad.addColorStop(1, 'rgba(180, 205, 224, 0.32)');
      this.cachedFogGrad = fogGrad;
    }

    // Rich aviation sky/horizon backdrop — never empty black void
    if (this.cachedBgGrad) {
      ctx.fillStyle = this.cachedBgGrad;
      ctx.fillRect(0, 0, width, height);
    }

    this.ensurePatterns(ctx);
    // Warm sunlit horizon glow
    if (dusk < 0.35 && this.cachedSunGlow) {
      ctx.fillStyle = this.cachedSunGlow;
      ctx.fillRect(0, 0, width, height);
    }

    // Parallax mountain ridge & distant city skyline
    this.drawHorizonBackdrop(ctx, width, height, dusk, quality);

    // Subtle drifting horizon clouds in screen space
    if (quality !== 'performance') {
      const cloudAlpha = engine.weather === 'cloudy' ? 0.16 : engine.weather === 'rain' ? 0.2 : 0.1;
      ctx.save();
      ctx.fillStyle = dusk > 0.35 ? `rgba(180, 200, 240, ${cloudAlpha * 0.6})` : `rgba(255, 250, 240, ${cloudAlpha})`;
      for (let i = 0; i < 6; i++) {
        const speed = 6 + (i % 3) * 3;
        const cx = (((i * 290 + this.time * speed) % (width + 360)) + (width + 360)) % (width + 360) - 180;
        const cy = 44 + (i % 3) * 44 + Math.sin(this.time * 0.2 + i) * 6;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 92 + (i % 2) * 38, 20, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + 42, cy - 11, 50, 15, 0, 0, Math.PI * 2);
        ctx.ellipse(cx - 38, cy - 6, 44, 13, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.scale(this.camera.zoom, this.camera.zoom);
    ctx.translate(-this.camera.x, -this.camera.y);

    // 1. Ground terrain, chunked massive region, highway & expansion districts
    this.drawTerrain(ctx, width, height, engine, dusk, quality);

    // 2. Concrete apron, taxiways, service road, runways
    this.drawAirportSurfaces(ctx, engine, dusk, quality);

    // 3. Blueprint / expansion pads (only if not yet unlocked)
    this.drawExpansionBlueprints(ctx, engine);

    // 4. Painted markings, gates, runway stripes, lights & windsock
    this.drawMarkingsAndLights(ctx, engine, dusk, quality);

    // 4b. Occupied taxiway segments & selected aircraft route preview
    this.drawTrafficOverlays(ctx, engine);

    // 5. Depth-sorted world objects (buildings, trees, road traffic, planes, vehicles, passengers, lamps)
    const items: DrawableItem[] = [];

    // Living highway traffic along adjacent boulevard (y = -1.64 / -1.14)
    const rwy2Unlocked = Boolean(engine.runwaySystem.getById('RWY2')?.unlocked);
    const hasCustomHighwayCross = engine.taxiwaySystem.customSegments.some(
      (s) => (s.from.y < -1.4 && s.to.y > -1.4) || (s.from.y > -1.4 && s.to.y < -1.4)
    );
    const roadMin = -18;
    const roadSpan = 66;
    for (const car of HIGHWAY_CARS) {
      const dir = car.lane === 1 ? 1 : -1;
      const raw = ((this.time * car.speed + car.offset) % roadSpan + roadSpan) % roadSpan;
      const wx = dir === 1 ? roadMin + raw : roadMin + roadSpan - raw;
      const wy = car.lane === 1 ? -1.14 : -1.64;
      // Hide cars while passing underneath the west/east airport taxiway overpass tunnels
      if (
        (rwy2Unlocked || hasCustomHighwayCross) &&
        HIGHWAY_OVERPASS_ZONES.some((z) => wx >= z.minX - 0.1 && wx <= z.maxX + 0.1)
      ) {
        continue;
      }
      items.push({
        depth: wx + wy + 0.08,
        draw: (c) => this.drawHighwayVehicle(c, wx, wy, dir, car, dusk, quality),
      });
    }

    // Animated airport windsock near west runway approach
    items.push({
      depth: 1.05 + 11.95 + 0.3,
      draw: (c) => this.drawWindsock(c, 1.05, 11.95),
    });

    // Buildings (always render core evolving Clash buildings + visual evolution by level!)
    const hqLvl = engine.getBuildingLevel('hq');
    const atcLvl = engine.getBuildingLevel('atc_tower');
    const commLvl = engine.getBuildingLevel('commercial_hub');
    const activeTheme =
      TERMINAL_THEMES.find((t) => t.id === engine.customization.terminalTheme) ?? TERMINAL_THEMES[0];
    items.push({
      depth: MAP_BUILDINGS.terminalMain.x + MAP_BUILDINGS.terminalMain.w / 2 + MAP_BUILDINGS.terminalMain.y + 1.2,
      draw: (c) =>
        this.drawTerminalMain(
          c,
          dusk,
          quality,
          engine.upgradeSystem.getLevel('terminal_wing') + Math.max(0, hqLvl - 1),
          hqLvl,
          activeTheme
        ),
    });

    items.push({
      depth: MAP_BUILDINGS.terminalWing.x + MAP_BUILDINGS.terminalWing.w / 2 + MAP_BUILDINGS.terminalWing.y + 1.2,
      draw: (c) => this.drawTerminalWing(c, dusk, quality, commLvl, activeTheme),
    });

    items.push({
      depth: MAP_BUILDINGS.atcTower.x + MAP_BUILDINGS.atcTower.y + 1.4,
      draw: (c) => this.drawAtcTower(c, dusk, quality, atcLvl),
    });

    items.push({
      depth: MAP_BUILDINGS.fuelStation.x + MAP_BUILDINGS.fuelStation.y + 1.0,
      draw: (c) => this.drawFuelStation(c, engine.upgradeSystem.getLevel('fuel_farm'), dusk),
    });

    items.push({
      depth: MAP_BUILDINGS.baggageArea.x + MAP_BUILDINGS.baggageArea.y + 0.9,
      draw: (c) => this.drawBaggageArea(c, engine.upgradeSystem.getLevel('baggage_pro'), dusk),
    });

    items.push({
      depth: MAP_BUILDINGS.vehicleDepot.x + MAP_BUILDINGS.vehicleDepot.y + 1.0,
      draw: (c) => this.drawVehicleDepot(c, dusk),
    });

    if (engine.upgradeSystem.getLevel('parking_garage') > 0) {
      items.push({
        depth: MAP_BUILDINGS.parkingGarage.x + MAP_BUILDINGS.parkingGarage.w / 2 + MAP_BUILDINGS.parkingGarage.y + 1.0,
        draw: (c) => this.drawParkingGarage(c, dusk),
      });
    }

    if (engine.upgradeSystem.getLevel('cargo_terminal') > 0) {
      items.push({
        depth: MAP_BUILDINGS.cargoTerminal.x + MAP_BUILDINGS.cargoTerminal.w / 2 + MAP_BUILDINGS.cargoTerminal.y + 1.0,
        draw: (c) => this.drawCargoTerminal(c, dusk),
      });
    }

    if (engine.upgradeSystem.getLevel('hangar') > 0) {
      items.push({
        depth: MAP_BUILDINGS.hangar.x + MAP_BUILDINGS.hangar.w / 2 + MAP_BUILDINGS.hangar.y + 1.0,
        draw: (c) => this.drawHangar(c, dusk),
      });
    }

    if (engine.upgradeSystem.getLevel('radar_array') > 0) {
      items.push({
        depth: 4.8 + 1.95 + 1.3,
        draw: (c) => this.drawRadarDome(c, 4.8, 1.95, dusk),
      });
    }

    // Jetbridges (drawn slightly after terminal, behind docked aircraft nose)
    for (const g of engine.gateManagement.getUnlockedGates()) {
      items.push({
        depth: g.terminalAnchor.x + g.terminalAnchor.y + 0.55,
        draw: (c) => this.drawJetbridge(c, g, dusk),
      });
    }

    // Trees
    for (const tree of MAP_TREES) {
      items.push({
        depth: tree.x + tree.y,
        draw: (c) => this.drawTree(c, tree, quality),
      });
    }

    // Lamp posts
    for (const lp of APRON_LAMPS) {
      items.push({
        depth: lp.x + lp.y + 0.1,
        draw: (c) => this.drawLampPost(c, lp.x, lp.y, dusk, quality),
      });
    }

    // Passengers
    if (quality !== 'performance') {
      for (const pax of engine.passengerSystem.figures) {
        items.push({
          depth: pax.position.x + pax.position.y + 0.25,
          draw: (c) => {
            const bob = Math.sin(pax.bobPhase) * 1.4;
            const p = worldToScreen(pax.position.x, pax.position.y, 0);
            c.fillStyle = 'rgba(0,0,0,0.28)';
            c.beginPath();
            c.ellipse(p.x, p.y, 3.2, 1.8, 0, 0, Math.PI * 2);
            c.fill();
            c.fillStyle = pax.shirtColor;
            c.fillRect(p.x - 2, p.y - 7 + bob, 4, 6);
            c.fillStyle = '#F2C9A5';
            c.beginPath();
            c.arc(p.x, p.y - 9 + bob, 2, 0, Math.PI * 2);
            c.fill();
          },
        });
      }
      // Pooled PassengerGroup clusters walking full road -> check-in -> security -> lounge -> gate journey
      for (const grp of engine.passengerSystem.groups) {
        if (this.camera.zoom < 0.36) continue;
        items.push({
          depth: grp.position.x + grp.position.y + 0.28,
          draw: (c) => {
            const p = worldToScreen(grp.position.x, grp.position.y, 0.04);
            const bob = Math.sin(grp.bobPhase) * 1.2;
            const isArr = grp.direction === 'arriving';
            c.fillStyle = 'rgba(0,0,0,0.24)';
            c.beginPath();
            c.ellipse(p.x, p.y, 6, 3, 0, 0, Math.PI * 2);
            c.fill();
            const offsets = [-3.2, 0, 3.2];
            for (let i = 0; i < offsets.length; i++) {
              const ox = offsets[i];
              const oy = i === 1 ? -2 : 0.8;
              c.fillStyle = i === 1 ? grp.shirtColor : isArr ? '#67E8F9' : '#FFD866';
              c.fillRect(p.x + ox - 1.5, p.y + oy - 5.5 + bob * (i === 1 ? 1 : -0.6), 3, 4.8);
              c.fillStyle = '#F2C9A5';
              c.beginPath();
              c.arc(p.x + ox, p.y + oy - 7 + bob * (i === 1 ? 1 : -0.6), 1.5, 0, Math.PI * 2);
              c.fill();
            }
          },
        });
      }
    }

    // Service vehicles
    for (const v of engine.groundServiceSystem.vehicles) {
      items.push({
        depth: v.position.x + v.position.y + 0.15,
        draw: (c) => this.drawServiceVehicle(c, v, dusk, quality),
      });
    }

    // Aircraft (airborne planes drawn on top!)
    for (const ac of engine.aircraftSystem.aircraft) {
      if (ac.state === 'departed') continue;
      const airBias = ac.altitude > 0.2 ? 120 + ac.altitude * 10 : 0.4;
      items.push({
        depth: ac.position.x + ac.position.y + airBias,
        draw: (c) => this.drawAircraft(c, ac, engine.selectedAircraftId === ac.id, dusk, quality),
      });
    }

    // Clearable perimeter obstacles (crates, rocks, shrubs rewarding free Gems!)
    for (const obs of engine.obstacles) {
      if (obs.cleared) continue;
      items.push({
        depth: obs.x + obs.y + 0.05,
        draw: (c) => this.drawObstacle(c, obs),
      });
    }

    // Clash-of-Clans Free-Placed Player Buildings (depth-sorted!)
    for (const pb of engine.placedBuildings) {
      const isMoving =
        engine.constructionTool.mode === 'place_building' &&
        engine.constructionTool.moveId === pb.id;
      if (isMoving) continue;
      items.push({
        depth: pb.x + pb.y + Math.max(pb.w, pb.h) * 0.52,
        draw: (c) => this.drawPlacedBuilding(c, pb, dusk, engine.selectedPlacedId === pb.id, 1),
      });
    }

    items.sort((a, b) => a.depth - b.depth);
    for (const item of items) item.draw(ctx);

    // 5b. Clash-style building selection glow, animated cranes, scaffolding, workers & collector bubbles
    this.drawClashOverlays(ctx, engine);

    // 5b-2. Animated city transit links (express bus / taxi / metro rail) north of terminal
    this.drawTransitLinks(ctx, engine, dusk);

    // 5c. Phase 7 live runway, taxiway & Clash-style building placement ghost preview
    this.drawConstructionPreview(ctx, engine);

    // 5d. Golden completion shockwave rings
    this.drawBuildShockwaves(ctx, engine);

    // 5e. Sky Drop parachute supply crates
    this.drawSkyDrops(ctx, engine);

    // 6. Smoke particles & floating credit texts
    this.drawParticles(ctx, engine);
    this.drawFloatingTexts(ctx, engine);

    ctx.restore();

    // Subtle atmospheric dusk tint over entire frame
    if (dusk > 0.05) {
      ctx.fillStyle = `rgba(10, 18, 56, ${dusk * 0.22})`;
      ctx.fillRect(0, 0, width, height);
    }

    // Subtle weather overlay (clouds / gentle rain / crisis fog)
    this.drawWeatherOverlay(ctx, width, height, engine.weather, quality);
    if (engine.activeCrisis?.kind === 'fog_storm' && this.cachedFogGrad) {
      ctx.fillStyle = this.cachedFogGrad;
      ctx.fillRect(0, 0, width, height);
    }

    // Soft vignette framing matching AIRPORT EMPIRE navy palette
    if (this.cachedVigGrad) {
      ctx.fillStyle = this.cachedVigGrad;
      ctx.fillRect(0, 0, width, height);
    }
  }

  private drawTerrain(
    ctx: CanvasRenderingContext2D,
    viewWidth: number,
    viewHeight: number,
    engine: GameEngine,
    dusk: number,
    quality: GraphicsQuality
  ): void {
    const grassDeep = dusk > 0.4 ? '#1E3A2D' : '#326638';
    const grassAlt = dusk > 0.4 ? '#234433' : '#3E7843';
    const grassMain = dusk > 0.4 ? '#2A4F3C' : '#4B8E4F';
    const grassBright = dusk > 0.4 ? '#315A44' : '#5AA15A';
    const earthEdge = dusk > 0.4 ? '#1D2B2F' : '#334E42';
    const lowLod = this.camera.zoom < 0.42;

    // Massive scalable world base slab (192x160 tiles) rendered via visible chunks only!
    const halfW = viewWidth / (2 * this.camera.zoom);
    const halfH = viewHeight / (2 * this.camera.zoom);
    const corners = [
      screenToWorld(this.camera.x - halfW, this.camera.y - halfH),
      screenToWorld(this.camera.x + halfW, this.camera.y - halfH),
      screenToWorld(this.camera.x + halfW, this.camera.y + halfH),
      screenToWorld(this.camera.x - halfW, this.camera.y + halfH),
    ];
    const visMinX = Math.max(MASSIVE_WORLD_BOUNDS.minX, Math.floor(Math.min(...corners.map((c) => c.x)) / CHUNK_SIZE) * CHUNK_SIZE - CHUNK_SIZE);
    const visMaxX = Math.min(MASSIVE_WORLD_BOUNDS.maxX, Math.ceil(Math.max(...corners.map((c) => c.x)) / CHUNK_SIZE) * CHUNK_SIZE + CHUNK_SIZE);
    const visMinY = Math.max(MASSIVE_WORLD_BOUNDS.minY, Math.floor(Math.min(...corners.map((c) => c.y)) / CHUNK_SIZE) * CHUNK_SIZE - CHUNK_SIZE);
    const visMaxY = Math.min(MASSIVE_WORLD_BOUNDS.maxY, Math.ceil(Math.max(...corners.map((c) => c.y)) / CHUNK_SIZE) * CHUNK_SIZE + CHUNK_SIZE);

    const chunkShadeA = dusk > 0.4 ? '#1A3327' : '#2C5C33';
    const chunkShadeB = dusk > 0.4 ? '#1E392C' : '#316538';
    for (let cy = visMinY; cy < visMaxY; cy += CHUNK_SIZE) {
      for (let cx = visMinX; cx < visMaxX; cx += CHUNK_SIZE) {
        const w = Math.min(CHUNK_SIZE, MASSIVE_WORLD_BOUNDS.maxX - cx);
        const h = Math.min(CHUNK_SIZE, MASSIVE_WORLD_BOUNDS.maxY - cy);
        if (w <= 0 || h <= 0) continue;
        const checker = ((Math.floor(cx / CHUNK_SIZE) + Math.floor(cy / CHUNK_SIZE)) & 1) === 0;
        drawIsoRect(ctx, cx, cy, w, h, 0, checker ? chunkShadeA : chunkShadeB);
      }
    }

    // Distant regional grid lines during construction or wide zoom
    if (engine.constructionTool.mode !== 'none' || lowLod) {
      ctx.save();
      ctx.strokeStyle =
        engine.constructionTool.mode !== 'none'
          ? 'rgba(247, 185, 40, 0.14)'
          : 'rgba(255, 255, 255, 0.05)';
      ctx.lineWidth = engine.constructionTool.mode !== 'none' ? 1 : 0.7;
      const step = engine.constructionTool.mode !== 'none' ? 4 : 8;
      for (let gx = Math.floor(visMinX / step) * step; gx <= visMaxX; gx += step) {
        const a = worldToScreen(gx, visMinY, 0);
        const b = worldToScreen(gx, visMaxY, 0);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      for (let gy = Math.floor(visMinY / step) * step; gy <= visMaxY; gy += step) {
        const a = worldToScreen(visMinX, gy, 0);
        const b = worldToScreen(visMaxX, gy, 0);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Core manicured airport campus meadow
    drawIsoRect(ctx, -28, -24, 92, 68, 0, grassDeep);
    drawIsoRect(ctx, -16, -12, 64, 40, 0, grassAlt);
    drawIsoRect(ctx, -9, -7, 48, 28, 0, grassMain);

    // Procedural organic grass grain overlay (only at high quality & close zoom to prevent mobile pattern lag)
    if (quality === 'high' && this.camera.zoom >= 0.6 && this.grassPattern) {
      drawIsoRect(ctx, -24, -18, 82, 54, 0, this.grassPattern as unknown as string);
    }

    // Distant rolling meadow patchwork for organic depth
    if (quality !== 'performance' && !lowLod) {
      drawIsoRect(ctx, -20, -14, 18, 12, 0, 'rgba(255,255,255,0.04)');
      drawIsoRect(ctx, 22, -16, 22, 11, 0, 'rgba(15,45,30,0.14)');
      drawIsoRect(ctx, -18, 15, 22, 12, 0, 'rgba(20,55,35,0.14)');
      drawIsoRect(ctx, 28, 16, 18, 12, 0, 'rgba(255,255,255,0.035)');

      // Manicured mowing stripes inside airport campus
      for (let i = -2; i <= 28; i += 2.8) {
        drawIsoRect(ctx, i, -4.6, 1.4, 20.0, 0, 'rgba(255,255,255,0.055)');
      }
      // Lush turf highlights between runway and taxiway
      drawIsoRect(ctx, 0.2, 10.95, 27.8, 1.35, 0, grassBright);

      // Subtle grass tuft clusters & flower accents across airfield lawn
      for (let i = 0; i < 24; i++) {
        const tx = -2 + ((i * 7.3) % 31);
        const ty = i % 2 === 0 ? 11.4 + (i % 3) * 0.2 : 15.1 + (i % 2) * 0.3;
        const tp = worldToScreen(tx, ty, 0);
        ctx.fillStyle = dusk > 0.4 ? 'rgba(65,120,78,0.5)' : 'rgba(130,210,115,0.5)';
        ctx.beginPath();
        ctx.ellipse(tp.x, tp.y, 4.5, 2.2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Surrounding Future Expansion Land Parcels (all 8 massive districts!)
    this.drawExpansionLandParcels(ctx, engine, dusk);

    // Upgraded scenic pond on east border with shoreline rocks & animated ripples
    const pondCenter = worldToScreen(32.2, 12.8, 0);
    ctx.save();
    ctx.translate(pondCenter.x, pondCenter.y);
    ctx.scale(1, 0.5);
    ctx.beginPath();
    ctx.arc(0, 0, 86, 0, Math.PI * 2);
    ctx.fillStyle = dusk > 0.4 ? '#234B3A' : '#3C764B';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, 74, 0, Math.PI * 2);
    ctx.fillStyle = dusk > 0.4 ? '#2C3D42' : '#B7A77F';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, 68, 0, Math.PI * 2);
    ctx.fillStyle = dusk > 0.4 ? '#124663' : '#1683A8';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-10, -8, 46, 0, Math.PI * 2);
    ctx.fillStyle = dusk > 0.4 ? '#1B5E7F' : '#25A5C9';
    ctx.fill();
    // Animated water ripples
    const rPulse = (this.time * 18) % 44;
    ctx.strokeStyle = `rgba(210, 248, 255, ${(1 - rPulse / 44) * 0.35})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-16, -6, 8 + rPulse, 0, Math.PI * 2);
    ctx.stroke();
    const rPulse2 = ((this.time * 18) + 22) % 44;
    ctx.strokeStyle = `rgba(210, 248, 255, ${(1 - rPulse2 / 44) * 0.25})`;
    ctx.beginPath();
    ctx.arc(18, 12, 6 + rPulse2 * 0.75, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Shoreline pebbles around pond
    if (quality !== 'performance') {
      const rocks = [
        [30.3, 12.1],
        [31.0, 14.3],
        [33.8, 14.1],
        [34.2, 11.9],
      ];
      for (const [rx, ry] of rocks) {
        const rp = worldToScreen(rx, ry, 0);
        ctx.fillStyle = '#94A3B8';
        ctx.beginPath();
        ctx.ellipse(rp.x, rp.y, 4.5, 2.5, 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Two-lane city boulevard highway adjacent to the airport (y = -1.96 .. -0.82)
    drawIsoRect(ctx, -20, -2.1, 70, 0.14, 0, '#94A3B8'); // North curb sidewalk
    drawIsoRect(ctx, -20, -0.84, 70, 0.16, 0, '#A6B4C8'); // South curb sidewalk
    drawIsoRect(ctx, -20, -1.96, 70, 1.12, 0, dusk > 0.4 ? '#28303F' : '#353E4F', '#1F2633', 1);

    // Subtle tire wear tracks on highway lanes
    drawIsoRect(ctx, -20, -1.78, 70, 0.26, 0, 'rgba(15, 20, 30, 0.18)');
    drawIsoRect(ctx, -20, -1.28, 70, 0.26, 0, 'rgba(15, 20, 30, 0.18)');

    // Solid white edge shoulder lines
    ctx.strokeStyle = 'rgba(244, 247, 252, 0.55)';
    ctx.lineWidth = 1.1;
    for (const ey of [-1.9, -0.9]) {
      const a = worldToScreen(-19, ey, 0);
      const b = worldToScreen(49, ey, 0);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }

    // Golden dashed double-center median line
    ctx.strokeStyle = 'rgba(247, 185, 40, 0.85)';
    ctx.lineWidth = 1.7;
    ctx.setLineDash([12, 12]);
    const roadA = worldToScreen(-19, -1.4, 0);
    const roadB = worldToScreen(49, -1.4, 0);
    ctx.beginPath();
    ctx.moveTo(roadA.x, roadA.y);
    ctx.lineTo(roadB.x, roadB.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Highway turnoff driveways leading into Terminal drop-off plaza & Parking/Cargo
    drawIsoRect(ctx, 11.4, -0.84, 2.2, 2.75, 0, dusk > 0.4 ? '#2D3546' : '#3E485B');
    drawIsoRect(ctx, 15.6, -0.84, 3.0, 2.75, 0, dusk > 0.4 ? '#2D3546' : '#3E485B');
    // Terminal entrance plaza crosswalk, visitor parking lot & waving flagpoles
    drawIsoRect(ctx, 6.4, 1.0, 12.6, 0.86, 0, dusk > 0.4 ? '#69758A' : '#B8C4D6', '#64748B', 0.8);
    drawIsoRect(ctx, 6.8, 0.25, 3.6, 0.55, 0, '#2F855A', '#F4F7FC', 0.7);
    drawIsoRect(ctx, 18.8, 0.25, 2.8, 0.55, 0, '#2F855A', '#F4F7FC', 0.7);
    // Visitor short-term parking bays north of highway (removed automatically once RWY2 is unlocked!)
    if (!engine.runwaySystem.getById('RWY2')?.unlocked) {
      drawIsoRect(ctx, 6.2, -4.25, 7.2, 1.85, 0, dusk > 0.4 ? '#283042' : '#3E4759', '#64748B', 0.9);
      const parkColors = ['#E2E8F0', '#223B9E', '#F57B20', '#F7B928', '#20D4E6', '#DC2626', '#CBD5E1'];
      for (let i = 0; i < 6; i++) {
        const px = 6.75 + i * 1.1;
        const line0 = worldToScreen(px - 0.12, -4.15);
        const line1 = worldToScreen(px - 0.12, -2.55);
        ctx.strokeStyle = 'rgba(244,247,252,0.5)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(line0.x, line0.y);
        ctx.lineTo(line1.x, line1.y);
        ctx.stroke();
        if (i !== 2) {
          drawIsoBox(ctx, px, -3.9, 0.55, 0.92, 0.04, 0.28, parkColors[i % parkColors.length], '#1E293B', '#0F172A', '#0B1437');
        }
      }
    }
    // Animated waving flagpoles at terminal plaza
    const flagColors = ['#10B981', '#20D4E6', '#F7B928'];
    for (let i = 0; i < 3; i++) {
      const fx = 10.9 + i * 0.65;
      const fb = worldToScreen(fx, 1.15, 0);
      const ft = worldToScreen(fx, 1.15, 1.55);
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(fb.x, fb.y);
      ctx.lineTo(ft.x, ft.y);
      ctx.stroke();
      const wave = Math.sin(this.time * 4.5 + i * 1.1) * 2.5;
      ctx.fillStyle = flagColors[i];
      ctx.beginPath();
      ctx.moveTo(ft.x, ft.y);
      ctx.lineTo(ft.x + 11, ft.y + 1.5 + wave);
      ctx.lineTo(ft.x + 10, ft.y + 6.5 + wave);
      ctx.lineTo(ft.x, ft.y + 5.5);
      ctx.closePath();
      ctx.fill();
    }
    for (let sx = 15.9; sx <= 18.3; sx += 0.48) {
      drawIsoRect(ctx, sx, 1.08, 0.24, 0.65, 0, '#F4F7FC');
    }

    // Highway streetlamps along the north shoulder
    if (quality !== 'performance') {
      for (let lx = -12; lx <= 42; lx += 6.5) {
        const lb = worldToScreen(lx, -2.02, 0);
        const lt = worldToScreen(lx, -2.02, 0.92);
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(lb.x, lb.y);
        ctx.lineTo(lt.x, lt.y);
        ctx.stroke();
        ctx.fillStyle = dusk > 0.22 ? '#FFE082' : '#E2E8F0';
        ctx.beginPath();
        ctx.arc(lt.x + 1, lt.y, 1.9, 0, Math.PI * 2);
        ctx.fill();
        if (quality === 'high' && dusk > 0.24) {
          ctx.fillStyle = `rgba(255, 224, 130, ${0.22 * dusk})`;
          ctx.beginPath();
          ctx.ellipse(lb.x + 2, lb.y + 4, 18, 9, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Crisp airport perimeter security fence with posts
    const fPts = [
      worldToScreen(-0.8, -4.8),
      worldToScreen(29.2, -4.8),
      worldToScreen(29.2, 15.6),
      worldToScreen(-0.8, 15.6),
    ];
    ctx.strokeStyle = earthEdge;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(fPts[0].x, fPts[0].y);
    fPts.forEach((p) => ctx.lineTo(p.x, p.y));
    ctx.closePath();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(203, 213, 225, 0.55)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 6]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Fence corner concrete piers
    for (const fp of fPts) {
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(fp.x - 2.5, fp.y - 6, 5, 7);
      ctx.fillStyle = '#F57B20';
      ctx.fillRect(fp.x - 2.5, fp.y - 7, 5, 2);
    }

    // Low concrete airport apron foundation pad
    drawIsoRect(ctx, 1.0, 1.5, 28.4, 10.2, 0, dusk > 0.4 ? '#394252' : '#4E586B');
  }

  private drawExpansionLandParcels(
    ctx: CanvasRenderingContext2D,
    engine: GameEngine,
    dusk: number
  ): void {
    const drawSurveyParcel = (
      x: number,
      y: number,
      w: number,
      h: number,
      title: string,
      subtitle: string,
      accent: string,
      owned: boolean
    ) => {
      if (owned) {
        // Owned & developed concrete expansion apron pad
        drawIsoRect(
          ctx,
          x,
          y,
          w,
          h,
          0,
          dusk > 0.4 ? 'rgba(56, 74, 102, 0.88)' : 'rgba(130, 146, 170, 0.78)',
          '#20D4E6',
          1.8
        );
        // Subtle expansion apron bay lines
        ctx.save();
        ctx.strokeStyle = 'rgba(247, 185, 40, 0.45)';
        ctx.lineWidth = 1.1;
        ctx.setLineDash([8, 6]);
        const p0 = worldToScreen(x + 0.35, y + 0.35, 0);
        const p1 = worldToScreen(x + w - 0.35, y + 0.35, 0);
        const p2 = worldToScreen(x + w - 0.35, y + h - 0.35, 0);
        const p3 = worldToScreen(x + 0.35, y + h - 0.35, 0);
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.lineTo(p3.x, p3.y);
        ctx.closePath();
        ctx.stroke();
        ctx.setLineDash([]);

        // Real physical buildings on owned expansion parcels!
        if (x < 0) {
          // land_west: Private aviation hangar + helipad with golden H + service apron
          drawIsoBox(ctx, x + 0.8, y + 0.85, 3.6, 2.3, 0, 1.35, '#E2E8F0', '#223B9E', '#13245B', '#0B1437');
          drawIsoBox(ctx, x + 0.95, y + 1.0, 3.3, 2.0, 1.35, 1.56, '#F4F7FC', '#CBD5E1', '#94A3B8');
          drawIsoBox(ctx, x + 1.35, y + 3.05, 2.5, 0.14, 0.05, 1.05, '#0B1437', '#F7B928', '#D49A14');
          const hp = worldToScreen(x + w / 2, y + 5.7, 0.03);
          ctx.save();
          ctx.translate(hp.x, hp.y);
          ctx.scale(1, 0.5);
          ctx.fillStyle = 'rgba(15, 27, 76, 0.78)';
          ctx.strokeStyle = '#F7B928';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, 42, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FFD866';
          ctx.font = '800 38px "Barlow Condensed", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('H', 0, 2);
          ctx.restore();
        } else if (x > 25) {
          // land_east: International Terminal 2 mini-concourse with turquoise skylight
          drawIsoBox(ctx, x + 0.85, y + 1.2, 4.2, 4.8, 0, 1.45, '#E8EEF5', '#1B348E', '#0F1B4C', '#0B1437');
          drawIsoBox(ctx, x + 1.15, y + 1.55, 3.6, 4.1, 1.45, 1.72, '#20D4E6', '#0FA0B8', '#0D6A7B', '#0B1437');
          drawIsoBox(ctx, x + 0.85, y + 1.2, 4.2, 0.25, 1.45, 1.62, '#F7B928', '#C97A0C', '#9C6C0C');
          drawIsoBox(ctx, x + 1.35, y + 6.0, 3.2, 0.8, 0, 0.14, '#CBD5E1', '#64748B', '#475569');
        } else {
          // land_south: Solar Power Array rows + landscaped avenue
          for (let i = 0; i < 6; i++) {
            const sx = x + 1.2 + i * 3.7;
            drawIsoRect(ctx, sx, y + 0.65, 2.75, 1.3, 0.12, dusk > 0.35 ? '#102A5C' : '#1E40AF', '#60A5FA', 1.1);
            ctx.strokeStyle = 'rgba(244, 247, 252, 0.28)';
            ctx.lineWidth = 0.8;
            const m0 = worldToScreen(sx + 1.38, y + 0.65, 0.12);
            const m1 = worldToScreen(sx + 1.38, y + 1.95, 0.12);
            ctx.beginPath();
            ctx.moveTo(m0.x, m0.y);
            ctx.lineTo(m1.x, m1.y);
            ctx.stroke();
          }
        }

        // Glowing corner beacon lights
        for (const c of [
          { wx: x + 0.15, wy: y + 0.15 },
          { wx: x + w - 0.15, wy: y + 0.15 },
          { wx: x + w - 0.15, wy: y + h - 0.15 },
          { wx: x + 0.15, wy: y + h - 0.15 },
        ]) {
          const sp = worldToScreen(c.wx, c.wy, 0);
          ctx.fillStyle = '#0B1437';
          ctx.fillRect(sp.x - 1.5, sp.y - 8, 3, 8);
          ctx.fillStyle = '#34D399';
          ctx.beginPath();
          ctx.arc(sp.x, sp.y - 9, 2.8, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
        return;
      }

      // Cleared leveled earth/gravel lot (available for purchase)
      drawIsoRect(
        ctx,
        x,
        y,
        w,
        h,
        0,
        dusk > 0.4 ? 'rgba(130, 122, 92, 0.24)' : 'rgba(196, 184, 140, 0.34)',
        accent,
        1.25
      );
      // Inner dashed expansion grid boundary
      ctx.save();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([7, 6]);
      const p0 = worldToScreen(x + 0.25, y + 0.25, 0);
      const p1 = worldToScreen(x + w - 0.25, y + 0.25, 0);
      const p2 = worldToScreen(x + w - 0.25, y + h - 0.25, 0);
      const p3 = worldToScreen(x + 0.25, y + h - 0.25, 0);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.lineTo(p3.x, p3.y);
      ctx.closePath();
      ctx.stroke();
      ctx.setLineDash([]);

      // Subtle diagonal surveyor guide lines
      ctx.strokeStyle = 'rgba(247, 185, 40, 0.14)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p3.x, p3.y);
      ctx.stroke();

      // Corner surveyor stakes with orange flags
      for (const c of [
        { wx: x, wy: y },
        { wx: x + w, wy: y },
        { wx: x + w, wy: y + h },
        { wx: x, wy: y + h },
      ]) {
        const sp = worldToScreen(c.wx, c.wy, 0);
        ctx.fillStyle = '#0F1B4C';
        ctx.fillRect(sp.x - 1, sp.y - 8, 2, 8);
        ctx.fillStyle = '#F7B928';
        ctx.beginPath();
        ctx.moveTo(sp.x + 1, sp.y - 8);
        ctx.lineTo(sp.x + 6, sp.y - 6);
        ctx.lineTo(sp.x + 1, sp.y - 4);
        ctx.closePath();
        ctx.fill();
      }

      // Clean Persian parcel signage badge
      const center = worldToScreen(x + w / 2, y + h / 2, 0.08);
      ctx.fillStyle = 'rgba(11, 20, 55, 0.72)';
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(center.x - 54, center.y - 16, 108, 30, 6);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFE082';
      ctx.font = '700 10.5px "Vazirmatn", sans-serif';
      ctx.fillText(title, center.x, center.y - 2);
      ctx.fillStyle = 'rgba(244, 247, 252, 0.8)';
      ctx.font = '500 8.5px "Vazirmatn", sans-serif';
      ctx.fillText(subtitle, center.x, center.y + 10);
      ctx.restore();
    };

    // Gravel access track linking airport to west & east expansion lots
    drawIsoRect(ctx, -1.6, 5.2, 2.8, 0.85, 0, 'rgba(166, 158, 128, 0.42)');
    drawIsoRect(ctx, 29.0, 5.2, 1.5, 0.85, 0, 'rgba(166, 158, 128, 0.42)');

    // 1. West Expansion Zone
    drawSurveyParcel(
      -7.0,
      1.5,
      5.4,
      8.6,
      'زمین توسعه غربی',
      'آشیانه و رمپ جدید',
      'rgba(32, 212, 230, 0.52)',
      engine.hasLand('land_west')
    );

    // 2. East Expansion Zone (International Hub)
    drawSurveyParcel(
      30.3,
      1.5,
      5.9,
      8.7,
      'زمین توسعه شرقی',
      'ترمینال بین‌الملل ۲',
      'rgba(247, 185, 40, 0.58)',
      engine.hasLand('land_east')
    );

    // 3. South Future Reserve Strip
    drawSurveyParcel(
      1.8,
      16.25,
      24.4,
      2.65,
      'اراضی ذخیره توسعه جنوب',
      'پتانسیل باند و پارکینگ آینده',
      'rgba(245, 123, 32, 0.48)',
      engine.hasLand('land_south')
    );

    // 4. Outer Massive Expansion Districts (North, Far West, Far East, North Hub, South Hub)
    const outerIds = new Set([
      'land_north',
      'land_far_west',
      'land_far_east',
      'land_north_hub',
      'land_south_hub',
    ]);
    for (const d of WORLD_DISTRICTS) {
      if (!outerIds.has(d.id)) continue;
      const owned = engine.hasLand(d.id);
      const r = d.rect;
      drawIsoRect(
        ctx,
        r.x,
        r.y,
        r.w,
        r.h,
        0,
        owned
          ? dusk > 0.4
            ? 'rgba(50, 68, 92, 0.56)'
            : 'rgba(116, 134, 158, 0.42)'
          : d.groundTint,
        owned ? '#34D399' : d.accent,
        owned ? 1.8 : 1.15
      );
      if (!owned && this.camera.zoom >= 0.34) {
        const c = worldToScreen(r.x + r.w / 2, r.y + r.h / 2, 0.08);
        ctx.save();
        ctx.fillStyle = 'rgba(11, 20, 55, 0.72)';
        ctx.strokeStyle = d.accent;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(c.x - 66, c.y - 16, 132, 32, 7);
        ctx.fill();
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.fillStyle = '#FFE082';
        ctx.font = '700 10.5px "Vazirmatn", sans-serif';
        ctx.fillText(d.nameFa, c.x, c.y - 1);
        ctx.fillStyle = 'rgba(244,247,252,0.8)';
        ctx.font = '500 8.5px "Vazirmatn", sans-serif';
        ctx.fillText(d.subtitleFa, c.x, c.y + 11);
        ctx.restore();
      }
    }

    // 5. Reserved RWY2 strip preview when second runway is still locked
    const rwy2 = engine.runwaySystem.runways.find((r) => r.id === 'RWY2');
    if (rwy2 && !rwy2.unlocked) {
      drawSurveyParcel(
        rwy2.xStart,
        rwy2.y - 1.05,
        rwy2.xEnd - rwy2.xStart,
        2.1,
        'محل احداث باند دوم 09R',
        'قابل بازگشایی در بخش ساخت و ارتقا',
        'rgba(32, 212, 230, 0.45)',
        false
      );
    }
  }

  private drawHighwayVehicle(
    ctx: CanvasRenderingContext2D,
    wx: number,
    wy: number,
    dir: 1 | -1,
    car: HighwayCarSpec,
    dusk: number,
    quality: GraphicsQuality
  ): void {
    const dims: Record<HighwayCarSpec['kind'], { l: number; w: number; h: number }> = {
      sedan: { l: 0.58, w: 0.3, h: 0.24 },
      taxi: { l: 0.58, w: 0.3, h: 0.24 },
      suv: { l: 0.64, w: 0.33, h: 0.3 },
      van: { l: 0.78, w: 0.35, h: 0.38 },
      truck: { l: 1.06, w: 0.38, h: 0.48 },
    };
    const d = dims[car.kind];
    const x0 = wx - d.l / 2;
    const y0 = wy - d.w / 2;

    // Ground shadow
    if (quality !== 'performance') {
      drawIsoRect(ctx, x0 + 0.04, y0 + 0.06, d.l, d.w, 0, 'rgba(0,0,0,0.3)');
    }

    // Headlight beam cones at dusk
    if (dusk > 0.2 && quality !== 'performance') {
      const fx = dir === 1 ? wx + d.l * 0.5 : wx - d.l * 0.5;
      const tipX = dir === 1 ? wx + d.l * 1.95 : wx - d.l * 1.95;
      const p0 = worldToScreen(fx, wy, 0.08);
      const p1 = worldToScreen(tipX, wy - 0.28, 0.02);
      const p2 = worldToScreen(tipX, wy + 0.28, 0.02);
      const g = ctx.createLinearGradient(p0.x, p0.y, (p1.x + p2.x) / 2, (p1.y + p2.y) / 2);
      g.addColorStop(0, `rgba(255, 240, 180, ${0.42 * dusk})`);
      g.addColorStop(1, 'rgba(255, 240, 180, 0)');
      drawIsoPoly(ctx, [p0, p1, p2], g as unknown as string);
    }

    if (car.kind === 'truck') {
      const cabLen = 0.34;
      const cargoLen = d.l - cabLen - 0.04;
      if (dir === 1) {
        drawIsoBox(ctx, x0, y0, cargoLen, d.w, 0.06, d.h, '#F1F5F9', '#CBD5E1', '#94A3B8', '#1E293B');
        drawIsoBox(ctx, x0 + cargoLen + 0.04, y0 + 0.02, cabLen, d.w - 0.04, 0.06, d.h * 0.72, car.roof, car.body, car.right, '#0F172A');
      } else {
        drawIsoBox(ctx, x0, y0 + 0.02, cabLen, d.w - 0.04, 0.06, d.h * 0.72, car.roof, car.body, car.right, '#0F172A');
        drawIsoBox(ctx, x0 + cabLen + 0.04, y0, cargoLen, d.w, 0.06, d.h, '#F1F5F9', '#CBD5E1', '#94A3B8', '#1E293B');
      }
    } else {
      // Lower body
      drawIsoBox(ctx, x0, y0, d.l, d.w, 0.05, d.h * 0.62, car.body, car.left, car.right, '#0B1437');
      // Upper cabin / greenhouse
      const cabInset = car.kind === 'van' ? 0.08 : 0.14;
      drawIsoBox(
        ctx,
        x0 + cabInset,
        y0 + 0.03,
        d.l - cabInset * 2,
        d.w - 0.06,
        d.h * 0.62,
        d.h,
        car.roof,
        '#1E293B',
        '#0F172A',
        '#0B1437'
      );
      if (car.kind === 'taxi') {
        const tp = worldToScreen(wx, wy, d.h + 0.05);
        ctx.fillStyle = '#0B1437';
        ctx.fillRect(tp.x - 3, tp.y - 2, 6, 3);
        ctx.fillStyle = '#FFE082';
        ctx.fillRect(tp.x - 2, tp.y - 1.5, 4, 2);
      }
    }

    // Crisp headlights & red taillights
    const frontPt = worldToScreen(dir === 1 ? wx + d.l * 0.5 : wx - d.l * 0.5, wy, 0.12);
    const backPt = worldToScreen(dir === 1 ? wx - d.l * 0.5 : wx + d.l * 0.5, wy, 0.12);
    ctx.fillStyle = dusk > 0.2 ? '#FFF7C2' : '#E2E8F0';
    ctx.beginPath();
    ctx.arc(frontPt.x, frontPt.y, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FF3B3B';
    ctx.beginPath();
    ctx.arc(backPt.x, backPt.y, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawAirportSurfaces(
    ctx: CanvasRenderingContext2D,
    engine: GameEngine,
    dusk: number,
    quality: GraphicsQuality
  ): void {
    const concrete = dusk > 0.4 ? '#687488' : '#949FB2';
    const concreteAlt = dusk > 0.4 ? '#5D687B' : '#8590A4';
    const concreteDark = dusk > 0.4 ? '#525C6E' : '#737E92';
    const asphalt = dusk > 0.4 ? '#222835' : '#2E3645';
    const shoulder = dusk > 0.4 ? '#364050' : '#4C5668';
    const isRain = engine.weather === 'rain' || engine.weather === 'snow';
    const isSnow = engine.weather === 'snow';

    // Apron concrete slab with dual-tone paving & micro-grain texture
    drawIsoRect(ctx, 1.4, 3.8, 27.6, 4.4, 0, isSnow ? '#C2CEDE' : concrete, '#5A6478', 1.2);
    drawIsoRect(ctx, 1.4, 6.2, 27.6, 2.0, 0, concreteAlt);
    if (quality === 'high' && this.camera.zoom >= 0.6 && this.concretePattern) {
      drawIsoRect(ctx, 1.4, 3.8, 27.6, 4.4, 0, this.concretePattern as unknown as string);
    }

    // Subtle concrete grid expansion joints & weathered apron oil stains
    if (quality !== 'performance') {
      ctx.strokeStyle = 'rgba(22, 30, 46, 0.16)';
      ctx.lineWidth = 0.85;
      for (let gx = 2; gx <= 28; gx += 2) {
        const a = worldToScreen(gx, 3.8);
        const b = worldToScreen(gx, 8.2);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      for (const gy of [4.8, 5.8, 6.8]) {
        const a = worldToScreen(1.4, gy);
        const b = worldToScreen(29.0, gy);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      if (isRain) {
        drawIsoRect(ctx, 1.4, 3.8, 27.6, 4.4, 0, 'rgba(130, 195, 240, 0.08)');
      }
    }

    // Service road along terminal apron
    drawIsoRect(ctx, 1.4, SERVICE_ROAD_Y - 0.36, 27.4, 0.74, 0, asphalt);
    ctx.strokeStyle = 'rgba(244, 247, 252, 0.52)';
    ctx.lineWidth = 1.25;
    ctx.setLineDash([8, 8]);
    const sr1 = worldToScreen(1.8, SERVICE_ROAD_Y);
    const sr2 = worldToScreen(28.4, SERVICE_ROAD_Y);
    ctx.beginPath();
    ctx.moveTo(sr1.x, sr1.y);
    ctx.lineTo(sr2.x, sr2.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Main parallel taxiway A (y = 10.2)
    drawIsoRect(ctx, -0.1, 9.42, 28.6, 1.56, 0, shoulder);
    drawIsoRect(ctx, 0.1, 9.64, 28.2, 1.12, 0, asphalt);

    // Apron connector taxilanes between y=7.45 and y=10.2
    const connectors = [6.5, 11.5, 16.5, 21.5, 25.4];
    for (const cx of connectors) {
      drawIsoRect(ctx, cx - 0.76, 7.55, 1.52, 2.3, 0, shoulder);
      drawIsoRect(ctx, cx - 0.6, 7.55, 1.2, 2.3, 0, asphalt);
    }

    // RWY1 exit connectors (y = 10.2 .. 13.6) with wider fillets
    const rwyConnectors = [2.8, 14.0, 21.8];
    for (const rx of rwyConnectors) {
      drawIsoRect(ctx, rx - 0.88, 10.35, 1.76, 2.8, 0, shoulder);
      drawIsoRect(ctx, rx - 0.68, 10.35, 1.36, 2.8, 0, asphalt);
    }

    // Custom player-built taxiway segments (connected to real pathfinding graph!)
    for (const seg of engine.taxiwaySystem.customSegments) {
      const a = worldToScreen(seg.from.x, seg.from.y);
      const b = worldToScreen(seg.to.x, seg.to.y);
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = shoulder;
      ctx.lineWidth = Math.max(8, 22 * Math.min(1.4, this.camera.zoom));
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      ctx.strokeStyle = asphalt;
      ctx.lineWidth = Math.max(6, 16 * Math.min(1.4, this.camera.zoom));
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      ctx.strokeStyle = seg.kind === 'hold' ? '#F57B20' : '#F7B928';
      ctx.lineWidth = 1.6;
      ctx.setLineDash(seg.kind === 'high_speed' ? [10, 6] : [6, 8]);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Draw unlocked runways (both EW and NS orientations!)
    for (const rwy of engine.runwaySystem.runways) {
      if (!rwy.unlocked) continue;
      if (rwy.id === 'RWY2') {
        drawIsoRect(ctx, -0.35, -3.55, 1.5, 14.3, 0, shoulder);
        drawIsoRect(ctx, -0.2, -3.55, 1.2, 14.3, 0, asphalt);
        drawIsoRect(ctx, 27.25, -3.55, 1.5, 14.3, 0, shoulder);
        drawIsoRect(ctx, 27.4, -3.55, 1.2, 14.3, 0, asphalt);
        // Controlled highway overpass bridge decks (highway cars pass underneath!)
        for (const ox of [-0.52, 27.08]) {
          drawIsoRect(ctx, ox, -2.18, 0.18, 1.56, 0.06, '#F7B928', '#78350F', 0.8);
          drawIsoRect(ctx, ox + 1.66, -2.18, 0.18, 1.56, 0.06, '#F7B928', '#78350F', 0.8);
          drawIsoRect(ctx, ox - 0.16, -2.12, 0.16, 1.44, 0, 'rgba(5,10,24,0.68)');
          drawIsoRect(ctx, ox + 1.84, -2.12, 0.16, 1.44, 0, 'rgba(5,10,24,0.68)');
        }
      }
      this.drawRunwaySurface(ctx, rwy, concreteDark, asphalt, shoulder, isRain);
      if (engine.activeCrisis?.closesRunway || rwy.closedForMaintenance) {
        // Flashing red/amber X runway closure markers for FOD/birdstrike or maintenance!
        const blink = Math.sin(this.time * 7) > -0.2;
        ctx.save();
        ctx.strokeStyle = blink ? '#EF4444' : '#F7B928';
        ctx.lineWidth = 4.5;
        ctx.lineCap = 'round';
        if (rwy.orientation === 'NS') {
          const xc = rwy.xCenter ?? rwy.xStart;
          const ys = rwy.yStart ?? rwy.y;
          const ye = rwy.yEnd ?? rwy.y + 18;
          for (const cy of [ys + 4.5, (ys + ye) / 2, ye - 4.5]) {
            const p0 = worldToScreen(xc - 0.8, cy - 1.1, 0.04);
            const p1 = worldToScreen(xc + 0.8, cy + 1.1, 0.04);
            const p2 = worldToScreen(xc + 0.8, cy - 1.1, 0.04);
            const p3 = worldToScreen(xc - 0.8, cy + 1.1, 0.04);
            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.moveTo(p2.x, p2.y);
            ctx.lineTo(p3.x, p3.y);
            ctx.stroke();
          }
        } else {
          for (const cx of [rwy.xStart + 4.5, (rwy.xStart + rwy.xEnd) / 2, rwy.xEnd - 4.5]) {
            const p0 = worldToScreen(cx - 1.1, rwy.y - 0.72, 0.04);
            const p1 = worldToScreen(cx + 1.1, rwy.y + 0.72, 0.04);
            const p2 = worldToScreen(cx + 1.1, rwy.y - 0.72, 0.04);
            const p3 = worldToScreen(cx - 1.1, rwy.y + 0.72, 0.04);
            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.moveTo(p2.x, p2.y);
            ctx.lineTo(p3.x, p3.y);
            ctx.stroke();
          }
        }
        ctx.restore();
      }
    }

    // Vehicle pad markings near depot & fuel station
    drawIsoRect(ctx, 1.6, 4.2, 2.5, 2.1, 0, concreteDark, 'rgba(247,185,40,0.45)', 0.9);
    drawIsoRect(ctx, 26.8, 4.1, 2.6, 2.2, 0, concreteDark, 'rgba(247,185,40,0.45)', 0.9);
  }

  private drawRunwaySurface(
    ctx: CanvasRenderingContext2D,
    rwy: Runway,
    _concrete: string,
    asphalt: string,
    shoulder: string,
    isRain: boolean
  ): void {
    const surfaceFill = rwy.surface === 'concrete' ? '#586274' : asphalt;
    const isNS = rwy.orientation === 'NS';

    if (isNS) {
      const xc = rwy.xCenter ?? rwy.xStart;
      const ys = rwy.yStart ?? rwy.y;
      const ye = rwy.yEnd ?? rwy.y + 18;
      const len = ye - ys;

      // Graded gravel shoulder & RESA blast pads
      drawIsoRect(ctx, xc - 1.42, ys - 1.35, 2.84, len + 2.7, 0, shoulder);
      drawIsoRect(ctx, xc - 1.12, ys, 2.24, len, 0, surfaceFill, '#161B26', 1.3);
      if (this.asphaltPattern && rwy.surface !== 'concrete') {
        drawIsoRect(ctx, xc - 1.12, ys, 2.24, len, 0, this.asphaltPattern as unknown as string);
      }
      if (isRain) {
        drawIsoRect(ctx, xc - 1.0, ys + 0.2, 2.0, len - 0.4, 0, 'rgba(130,200,245,0.11)');
      }
      // Edge lines
      ctx.strokeStyle = 'rgba(244, 247, 252, 0.88)';
      ctx.lineWidth = 1.7;
      for (const off of [-0.98, 0.98]) {
        const e1 = worldToScreen(xc + off, ys + 0.25);
        const e2 = worldToScreen(xc + off, ye - 0.25);
        ctx.beginPath();
        ctx.moveTo(e1.x, e1.y);
        ctx.lineTo(e2.x, e2.y);
        ctx.stroke();
      }
      // Piano keys
      for (let i = -3; i <= 3; i++) {
        if (i === 0) continue;
        drawIsoRect(ctx, xc + i * 0.25 - 0.08, ys + 0.55, 0.14, 1.55, 0, '#F4F7FC');
        drawIsoRect(ctx, xc + i * 0.25 - 0.08, ye - 2.1, 0.14, 1.55, 0, '#F4F7FC');
      }
      // Centerline dashes
      ctx.strokeStyle = '#F4F7FC';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([16, 14]);
      const c1 = worldToScreen(xc, ys + 3.0);
      const c2 = worldToScreen(xc, ye - 3.0);
      ctx.beginPath();
      ctx.moveTo(c1.x, c1.y);
      ctx.lineTo(c2.x, c2.y);
      ctx.stroke();
      ctx.setLineDash([]);
      // Runway designators
      const drawNsNum = (wx: number, wy: number, txt: string) => {
        const rp = worldToScreen(wx, wy, 0.02);
        ctx.save();
        ctx.translate(rp.x, rp.y);
        ctx.rotate(-0.463);
        ctx.scale(1, 0.65);
        ctx.fillStyle = 'rgba(244, 247, 252, 0.9)';
        ctx.font = '800 17px "Barlow Condensed", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(txt, 0, 0);
        ctx.restore();
      };
      drawNsNum(xc, ys + 2.9, rwy.designatorA ?? '18C');
      drawNsNum(xc, ye - 2.9, rwy.designatorB ?? '36C');
      return;
    }

    const ry = rwy.y;
    const len = rwy.xEnd - rwy.xStart;

    // Graded gravel shoulder & blast pads at both ends
    drawIsoRect(ctx, rwy.xStart - 1.35, ry - 1.42, len + 2.7, 2.84, 0, shoulder);
    // Main dark runway surface with procedural micro-grain
    drawIsoRect(ctx, rwy.xStart, ry - 1.12, len, 2.24, 0, surfaceFill, '#161B26', 1.3);
    if (this.asphaltPattern && rwy.surface !== 'concrete') {
      drawIsoRect(ctx, rwy.xStart, ry - 1.12, len, 2.24, 0, this.asphaltPattern as unknown as string);
    }

    // Yellow blast-pad chevron arrows at both thresholds
    ctx.strokeStyle = 'rgba(247, 185, 40, 0.72)';
    ctx.lineWidth = 1.6;
    for (const bx of [rwy.xStart - 0.9, rwy.xStart - 0.4]) {
      const a = worldToScreen(bx, ry - 0.72);
      const b = worldToScreen(bx + 0.35, ry);
      const c = worldToScreen(bx, ry + 0.72);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(c.x, c.y);
      ctx.stroke();
    }
    for (const bx of [rwy.xEnd + 0.9, rwy.xEnd + 0.4]) {
      const a = worldToScreen(bx, ry - 0.72);
      const b = worldToScreen(bx - 0.35, ry);
      const c = worldToScreen(bx, ry + 0.72);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(c.x, c.y);
      ctx.stroke();
    }

    // Dual-wheel tire touchdown rubber marks
    drawIsoRect(ctx, rwy.xStart + 2.4, ry - 0.56, 6.2, 1.12, 0, 'rgba(10, 13, 20, 0.36)');
    drawIsoRect(ctx, rwy.xEnd - 8.6, ry - 0.56, 6.2, 1.12, 0, 'rgba(10, 13, 20, 0.28)');

    // Wet sky sheen when raining
    if (isRain) {
      drawIsoRect(ctx, rwy.xStart + 0.2, ry - 1.0, len - 0.4, 2.0, 0, 'rgba(130, 200, 245, 0.11)');
    }

    // Solid white edge lines
    ctx.strokeStyle = 'rgba(244, 247, 252, 0.88)';
    ctx.lineWidth = 1.7;
    for (const off of [-0.98, 0.98]) {
      const e1 = worldToScreen(rwy.xStart + 0.25, ry + off);
      const e2 = worldToScreen(rwy.xEnd - 0.25, ry + off);
      ctx.beginPath();
      ctx.moveTo(e1.x, e1.y);
      ctx.lineTo(e2.x, e2.y);
      ctx.stroke();
    }

    // Threshold piano keys (both ends)
    for (let i = -3; i <= 3; i++) {
      if (i === 0) continue;
      drawIsoRect(ctx, rwy.xStart + 0.55, ry + i * 0.25 - 0.08, 1.55, 0.14, 0, '#F4F7FC');
      drawIsoRect(ctx, rwy.xEnd - 2.1, ry + i * 0.25 - 0.08, 1.55, 0.14, 0, '#F4F7FC');
    }

    // Aiming point & touchdown zone blocks
    drawIsoRect(ctx, rwy.xStart + 3.8, ry - 0.64, 1.6, 0.36, 0, '#F4F7FC');
    drawIsoRect(ctx, rwy.xStart + 3.8, ry + 0.28, 1.6, 0.36, 0, '#F4F7FC');
    drawIsoRect(ctx, rwy.xStart + 6.4, ry - 0.64, 0.95, 0.16, 0, 'rgba(244,247,252,0.85)');
    drawIsoRect(ctx, rwy.xStart + 6.4, ry + 0.48, 0.95, 0.16, 0, 'rgba(244,247,252,0.85)');
    drawIsoRect(ctx, rwy.xEnd - 5.4, ry - 0.64, 1.6, 0.36, 0, '#F4F7FC');
    drawIsoRect(ctx, rwy.xEnd - 5.4, ry + 0.28, 1.6, 0.36, 0, '#F4F7FC');

    // Centerline dashed markings
    ctx.strokeStyle = '#F4F7FC';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([16, 14]);
    const c1 = worldToScreen(rwy.xStart + 3.0, ry);
    const c2 = worldToScreen(rwy.xEnd - 3.0, ry);
    ctx.beginPath();
    ctx.moveTo(c1.x, c1.y);
    ctx.lineTo(c2.x, c2.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Painted isometric runway numbers
    const drawRwyNum = (wx: number, wy: number, txt: string) => {
      const rp = worldToScreen(wx, wy, 0.02);
      ctx.save();
      ctx.translate(rp.x, rp.y);
      ctx.rotate(0.463);
      ctx.scale(1, 0.65);
      ctx.fillStyle = 'rgba(244, 247, 252, 0.88)';
      ctx.font = '800 18px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(txt, 0, 0);
      ctx.restore();
    };
    const numW = rwy.designatorA ?? (rwy.id === 'RWY2' ? '09R' : '09L');
    const numE = rwy.designatorB ?? (rwy.id === 'RWY2' ? '27L' : '27R');
    drawRwyNum(rwy.xStart + 2.95, ry, numW);
    drawRwyNum(rwy.xEnd - 2.95, ry, numE);

    // PAPI visual approach light bar beside west touchdown zone
    for (let i = 0; i < 4; i++) {
      const pp = worldToScreen(rwy.xStart + 4.1, ry + 1.48 + i * 0.22, 0.04);
      ctx.fillStyle = i < 2 ? '#FFFFFF' : '#FF3B3B';
      ctx.beginPath();
      ctx.arc(pp.x, pp.y, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Yellow hold-short bars & blinking amber wig-wag runway guard lights
    if (!rwy.customBuilt) {
      const wig = Math.sin(this.time * 6.2) > 0;
      for (const hx of [2.8, 14.0, 21.8]) {
        drawIsoRect(ctx, hx - 0.65, ry - 1.56, 1.3, 0.14, 0, '#F7B928');
        const gl = worldToScreen(hx - 0.82, ry - 1.56, 0.08);
        const gr = worldToScreen(hx + 0.82, ry - 1.56, 0.08);
        ctx.fillStyle = wig ? '#FDE047' : '#B45309';
        ctx.beginPath();
        ctx.arc(gl.x, gl.y, 2.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = !wig ? '#FDE047' : '#B45309';
        ctx.beginPath();
        ctx.arc(gr.x, gr.y, 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  private drawWindsock(ctx: CanvasRenderingContext2D, wx: number, wy: number): void {
    const base = worldToScreen(wx, wy, 0);
    const top = worldToScreen(wx, wy, 1.35);
    // Painted mast
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(base.x, base.y);
    ctx.lineTo(top.x, top.y);
    ctx.stroke();

    // Animated orange/white fluttering cone
    const sway = Math.sin(this.time * 3.8) * 3.2;
    const len = 18;
    ctx.save();
    ctx.translate(top.x, top.y);
    const segs = 4;
    for (let i = 0; i < segs; i++) {
      const t0 = i / segs;
      const t1 = (i + 1) / segs;
      const x0 = t0 * len;
      const x1 = t1 * len;
      const y0 = t0 * sway * 0.6 + t0 * 2;
      const y1 = t1 * sway + t1 * 2;
      const h0 = 3.6 - t0 * 2.1;
      const h1 = 3.6 - t1 * 2.1;
      ctx.fillStyle = i % 2 === 0 ? '#F57B20' : '#F4F7FC';
      ctx.beginPath();
      ctx.moveTo(x0, y0 - h0);
      ctx.lineTo(x1, y1 - h1);
      ctx.lineTo(x1, y1 + h1);
      ctx.lineTo(x0, y0 + h0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  private drawExpansionBlueprints(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    const plots: { upgradeId: string; x: number; y: number; w: number; h: number; label: string }[] = [];
    if (engine.upgradeSystem.getLevel('parking_garage') === 0) {
      plots.push({ ...MAP_BUILDINGS.parkingGarage, upgradeId: 'parking_garage', label: 'پارکینگ طبقاتی' });
    }
    if (engine.upgradeSystem.getLevel('cargo_terminal') === 0) {
      plots.push({ ...MAP_BUILDINGS.cargoTerminal, upgradeId: 'cargo_terminal', label: 'ترمینال بار' });
    }
    if (engine.upgradeSystem.getLevel('hangar') === 0) {
      plots.push({ ...MAP_BUILDINGS.hangar, upgradeId: 'hangar', label: 'آشیانه تعمیر' });
    }

    for (const p of plots) {
      drawIsoRect(ctx, p.x, p.y, p.w, p.h, 0, 'rgba(32, 212, 230, 0.11)', 'rgba(32, 212, 230, 0.72)', 1.3);
      const center = worldToScreen(p.x + p.w / 2, p.y + p.h / 2, 0.08);
      ctx.save();
      ctx.fillStyle = 'rgba(11, 20, 55, 0.76)';
      ctx.strokeStyle = 'rgba(32, 212, 230, 0.72)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(center.x - 42, center.y - 9, 84, 18, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#E0F7FA';
      ctx.font = '700 9.5px "Vazirmatn", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(p.label, center.x, center.y + 3);
      ctx.restore();
    }

    // Locked gate ground outlines
    for (const g of engine.gateManagement.gates) {
      if (g.unlocked) continue;
      drawIsoRect(
        ctx,
        g.position.x - 1.5,
        g.position.y - 0.8,
        3.0,
        2.0,
        0,
        'rgba(247, 185, 40, 0.09)',
        'rgba(247, 185, 40, 0.65)',
        1.2
      );
      const pt = worldToScreen(g.position.x, g.position.y + 0.25, 0.05);
      ctx.fillStyle = 'rgba(255, 216, 102, 0.9)';
      ctx.font = '700 11px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${g.label}`, pt.x, pt.y);
    }
  }

  private drawMarkingsAndLights(
    ctx: CanvasRenderingContext2D,
    engine: GameEngine,
    dusk: number,
    quality: GraphicsQuality
  ): void {
    // Yellow taxiway centerline
    ctx.strokeStyle = 'rgba(247, 185, 40, 0.9)';
    ctx.lineWidth = 2;
    const drawLine = (a: Vec2, b: Vec2) => {
      const pa = worldToScreen(a.x, a.y);
      const pb = worldToScreen(b.x, b.y);
      ctx.beginPath();
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
      ctx.stroke();
    };

    drawLine({ x: 0.4, y: 10.2 }, { x: 28.0, y: 10.2 });
    drawLine({ x: 6.5, y: 7.45 }, { x: 25.4, y: 7.45 });
    for (const x of [6.5, 11.5, 16.5, 21.5, 25.4]) {
      drawLine({ x, y: 7.45 }, { x, y: 10.2 });
    }
    for (const x of [2.8, 14.0, 21.8]) {
      drawLine({ x, y: 10.2 }, { x, y: 12.6 });
    }

    // Green taxiway centerline lights at dusk
    if (dusk > 0.18 && quality !== 'performance') {
      ctx.fillStyle = '#22E58B';
      for (let lx = 1.6; lx <= 27.0; lx += 2.2) {
        const gp = worldToScreen(lx, 10.2, 0.02);
        ctx.beginPath();
        ctx.arc(gp.x, gp.y, 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Holding point double bars + active red runway stop-bars
    const rwy1Occupied = Boolean(engine.runwaySystem.runways.find((r) => r.id === 'RWY1')?.occupiedBy);
    for (const x of [2.8, 14.0, 21.8]) {
      ctx.strokeStyle = '#F7B928';
      ctx.lineWidth = 2.4;
      drawLine({ x: x - 0.55, y: 11.65 }, { x: x + 0.55, y: 11.65 });
      drawLine({ x: x - 0.55, y: 11.82 }, { x: x + 0.55, y: 11.82 });

      if (rwy1Occupied || dusk > 0.25) {
        ctx.fillStyle = rwy1Occupied ? '#FF3B3B' : '#22E58B';
        for (const ox of [-0.45, 0, 0.45]) {
          const sp = worldToScreen(x + ox, 11.55, 0.02);
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, rwy1Occupied ? 2.2 : 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Unlocked gate stand markings & GSE safety boxes
    for (const g of engine.gateManagement.getUnlockedGates()) {
      const selected = engine.selectedGateId === g.id;
      const busy = Boolean(g.occupiedBy || g.reservedBy);
      const tint = selected
        ? 'rgba(32, 212, 230, 0.34)'
        : busy
        ? 'rgba(245, 123, 32, 0.14)'
        : 'rgba(247, 185, 40, 0.12)';
      const stroke = selected ? '#20D4E6' : busy ? '#F57B20' : '#F7B928';

      drawIsoRect(ctx, g.position.x - 1.55, g.position.y - 0.72, 3.1, 2.18, 0, tint, stroke, selected ? 2.2 : 1.4);
      // Small red-bordered GSE equipment parking strip beside each stand
      drawIsoRect(ctx, g.position.x + 1.05, g.position.y - 0.65, 0.45, 0.9, 0, 'rgba(220,38,38,0.08)', 'rgba(248,113,113,0.52)', 0.9);

      // Lead-in line
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2;
      drawLine({ x: g.position.x, y: 7.45 }, { x: g.position.x, y: g.position.y - 0.35 });

      // Painted stand number
      const p = worldToScreen(g.position.x, g.position.y + 1.2);
      ctx.save();
      ctx.fillStyle = selected ? '#20D4E6' : '#F7B928';
      ctx.font = '800 12px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(g.label, p.x, p.y + 4);
      ctx.restore();
    }

    // Runway edge lights & sequencing approach strobes (EW + NS, scaled by lightingLevel 1..3)
    const pulse = 0.6 + 0.4 * Math.sin(this.time * 4.5);
    for (const rwy of engine.runwaySystem.runways) {
      if (!rwy.unlocked) continue;
      const lvl = rwy.lightingLevel ?? 1;
      const glowRadius = 5.5 + lvl * 2.5;
      const dotSize = (dusk > 0.25 ? 2.4 : 1.7) + (lvl - 1) * 0.35;
      if (rwy.orientation === 'NS') {
        const xc = rwy.xCenter ?? rwy.xStart;
        const ys = rwy.yStart ?? rwy.y;
        const ye = rwy.yEnd ?? rwy.y + 18;
        for (let ly = ys + 1.0; ly < ye; ly += 2.2) {
          const l1 = worldToScreen(xc - 1.15, ly);
          const l2 = worldToScreen(xc + 1.15, ly);
          ctx.fillStyle = ly < ys + 4 ? '#20D4E6' : ly > ye - 4 ? '#F57B20' : '#FFF4C8';
          ctx.beginPath();
          ctx.arc(l1.x, l1.y, dotSize, 0, Math.PI * 2);
          ctx.arc(l2.x, l2.y, dotSize, 0, Math.PI * 2);
          ctx.fill();
          if (quality === 'high' && (dusk > 0.18 || lvl >= 2)) {
            ctx.fillStyle = `rgba(255, 224, 130, ${0.22 * Math.max(dusk, 0.35)})`;
            ctx.beginPath();
            ctx.arc(l1.x, l1.y, glowRadius, 0, Math.PI * 2);
            ctx.arc(l2.x, l2.y, glowRadius, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        for (let i = 1; i <= 4 + lvl; i++) {
          const ap = worldToScreen(xc, ys - i * 1.15);
          const active = Math.floor(this.time * 6) % 5 === 5 - i;
          ctx.fillStyle = active ? '#FFFFFF' : `rgba(255, 210, 90, ${0.32 + 0.4 * pulse})`;
          ctx.beginPath();
          ctx.arc(ap.x, ap.y, active ? 3.8 : 2.1, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        for (let lx = rwy.xStart + 1.0; lx < rwy.xEnd; lx += 2.2) {
          const l1 = worldToScreen(lx, rwy.y - 1.15);
          const l2 = worldToScreen(lx, rwy.y + 1.15);
          const color = lx < rwy.xStart + 4.0 ? '#20D4E6' : lx > rwy.xEnd - 4.0 ? '#F57B20' : '#FFF4C8';
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(l1.x, l1.y, dotSize, 0, Math.PI * 2);
          ctx.arc(l2.x, l2.y, dotSize, 0, Math.PI * 2);
          ctx.fill();
          if (quality === 'high' && (dusk > 0.18 || lvl >= 2)) {
            ctx.fillStyle = `rgba(255, 224, 130, ${0.22 * Math.max(dusk, 0.35)})`;
            ctx.beginPath();
            ctx.arc(l1.x, l1.y, glowRadius, 0, Math.PI * 2);
            ctx.arc(l2.x, l2.y, glowRadius, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        // Approach strobe guide on west end
        for (let i = 1; i <= 4 + lvl; i++) {
          const ap = worldToScreen(rwy.xStart - i * 1.15, rwy.y);
          const active = Math.floor(this.time * 6) % 5 === 5 - i;
          ctx.fillStyle = active ? '#FFFFFF' : `rgba(255, 210, 90, ${0.32 + 0.4 * pulse})`;
          ctx.beginPath();
          ctx.arc(ap.x, ap.y, active ? 3.8 : 2.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Blue omnidirectional taxiway edge lights along main parallel taxiway
    for (let tx = 0.8; tx <= 27.6; tx += 2.4) {
      for (const ty of [9.52, 10.88]) {
        const bp = worldToScreen(tx, ty, 0.03);
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.arc(bp.x, bp.y, dusk > 0.2 ? 2.1 : 1.45, 0, Math.PI * 2);
        ctx.fill();
        if (quality === 'high' && dusk > 0.25) {
          ctx.fillStyle = `rgba(56, 189, 248, ${0.28 * dusk})`;
          ctx.beginPath();
          ctx.arc(bp.x, bp.y, 5.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  private drawTerminalMain(
    ctx: CanvasRenderingContext2D,
    dusk: number,
    quality: GraphicsQuality,
    wingLevel: number,
    hqLevel = 1,
    theme: TerminalThemeDef = TERMINAL_THEMES[0]
  ): void {
    const b = MAP_BUILDINGS.terminalMain;
    // Soft deep ground shadow
    if (quality !== 'performance') {
      drawIsoRect(ctx, b.x - 0.15, b.y + 0.35, b.w + 0.85, b.h + 0.52, 0, 'rgba(8, 16, 43, 0.36)');
    }

    // Highway-side drop-off entrance canopy
    drawIsoBox(ctx, b.x + 11.1, b.y - 0.55, 3.0, 0.6, 0.72, 0.86, '#E8EFFA', theme.trim, theme.trimDark, '#0B1437');
    drawIsoRect(ctx, b.x + 11.4, b.y - 0.42, 2.4, 0.36, 0.87, theme.glassTint);

    // Main themed architectural podium base
    drawIsoBox(ctx, b.x, b.y, b.w, b.h, 0, 1.38, theme.podiumTop, theme.podiumLeft, theme.podiumRight, '#08102B');

    // Reflective panoramic glass curtain wall along front face (y + h)
    const g0 = worldToScreen(b.x + 0.28, b.y + b.h, 0.18);
    const g1 = worldToScreen(b.x + b.w - 0.28, b.y + b.h, 0.18);
    const g2 = worldToScreen(b.x + b.w - 0.28, b.y + b.h, 1.08);
    const g3 = worldToScreen(b.x + 0.28, b.y + b.h, 1.08);
    const glassGrad = ctx.createLinearGradient(g0.x, g3.y, g1.x, g1.y);
    if (dusk > 0.35) {
      glassGrad.addColorStop(0, '#FFD46D');
      glassGrad.addColorStop(0.35, theme.trim);
      glassGrad.addColorStop(0.65, theme.glassTint);
      glassGrad.addColorStop(1, '#FFD46D');
    } else {
      glassGrad.addColorStop(0, '#1FAFD0');
      glassGrad.addColorStop(0.32, '#9CF0FA');
      glassGrad.addColorStop(0.64, '#187FA8');
      glassGrad.addColorStop(1, theme.glassTint);
    }
    drawIsoPoly(ctx, [g0, g1, g2, g3], glassGrad as unknown as string, '#0B1437', 0.9);

    // Structural vertical piers & mullions
    ctx.strokeStyle = 'rgba(11, 20, 55, 0.62)';
    ctx.lineWidth = 1.1;
    for (let mx = b.x + 1.05; mx < b.x + b.w - 0.25; mx += 0.95) {
      const m0 = worldToScreen(mx, b.y + b.h, 0.18);
      const m1 = worldToScreen(mx, b.y + b.h, 1.08);
      ctx.beginPath();
      ctx.moveTo(m0.x, m0.y);
      ctx.lineTo(m1.x, m1.y);
      ctx.stroke();
    }

    // Metallic fascia overhang trim band
    drawIsoBox(ctx, b.x - 0.2, b.y - 0.14, b.w + 0.4, b.h + 0.3, 1.28, 1.54, '#EEF3FA', theme.trim, theme.trimDark, '#0B1437');

    // Vaulted multi-segment wave roof
    const segCount = 6;
    const segW = b.w / segCount;
    for (let i = 0; i < segCount; i++) {
      const sx = b.x + i * segW;
      const shade = i % 2 === 0 ? theme.roofA : theme.roofB;
      drawIsoBox(ctx, sx + 0.08, b.y + 0.12, segW - 0.16, b.h - 0.24, 1.54, 1.98, shade, '#BDCBE0', '#8EA2C2', '#64748B');
    }

    // Panoramic turquoise atrium skylight with steel truss ribs
    drawIsoRect(ctx, b.x + 0.7, b.y + 0.8, b.w - 1.4, 0.62, 2.0, dusk > 0.32 ? '#FFE082' : '#20D4E6', '#103B70', 0.9);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 0.85;
    for (let tx = b.x + 1.5; tx < b.x + b.w - 0.9; tx += 1.2) {
      const t0 = worldToScreen(tx, b.y + 0.8, 2.01);
      const t1 = worldToScreen(tx, b.y + 1.42, 2.01);
      ctx.beginPath();
      ctx.moveTo(t0.x, t0.y);
      ctx.lineTo(t1.x, t1.y);
      ctx.stroke();
    }

    // Rooftop HVAC units
    drawIsoBox(ctx, b.x + 1.0, b.y + 0.28, 0.85, 0.38, 1.98, 2.18, '#CBD5E1', '#94A3B8', '#64748B');
    drawIsoBox(ctx, b.x + b.w - 2.1, b.y + 0.28, 0.95, 0.38, 1.98, 2.2, '#CBD5E1', '#94A3B8', '#64748B');

    // Rooftop solar panels if upgraded
    if (wingLevel > 0) {
      for (let px = b.x + 2.4; px < b.x + 7.2; px += 1.2) {
        drawIsoRect(ctx, px, b.y + 0.24, 0.9, 0.42, 2.01, '#19357E', '#8FC9FF', 0.7);
      }
    }

    // Visual HQ Evolution: extra golden crown & twin turquoise sky-spires as HQ levels up!
    if (hqLevel >= 2) {
      drawIsoBox(ctx, b.x + 4.4, b.y + 0.35, 5.7, 1.55, 1.98, 2.42, '#223B9E', '#F7B928', '#C97A0C', '#0B1437');
      drawIsoRect(ctx, b.x + 4.9, b.y + 0.6, 4.7, 1.0, 2.44, dusk > 0.3 ? '#FFE082' : '#20D4E6', '#0F1B4C', 0.9);
    }
    if (hqLevel >= 4) {
      drawIsoBox(ctx, b.x + 5.7, b.y + 0.55, 3.1, 1.15, 2.42, 2.86, '#F4F7FC', '#1E3A8A', '#0F1B4C', '#0B1437');
      drawIsoRect(ctx, b.x + 6.0, b.y + 0.72, 2.5, 0.75, 2.88, '#FFD866', '#0B1437', 0.8);
    }
    if (hqLevel >= 6) {
      for (const sx of [b.x + 4.8, b.x + 9.6]) {
        const spB = worldToScreen(sx, b.y + 1.1, 2.42);
        const spT = worldToScreen(sx, b.y + 1.1, 3.8);
        ctx.strokeStyle = '#FFD866';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(spB.x, spB.y);
        ctx.lineTo(spT.x, spT.y);
        ctx.stroke();
        ctx.fillStyle = '#20D4E6';
        ctx.beginPath();
        ctx.arc(spT.x, spT.y, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Crisp brand sign on terminal fascia
    const signPt = worldToScreen(b.x + b.w * 0.5, b.y + b.h + 0.22, 1.46);
    ctx.save();
    ctx.translate(signPt.x, signPt.y);
    ctx.rotate(0.463);
    ctx.fillStyle = '#0B1437';
    ctx.font = '800 10.5px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('AIRPORT EMPIRE', 0, 2);
    ctx.restore();
  }

  private drawTerminalWing(
    ctx: CanvasRenderingContext2D,
    dusk: number,
    quality: GraphicsQuality,
    commLevel = 1,
    theme: TerminalThemeDef = TERMINAL_THEMES[0]
  ): void {
    const b = MAP_BUILDINGS.terminalWing;
    if (quality !== 'performance') {
      drawIsoRect(ctx, b.x, b.y + 0.32, b.w + 0.5, b.h + 0.45, 0, 'rgba(8, 16, 43, 0.32)');
    }
    drawIsoBox(ctx, b.x, b.y, b.w, b.h, 0, 1.28, theme.podiumTop, theme.podiumLeft, theme.podiumRight, '#0B1437');
    drawIsoRect(ctx, b.x + 0.2, b.y + b.h + 0.01, b.w - 0.4, 0.02, 0.65, dusk > 0.3 ? '#FFD866' : theme.glassTint);
    drawIsoBox(ctx, b.x - 0.1, b.y - 0.08, b.w + 0.2, b.h + 0.18, 1.26, 1.46, '#EEF3FA', theme.trim, theme.trimDark);
    drawIsoBox(ctx, b.x + 0.12, b.y + 0.14, b.w - 0.24, b.h - 0.28, 1.46, 1.82, theme.roofA, '#B8C6DC', '#8EA2C2');
    drawIsoRect(ctx, b.x + 0.45, b.y + 0.78, b.w - 0.9, 0.58, 1.84, dusk > 0.3 ? '#FFD866' : theme.glassTint, '#102460', 0.8);
    if (commLevel >= 3) {
      drawIsoBox(ctx, b.x + 1.2, b.y + 0.4, b.w - 2.4, 1.3, 1.82, 2.28, theme.trim, '#F57B20', '#C95A10', '#0B1437');
    }
    // Solar array on international wing
    for (let px = b.x + 0.7; px < b.x + b.w - 1.2; px += 1.25) {
      drawIsoRect(ctx, px, b.y + 0.26, 0.92, 0.36, 1.85, '#17317A', '#8FC9FF', 0.6);
    }
  }

  private drawJetbridge(ctx: CanvasRenderingContext2D, gate: Gate, dusk: number): void {
    const ext = gate.jetbridgeExtension;
    const startX = gate.terminalAnchor.x - 0.35;
    const startY = gate.terminalAnchor.y;
    const targetX = gate.position.x - 0.42;
    const targetY = gate.position.y - 0.25;
    const endX = startX + (targetX - startX) * (0.25 + ext * 0.75);
    const endY = startY + (targetY - startY) * (0.25 + ext * 0.75);

    // Dual-wheel rotunda support pillar
    const base = worldToScreen(endX, endY, 0);
    const top = worldToScreen(endX, endY, 0.62);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(base.x, base.y);
    ctx.lineTo(top.x, top.y);
    ctx.stroke();
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(base.x - 4, base.y - 2, 8, 3);

    // Enclosed glass passenger boarding bridge
    const p0 = worldToScreen(startX, startY, 0.68);
    const p1 = worldToScreen(endX, endY, 0.68);
    ctx.strokeStyle = '#0B1437';
    ctx.lineWidth = 10.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.stroke();

    ctx.strokeStyle = dusk > 0.35 ? '#F7B928' : '#20D4E6';
    ctx.lineWidth = 8.4;
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.stroke();

    ctx.strokeStyle = '#F4F7FC';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.stroke();
  }

  private drawAtcTower(
    ctx: CanvasRenderingContext2D,
    dusk: number,
    quality: GraphicsQuality,
    atcLevel = 1
  ): void {
    const b = MAP_BUILDINGS.atcTower;
    const cx = b.x + b.w / 2;
    const cy = b.y + b.h / 2;
    const bonusH = Math.min(1.6, Math.max(0, atcLevel - 1) * 0.22);

    if (quality !== 'performance') {
      drawIsoRect(ctx, b.x - 0.1, b.y + 0.32, b.w + 1.4, b.h + 0.55, 0, 'rgba(8, 16, 43, 0.38)');
    }

    // Ground operations base building
    drawIsoBox(ctx, b.x, b.y, b.w, b.h, 0, 0.78, '#2A4396', '#182C6E', '#101F52', '#0B1437');
    drawIsoBox(ctx, b.x - 0.05, b.y - 0.05, b.w + 0.1, b.h + 0.1, 0.78, 0.9, '#F7B928', '#D97706', '#B45309');

    // Sleek concrete control shaft (grows taller with every ATC Tower level!)
    drawIsoBox(ctx, cx - 0.44, cy - 0.44, 0.88, 0.88, 0.9, 2.2 + bonusH * 0.5, '#E2E8F0', '#F4F7FC', '#C0CDE3', '#0F1B4C');
    drawIsoBox(ctx, cx - 0.36, cy - 0.36, 0.72, 0.72, 2.2 + bonusH * 0.5, 3.85 + bonusH, '#E2E8F0', '#F8FAFC', '#B6C5DC', '#0F1B4C');

    // Aviation warning stripe & cantilevered observation balcony
    drawIsoBox(ctx, cx - 0.58, cy - 0.58, 1.16, 1.16, 3.85 + bonusH, 4.12 + bonusH, '#F7B928', '#F57B20', '#C95A10', '#0B1437');

    // Flared 360° observation cab with glowing dark-tinted glass
    const cabGlass = dusk > 0.3 ? '#FFD866' : '#1FAFD0';
    drawIsoBox(ctx, cx - 0.72, cy - 0.72, 1.44, 1.44, 4.12 + bonusH, 5.02 + bonusH, '#1D337A', cabGlass, '#0E7490', '#0B1437');

    // White sculpted roof crown & comms deck
    drawIsoBox(ctx, cx - 0.84, cy - 0.84, 1.68, 1.68, 5.02 + bonusH, 5.3 + bonusH, '#F4F7FC', '#DCE4F0', '#AAB8D1', '#0F1B4C');
    drawIsoBox(ctx, cx - 0.45, cy - 0.45, 0.9, 0.9, 5.3 + bonusH, 5.48 + bonusH, '#223B9E', '#15296B', '#0E1B47');

    // Secondary VHF antenna mast
    const antB = worldToScreen(cx - 0.42, cy - 0.42, 5.3 + bonusH);
    const antT = worldToScreen(cx - 0.42, cy - 0.42, 6.25 + bonusH);
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(antB.x, antB.y);
    ctx.lineTo(antT.x, antT.y);
    ctx.stroke();

    // Rotating golden radar dish
    const top = worldToScreen(cx, cy, 5.75 + bonusH);
    const mastBase = worldToScreen(cx, cy, 5.45 + bonusH);
    ctx.strokeStyle = '#0F1B4C';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(mastBase.x, mastBase.y);
    ctx.lineTo(top.x, top.y - 12);
    ctx.stroke();

    const angle = this.time * 1.9;
    const rx = Math.cos(angle) * 13;
    ctx.strokeStyle = '#F7B928';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(top.x - rx, top.y);
    ctx.lineTo(top.x + rx, top.y);
    ctx.stroke();

    // Pulsing red aviation warning beacon
    const blink = Math.sin(this.time * 5) > 0.2;
    ctx.fillStyle = blink ? '#FF4B4B' : '#9E1F1F';
    ctx.beginPath();
    ctx.arc(top.x, top.y - 14, blink ? 3.8 : 2.4, 0, Math.PI * 2);
    ctx.fill();
    if (blink && quality === 'high') {
      ctx.fillStyle = 'rgba(255, 75, 75, 0.38)';
      ctx.beginPath();
      ctx.arc(top.x, top.y - 14, 11, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawFuelStation(ctx: CanvasRenderingContext2D, level: number, _dusk: number): void {
    const b = MAP_BUILDINGS.fuelStation;
    // Raised containment pad with safety border
    drawIsoBox(ctx, b.x, b.y, b.w, b.h, 0, 0.14, '#64748B', '#F7B928', '#D97706', '#0B1437');
    // Overhead fuel gantry bar
    drawIsoBox(ctx, b.x + 0.25, b.y + 0.25, b.w - 0.5, 0.22, 0.9, 1.05, '#223B9E', '#17296F', '#0F1B4C');

    // Cylindrical white/orange metallic storage tanks
    const tanks = level > 0 ? 3 : 2;
    for (let i = 0; i < tanks; i++) {
      const p = worldToScreen(b.x + 0.52 + i * 0.62, b.y + 0.96, 0.14);
      ctx.fillStyle = 'rgba(8, 16, 43, 0.28)';
      ctx.beginPath();
      ctx.ellipse(p.x + 6, p.y + 4, 15, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      const tGrad = ctx.createLinearGradient(p.x - 12, p.y, p.x + 12, p.y);
      tGrad.addColorStop(0, '#CBD5E1');
      tGrad.addColorStop(0.45, '#FFFFFF');
      tGrad.addColorStop(1, '#94A3B8');
      ctx.fillStyle = tGrad;
      ctx.fillRect(p.x - 12, p.y - 26, 24, 26);
      ctx.fillStyle = '#F57B20';
      ctx.fillRect(p.x - 12, p.y - 14, 24, 6);
      ctx.beginPath();
      ctx.ellipse(p.x, p.y - 26, 12, 6, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = '#1E3A8A';
      ctx.lineWidth = 0.9;
      ctx.stroke();
    }
  }

  private drawBaggageArea(ctx: CanvasRenderingContext2D, level: number, _dusk: number): void {
    const b = MAP_BUILDINGS.baggageArea;
    drawIsoBox(ctx, b.x, b.y, b.w, b.h, 0, 0.88, '#1F4F8A', '#F57B20', '#C95A10', '#0B1437');
    drawIsoRect(ctx, b.x + 0.18, b.y + 0.18, b.w - 0.36, b.h - 0.36, 0.9, level > 0 ? '#20D4E6' : '#DCE4F0', '#103B70', 0.8);
    // Corrugated roof ribs
    ctx.strokeStyle = 'rgba(15, 27, 76, 0.25)';
    ctx.lineWidth = 0.8;
    for (let rx = b.x + 0.45; rx < b.x + b.w - 0.25; rx += 0.35) {
      const a = worldToScreen(rx, b.y + 0.2, 0.91);
      const c = worldToScreen(rx, b.y + b.h - 0.2, 0.91);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(c.x, c.y);
      ctx.stroke();
    }
    // Protruding conveyor belt chute & colorful suitcases
    drawIsoBox(ctx, b.x + 0.45, b.y + b.h, 0.55, 0.48, 0.12, 0.26, '#334155', '#1E293B', '#0F172A');
    const sp = worldToScreen(b.x + 1.25, b.y + b.h + 0.28, 0);
    ctx.fillStyle = '#F7B928';
    ctx.fillRect(sp.x - 9, sp.y - 6, 8, 6);
    ctx.fillStyle = '#20D4E6';
    ctx.fillRect(sp.x + 1, sp.y - 5, 7, 5);
    ctx.fillStyle = '#E05A14';
    ctx.fillRect(sp.x - 4, sp.y - 11, 7, 5);
  }

  private drawVehicleDepot(ctx: CanvasRenderingContext2D, _dusk: number): void {
    const b = MAP_BUILDINGS.vehicleDepot;
    drawIsoBox(ctx, b.x, b.y, b.w, b.h, 0, 1.12, '#2E4EC2', '#1B3180', '#12225C', '#0B1437');
    drawIsoRect(ctx, b.x + 0.1, b.y + 0.1, b.w - 0.2, b.h - 0.2, 1.14, '#E8EFFA', '#94A3B8', 0.7);
    // Two dark recessed roller-door garage bays
    drawIsoRect(ctx, b.x + 0.25, b.y + b.h + 0.01, 0.7, 0.02, 0.52, '#0F172A');
    drawIsoRect(ctx, b.x + 1.22, b.y + b.h + 0.01, 0.7, 0.02, 0.52, '#0F172A');
    drawIsoBox(ctx, b.x + 0.12, b.y + b.h - 0.06, b.w - 0.24, 0.16, 0.78, 0.9, '#F7B928', '#F57B20', '#C95A10');
  }

  private drawParkingGarage(ctx: CanvasRenderingContext2D, dusk: number): void {
    const b = MAP_BUILDINGS.parkingGarage;
    for (let floor = 0; floor < 3; floor++) {
      drawIsoBox(
        ctx,
        b.x,
        b.y,
        b.w,
        b.h,
        floor * 0.48,
        floor * 0.48 + 0.34,
        floor === 2 ? '#CBD5E1' : '#94A3B8',
        dusk > 0.3 ? '#475569' : '#64748B',
        '#334155',
        '#1E293B'
      );
    }
    // Crisp rooftop parking bays & mini isometric cars
    for (let i = 0; i < 4; i++) {
      const cx = b.x + 0.8 + i * 1.35;
      const color = ['#F7B928', '#20D4E6', '#F4F7FC', '#F57B20'][i];
      drawIsoBox(ctx, cx, b.y + 0.6, 0.58, 0.32, 1.35, 1.56, color, '#1E293B', '#0F172A');
    }
  }

  private drawCargoTerminal(ctx: CanvasRenderingContext2D, _dusk: number): void {
    const b = MAP_BUILDINGS.cargoTerminal;
    drawIsoBox(ctx, b.x, b.y, b.w, b.h, 0, 1.5, '#E2E8F0', '#F57B20', '#C45312', '#0B1437');
    drawIsoRect(ctx, b.x + 0.35, b.y + 0.32, b.w - 0.7, 1.0, 1.52, '#1B3180', '#0B1437', 0.8);
    // Stacked colorful shipping containers
    drawIsoBox(ctx, b.x + 0.4, b.y + b.h + 0.1, 1.15, 0.55, 0, 0.48, '#20D4E6', '#118EA3', '#0D6A7B', '#0B1437');
    drawIsoBox(ctx, b.x + 1.65, b.y + b.h + 0.1, 1.15, 0.55, 0, 0.48, '#F7B928', '#CC8E12', '#9C6C0C', '#0B1437');
    drawIsoBox(ctx, b.x + 1.65, b.y + b.h + 0.1, 1.15, 0.55, 0.48, 0.96, '#223B9E', '#17296F', '#0F1C4F', '#0B1437');
  }

  private drawHangar(ctx: CanvasRenderingContext2D, dusk: number): void {
    const b = MAP_BUILDINGS.hangar;
    drawIsoBox(ctx, b.x, b.y, b.w, b.h, 0, 1.62, '#DCE4F0', '#223B9E', '#13245B', '#0B1437');
    drawIsoBox(ctx, b.x + 0.18, b.y + 0.18, b.w - 0.36, b.h - 0.36, 1.62, 1.9, '#F4F7FC', '#C0CDE3', '#92A6C4');
    // Giant hangar doorway glow
    drawIsoBox(ctx, b.x + 0.65, b.y + b.h - 0.04, b.w - 1.3, 0.1, 0.04, 1.12, '#0B1437', dusk > 0.3 ? '#FFD866' : '#1E293B', '#0F172A');
    drawIsoBox(ctx, b.x + 0.55, b.y + b.h - 0.04, b.w - 1.1, 0.14, 1.12, 1.24, '#F7B928', '#F57B20', '#C95A10');
  }

  private drawRadarDome(ctx: CanvasRenderingContext2D, wx: number, wy: number, dusk: number): void {
    drawIsoBox(ctx, wx - 0.55, wy - 0.55, 1.1, 1.1, 0, 1.65, '#CBD5E1', '#1B348E', '#0F1B4C', '#0B1437');
    const domeCenter = worldToScreen(wx, wy, 2.25);
    // White radome sphere
    const grad = ctx.createRadialGradient(domeCenter.x - 5, domeCenter.y - 6, 2, domeCenter.x, domeCenter.y, 17);
    grad.addColorStop(0, '#FFFFFF');
    grad.addColorStop(0.6, dusk > 0.35 ? '#A8B8D0' : '#DCE6F3');
    grad.addColorStop(1, '#64748B');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(domeCenter.x, domeCenter.y, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0F1B4C';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Rotating turquoise radar sweep ring & top beacon
    const sweepAngle = this.time * 2.1;
    ctx.save();
    ctx.strokeStyle = '#20D4E6';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(domeCenter.x, domeCenter.y + 4, 21, 9, 0, sweepAngle, sweepAngle + 1.2);
    ctx.stroke();
    ctx.fillStyle = Math.sin(this.time * 5) > 0.3 ? '#20D4E6' : '#0FA0B8';
    ctx.beginPath();
    ctx.arc(domeCenter.x, domeCenter.y - 15, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawTree(ctx: CanvasRenderingContext2D, tree: TreeDeco, quality: GraphicsQuality): void {
    const p = worldToScreen(tree.x, tree.y, 0);
    const s = tree.scale;
    const sway = Math.sin(this.time * 1.8 + tree.x * 0.7) * 1.6 * s;
    if (quality !== 'performance') {
      ctx.fillStyle = 'rgba(8, 20, 14, 0.34)';
      ctx.beginPath();
      ctx.ellipse(p.x + 6 * s, p.y + 3 * s, 13 * s, 6.5 * s, 0.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#5B3A29';
    ctx.fillRect(p.x - 2.2 * s, p.y - 11 * s, 4.4 * s, 12 * s);

    if (tree.variant === 0) {
      // Multi-tiered cypress/pine with crisp shaded & sunlit sides
      for (let t = 0; t < 3; t++) {
        const yBot = p.y - (7 + t * 7.5) * s;
        const yTop = p.y - (21 + t * 7.5) * s;
        const hw = (12 - t * 2.6) * s;
        const sw = sway * (0.4 + t * 0.35);
        ctx.fillStyle = t === 0 ? '#164530' : t === 1 ? '#1E5D3F' : '#2C7F54';
        ctx.beginPath();
        ctx.moveTo(p.x + sw, yTop);
        ctx.lineTo(p.x + hw, yBot);
        ctx.lineTo(p.x - hw, yBot);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(130, 220, 140, 0.28)';
        ctx.beginPath();
        ctx.moveTo(p.x + sw, yTop);
        ctx.lineTo(p.x - hw * 0.1, yBot);
        ctx.lineTo(p.x - hw, yBot);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      // Lush multi-puff broadleaf tree with warm sunlit rim
      ctx.fillStyle = tree.variant === 1 ? '#1E5E36' : '#286E3E';
      ctx.beginPath();
      ctx.arc(p.x + sway * 0.5, p.y - 16 * s, 11 * s, 0, Math.PI * 2);
      ctx.arc(p.x - 6 * s + sway * 0.4, p.y - 13 * s, 7.5 * s, 0, Math.PI * 2);
      ctx.arc(p.x + 6 * s + sway * 0.4, p.y - 13 * s, 7.5 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = tree.variant === 1 ? '#3FA05C' : '#58B665';
      ctx.beginPath();
      ctx.arc(p.x - 3 * s + sway * 0.7, p.y - 20 * s, 7.8 * s, 0, Math.PI * 2);
      ctx.arc(p.x + 3 * s + sway * 0.6, p.y - 18 * s, 5.8 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(205, 248, 165, 0.35)';
      ctx.beginPath();
      ctx.arc(p.x - 4.5 * s + sway * 0.8, p.y - 22 * s, 4.2 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawLampPost(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    dusk: number,
    quality: GraphicsQuality
  ): void {
    const b = worldToScreen(x, y, 0);
    const t = worldToScreen(x, y, 1.35);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(t.x, t.y);
    ctx.stroke();

    ctx.fillStyle = dusk > 0.25 ? '#FFD866' : '#E2E8F0';
    ctx.beginPath();
    ctx.arc(t.x, t.y, 2.3, 0, Math.PI * 2);
    ctx.fill();

    if (quality === 'high' && dusk > 0.22) {
      const grad = ctx.createRadialGradient(b.x, b.y, 2, b.x, b.y, 26);
      grad.addColorStop(0, `rgba(255, 224, 130, ${0.32 * dusk})`);
      grad.addColorStop(1, 'rgba(255, 224, 130, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(b.x, b.y, 32, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawServiceVehicle(
    ctx: CanvasRenderingContext2D,
    v: ServiceVehicle,
    dusk: number,
    quality: GraphicsQuality
  ): void {
    const palette: Record<
      ServiceVehicle['kind'],
      { body: string; top: string; left: string; right: string; l: number; w: number; h: number }
    > = {
      fuel: { body: '#F57B20', top: '#F4F7FC', left: '#C95A10', right: '#9A400A', l: 0.66, w: 0.34, h: 0.34 },
      baggage: { body: '#223B9E', top: '#F7B928', left: '#17296F', right: '#0F1C4F', l: 0.44, w: 0.28, h: 0.24 },
      catering: { body: '#F4F7FC', top: '#20D4E6', left: '#CBD5E1', right: '#94A3B8', l: 0.6, w: 0.32, h: 0.36 },
      tug: { body: '#F7B928', top: '#0F1B4C', left: '#D49A14', right: '#A87408', l: 0.38, w: 0.28, h: 0.2 },
      bus: { body: '#2E52CC', top: '#F4F7FC', left: '#1E3A8A', right: '#172554', l: 0.84, w: 0.36, h: 0.38 },
      maintenance: { body: '#20D4E6', top: '#0F1B4C', left: '#0F9FB0', right: '#0B7285', l: 0.48, w: 0.28, h: 0.26 },
      safety: { body: '#FFD866', top: '#0F1B4C', left: '#E0A800', right: '#B38600', l: 0.42, w: 0.26, h: 0.24 },
      fire_rescue: { body: '#DC2626', top: '#FEF08A', left: '#991B1B', right: '#7F1D1D', l: 0.72, w: 0.36, h: 0.36 },
      deice: { body: '#38BDF8', top: '#F0F9FF', left: '#0284C7', right: '#0369A1', l: 0.68, w: 0.34, h: 0.38 },
    };
    const st = palette[v.kind];
    const cosH = Math.cos(v.heading);
    const sinH = Math.sin(v.heading);

    const pt = (f: number, r: number, u = 0): Vec2 =>
      worldToScreen(v.position.x + f * cosH - r * sinH, v.position.y + f * sinH + r * cosH, u);

    const drawOrientedBox = (f0: number, f1: number, hw: number, z0: number, z1: number, top: string, sideA: string, sideB: string) => {
      const bFL = pt(f1, -hw, z0);
      const bFR = pt(f1, hw, z0);
      const bBR = pt(f0, hw, z0);
      const bBL = pt(f0, -hw, z0);
      const tFL = pt(f1, -hw, z1);
      const tFR = pt(f1, hw, z1);
      const tBR = pt(f0, hw, z1);
      const tBL = pt(f0, -hw, z1);
      // Draw the two sides facing the camera (higher wx + wy)
      const sides: { depth: number; pts: Vec2[]; col: string }[] = [
        { depth: (bFL.y + bFR.y) / 2, pts: [bFL, bFR, tFR, tFL], col: sideA },
        { depth: (bFR.y + bBR.y) / 2, pts: [bFR, bBR, tBR, tFR], col: sideB },
        { depth: (bBR.y + bBL.y) / 2, pts: [bBR, bBL, tBL, tBR], col: sideA },
        { depth: (bBL.y + bFL.y) / 2, pts: [bBL, bFL, tFL, tBL], col: sideB },
      ];
      sides.sort((a, b) => a.depth - b.depth);
      drawIsoPoly(ctx, sides[2].pts, sides[2].col, '#0B1437', 0.65);
      drawIsoPoly(ctx, sides[3].pts, sides[3].col, '#0B1437', 0.65);
      drawIsoPoly(ctx, [tFL, tFR, tBR, tBL], top, '#0B1437', 0.65);
    };

    // Soft ground shadow
    if (quality !== 'performance') {
      drawIsoPoly(
        ctx,
        [pt(st.l * 0.55, -st.w * 0.6, 0), pt(st.l * 0.55, st.w * 0.6, 0), pt(-st.l * 0.55, st.w * 0.6, 0), pt(-st.l * 0.55, -st.w * 0.6, 0)],
        'rgba(8, 16, 43, 0.34)'
      );
    }

    // Towed luggage cart behind baggage tractor when active
    if (v.kind === 'baggage' && v.state !== 'idle') {
      drawOrientedBox(-st.l * 1.48, -st.l * 0.72, st.w * 0.44, 0.04, 0.16, '#475569', '#334155', '#1E293B');
      drawOrientedBox(-st.l * 1.38, -st.l * 1.12, st.w * 0.34, 0.16, 0.28, '#F57B20', '#C95A10', '#9A400A');
      drawOrientedBox(-st.l * 1.06, -st.l * 0.8, st.w * 0.34, 0.16, 0.27, '#20D4E6', '#0F9FB0', '#0B7285');
    }

    // Main 3D isometric vehicle body & roof highlight
    drawOrientedBox(-st.l / 2, st.l / 2, st.w / 2, 0.04, st.h * 0.7, st.body, st.left, st.right);
    drawOrientedBox(-st.l * 0.38, st.l * 0.3, st.w * 0.42, st.h * 0.7, st.h, st.top, '#1E293B', '#0F172A');

    // Dusk headlights
    if (dusk > 0.22) {
      const hp = pt(st.l * 0.52, 0, 0.12);
      ctx.fillStyle = '#FFF7C2';
      ctx.beginPath();
      ctx.arc(hp.x, hp.y, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Blinking emergency/service beacon when dispatched
    if (v.state !== 'idle' && Math.sin(v.beaconPhase) > 0) {
      const bp = pt(0, 0, st.h + 0.06);
      ctx.fillStyle =
        v.kind === 'fire_rescue'
          ? Math.sin(v.beaconPhase * 2) > 0 ? '#EF4444' : '#38BDF8'
          : v.kind === 'deice'
          ? '#67E8F9'
          : '#FFD866';
      ctx.beginPath();
      ctx.arc(bp.x, bp.y, v.kind === 'fire_rescue' || v.kind === 'deice' ? 3.1 : 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawTransitLinks(ctx: CanvasRenderingContext2D, engine: GameEngine, dusk: number): void {
    const { taxi, bus, metro } = engine.transitLevels;
    if (metro > 0) {
      // Sleek elevated metro line glow running north of the terminal
      const a = worldToScreen(3.5, 1.1, 0.25);
      const b = worldToScreen(26.5, 1.1, 0.25);
      ctx.save();
      ctx.strokeStyle = dusk > 0.3 ? 'rgba(32, 212, 230, 0.55)' : 'rgba(14, 165, 233, 0.45)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      // Animated metro train gliding along track
      const t = (this.time * 0.16) % 1;
      const mx = 3.5 + t * 23;
      const mp = worldToScreen(mx, 1.1, 0.32);
      ctx.fillStyle = '#E0F2FE';
      ctx.strokeStyle = '#0B1437';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(mp.x, mp.y, 16, 4.5, 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    if (bus > 0 || taxi > 0) {
      const count = Math.min(4, Math.max(1, Math.floor((taxi + bus) / 2)));
      for (let i = 0; i < count; i++) {
        const t = ((this.time * (0.09 + i * 0.015) + i * 0.29) % 1);
        const wx = 4.2 + t * 21.5;
        const p = worldToScreen(wx, 1.65, 0.08);
        const isBus = bus > 0 && i % 2 === 0;
        ctx.fillStyle = isBus ? '#20D4E6' : '#F7B928';
        ctx.strokeStyle = '#0B1437';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.arc(p.x, p.y, isBus ? 3.2 : 2.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
  }

  private drawAircraft(
    ctx: CanvasRenderingContext2D,
    ac: Aircraft,
    isSelected: boolean,
    dusk: number,
    quality: GraphicsQuality
  ): void {
    const spec = AIRCRAFT_SPECS[ac.category];
    const groundPt = worldToScreen(ac.position.x, ac.position.y, 0);
    const pt = worldToScreen(ac.position.x, ac.position.y, ac.altitude);

    // True 3D-to-2:1-isometric basis vectors so wings, fuselage, engines, and tail
    // align EXACTLY with runways, taxiways, and gates at EVERY heading (zero skew/tilt!)
    const cosH = Math.cos(ac.heading);
    const sinH = Math.sin(ac.heading);
    const pitchRad = ac.pitch * 0.58;
    const cosP = Math.cos(pitchRad);
    const sinP = Math.sin(pitchRad);

    const k = 1 / 38; // world tiles per local unit
    const fwX = cosH * cosP * k;
    const fwY = sinH * cosP * k;
    const fwZ = sinP * k * 2.1; // vertical lift per forward unit when pitched
    const rtX = -sinH * k;
    const rtY = cosH * k;

    const onGround = ac.altitude < 0.45;
    const gearClear = onGround ? 5.2 : 0;

    // Project aircraft-local coordinates (forward f, right r, up u in px) into screen space
    const ptAt = (f: number, r: number, u = 0): Vec2 => {
      const wx = ac.position.x + f * fwX + r * rtX;
      const wy = ac.position.y + f * fwY + r * rtY;
      const wz = ac.altitude + f * fwZ + (u + gearClear) / 18;
      return worldToScreen(wx, wy, wz);
    };

    // Unpitched ground shadow projected flat onto z = 0
    const shScale = Math.max(0.45, 1 - ac.altitude * 0.048);
    const sunOffX = 0.14 + ac.altitude * 0.18;
    const sunOffY = 0.18 + ac.altitude * 0.12;
    const shAt = (f: number, r: number): Vec2 => {
      const wx = ac.position.x + sunOffX + (f * cosH - r * sinH) * k * shScale;
      const wy = ac.position.y + sunOffY + (f * sinH + r * cosH) * k * shScale;
      return worldToScreen(wx, wy, 0);
    };

    const len = 41 * spec.lengthScale;
    const wing = 40 * spec.wingSpanScale;
    const fuseW = len * 0.165;
    const fuseH = len * 0.185;
    const wingU = fuseH * 0.28; // low-wing vertical mounting height
    const tailU = fuseH * 0.92;
    const tailTopU = fuseH * 2.55;
    const lightsOn =
      dusk > 0.2 ||
      ac.state === 'landing' ||
      ac.state === 'taking_off' ||
      ac.state === 'taxi_to_runway';

    // Determine which wing faces the isometric camera (higher wx + wy is closer)
    const rightDotCam = rtX + rtY;
    const nearSide: -1 | 1 = rightDotCam >= 0 ? 1 : -1;
    const farSide: -1 | 1 = nearSide === 1 ? -1 : 1;

    // Helper for crisp isometric polygonal fill
    const poly = (pts: Vec2[], fill: string | CanvasGradient, stroke?: string, lw = 0.9) => {
      if (pts.length < 3) return;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = lw;
        ctx.stroke();
      }
    };

    // 1. Crisp unpitched isometric ground shadow
    if (quality !== 'performance') {
      const shCol = `rgba(8, 16, 43, ${Math.max(0.11, 0.34 - ac.altitude * 0.025)})`;
      // Shadow fuselage
      poly(
        [
          shAt(len * 0.9, 0),
          shAt(len * 0.45, -fuseW),
          shAt(-len * 0.52, -fuseW * 0.85),
          shAt(-len * 0.92, 0),
          shAt(-len * 0.52, fuseW * 0.85),
          shAt(len * 0.45, fuseW),
        ],
        shCol
      );
      // Shadow swept wings
      poly(
        [
          shAt(len * 0.22, 0),
          shAt(-len * 0.2, -wing),
          shAt(-len * 0.36, -wing * 0.95),
          shAt(-len * 0.2, 0),
          shAt(-len * 0.36, wing * 0.95),
          shAt(-len * 0.2, wing),
        ],
        shCol
      );
      // Shadow horizontal tailplane
      poly(
        [
          shAt(-len * 0.56, 0),
          shAt(-len * 0.82, -wing * 0.37),
          shAt(-len * 0.92, -wing * 0.34),
          shAt(-len * 0.76, 0),
          shAt(-len * 0.92, wing * 0.34),
          shAt(-len * 0.82, wing * 0.37),
        ],
        shCol
      );
    }

    // 2. Selection halo ring & live action cue ring aligned cleanly flat on ground
    if (isSelected) {
      ctx.save();
      ctx.translate(groundPt.x, groundPt.y + 2);
      ctx.scale(1, 0.5);
      ctx.strokeStyle = '#20D4E6';
      ctx.lineWidth = 3.2;
      ctx.setLineDash([8, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, len * 1.12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    } else if (ac.state === 'incoming' || ac.specialTag === 'emergency') {
      const pulse = (this.time * 1.6) % 1;
      ctx.save();
      ctx.translate(pt.x, pt.y + 2);
      ctx.scale(1, 0.52);
      ctx.strokeStyle =
        ac.specialTag === 'emergency'
          ? `rgba(255, 72, 72, ${0.82 * (1 - pulse)})`
          : `rgba(32, 212, 230, ${0.75 * (1 - pulse)})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, len * (0.9 + pulse * 0.75), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 2b. Subtle wingtip condensation contrails during airborne climb/approach
    if (quality !== 'performance' && ac.altitude > 0.65 && (ac.state === 'taking_off' || ac.state === 'landing')) {
      ctx.save();
      for (const side of [-1, 1] as const) {
        const tip = ptAt(-len * 0.25, side * wing, wingU + 1.8);
        const trail = ptAt(-len * 1.9, side * wing * 1.01, wingU + 1.2);
        const tg = ctx.createLinearGradient(tip.x, tip.y, trail.x, trail.y);
        tg.addColorStop(0, 'rgba(244, 247, 252, 0.52)');
        tg.addColorStop(1, 'rgba(244, 247, 252, 0)');
        ctx.strokeStyle = tg;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(tip.x, tip.y);
        ctx.lineTo(trail.x, trail.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 3. Forward landing/taxi headlight cone along exact runway axis
    if (lightsOn && quality === 'high' && ac.state !== 'servicing' && ac.state !== 'docking') {
      const pNose = ptAt(len * 0.78, 0, -gearClear + 1);
      const pL = ptAt(len * 2.3, -wing * 0.28, -gearClear);
      const pR = ptAt(len * 2.3, wing * 0.28, -gearClear);
      const midX = (pL.x + pR.x) / 2;
      const midY = (pL.y + pR.y) / 2;
      const beamGrad = ctx.createLinearGradient(pNose.x, pNose.y, midX, midY);
      beamGrad.addColorStop(0, `rgba(255, 245, 200, ${dusk > 0.25 ? 0.34 : 0.14})`);
      beamGrad.addColorStop(1, 'rgba(255, 245, 200, 0)');
      poly([pNose, pL, pR], beamGrad);
    }

    // Helper: draw one swept wing half + leading-edge slat + flap fairings + raked winglet
    const drawWingHalf = (side: -1 | 1) => {
      const rootF = ptAt(len * 0.25, side * fuseW * 0.45, wingU);
      const rootMid = ptAt(len * 0.18, side * fuseW * 0.92, wingU);
      const tipF = ptAt(-len * 0.2, side * wing, wingU + 1.8);
      const tipB = ptAt(-len * 0.35, side * wing * 0.95, wingU + 1.6);
      const trailMid = ptAt(-len * 0.32, side * wing * 0.8, wingU + 1.3);
      const rootB = ptAt(-len * 0.24, side * fuseW * 0.85, wingU);

      const wGrad = ctx.createLinearGradient(rootMid.x, rootMid.y, tipF.x, tipF.y);
      wGrad.addColorStop(0, '#F8FAFF');
      wGrad.addColorStop(0.5, '#DCE6F3');
      wGrad.addColorStop(1, '#AEBDD4');
      poly([rootF, rootMid, tipF, tipB, trailMid, rootB], wGrad, '#0B1437', 0.95);

      // Leading edge metallic slat shine
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(rootMid.x, rootMid.y);
      ctx.lineTo(tipF.x, tipF.y);
      ctx.stroke();

      // Flap seam panel line
      const flA = ptAt(-len * 0.15, side * fuseW * 1.05, wingU + 0.1);
      const flB = ptAt(-len * 0.29, side * wing * 0.84, wingU + 1.3);
      ctx.strokeStyle = 'rgba(15, 27, 76, 0.36)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(flA.x, flA.y);
      ctx.lineTo(flB.x, flB.y);
      ctx.stroke();

      // 3 flap track fairing canoes
      [0.32, 0.52, 0.72].forEach((pos) => {
        const cf = len * (0.04 - pos * 0.33);
        const cr = side * wing * pos;
        const cu = wingU + pos * 1.2 - 0.8;
        poly(
          [
            ptAt(cf + 4.5, cr - 1.1, cu),
            ptAt(cf + 4.5, cr + 1.1, cu),
            ptAt(cf - 4.5, cr + 1.1, cu),
            ptAt(cf - 4.5, cr - 1.1, cu),
          ],
          '#E6EDF7',
          '#1E293B',
          0.55
        );
      });

      // Vertical raked winglet rising upward in airline tail color
      poly(
        [
          ptAt(-len * 0.2, side * wing, wingU + 1.8),
          ptAt(-len * 0.3, side * (wing + 2.8), wingU + 8.2),
          ptAt(-len * 0.39, side * (wing + 1.6), wingU + 6.4),
          ptAt(-len * 0.35, side * wing * 0.95, wingU + 1.6),
        ],
        ac.livery.tail,
        '#0B1437',
        0.75
      );
    };

    // Helper: draw engine nacelle (turbofan or turboprop) mounted under wing
    const drawEngine = (side: -1 | 1) => {
      const er = side * wing * 0.35;
      const eu = wingU - 2.6;
      if (spec.engineType === 'prop') {
        const ef = len * 0.05;
        poly(
          [
            ptAt(ef + 7, er - 2.6, eu + 2.5),
            ptAt(ef + 7, er + 2.6, eu + 2.5),
            ptAt(ef - 7, er + 2.4, eu + 2.3),
            ptAt(ef - 7, er - 2.4, eu + 2.3),
          ],
          ac.livery.engine,
          '#0B1437',
          0.8
        );
        // Spinning propeller disc oriented perpendicular to fuselage
        const pTop = ptAt(ef + 8.2, er, eu + 9.2);
        const pBot = ptAt(ef + 8.2, er, eu - 4.2);
        const pL = ptAt(ef + 8.2, er - 6.8, eu + 2.5);
        const pR = ptAt(ef + 8.2, er + 6.8, eu + 2.5);
        ctx.strokeStyle = 'rgba(244, 247, 252, 0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(pTop.x, pTop.y);
        ctx.lineTo(pBot.x, pBot.y);
        ctx.moveTo(pL.x, pL.y);
        ctx.lineTo(pR.x, pR.y);
        ctx.stroke();
      } else {
        const ef = len * 0.05;
        const ehLen = spec.engineType === 'jet_wide' ? 8.8 : 7.0;
        const eRad = spec.engineType === 'jet_wide' ? 3.8 : 3.1;

        // Exhaust heat shimmer cone during takeoff
        if (ac.state === 'taking_off' && quality !== 'performance') {
          const ex0 = ptAt(ef - ehLen, er, eu);
          const ex1 = ptAt(ef - ehLen * 2.5, er - eRad, eu);
          const ex2 = ptAt(ef - ehLen * 2.5, er + eRad, eu);
          const exGrad = ctx.createLinearGradient(ex0.x, ex0.y, (ex1.x + ex2.x) / 2, (ex1.y + ex2.y) / 2);
          exGrad.addColorStop(0, 'rgba(32, 212, 230, 0.5)');
          exGrad.addColorStop(1, 'rgba(247, 185, 40, 0)');
          poly([ex0, ex1, ex2], exGrad);
        }

        // Pylon strut connecting nacelle up to wing
        poly(
          [
            ptAt(ef + ehLen * 0.5, er, eu + eRad * 0.6),
            ptAt(ef - ehLen * 0.6, er, eu + eRad * 0.6),
            ptAt(ef - ehLen * 0.6, er, wingU),
            ptAt(ef + ehLen * 0.5, er, wingU),
          ],
          '#94A3B8'
        );

        // Engine metallic exhaust cone
        poly(
          [
            ptAt(ef - ehLen, er - eRad * 0.65, eu),
            ptAt(ef - ehLen * 1.45, er, eu),
            ptAt(ef - ehLen, er + eRad * 0.65, eu),
          ],
          '#475569'
        );

        // Lower shaded cylinder hull + upper bright hull
        poly(
          [
            ptAt(ef + ehLen, er - eRad, eu - eRad * 0.8),
            ptAt(ef + ehLen, er + eRad, eu - eRad * 0.8),
            ptAt(ef - ehLen, er + eRad * 0.88, eu - eRad * 0.7),
            ptAt(ef - ehLen, er - eRad * 0.88, eu - eRad * 0.7),
          ],
          ac.livery.engine,
          '#0B1437',
          0.75
        );
        poly(
          [
            ptAt(ef + ehLen, er - eRad, eu + eRad * 0.7),
            ptAt(ef + ehLen, er + eRad, eu + eRad * 0.7),
            ptAt(ef - ehLen, er + eRad * 0.88, eu + eRad * 0.6),
            ptAt(ef - ehLen, er - eRad * 0.88, eu + eRad * 0.6),
          ],
          '#F8FAFC',
          '#0B1437',
          0.75
        );
        // Livery cowling accent ring
        poly(
          [
            ptAt(ef + ehLen * 0.55, er - eRad, eu + eRad * 0.75),
            ptAt(ef + ehLen * 0.55, er + eRad, eu + eRad * 0.75),
            ptAt(ef + ehLen * 0.25, er + eRad, eu + eRad * 0.75),
            ptAt(ef + ehLen * 0.25, er - eRad, eu + eRad * 0.75),
          ],
          ac.livery.tail
        );
        // Dark fan intake face when visible
        const inPt = ptAt(ef + ehLen, er, eu);
        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.ellipse(inPt.x, inPt.y, eRad * 0.72, eRad * 0.82, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    };

    // Helper: draw horizontal tail stabilizer half
    const drawHStab = (side: -1 | 1) => {
      const sGrad = ctx.createLinearGradient(
        ptAt(-len * 0.56, 0, tailU).x,
        ptAt(-len * 0.56, 0, tailU).y,
        ptAt(-len * 0.84, side * wing * 0.38, tailU + 0.8).x,
        ptAt(-len * 0.84, side * wing * 0.38, tailU + 0.8).y
      );
      sGrad.addColorStop(0, '#F1F5F9');
      sGrad.addColorStop(1, '#B8C6DB');
      poly(
        [
          ptAt(-len * 0.56, side * fuseW * 0.22, tailU),
          ptAt(-len * 0.81, side * wing * 0.38, tailU + 1.0),
          ptAt(-len * 0.92, side * wing * 0.34, tailU + 1.0),
          ptAt(-len * 0.77, side * fuseW * 0.14, tailU),
        ],
        sGrad,
        '#0B1437',
        0.85
      );
    };

    // Painter's order: FAR wing & stabilizer -> landing gear -> fuselage -> NEAR wing & engine -> vertical tailfin
    drawWingHalf(farSide);
    drawEngine(farSide);
    drawHStab(farSide);

    // 4. Grounded landing gear struts & tires touching exact tarmac (u = -gearClear)
    if (onGround) {
      const drawGear = (f: number, r: number, topU: number) => {
        const gTop = ptAt(f, r, topU);
        const gBot = ptAt(f, r, -gearClear);
        ctx.strokeStyle = '#64748B';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(gTop.x, gTop.y);
        ctx.lineTo(gBot.x, gBot.y);
        ctx.stroke();
        ctx.fillStyle = '#0B1220';
        ctx.beginPath();
        ctx.ellipse(gBot.x, gBot.y, 3.0, 2.0, 0, 0, Math.PI * 2);
        ctx.fill();
      };
      drawGear(len * 0.58, 0, 1.5);
      drawGear(-len * 0.06, -wing * 0.2, wingU);
      drawGear(-len * 0.06, wing * 0.2, wingU);
    }

    // 5. Fuselage body (true 3D capsule lofted along isometric heading)
    const bellyU = fuseH * 0.12;
    const midU = fuseH * 0.65;
    const crownU = fuseH * 1.15;

    // Far-side lower/upper fuselage skin & belly
    poly(
      [
        ptAt(len * 0.9, 0, midU * 0.75),
        ptAt(len * 0.52, nearSide * fuseW * 0.95, bellyU),
        ptAt(-len * 0.45, nearSide * fuseW * 0.85, bellyU),
        ptAt(-len * 0.92, 0, tailU),
        ptAt(-len * 0.45, farSide * fuseW * 0.85, bellyU),
        ptAt(len * 0.52, farSide * fuseW * 0.95, bellyU),
      ],
      '#94A8C4',
      '#0B1437',
      0.95
    );

    // Camera-facing vertical fuselage sidewall (clean crisp livery side!)
    const sideGrad = ctx.createLinearGradient(
      ptAt(0, nearSide * fuseW, crownU).x,
      ptAt(0, nearSide * fuseW, crownU).y,
      ptAt(0, nearSide * fuseW, bellyU).x,
      ptAt(0, nearSide * fuseW, bellyU).y
    );
    sideGrad.addColorStop(0, '#FFFFFF');
    sideGrad.addColorStop(0.45, ac.livery.fuselage);
    sideGrad.addColorStop(1, '#A6B7CF');
    poly(
      [
        ptAt(len * 0.9, 0, midU * 0.8),
        ptAt(len * 0.52, nearSide * fuseW, midU + fuseH * 0.22),
        ptAt(-len * 0.46, nearSide * fuseW * 0.86, midU + fuseH * 0.2),
        ptAt(-len * 0.92, 0, tailU + 0.5),
        ptAt(-len * 0.46, nearSide * fuseW * 0.82, bellyU),
        ptAt(len * 0.52, nearSide * fuseW * 0.92, bellyU),
      ],
      sideGrad,
      '#0B1437',
      0.95
    );

    // Glossy top fuselage crown deck
    const crownGrad = ctx.createLinearGradient(
      ptAt(0, farSide * fuseW * 0.65, crownU).x,
      ptAt(0, farSide * fuseW * 0.65, crownU).y,
      ptAt(0, nearSide * fuseW * 0.65, crownU).x,
      ptAt(0, nearSide * fuseW * 0.65, crownU).y
    );
    crownGrad.addColorStop(0, '#DCE6F5');
    crownGrad.addColorStop(0.48, '#FFFFFF');
    crownGrad.addColorStop(1, '#EEF4FC');
    poly(
      [
        ptAt(len * 0.9, 0, midU * 0.85),
        ptAt(len * 0.54, farSide * fuseW * 0.82, crownU * 0.88),
        ptAt(-len * 0.46, farSide * fuseW * 0.72, crownU * 0.88),
        ptAt(-len * 0.92, 0, tailU + 0.6),
        ptAt(-len * 0.46, nearSide * fuseW * 0.72, crownU * 0.88),
        ptAt(len * 0.54, nearSide * fuseW * 0.82, crownU * 0.88),
      ],
      crownGrad,
      '#0B1437',
      0.95
    );

    // Dual-tone airline cheatline along camera-facing side
    poly(
      [
        ptAt(len * 0.62, nearSide * fuseW * 0.94, midU - 0.5),
        ptAt(-len * 0.55, nearSide * fuseW * 0.86, midU - 0.4),
        ptAt(-len * 0.55, nearSide * fuseW * 0.86, midU - 2.1),
        ptAt(len * 0.62, nearSide * fuseW * 0.94, midU - 2.2),
      ],
      ac.livery.stripe
    );
    poly(
      [
        ptAt(len * 0.6, nearSide * fuseW * 0.94, midU - 2.3),
        ptAt(-len * 0.54, nearSide * fuseW * 0.86, midU - 2.2),
        ptAt(-len * 0.54, nearSide * fuseW * 0.86, midU - 3.3),
        ptAt(len * 0.6, nearSide * fuseW * 0.94, midU - 3.4),
      ],
      ac.livery.accent
    );

    // Wrap-around 4-pane cockpit windshield
    poly(
      [
        ptAt(len * 0.77, 0, midU + 1.2),
        ptAt(len * 0.62, -fuseW * 0.62, midU + 2.4),
        ptAt(len * 0.54, -fuseW * 0.5, crownU * 0.86),
        ptAt(len * 0.66, 0, crownU * 0.85),
        ptAt(len * 0.54, fuseW * 0.5, crownU * 0.86),
        ptAt(len * 0.62, fuseW * 0.62, midU + 2.4),
      ],
      '#0B163B',
      '#6ADAF0',
      0.85
    );

    // Cabin windows along visible sidewall (warm amber glow at dusk)
    const winCount = ac.category === 'medium' ? 12 : ac.category === 'narrow' ? 9 : 6;
    ctx.fillStyle = dusk > 0.25 ? '#FFD866' : '#13245B';
    for (let i = 0; i < winCount; i++) {
      const wx = len * 0.36 - i * ((len * 0.72) / winCount);
      const wp = ptAt(wx, nearSide * fuseW * 0.92, midU + 0.9);
      ctx.beginPath();
      ctx.arc(wp.x, wp.y, 1.35, 0, Math.PI * 2);
      ctx.fill();
    }

    // Near horizontal stabilizer & near swept wing + engine
    drawHStab(nearSide);
    drawWingHalf(nearSide);
    drawEngine(nearSide);

    // 6. Tall vertical tailfin rising STRAIGHT UP vertically (+u axis!)
    const finBaseF = ptAt(-len * 0.42, 0, crownU * 0.88);
    const finTopF = ptAt(-len * 0.82, 0, tailTopU);
    const finTopB = ptAt(-len * 0.95, 0, tailTopU - 1.2);
    const finBaseB = ptAt(-len * 0.9, 0, tailU + 0.6);
    poly([finBaseF, finTopF, finTopB, finBaseB], ac.livery.tail, '#0B1437', 1.0);

    // Diagonal livery accent stripe on vertical tailfin
    poly(
      [
        ptAt(-len * 0.58, 0, crownU * 0.92),
        ptAt(-len * 0.84, 0, tailTopU - 2.6),
        ptAt(-len * 0.89, 0, tailTopU - 4.8),
        ptAt(-len * 0.68, 0, crownU * 0.86),
      ],
      ac.livery.accent
    );

    // 7. Navigation lights (port red, starboard green), belly beacon & tail strobe
    const portTip = ptAt(-len * 0.22, -wing, wingU + 2.0);
    const stbdTip = ptAt(-len * 0.22, wing, wingU + 2.0);
    ctx.fillStyle = '#FF3B3B';
    ctx.beginPath();
    ctx.arc(portTip.x, portTip.y, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#22E58B';
    ctx.beginPath();
    ctx.arc(stbdTip.x, stbdTip.y, 2.2, 0, Math.PI * 2);
    ctx.fill();

    if (quality === 'high' && dusk > 0.2) {
      ctx.fillStyle = 'rgba(255, 59, 59, 0.34)';
      ctx.beginPath();
      ctx.arc(portTip.x, portTip.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(34, 229, 139, 0.34)';
      ctx.beginPath();
      ctx.arc(stbdTip.x, stbdTip.y, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    if (Math.sin(ac.beaconPhase) > 0.7) {
      const sp = ptAt(-len * 0.94, 0, tailU + 1.0);
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    if (Math.sin(ac.beaconPhase + 1.8) > 0.65) {
      const bp = ptAt(-len * 0.05, 0, crownU + 0.5);
      ctx.fillStyle = '#FF3B3B';
      ctx.beginPath();
      ctx.arc(bp.x, bp.y, 2.0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Floating crisp flight tag above aircraft (includes HOLD, Priority & Maintenance cues!)
    const showBadge =
      ac.state !== 'departed' &&
      (isSelected ||
        ac.waitingForClearance ||
        ac.priority ||
        ac.maintenanceCondition < 65 ||
        ac.state === 'incoming' ||
        ac.state === 'ready_departure' ||
        ac.state === 'servicing');

    if (showBadge) {
      const badgeColor =
        ac.specialTag === 'emergency'
          ? '#FF6B6B'
          : ac.specialTag === 'vip'
          ? '#FFD866'
          : ac.waitingForClearance
          ? '#F57B20'
          : ac.state === 'ready_departure'
          ? '#F7B928'
          : ac.state === 'incoming'
          ? '#20D4E6'
          : '#F4F7FC';

      const ty = pt.y - 32 - (isSelected ? 4 : 0);
      ctx.save();
      ctx.font = '700 10px "Barlow Condensed", sans-serif';
      const prefix =
        ac.specialTag === 'emergency'
          ? 'SOS '
          : ac.specialTag === 'vip'
          ? 'VIP '
          : ac.priority
          ? '★ '
          : '';
      const suffix = ac.isHeld
        ? ' HOLD'
        : ac.clearanceStatus === 'pending_approval'
        ? ac.state === 'incoming'
          ? ' • مجوز؟'
          : ' • باند؟'
        : ac.clearanceStatus === 'awaiting_departure'
        ? ' • خروج؟'
        : ac.waitingForClearance
        ? ' HOLD'
        : ac.maintenanceCondition < 65
        ? ' !'
        : '';
      const label = `${prefix}${ac.flightNumber}${suffix}`;
      const w = ctx.measureText(label).width + 12;
      ctx.fillStyle = 'rgba(11, 20, 55, 0.92)';
      ctx.strokeStyle = badgeColor;
      ctx.lineWidth = isSelected || ac.waitingForClearance || ac.specialTag ? 1.8 : 1;
      ctx.beginPath();
      ctx.roundRect(pt.x - w / 2, ty - 9, w, 16, 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = badgeColor;
      ctx.textAlign = 'center';
      ctx.fillText(label, pt.x, ty + 2.5);
      ctx.restore();

      // Tiny service progress bar while servicing at gate
      if (ac.state === 'servicing') {
        const avg =
          (ac.services.passengers_out +
            ac.services.baggage +
            ac.services.refuel +
            ac.services.cabin +
            ac.services.passengers_in) /
          5;
        ctx.fillStyle = 'rgba(11, 20, 55, 0.85)';
        ctx.fillRect(pt.x - 19, ty + 9, 38, 4);
        ctx.fillStyle = ac.maintenanceInProgress ? '#60A5FA' : '#20D4E6';
        ctx.fillRect(pt.x - 19, ty + 9, 38 * avg, 4);
      }
    }
  }

  private drawTrafficOverlays(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    // Rotating translucent ATC Tower radar sweep cone (lightweight, zero shadowBlur)
    const radarCenter = worldToScreen(
      MAP_BUILDINGS.atcTower.x + MAP_BUILDINGS.atcTower.w / 2,
      MAP_BUILDINGS.atcTower.y + MAP_BUILDINGS.atcTower.h / 2,
      0.12
    );
    const sweepAngle = (this.time * 0.95) % (Math.PI * 2);
    const sweepRadius = 210;
    ctx.save();
    ctx.translate(radarCenter.x, radarCenter.y);
    ctx.scale(1, 0.5);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, sweepRadius, sweepAngle - 0.38, sweepAngle);
    ctx.closePath();
    ctx.fillStyle = 'rgba(32, 212, 230, 0.08)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(32, 212, 230, 0.22)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(sweepAngle) * sweepRadius, Math.sin(sweepAngle) * sweepRadius);
    ctx.stroke();
    ctx.restore();

    // Live runway status beacon bars (green=free, amber=occupied, red=closed)
    for (const rwy of engine.runwaySystem.runways) {
      if (!rwy.unlocked) continue;
      const isNS = rwy.orientation === 'NS';
      const beaconColor = rwy.closedForMaintenance
        ? '#EF4444'
        : rwy.occupiedBy
        ? '#F59E0B'
        : '#10B981';
      if (isNS) {
        const xc = rwy.xCenter ?? (rwy.xStart + rwy.xEnd) / 2;
        const ys = rwy.yStart ?? rwy.y - 6;
        drawIsoRect(ctx, xc - 0.85, ys - 0.48, 1.7, 0.22, 0.05, beaconColor);
      } else {
        drawIsoRect(ctx, rwy.xStart - 0.48, rwy.y - 0.85, 0.22, 1.7, 0.05, beaconColor);
      }
    }

    // Highlight occupied taxiway edges softly in warm orange
    const occupied = engine.taxiwaySystem.getOccupiedEdgesSnapshot();
    for (const seg of occupied) {
      const a = worldToScreen(seg.from.x, seg.from.y);
      const b = worldToScreen(seg.to.x, seg.to.y);
      ctx.strokeStyle = 'rgba(245, 123, 32, 0.42)';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }

    // Holding-pattern oval ring & glide-slope approach vector lines
    let hasIncoming = false;
    for (const ac of engine.aircraftSystem.aircraft) {
      if (ac.state === 'incoming') {
        hasIncoming = true;
        // Subtle altitude beacon on waiting aircraft
        const ap = worldToScreen(ac.position.x, ac.position.y, ac.altitude);
        const pulse = 0.45 + 0.35 * Math.sin(this.time * 4 + ac.beaconPhase);
        ctx.save();
        ctx.strokeStyle = `rgba(247, 185, 40, ${pulse * 0.55})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(ap.x, ap.y, 13 + pulse * 5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (ac.state === 'landing' && ac.assignedRunwayId) {
        const rwy = engine.runwaySystem.runways.find((r) => r.id === ac.assignedRunwayId);
        if (!rwy) continue;
        const isNS = rwy.orientation === 'NS';
        const offCenter = isNS
          ? Math.abs(ac.position.x - (rwy.xCenter ?? (rwy.xStart + rwy.xEnd) / 2)) > 0.6
          : Math.abs(ac.position.y - rwy.y) > 0.6;
        if (offCenter) {
          const fromPt = worldToScreen(ac.position.x, ac.position.y, ac.altitude);
          const fixPt = isNS
            ? worldToScreen(rwy.xCenter ?? (rwy.xStart + rwy.xEnd) / 2, rwy.yStart ?? rwy.y - 6, 0.15)
            : worldToScreen(rwy.xStart, rwy.y, 0.15);
          ctx.save();
          ctx.strokeStyle = 'rgba(32, 212, 230, 0.5)';
          ctx.lineWidth = 2;
          ctx.setLineDash([8, 6]);
          ctx.lineDashOffset = -this.time * 28;
          ctx.beginPath();
          ctx.moveTo(fromPt.x, fromPt.y);
          ctx.lineTo(fixPt.x, fixPt.y);
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    if (hasIncoming) {
      const holdCx = -8.5;
      const holdCy = 7.2;
      const holdRx = 5.4;
      const holdRy = 4.1;
      const segs = 28;
      const pulseAlpha = 0.24 + 0.14 * Math.sin(this.time * 2.6);
      ctx.save();
      ctx.strokeStyle = `rgba(32, 212, 230, ${pulseAlpha})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 8]);
      ctx.lineDashOffset = -this.time * 22;
      ctx.beginPath();
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        const p = worldToScreen(holdCx + Math.cos(a) * holdRx, holdCy + Math.sin(a) * holdRy, 4.3);
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Draw selected aircraft's active taxiway route
    const sel = engine.selectedAircraftId
      ? engine.aircraftSystem.getById(engine.selectedAircraftId)
      : undefined;
    if (sel && sel.path.length > 0) {
      ctx.save();
      ctx.strokeStyle = sel.waitingForClearance ? '#F57B20' : '#20D4E6';
      ctx.lineWidth = 3.2;
      ctx.setLineDash([7, 6]);
      ctx.lineDashOffset = -this.time * 24;
      const start = worldToScreen(sel.position.x, sel.position.y);
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      for (const wp of sel.path) {
        const p = worldToScreen(wp.x, wp.y);
        ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawConstructionPreview(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    const tool = engine.constructionTool;
    if (tool.mode === 'none') return;

    if (tool.mode === 'place_runway' && tool.hoverWorld) {
      const rect = engine.getProposedRunwayRect(
        tool.orientation,
        tool.lengthTiles,
        tool.hoverWorld
      );
      const fill = tool.valid ? 'rgba(16, 185, 129, 0.34)' : 'rgba(239, 68, 68, 0.34)';
      const stroke = tool.valid ? '#34D399' : '#F87171';
      drawIsoRect(ctx, rect.x, rect.y, rect.w, rect.h, 0.08, fill, stroke, 2.6);

      // Dashed centerline preview
      ctx.save();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 8]);
      const pA =
        tool.orientation === 'NS'
          ? worldToScreen(tool.hoverWorld.x, rect.y + 1.2, 0.1)
          : worldToScreen(rect.x + 1.2, tool.hoverWorld.y, 0.1);
      const pB =
        tool.orientation === 'NS'
          ? worldToScreen(tool.hoverWorld.x, rect.y + rect.h - 1.2, 0.1)
          : worldToScreen(rect.x + rect.w - 1.2, tool.hoverWorld.y, 0.1);
      ctx.beginPath();
      ctx.moveTo(pA.x, pA.y);
      ctx.lineTo(pB.x, pB.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Floating status label above proposed runway
      const center = worldToScreen(tool.hoverWorld.x, tool.hoverWorld.y, 1.3);
      const label = tool.valid
        ? `آماده احداث · ${formatPersianNumber(tool.lengthTiles)} تایل · ${formatPersianNumber(tool.cost)} اعتبار`
        : tool.reasonFa ?? 'مکان نامعتبر';
      ctx.font = '700 12px "Vazirmatn", sans-serif';
      const tw = Math.max(150, ctx.measureText(label).width + 24);
      ctx.fillStyle = tool.valid ? 'rgba(6, 78, 59, 0.92)' : 'rgba(127, 29, 29, 0.92)';
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(center.x - tw / 2, center.y - 16, tw, 30, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, center.x, center.y - 1);
      ctx.restore();
    }

    if (tool.mode === 'place_building' && tool.hoverWorld) {
      const def = PLACEABLE_BUILDING_DEFS.find((d) => d.kind === tool.kind);
      if (def) {
        const w = tool.rotation === 0 ? def.w : def.h;
        const h = tool.rotation === 0 ? def.h : def.w;
        const x = tool.hoverWorld.x;
        const y = tool.hoverWorld.y;

        // Tactical checkered build grid around the cursor so placement feels surgical like Clash of Clans
        ctx.save();
        for (let gx = -3; gx <= w + 2; gx++) {
          for (let gy = -3; gy <= h + 2; gy++) {
            const dist = Math.hypot(gx - w / 2 + 0.5, gy - h / 2 + 0.5);
            if (dist > Math.max(w, h) + 2.8) continue;
            const alpha = Math.max(0.04, 0.22 - dist * 0.032);
            drawIsoRect(
              ctx,
              x + gx,
              y + gy,
              1,
              1,
              0.03,
              (gx + gy) % 2 === 0 ? `rgba(255,255,255,${alpha * 0.45})` : 'transparent',
              `rgba(103, 232, 249, ${alpha})`,
              0.65
            );
          }
        }
        ctx.restore();

        // Glowing Green/Red validity footprint cushion
        const fill = tool.valid ? 'rgba(16, 185, 129, 0.38)' : 'rgba(239, 68, 68, 0.42)';
        const stroke = tool.valid ? '#34D399' : '#F87171';
        const pulse = 0.08 + 0.04 * Math.sin(this.time * 7);
        drawIsoRect(ctx, x - 0.12, y - 0.12, w + 0.24, h + 0.24, 0.06, fill, stroke, 2.8);

        // Ground shadow under lifted ghost building
        drawIsoRect(ctx, x + 0.15, y + 0.15, w - 0.1, h - 0.1, 0.05, 'rgba(0,0,0,0.28)');

        // Render translucent lifted 3D building ghost
        const ghost: PlacedBuilding = {
          id: 'ghost',
          kind: tool.kind,
          x,
          y: y - pulse,
          w,
          h,
          level: 1,
          rotation: tool.rotation,
          stored: 0,
          buildRemainingSec: 0,
          buildTotalSec: 0,
          targetLevel: 1,
          placedAtMs: 0,
        };
        ctx.save();
        ctx.globalAlpha = tool.valid ? 0.92 : 0.68;
        this.drawPlacedBuilding(ctx, ghost, 0, true, 1, 0.22);
        ctx.restore();

        // Floating crisp validity banner above ghost
        const center = worldToScreen(x + w / 2, y + h / 2, 2.85);
        const label = tool.valid
          ? tool.moveId
            ? 'آماده جابجایی · تایید بزنید'
            : `${def.nameFa} · ${formatPersianNumber(tool.cost)} اعتبار`
          : tool.reasonFa ?? 'مکان نامعتبر';
        ctx.save();
        ctx.font = '800 12px "Vazirmatn", sans-serif';
        const tw = Math.max(148, ctx.measureText(label).width + 26);
        ctx.fillStyle = tool.valid ? 'rgba(6, 78, 59, 0.94)' : 'rgba(127, 29, 29, 0.94)';
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(center.x - tw / 2, center.y - 16, tw, 30, 9);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, center.x, center.y - 1);
        ctx.restore();
      }
    }

    if (tool.mode === 'place_taxiway') {
      // Draw snap node rings across the airport so player sees valid connection points
      ctx.save();
      for (const n of engine.taxiwaySystem.getNodeEntries()) {
        const sp = worldToScreen(n.pos.x, n.pos.y, 0.06);
        ctx.fillStyle = 'rgba(32, 212, 230, 0.25)';
        ctx.strokeStyle = '#20D4E6';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      if (tool.anchorWorld && tool.hoverWorld) {
        const segCheck = engine.validateTaxiwaySegment(tool.anchorWorld, tool.hoverWorld);
        const a = worldToScreen(tool.anchorWorld.x, tool.anchorWorld.y, 0.08);
        const b = worldToScreen(tool.hoverWorld.x, tool.hoverWorld.y, 0.08);
        ctx.strokeStyle = segCheck.valid ? '#34D399' : '#F87171';
        ctx.lineWidth = 5.5;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.setLineDash([]);
        if (!segCheck.valid && segCheck.reasonFa) {
          const midX = (a.x + b.x) / 2;
          const midY = (a.y + b.y) / 2 - 20;
          ctx.font = 'bold 11px Vazirmatn, sans-serif';
          const tw = ctx.measureText(segCheck.reasonFa).width;
          ctx.fillStyle = 'rgba(42, 12, 20, 0.92)';
          ctx.strokeStyle = '#F87171';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.roundRect(midX - tw / 2 - 10, midY - 12, tw + 20, 22, 8);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FECACA';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(segCheck.reasonFa, midX, midY - 1);
        }
      } else if (tool.anchorWorld) {
        const a = worldToScreen(tool.anchorWorld.x, tool.anchorWorld.y, 0.1);
        ctx.strokeStyle = '#F7B928';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(a.x, a.y, 9, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private drawWeatherOverlay(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    weather: GameEngine['weather'],
    quality: GraphicsQuality
  ): void {
    if (weather === 'clear') return;
    if (weather === 'cloudy') {
      ctx.fillStyle = 'rgba(15, 27, 76, 0.08)';
      ctx.fillRect(0, 0, width, height);
      return;
    }
    if (weather === 'fog') {
      if (this.cachedFogGrad) {
        ctx.fillStyle = this.cachedFogGrad;
        ctx.fillRect(0, 0, width, height);
      } else {
        ctx.fillStyle = 'rgba(210, 224, 236, 0.34)';
        ctx.fillRect(0, 0, width, height);
      }
      if (quality !== 'performance') {
        ctx.fillStyle = 'rgba(230, 240, 248, 0.14)';
        for (let i = 0; i < 6; i++) {
          const fx = ((i * 290 + this.time * (18 + i * 3)) % (width + 380)) - 190;
          const fy = 80 + (i % 3) * (height * 0.28);
          ctx.beginPath();
          ctx.ellipse(fx, fy, 200, 62, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      return;
    }
    if (weather === 'snow') {
      ctx.fillStyle = 'rgba(214, 232, 250, 0.12)';
      ctx.fillRect(0, 0, width, height);
      if (quality === 'performance') return;
      const flakes = quality === 'balanced' ? 42 : 76;
      ctx.fillStyle = 'rgba(244, 250, 255, 0.78)';
      ctx.beginPath();
      for (let i = 0; i < flakes; i++) {
        const seed = i * 83.7;
        const x = ((seed * 11 + this.time * (22 + (i % 4) * 7) + Math.sin(this.time + i) * 18) % (width + 60)) - 30;
        const y = ((seed * 5 + this.time * (48 + (i % 5) * 10)) % (height + 40)) - 20;
        const r = 1.2 + (i % 3) * 0.75;
        ctx.moveTo(x + r, y);
        ctx.arc(x, y, r, 0, Math.PI * 2);
      }
      ctx.fill();
      return;
    }
    // Gentle rain streaks + animated puddle ripple rings
    ctx.fillStyle = 'rgba(12, 24, 62, 0.16)';
    ctx.fillRect(0, 0, width, height);
    if (quality === 'performance') return;
    const dropCount = quality === 'balanced' ? 48 : 88;
    ctx.strokeStyle = 'rgba(205, 236, 255, 0.34)';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    for (let i = 0; i < dropCount; i++) {
      const seed = i * 97.3;
      const x = ((seed * 13 + this.time * 185) % (width + 120)) - 60;
      const y = ((seed * 7 + this.time * 540) % (height + 80)) - 40;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 7, y + 19);
    }
    ctx.stroke();

    if (quality === 'high') {
      ctx.strokeStyle = 'rgba(190, 232, 255, 0.24)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 12; i++) {
        const phase = ((this.time * 1.4 + i * 0.43) % 1);
        const rx = ((i * 211) % Math.max(100, width - 80)) + 40;
        const ry = ((i * 173) % Math.max(100, height - 180)) + 120;
        ctx.globalAlpha = 1 - phase;
        ctx.beginPath();
        ctx.ellipse(rx, ry, 4 + phase * 18, 2 + phase * 7, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  }

  private drawParticles(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    for (const p of engine.particles) {
      const pt = worldToScreen(p.x, p.y, p.z);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = p.alpha;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  private drawObstacle(ctx: CanvasRenderingContext2D, obs: ObstacleItem): void {
    const p = worldToScreen(obs.x, obs.y, 0);
    if (obs.kind === 'crate') {
      drawIsoBox(ctx, obs.x - 0.35, obs.y - 0.35, 0.7, 0.7, 0, 0.62, '#D99B52', '#B47632', '#8B5720', '#0B1437');
      drawIsoRect(ctx, obs.x - 0.25, obs.y - 0.25, 0.5, 0.5, 0.63, '#E8B878', '#8B5720', 0.8);
    } else if (obs.kind === 'rock') {
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(p.x + 2, p.y + 3, 16, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#64748B';
      ctx.beginPath();
      ctx.moveTo(p.x - 14, p.y + 2);
      ctx.lineTo(p.x - 6, p.y - 11);
      ctx.lineTo(p.x + 6, p.y - 13);
      ctx.lineTo(p.x + 15, p.y + 1);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#94A3B8';
      ctx.beginPath();
      ctx.moveTo(p.x - 6, p.y - 11);
      ctx.lineTo(p.x + 6, p.y - 13);
      ctx.lineTo(p.x + 2, p.y - 1);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else {
      ctx.save();
      ctx.fillStyle = '#1E5B3F';
      ctx.beginPath();
      ctx.arc(p.x - 5, p.y - 5, 8, 0, Math.PI * 2);
      ctx.arc(p.x + 6, p.y - 4, 7.5, 0, Math.PI * 2);
      ctx.arc(p.x, p.y - 10, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#38A169';
      ctx.beginPath();
      ctx.arc(p.x - 2, p.y - 11, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Subtle diamond sparkle hint
    const glow = 0.5 + 0.5 * Math.sin(this.time * 3.8 + obs.x * 2);
    ctx.save();
    ctx.fillStyle = `rgba(103, 232, 249, ${0.45 + glow * 0.45})`;
    ctx.beginPath();
    ctx.arc(p.x + 8, p.y - 16, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawClashOverlays(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    if (engine.menuDemoMode) return;

    // 1. Core CLASH_BUILDING_DEFS: selection glow, rich animated construction site & collector bubbles
    for (const def of CLASH_BUILDING_DEFS) {
      const p = def.pos;
      const isSelected = engine.selectedBuildingId === def.id;
      if (isSelected) {
        const glowAlpha = 0.14 + 0.06 * Math.sin(this.time * 5);
        drawIsoRect(ctx, p.x - 0.3, p.y - 0.3, p.w + 0.6, p.h + 0.6, 0.04, `rgba(247, 185, 40, ${glowAlpha})`, '#FFD866', 2.8);
      }

      const job = engine.activeJobs.find((j) => j.buildingId === def.id);
      if (job) {
        const pct = Math.max(0, Math.min(1, 1 - job.durationSec / Math.max(1, job.totalSec)));
        this.drawClashConstructionSite(
          ctx,
          p.x,
          p.y,
          p.w,
          p.h,
          pct,
          job.durationSec,
          job.targetLevel,
          def.id === 'atc_tower'
        );
        continue;
      }

      // Floating tap-to-collect bubble above collector buildings
      if (def.collectorKind) {
        const stored = engine.collectorStates.find((c) => c.buildingId === def.id)?.stored ?? 0;
        if (stored >= 12) {
          this.drawCollectorBubble(
            ctx,
            p.x + p.w / 2,
            p.y + p.h / 2,
            3.0,
            Math.floor(stored),
            def.collectorKind === 'credits',
            p.x
          );
        }
      }
    }

    // 2. Free-Placed Buildings: construction cranes, collector bubbles & level badge on selection
    for (const pb of engine.placedBuildings) {
      const isSelected = engine.selectedPlacedId === pb.id;
      if (isSelected) {
        const glowAlpha = 0.16 + 0.07 * Math.sin(this.time * 5);
        drawIsoRect(ctx, pb.x - 0.2, pb.y - 0.2, pb.w + 0.4, pb.h + 0.4, 0.04, `rgba(32, 212, 230, ${glowAlpha})`, '#FFD866', 2.5);
      }

      if (pb.buildRemainingSec > 0) {
        const pct = Math.max(0, Math.min(1, 1 - pb.buildRemainingSec / Math.max(1, pb.buildTotalSec)));
        this.drawClashConstructionSite(
          ctx,
          pb.x,
          pb.y,
          pb.w,
          pb.h,
          pct,
          pb.buildRemainingSec,
          pb.targetLevel,
          pb.kind === 'radar_dish'
        );
        continue;
      }

      const def = PLACEABLE_BUILDING_DEFS.find((d) => d.kind === pb.kind);
      if (def?.collectorKind && pb.stored >= 8) {
        this.drawCollectorBubble(
          ctx,
          pb.x + pb.w / 2,
          pb.y + pb.h / 2,
          2.5,
          Math.floor(pb.stored),
          def.collectorKind === 'credits',
          pb.x * 1.3
        );
      }
    }
  }

  private drawCollectorBubble(
    ctx: CanvasRenderingContext2D,
    wx: number,
    wy: number,
    wz: number,
    amount: number,
    isCoin: boolean,
    seed: number
  ): void {
    const bob = Math.sin(this.time * 3.1 + seed) * 4.5;
    const pt = worldToScreen(wx, wy, wz);
    ctx.save();
    // Outer soft radiant halo
    ctx.fillStyle = isCoin ? 'rgba(255, 216, 102, 0.28)' : 'rgba(56, 189, 248, 0.28)';
    ctx.beginPath();
    ctx.arc(pt.x, pt.y - 12 + bob, 20 + Math.sin(this.time * 4 + seed) * 2, 0, Math.PI * 2);
    ctx.fill();

    // Glossy coin/drop badge
    const grad = ctx.createLinearGradient(pt.x, pt.y - 28 + bob, pt.x, pt.y + 4 + bob);
    if (isCoin) {
      grad.addColorStop(0, '#FFF1A8');
      grad.addColorStop(0.55, '#FFD866');
      grad.addColorStop(1, '#D9890C');
    } else {
      grad.addColorStop(0, '#BAE6FD');
      grad.addColorStop(0.55, '#38BDF8');
      grad.addColorStop(1, '#0284C7');
    }
    ctx.fillStyle = grad;
    ctx.strokeStyle = '#0B1437';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y - 12 + bob, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Small downward pointer triangle
    ctx.beginPath();
    ctx.moveTo(pt.x - 4, pt.y + 2 + bob);
    ctx.lineTo(pt.x + 4, pt.y + 2 + bob);
    ctx.lineTo(pt.x, pt.y + 8 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0B1437';
    ctx.font = '800 10.5px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(formatPersianNumber(amount), pt.x, pt.y - 11.5 + bob);
    ctx.restore();
  }

  private drawClashConstructionSite(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    pct: number,
    remainingSec: number,
    targetLevel: number,
    isTall: boolean
  ): void {
    // 1. Dirt/gravel pad + yellow/black hazard barrier fence
    drawIsoRect(ctx, x - 0.14, y - 0.14, w + 0.28, h + 0.28, 0.04, 'rgba(217, 155, 82, 0.28)', '#F7B928', 2.2);

    // Corner orange traffic cones & wooden fence posts
    const corners: Vec2[] = [
      { x: x - 0.14, y: y - 0.14 },
      { x: x + w + 0.14, y: y - 0.14 },
      { x: x + w + 0.14, y: y + h + 0.14 },
      { x: x - 0.14, y: y + h + 0.14 },
    ];
    for (const c of corners) {
      const cp = worldToScreen(c.x, c.y, 0.04);
      ctx.save();
      ctx.fillStyle = '#F57B20';
      ctx.beginPath();
      ctx.moveTo(cp.x - 4, cp.y + 2);
      ctx.lineTo(cp.x + 4, cp.y + 2);
      ctx.lineTo(cp.x, cp.y - 9);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(cp.x - 2, cp.y - 3, 4, 2);
      ctx.restore();
    }

    // 2. Rising 3D steel scaffolding skeleton proportional to build progress
    const maxH = isTall ? 4.4 : 2.1;
    const riseH = 0.5 + pct * (maxH - 0.4);
    const framePts = [
      { fx: x + 0.05, fy: y + 0.05 },
      { fx: x + w - 0.05, fy: y + 0.05 },
      { fx: x + w - 0.05, fy: y + h - 0.05 },
      { fx: x + 0.05, fy: y + h - 0.05 },
    ];
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 216, 102, 0.85)';
    ctx.lineWidth = 1.6;
    for (const fp of framePts) {
      const b = worldToScreen(fp.fx, fp.fy, 0.04);
      const t = worldToScreen(fp.fx, fp.fy, riseH);
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(t.x, t.y);
      ctx.stroke();
    }
    // Horizontal scaffolding tiers
    const tiers = Math.max(1, Math.floor(riseH / 0.75));
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.78)';
    ctx.lineWidth = 1.2;
    for (let ti = 1; ti <= tiers; ti++) {
      const tz = Math.min(riseH, ti * 0.75);
      const pts = framePts.map((fp) => worldToScreen(fp.fx, fp.fy, tz));
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.closePath();
      ctx.stroke();
    }
    ctx.restore();

    // 3. Animated Rotating Yellow Tower Crane beside the building
    const craneX = x + w + 0.22;
    const craneY = y + h * 0.25;
    const craneTopZ = maxH + 1.55;
    const mastBase = worldToScreen(craneX, craneY, 0.05);
    const mastTop = worldToScreen(craneX, craneY, craneTopZ);
    const swingAngle = Math.sin(this.time * 0.85 + x * 0.7) * 0.8 + Math.PI * 0.82;
    const jibLen = Math.min(90, 44 + w * 9);
    const jibTipX = mastTop.x + Math.cos(swingAngle) * jibLen;
    const jibTipY = mastTop.y + Math.sin(swingAngle) * jibLen * 0.42;
    const backTipX = mastTop.x - Math.cos(swingAngle) * 24;
    const backTipY = mastTop.y - Math.sin(swingAngle) * 24 * 0.42;
    const trolleyT = 0.55 + 0.28 * Math.sin(this.time * 1.4 + y);
    const trolleyX = mastTop.x + (jibTipX - mastTop.x) * trolleyT;
    const trolleyY = mastTop.y + (jibTipY - mastTop.y) * trolleyT;
    const hookDrop = 22 + 12 * Math.sin(this.time * 1.9 + x);

    ctx.save();
    // Mast base concrete pad
    ctx.fillStyle = '#64748B';
    ctx.fillRect(mastBase.x - 6, mastBase.y - 4, 12, 8);
    // Lattice yellow mast
    ctx.strokeStyle = '#F7B928';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(mastBase.x, mastBase.y);
    ctx.lineTo(mastTop.x, mastTop.y);
    ctx.stroke();
    ctx.strokeStyle = '#0B1437';
    ctx.lineWidth = 0.9;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(mastBase.x, mastBase.y);
    ctx.lineTo(mastTop.x, mastTop.y);
    ctx.stroke();
    ctx.setLineDash([]);
    // Operator cab
    ctx.fillStyle = '#F57B20';
    ctx.fillRect(mastTop.x - 4, mastTop.y + 3, 8, 7);
    ctx.fillStyle = '#67E8F9';
    ctx.fillRect(mastTop.x - 3, mastTop.y + 4, 6, 3);
    // Jib arm & counterweight
    ctx.strokeStyle = '#FFD866';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(backTipX, backTipY);
    ctx.lineTo(jibTipX, jibTipY);
    ctx.stroke();
    ctx.fillStyle = '#475569';
    ctx.fillRect(backTipX - 5, backTipY - 4, 10, 7);
    // Guy cable to mast peak
    ctx.strokeStyle = 'rgba(244, 247, 252, 0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(mastTop.x, mastTop.y - 10);
    ctx.lineTo(jibTipX, jibTipY);
    ctx.moveTo(mastTop.x, mastTop.y - 10);
    ctx.lineTo(backTipX, backTipY);
    ctx.stroke();
    // Flashing red aviation beacon on crane tip
    if (Math.sin(this.time * 6) > 0) {
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.arc(jibTipX, jibTipY, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Hoist cable & dangling steel beam
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(trolleyX, trolleyY);
    ctx.lineTo(trolleyX, trolleyY + hookDrop);
    ctx.stroke();
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(trolleyX - 8, trolleyY + hookDrop, 16, 4);
    ctx.fillStyle = '#F7B928';
    ctx.fillRect(trolleyX - 7, trolleyY + hookDrop + 1, 14, 1.5);
    ctx.restore();

    // 4. Two Animated Tiny Hard-Hat Builders hammering around the perimeter!
    for (let bi = 0; bi < 2; bi++) {
      const t = ((this.time * (0.28 + bi * 0.08) + bi * 0.5 + x * 0.1) % 1);
      const bx = x + (bi === 0 ? 0.15 + t * Math.max(0.5, w - 0.3) : w - 0.15 - t * Math.max(0.5, w - 0.3));
      const by = bi === 0 ? y + h + 0.24 : y - 0.22;
      const bp = worldToScreen(bx, by, 0.05);
      const swing = Math.sin(this.time * 11 + bi * 2) * 3.5;
      ctx.save();
      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(bp.x, bp.y + 1, 4.5, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
      // Vest body
      ctx.fillStyle = bi === 0 ? '#F57B20' : '#20D4E6';
      ctx.fillRect(bp.x - 2.4, bp.y - 7, 4.8, 6);
      // Head + yellow hard-hat
      ctx.fillStyle = '#F2C9A5';
      ctx.beginPath();
      ctx.arc(bp.x, bp.y - 9.2, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFD866';
      ctx.beginPath();
      ctx.arc(bp.x, bp.y - 10, 2.6, Math.PI, 0);
      ctx.fill();
      // Swinging tiny hammer
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(bp.x + 2, bp.y - 6);
      ctx.lineTo(bp.x + 6, bp.y - 9 + swing);
      ctx.stroke();
      ctx.restore();
    }

    // 5. Clash-style Golden Beveled Progress Pill above site
    const top = worldToScreen(x + w / 2, y + h / 2, maxH + 0.9);
    ctx.save();
    ctx.fillStyle = 'rgba(11, 20, 55, 0.95)';
    ctx.strokeStyle = '#FFD866';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(top.x - 50, top.y - 24, 100, 34, 9);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFD866';
    ctx.font = '800 10px "Vazirmatn", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`سطح ${formatPersianNumber(targetLevel)}`, top.x + 42, top.y - 10);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 11.5px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(formatTimerShort(remainingSec), top.x - 42, top.y - 10);

    // Bar track
    ctx.fillStyle = '#14225C';
    ctx.beginPath();
    ctx.roundRect(top.x - 42, top.y - 3, 84, 7, 3.5);
    ctx.fill();
    // Glowing animated progress fill
    const barGrad = ctx.createLinearGradient(top.x - 42, 0, top.x + 42, 0);
    barGrad.addColorStop(0, '#34D399');
    barGrad.addColorStop(0.55, '#20D4E6');
    barGrad.addColorStop(1, '#FFD866');
    ctx.fillStyle = barGrad;
    ctx.beginPath();
    ctx.roundRect(top.x - 42, top.y - 3, Math.max(6, 84 * pct), 7, 3.5);
    ctx.fill();
    ctx.restore();
  }

  private drawBuildShockwaves(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    for (const sw of engine.buildShockwaves) {
      const t = Math.min(1, sw.age / sw.maxAge);
      const ease = 1 - Math.pow(1 - t, 3);
      const p = worldToScreen(sw.x, sw.y, sw.z * 0.25);
      const r = 12 + sw.maxRadius * ease;
      ctx.save();
      ctx.globalAlpha = (1 - t) * 0.85;
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = 4.5 * (1 - t * 0.7);
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, r, r * 0.52, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, r * 0.8, r * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawPlacedBuilding(
    ctx: CanvasRenderingContext2D,
    pb: PlacedBuilding,
    dusk: number,
    isSelected: boolean,
    _quality: number,
    liftZ = 0
  ): void {
    const x = pb.x;
    const y = pb.y;
    const w = pb.w;
    const h = pb.h;
    const lvl = Math.max(1, pb.level);
    const buildingNow = pb.buildRemainingSec > 0 && pb.level === 0;
    const pop = pb.popAnim ?? 0;
    const bounceZ = liftZ + (pop > 0 ? Math.sin(pop * Math.PI) * 0.45 : 0);

    // Contact ground shadow + manicured foundation pad
    drawIsoRect(ctx, x - 0.08, y - 0.08, w + 0.16, h + 0.16, 0.02, 'rgba(0,0,0,0.22)');
    drawIsoBox(
      ctx,
      x,
      y,
      w,
      h,
      bounceZ,
      bounceZ + 0.14,
      lvl >= 4 ? '#E2E8F0' : '#CBD5E1',
      '#64748B',
      '#475569',
      isSelected ? '#FFD866' : 'rgba(11,20,55,0.45)'
    );

    if (buildingNow) {
      // Fresh concrete foundation slab while Level 1 is under construction
      drawIsoRect(ctx, x + 0.16, y + 0.16, w - 0.32, h - 0.32, bounceZ + 0.15, '#94A3B8', '#475569', 1);
      return;
    }

    const z0 = bounceZ + 0.14;
    const goldTrim = lvl >= 3 ? '#FFD866' : '#94A3B8';
    const litWindow = dusk > 0.15 ? '#FFE599' : '#67E8F9';

    const drawByKind: Record<PlacedBuildingKind, () => void> = {
      fuel_tank: () => {
        const tankCount = lvl >= 4 ? 3 : 2;
        for (let i = 0; i < tankCount; i++) {
          const tx = x + 0.48 + i * (tankCount === 3 ? 0.52 : 0.92);
          const ty = y + h * 0.5 + (i % 2 === 0 ? -0.18 : 0.22);
          const tp = worldToScreen(tx, ty, z0);
          const rad = tankCount === 3 ? 12 : 14;
          const th = 22 + lvl * 2.5;
          ctx.save();
          const tg = ctx.createLinearGradient(tp.x - rad, tp.y, tp.x + rad, tp.y);
          tg.addColorStop(0, '#0284C7');
          tg.addColorStop(0.45, '#7DD3FC');
          tg.addColorStop(1, '#0369A1');
          ctx.fillStyle = tg;
          ctx.fillRect(tp.x - rad, tp.y - th, rad * 2, th);
          ctx.strokeStyle = goldTrim;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(tp.x - rad, tp.y - th * 0.5);
          ctx.lineTo(tp.x + rad, tp.y - th * 0.5);
          ctx.stroke();
          ctx.fillStyle = '#E0F2FE';
          ctx.beginPath();
          ctx.ellipse(tp.x, tp.y - th, rad, rad * 0.48, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#0B1437';
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.restore();
        }
        drawIsoBox(ctx, x + 0.15, y + h - 0.48, w - 0.3, 0.3, z0, z0 + 0.25, '#F59E0B', '#B45309', '#78350F');
      },
      duty_shop: () => {
        drawIsoBox(ctx, x + 0.16, y + 0.18, w - 0.32, h - 0.36, z0, z0 + 0.9 + lvl * 0.1, '#1E3A8A', '#172554', '#0F172A', goldTrim);
        // Golden skylight dome on top!
        const dp = worldToScreen(x + w / 2, y + h / 2, z0 + 0.95 + lvl * 0.1);
        ctx.save();
        const dg = ctx.createRadialGradient(dp.x - 5, dp.y - 10, 2, dp.x, dp.y - 6, 18 + lvl * 1.4);
        dg.addColorStop(0, '#FFF6C2');
        dg.addColorStop(0.55, '#FFD866');
        dg.addColorStop(1, '#B45309');
        ctx.fillStyle = dg;
        ctx.beginPath();
        ctx.arc(dp.x, dp.y - 2, 16 + lvl * 1.2, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#0B1437';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        // Boutique glowing windows
        ctx.fillStyle = dusk > 0.1 ? '#FFE599' : '#FDE68A';
        ctx.fillRect(dp.x - 16, dp.y + 8, 9, 7);
        ctx.fillRect(dp.x + 6, dp.y + 8, 9, 7);
        ctx.restore();
      },
      vip_lounge: () => {
        // Luxury marble base pavilion
        drawIsoBox(ctx, x + 0.2, y + 0.2, w - 0.4, h - 0.85, z0, z0 + 1.0 + lvl * 0.14, '#F8FAFC', '#CBD5E1', '#94A3B8', goldTrim);
        // Cantilevered golden roof terrace
        drawIsoBox(ctx, x + 0.1, y + 0.1, w - 0.2, h - 0.65, z0 + 1.0 + lvl * 0.14, z0 + 1.2 + lvl * 0.14, '#223B9E', '#1E3A8A', '#0F1B4C', '#FFD866');
        // Shimmering turquoise VIP terrace pool
        drawIsoRect(ctx, x + 0.4, y + h - 0.62, w - 0.8, 0.46, z0 + 0.05, '#20D4E6', '#FFFFFF', 1.2);
        // Warm panoramic windows
        const wp = worldToScreen(x + w / 2, y + h * 0.45, z0 + 0.55);
        ctx.save();
        ctx.fillStyle = litWindow;
        ctx.fillRect(wp.x - 20, wp.y - 3, 40, 8);
        ctx.restore();
      },
      radar_dish: () => {
        drawIsoBox(ctx, x + 0.3, y + 0.3, w - 0.6, h - 0.6, z0, z0 + 1.1 + lvl * 0.18, '#334155', '#1E293B', '#0F172A', '#20D4E6');
        // Rotating parabolic radar dish + cyan sweep arc
        const rp = worldToScreen(x + w / 2, y + h / 2, z0 + 1.45 + lvl * 0.18);
        const rot = this.time * (1.2 + lvl * 0.22);
        ctx.save();
        // Subtle sweep arc
        ctx.strokeStyle = 'rgba(32, 212, 230, 0.38)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(rp.x, rp.y, 26, 12, 0, rot, rot + 1.25);
        ctx.stroke();
        // Dish pedestal
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(rp.x, rp.y + 8);
        ctx.lineTo(rp.x, rp.y - 4);
        ctx.stroke();
        // Rotating white dish
        const dx = Math.cos(rot) * 14;
        ctx.fillStyle = '#F8FAFC';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(rp.x + dx * 0.2, rp.y - 8, Math.max(5, Math.abs(Math.sin(rot)) * 16 + 4), 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#20D4E6';
        ctx.beginPath();
        ctx.arc(rp.x + dx * 0.35, rp.y - 8, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      },
      solar_farm: () => {
        const rows = 2;
        const cols = 3;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const px = x + 0.16 + c * ((w - 0.32) / cols);
            const py = y + 0.22 + r * ((h - 0.44) / rows);
            const glint = (Math.sin(this.time * 2.2 + c * 1.1 + r * 0.8) + 1) * 0.5;
            const col = glint > 0.72 ? '#38BDF8' : '#1D4ED8';
            drawIsoRect(ctx, px, py, (w - 0.48) / cols, (h - 0.56) / rows, z0 + 0.28, col, '#E2E8F0', 1);
          }
        }
        drawIsoBox(ctx, x + 0.1, y + h - 0.36, 0.55, 0.28, z0, z0 + 0.45, '#E2E8F0', '#94A3B8', '#64748B', goldTrim);
      },
      helipad: () => {
        const cp = worldToScreen(x + w / 2, y + h / 2, z0 + 0.06);
        ctx.save();
        // Octagonal concrete pad ring
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = '#FFD866';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(cp.x, cp.y, w * 14, h * 7.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Crisp painted 'H'
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(cp.x - 10, cp.y - 6);
        ctx.lineTo(cp.x - 10, cp.y + 6);
        ctx.moveTo(cp.x + 10, cp.y - 6);
        ctx.lineTo(cp.x + 10, cp.y + 6);
        ctx.moveTo(cp.x - 10, cp.y);
        ctx.lineTo(cp.x + 10, cp.y);
        ctx.stroke();
        // Glowing perimeter lights
        for (let i = 0; i < 8; i++) {
          const ang = (Math.PI * 2 * i) / 8;
          ctx.fillStyle = Math.sin(this.time * 4 + i) > 0 ? '#FFD866' : '#20D4E6';
          ctx.beginPath();
          ctx.arc(cp.x + Math.cos(ang) * (w * 14.5), cp.y + Math.sin(ang) * (h * 7.8), 2.3, 0, Math.PI * 2);
          ctx.fill();
        }
        // Parked VIP executive helicopter with slowly spinning rotor!
        if (lvl >= 1) {
          const hy = cp.y - 6;
          ctx.fillStyle = '#1E293B';
          ctx.beginPath();
          ctx.ellipse(cp.x, hy, 12, 6, -0.25, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#A78BFA';
          ctx.beginPath();
          ctx.ellipse(cp.x + 3, hy - 2, 7, 4, -0.25, 0, Math.PI * 2);
          ctx.fill();
          // Rotor blades
          const rr = this.time * (lvl >= 3 ? 16 : 6);
          ctx.strokeStyle = 'rgba(241, 245, 249, 0.78)';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(cp.x - Math.cos(rr) * 18, hy - 6 - Math.sin(rr) * 8);
          ctx.lineTo(cp.x + Math.cos(rr) * 18, hy - 6 + Math.sin(rr) * 8);
          ctx.stroke();
        }
        ctx.restore();
      },
      cargo_annex: () => {
        drawIsoBox(ctx, x + 0.16, y + 0.18, w - 0.32, h - 0.55, z0, z0 + 1.05 + lvl * 0.12, '#F57B20', '#C2410C', '#7C2D12', goldTrim);
        drawIsoRect(ctx, x + 0.25, y + 0.28, w - 0.5, h - 0.75, z0 + 1.06 + lvl * 0.12, '#FDBA74', '#7C2D12', 0.8);
        // Stacked shipping containers beside warehouse
        drawIsoBox(ctx, x + 0.2, y + h - 0.42, 0.75, 0.32, z0, z0 + 0.45, '#38BDF8', '#0284C7', '#0369A1');
        drawIsoBox(ctx, x + 1.05, y + h - 0.42, 0.75, 0.32, z0, z0 + 0.45, '#34D399', '#059669', '#047857');
      },
      palm_plaza: () => {
        // Lush emerald grass courtyard + shimmering central fountain + swaying palms
        drawIsoRect(ctx, x + 0.12, y + 0.12, w - 0.24, h - 0.24, z0 + 0.02, '#15803D', '#34D399', 1.2);
        const fp = worldToScreen(x + w / 2, y + h / 2, z0 + 0.08);
        ctx.save();
        ctx.fillStyle = '#E2E8F0';
        ctx.beginPath();
        ctx.ellipse(fp.x, fp.y, 16, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#20D4E6';
        ctx.beginPath();
        ctx.ellipse(fp.x, fp.y, 12.5, 6.8, 0, 0, Math.PI * 2);
        ctx.fill();
        // Animated fountain spout
        const sp = 7 + Math.sin(this.time * 6) * 2.5;
        ctx.strokeStyle = '#E0F2FE';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(fp.x, fp.y);
        ctx.lineTo(fp.x, fp.y - sp);
        ctx.stroke();
        // Swaying palm trees at corners
        const sway = Math.sin(this.time * 2 + x) * 2;
        const corners = [
          { px: x + 0.35, py: y + 0.35 },
          { px: x + w - 0.35, py: y + 0.35 },
          { px: x + 0.35, py: y + h - 0.35 },
          { px: x + w - 0.35, py: y + h - 0.35 },
        ];
        for (const c of corners) {
          const tp = worldToScreen(c.px, c.py, z0 + 0.05);
          ctx.strokeStyle = '#92400E';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(tp.x, tp.y);
          ctx.lineTo(tp.x + sway * 0.4, tp.y - 13);
          ctx.stroke();
          ctx.fillStyle = '#22C55E';
          for (let li = 0; li < 4; li++) {
            const ang = (Math.PI * 2 * li) / 4 + sway * 0.04;
            ctx.beginPath();
            ctx.ellipse(tp.x + Math.cos(ang) * 5 + sway * 0.5, tp.y - 14 + Math.sin(ang) * 2.5, 5.5, 2.2, ang, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      },
    };

    drawByKind[pb.kind]();

    // Subtle crisp level badge when selected
    if (isSelected && pb.id !== 'ghost') {
      const top = worldToScreen(x + w / 2, y + h / 2, 2.2);
      ctx.save();
      ctx.fillStyle = '#0B1437';
      ctx.strokeStyle = '#FFD866';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(top.x - 24, top.y - 10, 48, 18, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFD866';
      ctx.font = '800 10px "Vazirmatn", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`سطح ${formatPersianNumber(lvl)}`, top.x, top.y - 1);
      ctx.restore();
    }
  }

  private drawSkyDrops(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    for (const drop of engine.skyDrops) {
      const groundPt = worldToScreen(drop.position.x, drop.position.y, 0);
      const cratePt = worldToScreen(drop.position.x, drop.position.y, drop.altitude);
      const sway = drop.altitude > 0.12 ? Math.sin(drop.swayPhase) * 8 : 0;
      const bob = drop.altitude <= 0.12 ? Math.sin(this.time * 4.2 + drop.swayPhase) * 3 : 0;
      const cx = cratePt.x + sway;
      const cy = cratePt.y - 12 + bob;

      const palette =
        drop.rewardKind === 'gems'
          ? { top: '#7CEEF9', body: '#0891B2', rim: '#164E63', glyph: '◆' }
          : drop.rewardKind === 'fuel'
          ? { top: '#93C5FD', body: '#2563EB', rim: '#1E3A8A', glyph: '⛽' }
          : drop.rewardKind === 'golden_boost'
          ? { top: '#6EE7B7', body: '#059669', rim: '#064E3B', glyph: '★' }
          : { top: '#FFE48A', body: '#F59E0B', rim: '#92400E', glyph: '$' };

      ctx.save();
      // Landing shadow & pulse target ring on ground
      const shadowScale = Math.max(0.45, 1 - drop.altitude * 0.1);
      ctx.fillStyle = 'rgba(5, 10, 28, 0.36)';
      ctx.beginPath();
      ctx.ellipse(groundPt.x, groundPt.y, 18 * shadowScale, 9 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();

      const ringRatio = (this.time * 0.8 + drop.swayPhase) % 1;
      ctx.strokeStyle = palette.top;
      ctx.globalAlpha = 0.55 * (1 - ringRatio);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(
        groundPt.x,
        groundPt.y,
        14 + ringRatio * 20,
        7 + ringRatio * 10,
        0,
        0,
        Math.PI * 2
      );
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Parachute canopy while descending
      if (drop.altitude > 0.12) {
        const canopyY = cy - 42;
        ctx.strokeStyle = 'rgba(244, 247, 252, 0.78)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(cx - 22, canopyY + 4);
        ctx.lineTo(cx - 8, cy - 8);
        ctx.moveTo(cx + 22, canopyY + 4);
        ctx.lineTo(cx + 8, cy - 8);
        ctx.moveTo(cx, canopyY + 2);
        ctx.lineTo(cx, cy - 10);
        ctx.stroke();

        ctx.fillStyle = '#FFF7E0';
        ctx.beginPath();
        ctx.arc(cx, canopyY + 6, 24, Math.PI, 0, false);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = palette.body;
        ctx.beginPath();
        ctx.arc(cx, canopyY + 6, 24, Math.PI * 1.22, Math.PI * 1.78, false);
        ctx.lineTo(cx, canopyY + 6);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = palette.rim;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(cx, canopyY + 6, 24, Math.PI, 0, false);
        ctx.stroke();
      } else {
        // Landed countdown ring
        const frac = Math.max(0, drop.lifeLeftSec / drop.maxLifeSec);
        ctx.strokeStyle = 'rgba(8, 16, 43, 0.65)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(cx, cy, 22, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = palette.top;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, cy, 22, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
        ctx.stroke();
      }

      // 3D beveled supply crate
      ctx.fillStyle = palette.rim;
      ctx.beginPath();
      ctx.roundRect(cx - 14, cy - 9, 28, 24, 6);
      ctx.fill();
      ctx.fillStyle = palette.body;
      ctx.beginPath();
      ctx.roundRect(cx - 14, cy - 13, 28, 22, 6);
      ctx.fill();
      ctx.fillStyle = palette.top;
      ctx.beginPath();
      ctx.roundRect(cx - 12, cy - 11, 24, 8, 4);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.globalAlpha = 0.7;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(cx - 13.5, cy - 12.5, 27, 21);
      ctx.globalAlpha = 1;

      ctx.fillStyle = '#08102B';
      ctx.font = '900 13px "Vazirmatn", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(palette.glyph, cx, cy - 1);

      // Compact tap label pill
      ctx.fillStyle = 'rgba(8, 16, 43, 0.9)';
      ctx.strokeStyle = palette.top;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(cx - 38, cy + 16, 76, 17, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = palette.top;
      ctx.font = '800 9.5px "Vazirmatn", sans-serif';
      ctx.fillText('بسته ویژه · بزنید', cx, cy + 25);
      ctx.restore();
    }
  }

  private drawFloatingTexts(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    for (const ft of engine.floatingTexts) {
      const pt = worldToScreen(ft.position.x, ft.position.y, ft.z);
      const alpha = Math.max(0, 1 - ft.life / ft.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '800 14px "Vazirmatn", sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(8, 16, 43, 0.9)';
      ctx.lineWidth = 3.5;
      ctx.strokeText(ft.text, pt.x, pt.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, pt.x, pt.y);
      ctx.restore();
    }
  }
}
