import { Gate, Runway, Vec2 } from './types';

export const ISO_TILE_W = 68;
export const ISO_TILE_H = 34;

export interface MapNode {
  id: string;
  pos: Vec2;
  kind: 'runway' | 'taxi' | 'apron' | 'gate' | 'hold';
}

export interface MapEdge {
  from: string;
  to: string;
  length: number;
}

export interface TreeDeco {
  x: number;
  y: number;
  scale: number;
  variant: 0 | 1 | 2;
}

export interface LampPost {
  x: number;
  y: number;
}

export function worldToScreen(wx: number, wy: number, wz = 0): Vec2 {
  return {
    x: (wx - wy) * (ISO_TILE_W / 2),
    y: (wx + wy) * (ISO_TILE_H / 2) - wz * 18,
  };
}

export function screenToWorld(sx: number, sy: number): Vec2 {
  const a = sx / (ISO_TILE_W / 2);
  const b = sy / (ISO_TILE_H / 2);
  return {
    x: (a + b) / 2,
    y: (b - a) / 2,
  };
}

export const WORLD_BOUNDS = {
  minX: -80,
  maxX: 112,
  minY: -68,
  maxY: 92,
};

export const MAP_BUILDINGS = {
  terminalMain: { x: 4.5, y: 1.9, w: 14.5, h: 2.3 },
  terminalWing: { x: 19.0, y: 1.9, w: 7.4, h: 2.3 },
  atcTower: { x: 2.1, y: 7.2, w: 1.7, h: 1.7 },
  fuelStation: { x: 1.8, y: 4.3, w: 2.2, h: 1.8 },
  baggageArea: { x: 1.8, y: 1.9, w: 2.1, h: 1.9 },
  vehicleDepot: { x: 27.2, y: 4.2, w: 2.2, h: 2.1 },
  parkingGarage: { x: 9.2, y: -0.6, w: 6.2, h: 1.9 },
  cargoTerminal: { x: 19.6, y: -0.6, w: 5.8, h: 1.9 },
  hangar: { x: 1.6, y: -0.6, w: 4.6, h: 2.0 },
};

// Shared road / plaza / taxiway exclusion bounds (single source of truth for validation & rendering)
export const CITY_HIGHWAY_RECT = { x: -20.5, y: -2.15, w: 71, h: 1.5 };
export const TERMINAL_PLAZA_RECT = { x: 6.2, y: -0.84, w: 15.6, h: 2.75 };
export const VISITOR_PARKING_RECT = { x: 6.0, y: -4.35, w: 7.6, h: 2.05 };
export const CORE_TAXIWAY_RECTS = [
  // Main parallel taxiway A (y = 10.2)
  { x: -0.4, y: 9.25, w: 29.2, h: 1.9 },
  // Apron taxilane B (y = 7.45)
  { x: 4.8, y: 6.55, w: 22.0, h: 1.8 },
];
// Controlled perimeter taxiway overpass / tunnel corridors across the city boulevard
export const HIGHWAY_OVERPASS_ZONES = [
  { minX: -3.2, maxX: 1.6 },   // West perimeter bypass (includes twyN_w at x=0.4)
  { minX: 26.8, maxX: 31.4 },  // East perimeter bypass (includes twyE_mid at x=28.0)
];

export const SERVICE_ROAD_Y = 4.45;
export const VEHICLE_HOMES = {
  fuel: { x: 2.9, y: 4.9 },
  baggage: { x: 2.9, y: 3.9 },
  catering: { x: 27.4, y: 4.8 },
  tug: { x: 27.4, y: 5.6 },
  bus: { x: 26.8, y: 4.35 },
  maintenance: { x: 3.8, y: 1.45 },
  safety: { x: 2.8, y: 6.1 },
};

