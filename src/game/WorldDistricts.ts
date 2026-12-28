import { LandExpansionDef, Vec2 } from './types';

export const CHUNK_SIZE = 16;

export interface WorldRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface WorldDistrictParcel {
  id: LandExpansionDef['id'] | 'core';
  nameFa: string;
  subtitleFa: string;
  rect: WorldRect;
  accent: string;
  groundTint: string;
  ownedByDefault?: boolean;
  cameraFocus: Vec2;
  districtKind: 'core' | 'maintenance' | 'terminal' | 'runway' | 'cargo' | 'hospitality';
}

/**
 * Massive scalable airport development region (192 x 160 isometric grid tiles = 30,720 cells)
 * Organized into 16x16 chunks for mobile-friendly viewport culling & on-demand rendering.
 * Existing core airport remains anchored at x: -1..29, y: -4..16 so all saves are preserved.
 */
export const MASSIVE_WORLD_BOUNDS = {
  minX: -80,
  maxX: 112,
  minY: -68,
  maxY: 92,
};

export const WORLD_DISTRICTS: WorldDistrictParcel[] = [
  {
    id: 'core',
    nameFa: 'هاب مرکزی فرودگاه',
    subtitleFa: 'ترمینال اصلی · برج · باند 09L',
    rect: { x: -2, y: -5, w: 32, h: 21.5 },
    accent: '#20D4E6',
    groundTint: 'rgba(56, 74, 102, 0.25)',
    ownedByDefault: true,
    cameraFocus: { x: 14, y: 7 },
    districtKind: 'core',
  },
  {
    id: 'land_west',
    nameFa: 'منطقه توسعه غربی',
    subtitleFa: 'آشیانه و رمپ تعمیراتی',
    rect: { x: -22, y: -5, w: 20, h: 21.5 },
    accent: '#20D4E6',
    groundTint: 'rgba(32, 212, 230, 0.14)',
    cameraFocus: { x: -12, y: 6 },
    districtKind: 'maintenance',
  },
  {
    id: 'land_east',
    nameFa: 'منطقه توسعه شرقی',
    subtitleFa: 'ترمینال بین‌الملل ۲ و پارکینگ',
    rect: { x: 30, y: -5, w: 22, h: 21.5 },
    accent: '#F7B928',
    groundTint: 'rgba(247, 185, 40, 0.14)',
    cameraFocus: { x: 41, y: 6 },
    districtKind: 'terminal',
  },
  {
    id: 'land_south',
    nameFa: 'اراضی ذخیره جنوب',
    subtitleFa: 'باند موازی و مزرعه خورشیدی',
    rect: { x: -6, y: 16.5, w: 42, h: 17.5 },
    accent: '#F57B20',
    groundTint: 'rgba(245, 123, 32, 0.14)',
    cameraFocus: { x: 15, y: 25 },
    districtKind: 'runway',
  },
  {
    id: 'land_north',
    nameFa: 'زون شمالی کارگو و خدمات',
    subtitleFa: 'ترمینال بار، سوخت و باند دوم',
    rect: { x: -10, y: -25, w: 46, h: 20 },
    accent: '#38BDF8',
    groundTint: 'rgba(56, 189, 248, 0.12)',
    cameraFocus: { x: 13, y: -15 },
    districtKind: 'cargo',
  },
  {
    id: 'land_far_west',
    nameFa: 'زون غربی باند سنگین',
    subtitleFa: 'فضای احداث باند ۳۸ تایلی',
    rect: { x: -54, y: -15, w: 32, h: 42 },
    accent: '#60A5FA',
    groundTint: 'rgba(96, 165, 250, 0.12)',
    cameraFocus: { x: -38, y: 6 },
    districtKind: 'runway',
  },
  {
    id: 'land_far_east',
    nameFa: 'زون شرقی ترمینال ماهواره‌ای',
    subtitleFa: 'لجستیک، انبار و گیت‌های دور',
    rect: { x: 52, y: -15, w: 32, h: 42 },
    accent: '#A78BFA',
    groundTint: 'rgba(167, 139, 250, 0.12)',
    cameraFocus: { x: 68, y: 6 },
    districtKind: 'terminal',
  },
  {
    id: 'land_north_hub',
    nameFa: 'شهرک هتل و پایانه شمال',
    subtitleFa: 'هتل فرودگاهی · پارکینگ · مترو',
    rect: { x: -20, y: -47, w: 68, h: 22 },
    accent: '#34D399',
    groundTint: 'rgba(52, 211, 153, 0.11)',
    cameraFocus: { x: 14, y: -36 },
    districtKind: 'hospitality',
  },
  {
    id: 'land_south_hub',
    nameFa: 'هاب مگاباند بین‌المللی جنوب',
    subtitleFa: 'پهنه احداث باند ۴۶ تایلی و هاب جهانی',
    rect: { x: -20, y: 34, w: 72, h: 24 },
    accent: '#FBBF24',
    groundTint: 'rgba(251, 191, 36, 0.11)',
    cameraFocus: { x: 16, y: 46 },
    districtKind: 'runway',
  },
];

export function getDistrictById(id: string): WorldDistrictParcel | undefined {
  return WORLD_DISTRICTS.find((d) => d.id === id);
}

export function isPointInOwnedLand(x: number, y: number, unlockedLand: string[]): boolean {
  for (const d of WORLD_DISTRICTS) {
    if (!d.ownedByDefault && !unlockedLand.includes(d.id)) continue;
    const r = d.rect;
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
      return true;
    }
  }
  return false;
}

export function isRectInOwnedLand(rect: WorldRect, unlockedLand: string[]): boolean {
  // Sample corners + midpoints + center to allow spanning across adjacent owned parcels seamlessly!
  const xs = [rect.x + 0.25, rect.x + rect.w * 0.5, rect.x + rect.w - 0.25];
  const ys = [rect.y + 0.25, rect.y + rect.h * 0.5, rect.y + rect.h - 0.25];
  for (const x of xs) {
    for (const y of ys) {
      if (!isPointInOwnedLand(x, y, unlockedLand)) return false;
    }
  }
  return true;
}

export function getWorldChunkCoords(wx: number, wy: number): { cx: number; cy: number } {
  return {
    cx: Math.floor(wx / CHUNK_SIZE),
    cy: Math.floor(wy / CHUNK_SIZE),
  };
}

export function rectsOverlap(a: WorldRect, b: WorldRect, margin = 0): boolean {
  return !(
    a.x + a.w + margin <= b.x ||
    b.x + b.w + margin <= a.x ||
    a.y + a.h + margin <= b.y ||
    b.y + b.h + margin <= a.y
  );
}

export const QUICK_JUMP_DISTRICTS: { id: string; labelFa: string; pos: Vec2 }[] = [
  { id: 'core', labelFa: 'مرکز', pos: { x: 14, y: 7 } },
  { id: 'land_west', labelFa: 'غرب', pos: { x: -12, y: 6 } },
  { id: 'land_east', labelFa: 'شرق', pos: { x: 41, y: 6 } },
  { id: 'land_north', labelFa: 'شمال', pos: { x: 13, y: -15 } },
  { id: 'land_south', labelFa: 'جنوب', pos: { x: 15, y: 25 } },
];