export function createInitialGates(): Gate[] {
  return [
    {
      id: 'G1',
      label: 'G1',
      position: { x: 6.5, y: 5.4 },
      standCenter: { x: 6.5, y: 5.75 },
      taxiNodeId: 'ap_g1',
      entryNodeId: 'gate_G1',
      terminalAnchor: { x: 6.5, y: 4.18 },
      allowedCategories: ['regional', 'narrow'],
      unlocked: true,
      occupiedBy: null,
      reservedBy: null,
      jetbridgeExtension: 0,
    },
    {
      id: 'G2',
      label: 'G2',
      position: { x: 11.5, y: 5.4 },
      standCenter: { x: 11.5, y: 5.75 },
      taxiNodeId: 'ap_g2',
      entryNodeId: 'gate_G2',
      terminalAnchor: { x: 11.5, y: 4.18 },
      allowedCategories: ['regional', 'narrow', 'medium'],
      unlocked: true,
      occupiedBy: null,
      reservedBy: null,
      jetbridgeExtension: 0,
    },
    {
      id: 'G3',
      label: 'G3',
      position: { x: 16.5, y: 5.4 },
      standCenter: { x: 16.5, y: 5.75 },
      taxiNodeId: 'ap_g3',
      entryNodeId: 'gate_G3',
      terminalAnchor: { x: 16.5, y: 4.18 },
      allowedCategories: ['regional', 'narrow', 'medium', 'widebody'],
      unlocked: true,
      occupiedBy: null,
      reservedBy: null,
      jetbridgeExtension: 0,
    },
    {
      id: 'G4',
      label: 'G4',
      position: { x: 21.5, y: 5.4 },
      standCenter: { x: 21.5, y: 5.75 },
      taxiNodeId: 'ap_g4',
      entryNodeId: 'gate_G4',
      terminalAnchor: { x: 21.5, y: 4.18 },
      allowedCategories: ['regional', 'narrow', 'medium', 'widebody'],
      unlocked: false,
      unlockUpgradeId: 'gate_4',
      occupiedBy: null,
      reservedBy: null,
      jetbridgeExtension: 0,
    },
    {
      id: 'G5',
      label: 'G5',
      position: { x: 25.4, y: 5.4 },
      standCenter: { x: 25.4, y: 5.75 },
      taxiNodeId: 'ap_g5',
      entryNodeId: 'gate_G5',
      terminalAnchor: { x: 25.4, y: 4.18 },
      allowedCategories: ['regional', 'narrow', 'medium', 'widebody'],
      unlocked: false,
      unlockUpgradeId: 'gate_5',
      occupiedBy: null,
      reservedBy: null,
      jetbridgeExtension: 0,
    },
  ];
}

export function createInitialRunways(): Runway[] {
  return [
    {
      id: 'RWY1',
      label: 'RWY 09L',
      y: 13.6,
      xStart: 0.4,
      xEnd: 27.6,
      unlocked: true,
      occupiedBy: null,
      operation: null,
      entryNodeWest: 'rwy1_w',
      exitNodeMid: 'rwy1_m',
      exitNodeEast: 'rwy1_e',
      category: 'international',
      orientation: 'EW',
      surface: 'asphalt',
      lightingLevel: 1,
      assignmentMode: 'both',
      closedForMaintenance: false,
      customBuilt: false,
      designatorA: '09L',
      designatorB: '27R',
    },
    {
      id: 'RWY2',
      label: 'RWY 09R',
      y: -3.2,
      xStart: 0.4,
      xEnd: 27.6,
      unlocked: false,
      unlockUpgradeId: 'runway_2',
      occupiedBy: null,
      operation: null,
      entryNodeWest: 'rwy2_w',
      exitNodeMid: 'rwy2_m',
      exitNodeEast: 'rwy2_e',
      category: 'international',
      orientation: 'EW',
      surface: 'asphalt',
      lightingLevel: 1,
      assignmentMode: 'both',
      closedForMaintenance: false,
      customBuilt: false,
      designatorA: '09R',
      designatorB: '27L',
    },
  ];
}

export const MAP_NODES: Record<string, MapNode> = {
  // Runway 1 nodes (y = 13.6)
  rwy1_w: { id: 'rwy1_w', pos: { x: 2.8, y: 13.6 }, kind: 'runway' },
  rwy1_m: { id: 'rwy1_m', pos: { x: 14.0, y: 13.6 }, kind: 'runway' },
  rwy1_e: { id: 'rwy1_e', pos: { x: 21.8, y: 13.6 }, kind: 'runway' },

  // Holding points for RWY1
  hold1_w: { id: 'hold1_w', pos: { x: 2.8, y: 11.4 }, kind: 'hold' },
  hold1_m: { id: 'hold1_m', pos: { x: 14.0, y: 11.4 }, kind: 'hold' },
  hold1_e: { id: 'hold1_e', pos: { x: 21.8, y: 11.4 }, kind: 'hold' },

  // Main parallel taxiway A (y = 10.2)
  twyA_1: { id: 'twyA_1', pos: { x: 2.8, y: 10.2 }, kind: 'taxi' },
  twyA_2: { id: 'twyA_2', pos: { x: 6.5, y: 10.2 }, kind: 'taxi' },
  twyA_3: { id: 'twyA_3', pos: { x: 11.5, y: 10.2 }, kind: 'taxi' },
  twyA_4: { id: 'twyA_4', pos: { x: 14.0, y: 10.2 }, kind: 'taxi' },
  twyA_5: { id: 'twyA_5', pos: { x: 16.5, y: 10.2 }, kind: 'taxi' },
  twyA_6: { id: 'twyA_6', pos: { x: 21.8, y: 10.2 }, kind: 'taxi' },
  twyA_7: { id: 'twyA_7', pos: { x: 25.4, y: 10.2 }, kind: 'taxi' },

  // Apron taxilane B (y = 7.45)
  ap_g1: { id: 'ap_g1', pos: { x: 6.5, y: 7.45 }, kind: 'apron' },
  ap_g2: { id: 'ap_g2', pos: { x: 11.5, y: 7.45 }, kind: 'apron' },
  ap_g3: { id: 'ap_g3', pos: { x: 16.5, y: 7.45 }, kind: 'apron' },
  ap_g4: { id: 'ap_g4', pos: { x: 21.5, y: 7.45 }, kind: 'apron' },
  ap_g5: { id: 'ap_g5', pos: { x: 25.4, y: 7.45 }, kind: 'apron' },

  // Gate stand positions (y = 5.4)
  gate_G1: { id: 'gate_G1', pos: { x: 6.5, y: 5.4 }, kind: 'gate' },
  gate_G2: { id: 'gate_G2', pos: { x: 11.5, y: 5.4 }, kind: 'gate' },
  gate_G3: { id: 'gate_G3', pos: { x: 16.5, y: 5.4 }, kind: 'gate' },
  gate_G4: { id: 'gate_G4', pos: { x: 21.5, y: 5.4 }, kind: 'gate' },
  gate_G5: { id: 'gate_G5', pos: { x: 25.4, y: 5.4 }, kind: 'gate' },

  // North Runway 2 connectors (used when unlocked)
  rwy2_w: { id: 'rwy2_w', pos: { x: 2.8, y: -3.2 }, kind: 'runway' },
  rwy2_m: { id: 'rwy2_m', pos: { x: 14.0, y: -3.2 }, kind: 'runway' },
  rwy2_e: { id: 'rwy2_e', pos: { x: 25.4, y: -3.2 }, kind: 'runway' },
  twyN_w: { id: 'twyN_w', pos: { x: 0.4, y: 10.2 }, kind: 'taxi' },
  twyN_mid: { id: 'twyN_mid', pos: { x: 0.4, y: -3.2 }, kind: 'taxi' },
  twyE_mid: { id: 'twyE_mid', pos: { x: 28.0, y: 10.2 }, kind: 'taxi' },
  twyE_n: { id: 'twyE_n', pos: { x: 28.0, y: -3.2 }, kind: 'taxi' },
};

const RAW_EDGES: [string, string][] = [
  // RWY1 connections
  ['rwy1_w', 'hold1_w'],
  ['hold1_w', 'twyA_1'],
  ['rwy1_m', 'hold1_m'],
  ['hold1_m', 'twyA_4'],
  ['rwy1_e', 'hold1_e'],
  ['hold1_e', 'twyA_6'],

  // Parallel taxiway A
  ['twyA_1', 'twyA_2'],
  ['twyA_2', 'twyA_3'],
  ['twyA_3', 'twyA_4'],
  ['twyA_4', 'twyA_5'],
  ['twyA_5', 'twyA_6'],
  ['twyA_6', 'twyA_7'],

  // Taxiway A -> Apron B
  ['twyA_2', 'ap_g1'],
  ['twyA_3', 'ap_g2'],
  ['twyA_5', 'ap_g3'],
  ['twyA_6', 'ap_g4'],
  ['twyA_7', 'ap_g5'],

  // Apron lane B
  ['ap_g1', 'ap_g2'],
  ['ap_g2', 'ap_g3'],
  ['ap_g3', 'ap_g4'],
  ['ap_g4', 'ap_g5'],

  // Apron B -> Gates
  ['ap_g1', 'gate_G1'],
  ['ap_g2', 'gate_G2'],
  ['ap_g3', 'gate_G3'],
  ['ap_g4', 'gate_G4'],
  ['ap_g5', 'gate_G5'],

  // Perimeter connectors to RWY2
  ['twyA_1', 'twyN_w'],
  ['twyN_w', 'twyN_mid'],
  ['twyN_mid', 'rwy2_w'],
  ['twyA_7', 'twyE_mid'],
  ['twyE_mid', 'twyE_n'],
  ['twyE_n', 'rwy2_e'],
  ['rwy2_w', 'rwy2_m'],
  ['rwy2_m', 'rwy2_e'],
];

export const MAP_EDGES: MapEdge[] = RAW_EDGES.map(([from, to]) => {
  const a = MAP_NODES[from].pos;
  const b = MAP_NODES[to].pos;
  return { from, to, length: Math.hypot(b.x - a.x, b.y - a.y) };
});

export const MAP_TREES: TreeDeco[] = [
  // Far west treeline (outside West Expansion Zone x: -7.0..-1.4)
  { x: -8.2, y: 1.4, scale: 1.15, variant: 0 },
  { x: -9.1, y: 4.0, scale: 1.0, variant: 1 },
  { x: -8.0, y: 6.8, scale: 1.2, variant: 2 },
  { x: -8.8, y: 9.5, scale: 0.95, variant: 0 },
  { x: -3.2, y: 12.2, scale: 1.05, variant: 1 },
  { x: -2.2, y: 15.8, scale: 1.0, variant: 2 },
  { x: -5.4, y: 14.8, scale: 0.9, variant: 0 },
  // Along terminal boulevard gardens
  { x: 4.1, y: 0.72, scale: 0.65, variant: 1 },
  { x: 8.0, y: 0.72, scale: 0.68, variant: 0 },
  { x: 16.4, y: 0.72, scale: 0.72, variant: 2 },
  { x: 18.2, y: 0.78, scale: 0.6, variant: 1 },
  { x: 26.2, y: 0.85, scale: 0.68, variant: 0 },
  // Far east park (outside East Expansion Zone x: 30.2..36.4, y: 1.4..10.2)
  { x: 37.6, y: 1.6, scale: 1.1, variant: 0 },
  { x: 38.2, y: 4.6, scale: 1.0, variant: 1 },
  { x: 37.8, y: 7.8, scale: 1.2, variant: 2 },
  { x: 36.8, y: 11.2, scale: 0.95, variant: 0 },
  { x: 30.4, y: 15.4, scale: 1.05, variant: 1 },
  { x: 34.8, y: 15.0, scale: 0.92, variant: 2 },
  // Far south treeline (outside South Reserve Zone y: 16.3..18.9)
  { x: 3.8, y: 20.4, scale: 1.0, variant: 0 },
  { x: 9.2, y: 20.7, scale: 1.1, variant: 2 },
  { x: 14.8, y: 20.5, scale: 0.9, variant: 1 },
  { x: 20.4, y: 20.8, scale: 1.12, variant: 0 },
  { x: 25.6, y: 20.4, scale: 0.95, variant: 2 },
  // North border (beyond highway & reserved RWY2)
  { x: -3.8, y: -5.6, scale: 1.08, variant: 0 },
  { x: 3.0, y: -5.8, scale: 1.02, variant: 1 },
  { x: 8.5, y: -6.1, scale: 1.15, variant: 0 },
  { x: 15.2, y: -5.7, scale: 0.95, variant: 2 },
  { x: 21.8, y: -6.0, scale: 1.05, variant: 1 },
  { x: 27.6, y: -5.6, scale: 0.92, variant: 0 },
  { x: 33.2, y: -5.4, scale: 1.1, variant: 2 },
  // Tower landscaping
  { x: 1.6, y: 9.2, scale: 0.62, variant: 2 },
  { x: 4.3, y: 8.6, scale: 0.58, variant: 1 },
];

export const APRON_LAMPS: LampPost[] = [
  { x: 4.8, y: 4.65 },
  { x: 9.0, y: 4.65 },
  { x: 14.0, y: 4.65 },
  { x: 19.0, y: 4.65 },
  { x: 23.6, y: 4.65 },
  { x: 26.8, y: 4.65 },
  { x: 4.8, y: 11.1 },
  { x: 9.8, y: 11.1 },
  { x: 17.8, y: 11.1 },
  { x: 23.8, y: 11.1 },
];
