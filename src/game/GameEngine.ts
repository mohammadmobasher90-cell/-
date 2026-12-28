import {
  CITY_HIGHWAY_RECT,
  CORE_TAXIWAY_RECTS,
  HIGHWAY_OVERPASS_ZONES,
  MAP_BUILDINGS,
  MAP_NODES,
  TERMINAL_PLAZA_RECT,
  VISITOR_PARKING_RECT,
} from './AirportMap';
import { isRectInOwnedLand, rectsOverlap } from './WorldDistricts';
import { AircraftSystem } from './AircraftSystem';
import { AudioManager } from './AudioManager';
import { BaggageSystem } from './BaggageSystem';
import { ClearanceControlSystem } from './ClearanceControlSystem';
import { EconomySystem } from './EconomySystem';
import { FlightScheduleSystem } from './FlightScheduleSystem';
import { GateManagement } from './GateManagement';
import { GroundServiceSystem } from './GroundServiceSystem';
import { MissionSystem } from './MissionSystem';
import { PassengerSystem } from './PassengerSystem';
import { RatingSystem } from './RatingSystem';
import { RunwaySystem } from './RunwaySystem';
import { DEFAULT_SETTINGS, SaveManager } from './SaveManager';
import { TaxiwaySystem } from './TaxiwaySystem';
import { UpgradeSystem } from './UpgradeSystem';
import {
  ACHIEVEMENT_DEFS,
  AIRCRAFT_SPECS,
  AIRLINE_CONTRACT_DEFS,
  AIRLINE_LIVERIES,
  ActiveSeasonalState,
  Aircraft,
  AircraftCategory,
  AirlineContractState,
  AirlineLivery,
  AirportCrisis,
  AirportCustomizationState,
  AirportRating,
  BaggageBatch,
  BUILDER_GEM_COSTS,
  BuildJob,
  CLASH_BUILDING_DEFS,
  ClearanceRequest,
  CloudProfilePatch,
  CloudTxKind,
  CollectorState,
  ConstructionTool,
  CustomAirlineState,
  CustomTaxiwaySegment,
  DailyFinance,
  EconomyTransaction,
  FlightControlMode,
  FloatingText,
  GameAlert,
  GameMode,
  GameSettings,
  GameStats,
  INITIAL_CREDITS,
  INITIAL_FUEL_RESERVES,
  INITIAL_GEMS,
  LAND_EXPANSION_DEFS,
  LandExpansionDef,
  LiveEvent,
  MAX_BUILDERS,
  MISSION_DEFS,
  ManualClearancePrefs,
  MissionDef,
  ObstacleItem,
  PLACEABLE_BUILDING_DEFS,
  PassengerGroup,
  PlacedBuilding,
  PlacedBuildingKind,
  RIVAL_AIRPORT_SEEDS,
  RUNWAY_CATEGORY_DEFS,
  RivalAirportEntry,
  RoutePreference,
  Runway,
  RunwayCategory,
  RunwayOrientation,
  RunwaySurface,
  SEASONAL_EVENT_DEFS,
  STAFF_DEPT_DEFS,
  SaveData,
  ScheduledFlight,
  ServiceVehicle,
  SkyDropCrate,
  SkyDropRewardKind,
  SmokeParticle,
  StaffDepartmentState,
  StaffDeptId,
  StaffShiftMode,
  TERMINAL_THEMES,
  TRANSIT_DEFS,
  TerminalFacility,
  TerminalQueues,
  TerminalThemeId,
  TransitLevels,
  UPGRADE_DEFS,
  UpgradeDef,
  Vec2,
  WORLD_ROUTE_DEFS,
  WeatherKind,
  computeLevelFromXp,
  formatPersianNumber,
  getClashUpgradeCost,
  getCollectorStats,
  getInstantFinishGems,
  getPlacedCollectorStats,
  getPlacedUpgradeCost,
  getStreakMultiplier,
} from './types';

export interface EngineSnapshot {
  airportName: string;
  mode: GameMode;
  credits: number;
  xp: number;
  level: number;
  simTime: number;
  speedMultiplier: number;
  paused: boolean;
  weather: WeatherKind;
  aircraft: Aircraft[];
  schedule: ScheduledFlight[];
  vehicles: ServiceVehicle[];
  queues: TerminalQueues;
  rating: AirportRating;
  dailyFinance: DailyFinance;
  occupiedEdgesCount: number;
  gates: ReturnType<GateManagement['getUnlockedGates']>;
  allGates: GateManagement['gates'];
  runways: RunwaySystem['runways'];
  upgrades: Record<string, number>;
  unlockedLand: string[];
  achievements: string[];
  contracts: AirlineContractState[];
  activeEvent: LiveEvent | null;
  activeCrisis: AirportCrisis | null;
  rushSurgeActive: boolean;
  onTimeStreak: number;
  bestOnTimeStreak: number;
  streakMultiplier: number;
  skyDrops: SkyDropCrate[];
  rivalLeague: RivalAirportEntry[];
  leagueTierFa: string;
  leagueNextTierScore: number | null;
  // Clash-style progression snapshot
  fuelReserves: number;
  gems: number;
  buildersMax: number;
  buildersBusy: number;
  hqLevel: number;
  buildingLevels: Record<string, number>;
  activeJobs: BuildJob[];
  collectors: Record<string, number>;
  collectorCaps: Record<string, number>;
  obstacles: ObstacleItem[];
  selectedBuildingId: string | null;
  selectedPlacedId: string | null;
  placedBuildings: PlacedBuilding[];
  airportValue: number;
  developmentProgress: number;
  saveRevision: number;
  stats: GameStats;
  ledger: EconomyTransaction[];
  claimedMissions: string[];
  claimableMissionCount: number;
  alerts: GameAlert[];
  settings: GameSettings;
  selectedAircraftId: string | null;
  selectedGateId: string | null;
  tutorialCompleted: boolean;
  tutorialStep: number;
  lastSavedAt: number | null;
  hasSave: boolean;
  constructionTool: ConstructionTool;
  customTaxiways: CustomTaxiwaySegment[];
  // Phase 8 Realistic Simulation & Clearance Control snapshot
  flightControlMode: FlightControlMode;
  manualClearancePrefs: ManualClearancePrefs;
  pendingClearances: ClearanceRequest[];
  clearanceHistory: ClearanceRequest[];
  passengerGroups: PassengerGroup[];
  terminalFacilities: TerminalFacility[];
  baggageBatches: BaggageBatch[];
  operationsSummary: {
    totalPaxInAirport: number;
    departingPax: number;
    arrivingPax: number;
    activePaxGroups: number;
    busyFacilities: number;
    fullFacilities: number;
    availableVehicles: number;
    busyVehicles: number;
    completedVehicleTasks: number;
    activeBaggageBatches: number;
    delayedFlights: number;
    pendingClearances: number;
  };
  // Phase 9 Airport Empire expansion
  dayHour: number;
  dayPeriodFa: string;
  staff: Record<StaffDeptId, StaffDepartmentState>;
  transitLevels: TransitLevels;
  customization: AirportCustomizationState;
  customAirline: CustomAirlineState;
  activeSeasonal: ActiveSeasonalState | null;
  trophies: string[];
}

function defaultBuildingLevels(): Record<string, number> {
  return {
    hq: 1,
    atc_tower: 1,
    fuel_depot: 1,
    commercial_hub: 1,
    baggage_hub: 1,
    maintenance_hangar: 1,
  };
}

function defaultStaff(): Record<StaffDeptId, StaffDepartmentState> {
  return {
    atc: { id: 'atc', level: 1, shiftMode: 'balanced' },
    ground: { id: 'ground', level: 1, shiftMode: 'balanced' },
    security: { id: 'security', level: 1, shiftMode: 'balanced' },
    maintenance: { id: 'maintenance', level: 1, shiftMode: 'balanced' },
  };
}

function defaultTransit(): TransitLevels {
  return { taxi: 1, bus: 0, metro: 0 };
}

function defaultCustomization(): AirportCustomizationState {
  return {
    terminalTheme: 'navy_gold',
    unlockedThemes: ['navy_gold'],
    terminalName: 'ترمینال بین‌المللی ۱',
    runwayNames: { RWY1: 'باند ۰۹ چپ', RWY2: 'باند ۰۹ راست' },
  };
}

function defaultCustomAirline(): CustomAirlineState {
  return {
    name: 'امپایر ایر',
    code: 'EMP',
    primaryColor: '#223B9E',
    tailColor: '#F7B928',
    fleet: { regional: 1, narrow: 0, medium: 0, widebody: 0 },
    unlockedRoutes: ['rt_dubai'],
  };
}

function defaultActiveSeasonal(): ActiveSeasonalState {
  return {
    id: SEASONAL_EVENT_DEFS[0].id,
    progress: 0,
    completed: false,
    remainingSec: 600,
  };
}

function defaultCollectors(): CollectorState[] {
  const now = Date.now();
  return CLASH_BUILDING_DEFS.filter((d) => Boolean(d.collectorKind)).map((d) => ({
    buildingId: d.id,
    stored: d.collectorKind === 'credits' ? 160 : 40,
    lastUpdatedAtMs: now,
  }));
}

function defaultObstacles(): ObstacleItem[] {
  return [
    { id: 'obs_1', kind: 'crate', x: 0.4, y: 11.2, clearCost: 120, gemReward: 8, cleared: false },
    { id: 'obs_2', kind: 'shrub', x: 28.4, y: 11.4, clearCost: 90, gemReward: 6, cleared: false },
    { id: 'obs_3', kind: 'rock', x: 29.8, y: 8.8, clearCost: 180, gemReward: 10, cleared: false },
    { id: 'obs_4', kind: 'crate', x: -0.6, y: 8.4, clearCost: 150, gemReward: 9, cleared: false },
    { id: 'obs_5', kind: 'shrub', x: 0.1, y: 2.3, clearCost: 80, gemReward: 5, cleared: false },
    { id: 'obs_6', kind: 'rock', x: 26.8, y: 1.6, clearCost: 220, gemReward: 12, cleared: false },
    { id: 'obs_7', kind: 'crate', x: 10.6, y: 15.1, clearCost: 200, gemReward: 11, cleared: false },
    { id: 'obs_8', kind: 'shrub', x: 19.4, y: 15.2, clearCost: 110, gemReward: 7, cleared: false },
  ];
}

function defaultContracts(): AirlineContractState[] {
  return AIRLINE_CONTRACT_DEFS.map((def) => ({
    id: def.id,
    signed: def.signFee === 0,
    reputation: def.signFee === 0 ? 72 : 50,
    flightsCompleted: 0,
  }));
}

function emptyStats(): GameStats {
  return {
    arrivalsReceived: 0,
    gatesAssigned: 0,
    passengersHandled: 0,
    aircraftRefueled: 0,
    departuresCompleted: 0,
    onTimeFlights: 0,
    delayedFlights: 0,
    maintenanceCompleted: 0,
    cargoTonsHandled: 0,
    creditsEarned: 0,
    creditsSpent: 0,
    upgradesPurchased: 0,
    bestDailyProfit: 0,
    onTimeStreak: 0,
    bestOnTimeStreak: 0,
    eventsResolved: 0,
  };
}

function angleDiff(a: number, b: number): number {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export class GameEngine {
  public readonly taxiwaySystem = new TaxiwaySystem();
  public readonly runwaySystem = new RunwaySystem();
  public readonly gateManagement = new GateManagement();
  public readonly aircraftSystem = new AircraftSystem();
  public readonly scheduleSystem = new FlightScheduleSystem();
  public readonly passengerSystem = new PassengerSystem();
  public readonly baggageSystem = new BaggageSystem();
  public readonly clearanceSystem = new ClearanceControlSystem();
  public readonly groundServiceSystem = new GroundServiceSystem();
  public readonly economySystem = new EconomySystem();
  public readonly upgradeSystem = new UpgradeSystem();
  public readonly missionSystem = new MissionSystem();
  public readonly ratingSystem = new RatingSystem();
  public readonly saveManager = new SaveManager();
  public readonly audioManager: AudioManager;

  public airportName = 'فرودگاه بین‌المللی امپایر';
  public mode: GameMode = 'career';
  public weather: WeatherKind = 'clear';
  public xp = 0;
  public level = 1;
  public simTime = 0;
  public speedMultiplier = 1;
  public paused = false;
  public stats: GameStats = emptyStats();
  public settings: GameSettings = { ...DEFAULT_SETTINGS };
  public alerts: GameAlert[] = [];
  public floatingTexts: FloatingText[] = [];
  public particles: SmokeParticle[] = [];
  public skyDrops: SkyDropCrate[] = [];
  private skyDropTimer = 18;
  private skyDropSeq = 0;

  public selectedAircraftId: string | null = null;
  public selectedGateId: string | null = null;
  public tutorialCompleted = false;
  public tutorialOpenedBuild = false;
  public lastSavedAt: number | null = null;
  public menuDemoMode = true;
  public unlockedLand: string[] = [];
  public achievements: string[] = [];
  public contracts: AirlineContractState[] = defaultContracts();
  public activeEvent: LiveEvent | null = null;
  public activeCrisis: AirportCrisis | null = null;
  public rushSurgeUntilSim = 0;
  public fuelReserves = INITIAL_FUEL_RESERVES;
  public gems = INITIAL_GEMS;
  public buildersMax = 2;
  public buildingLevels: Record<string, number> = defaultBuildingLevels();
  public activeJobs: BuildJob[] = [];
  public collectorStates: CollectorState[] = defaultCollectors();
  public obstacles: ObstacleItem[] = defaultObstacles();
  public selectedBuildingId: string | null = null;
  public selectedPlacedId: string | null = null;
  public placedBuildings: PlacedBuilding[] = [];
  public buildShockwaves: { x: number; y: number; z: number; age: number; maxAge: number; color: string; maxRadius: number }[] = [];
  private buildSparkTimer = 0;
  public constructionTool: ConstructionTool = { mode: 'none' };
  public staff: Record<StaffDeptId, StaffDepartmentState> = defaultStaff();
  public transitLevels: TransitLevels = defaultTransit();
  public customization: AirportCustomizationState = defaultCustomization();
  public customAirline: CustomAirlineState = defaultCustomAirline();
  public activeSeasonal: ActiveSeasonalState | null = defaultActiveSeasonal();
  public trophies: string[] = [];
  public saveRevision = 1;
  private processedTxIds: string[] = [];

  private spawnTimer = 2.0;
  private weatherTimer = 110;
  private eventCooldown = 48;
  private crisisCooldown = 36;
  private saveTimer = 0;
  private collectorTickTimer = 0;
  private upkeepTimer = 32;
  private bailoutCooldown = 0;
  private edgeWaitMap = new Map<string, number>();
  private seq = 1;
  private listeners: Set<(snap: EngineSnapshot) => void> = new Set();
  private emitTimer = 0;
  private lastTx: EconomyTransaction | null = null;
  private onTxCallback: ((tx: EconomyTransaction) => void) | null = null;
  private onSaveRequest: ((save: SaveData, patch: CloudProfilePatch, immediate: boolean) => void) | null = null;
  private onCloudTx: ((txId: string, kind: CloudTxKind, amount: number, balanceAfter: number, label: string) => void) | null = null;

  constructor() {
    this.audioManager = new AudioManager(this.settings);
    this.passengerSystem.setCallbacks(
      (flightId, count) => {
        const ac = this.aircraftSystem.getById(flightId);
        if (ac) {
          ac.departingPaxBoarded = Math.min(ac.passengers, (ac.departingPaxBoarded ?? 0) + count);
        }
      },
      (flightId, count) => {
        const ac = this.aircraftSystem.getById(flightId);
        if (ac) {
          ac.arrivingPaxDisembarked = Math.min(ac.passengers, (ac.arrivingPaxDisembarked ?? 0) + count);
        }
      }
    );
    this.seedLiveDemo();
  }

  public setActiveAccount(uid: string | null): void {
    this.saveManager.setActiveUid(uid);
    if (!uid) {
      this.unlockedLand = [];
      this.achievements = [];
      this.processedTxIds = [];
      this.saveRevision = 1;
      this.lastSavedAt = null;
      this.seedLiveDemo();
      this.emitNow();
      return;
    }
    const existing = this.saveManager.load(uid);
    if (existing) {
      this.settings = { ...DEFAULT_SETTINGS, ...existing.settings };
      this.airportName = existing.airportName || this.airportName;
      this.saveRevision = existing.saveRevision ?? 1;
      this.unlockedLand = existing.unlockedLand ?? [];
      this.achievements = existing.achievements ?? [];
      this.processedTxIds = existing.processedTxIds ?? [];
      this.lastSavedAt = existing.savedAt ?? null;
      this.audioManager.updateSettings(this.settings);
    } else {
      this.unlockedLand = [];
      this.achievements = [];
      this.processedTxIds = [];
      this.saveRevision = 1;
      this.lastSavedAt = null;
    }
    this.emitNow();
  }

  public setOnSaveRequest(
    cb: (save: SaveData, patch: CloudProfilePatch, immediate: boolean) => void
  ): void {
    this.onSaveRequest = cb;
  }

  public setOnCloudTransaction(
    cb: (txId: string, kind: CloudTxKind, amount: number, balanceAfter: number, label: string) => void
  ): void {
    this.onCloudTx = cb;
  }

  public setOnFlightSettled(cb: (tx: EconomyTransaction) => void): void {
    this.onTxCallback = cb;
  }

  public subscribe(listener: (snap: EngineSnapshot) => void): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => this.listeners.delete(listener);
  }

  public emitNow(): void {
    const snap = this.getSnapshot();
    for (const l of this.listeners) l(snap);
  }

  public getSnapshot(): EngineSnapshot {
    const unlockedGates = this.gateManagement.getUnlockedGates();
    return {
      airportName: this.airportName,
      mode: this.mode,
      credits: this.economySystem.credits,
      xp: this.xp,
      level: this.level,
      simTime: this.simTime,
      speedMultiplier: this.speedMultiplier,
      paused: this.paused,
      weather: this.weather,
      aircraft: this.aircraftSystem.aircraft.map((a) => ({
        ...a,
        services: { ...a.services },
        position: { ...a.position },
        path: a.path.map((p) => ({ ...p })),
      })),
      schedule: this.scheduleSystem.getOrderedFlights(),
      vehicles: this.groundServiceSystem.vehicles.map((v) => ({
        ...v,
        position: { ...v.position },
      })),
      queues: { ...this.passengerSystem.queues },
      rating: this.ratingSystem.compute(
        this.stats,
        this.aircraftSystem.aircraft,
        this.passengerSystem.queues,
        unlockedGates.length
      ),
      dailyFinance: { ...this.economySystem.daily },
      occupiedEdgesCount: this.taxiwaySystem.getOccupiedEdgeCount(),
      gates: unlockedGates,
      allGates: this.gateManagement.gates.map((g) => ({ ...g })),
      runways: this.runwaySystem.runways.map((r) => ({ ...r })),
      upgrades: { ...this.upgradeSystem.levels },
      unlockedLand: [...this.unlockedLand],
      achievements: [...this.achievements],
      contracts: this.contracts.map((c) => ({ ...c })),
      activeEvent: this.activeEvent ? { ...this.activeEvent } : null,
      activeCrisis: this.activeCrisis ? { ...this.activeCrisis } : null,
      rushSurgeActive: this.rushSurgeUntilSim > this.simTime,
      onTimeStreak: this.stats.onTimeStreak ?? 0,
      bestOnTimeStreak: this.stats.bestOnTimeStreak ?? 0,
      streakMultiplier: getStreakMultiplier(this.stats.onTimeStreak ?? 0),
      skyDrops: this.skyDrops.map((d) => ({ ...d, position: { ...d.position } })),
      ...(() => {
        const lg = this.computeRivalLeagueInfo();
        return {
          rivalLeague: lg.entries,
          leagueTierFa: lg.tierNameFa,
          leagueNextTierScore: lg.nextTierScore,
        };
      })(),
      fuelReserves: Math.round(this.fuelReserves),
      gems: Math.round(this.gems),
      buildersMax: this.buildersMax,
      buildersBusy: this.getBuildersBusyCount(),
      hqLevel: this.buildingLevels.hq ?? 1,
      buildingLevels: { ...this.buildingLevels },
      activeJobs: this.activeJobs.map((j) => ({ ...j })),
      collectors: this.getCollectorStoredMap(),
      collectorCaps: this.getCollectorCapMap(),
      obstacles: this.obstacles.map((o) => ({ ...o })),
      selectedBuildingId: this.selectedBuildingId,
      selectedPlacedId: this.selectedPlacedId,
      placedBuildings: this.placedBuildings.map((b) => ({ ...b })),
      airportValue: this.computeAirportValue(),
      developmentProgress: this.computeDevelopmentProgress(),
      saveRevision: this.saveRevision,
      stats: { ...this.stats },
      ledger: [...this.economySystem.ledger],
      claimedMissions: this.missionSystem.toArray(),
      claimableMissionCount: this.missionSystem.getClaimableCount(this.stats),
      alerts: [...this.alerts],
      settings: { ...this.settings },
      selectedAircraftId: this.selectedAircraftId,
      selectedGateId: this.selectedGateId,
      tutorialCompleted: this.tutorialCompleted,
      tutorialStep: this.computeTutorialStep(),
      lastSavedAt: this.lastSavedAt,
      hasSave: this.saveManager.hasSave(),
      constructionTool: this.constructionTool.mode === 'none'
        ? { mode: 'none' }
        : { ...this.constructionTool },
      customTaxiways: this.taxiwaySystem.customSegments.map((s) => ({
        ...s,
        from: { ...s.from },
        to: { ...s.to },
      })),
      flightControlMode: this.clearanceSystem.mode,
      manualClearancePrefs: { ...this.clearanceSystem.prefs },
      pendingClearances: this.clearanceSystem.pending.map((r) => ({ ...r })),
      clearanceHistory: this.clearanceSystem.history.slice(0, 25).map((r) => ({ ...r })),
      passengerGroups: this.passengerSystem.groups.slice(0, 32).map((g) => ({
        ...g,
        position: { ...g.position },
        target: { ...g.target },
      })),
      terminalFacilities: this.passengerSystem.facilities.map((f) => ({ ...f })),
      baggageBatches: this.baggageSystem.batches.slice(0, 20).map((b) => ({ ...b })),
      operationsSummary: (() => {
        const pop = this.passengerSystem.getPopulationSummary();
        const veh = this.groundServiceSystem.getOperationalSummary();
        const bag = this.baggageSystem.getActiveSummary();
        return {
          totalPaxInAirport: pop.totalInAirport,
          departingPax: pop.departing,
          arrivingPax: pop.arriving,
          activePaxGroups: pop.activeGroups,
          busyFacilities: pop.busyFacilities,
          fullFacilities: pop.fullFacilities,
          availableVehicles: veh.available,
          busyVehicles: veh.busy,
          completedVehicleTasks: veh.completedTasks,
          activeBaggageBatches: bag.activeBatches,
          delayedFlights: this.aircraftSystem.aircraft.filter((a) => a.delaySeconds > 8).length,
          pendingClearances: this.clearanceSystem.pending.length,
        };
      })(),
      dayHour: ((this.simTime / 3600) + 6) % 24,
      dayPeriodFa: this.getDayPeriodFa(),
      staff: {
        atc: { ...this.staff.atc },
        ground: { ...this.staff.ground },
        security: { ...this.staff.security },
        maintenance: { ...this.staff.maintenance },
      },
      transitLevels: { ...this.transitLevels },
      customization: {
        ...this.customization,
        unlockedThemes: [...this.customization.unlockedThemes],
        runwayNames: { ...this.customization.runwayNames },
      },
      customAirline: {
        ...this.customAirline,
        fleet: { ...this.customAirline.fleet },
        unlockedRoutes: [...this.customAirline.unlockedRoutes],
      },
      activeSeasonal: this.activeSeasonal ? { ...this.activeSeasonal } : null,
      trophies: [...this.trophies],
    };
  }

  public getDayPeriodFa(): string {
    const h = ((this.simTime / 3600) + 6) % 24;
    if (h >= 5 && h < 8) return 'طلوع';
    if (h >= 8 && h < 17) return 'روز';
    if (h >= 17 && h < 20) return 'غروب';
    return 'شب';
  }

  public getCustomLivery(): AirlineLivery {
    return {
      id: 'custom_player',
      nameFa: this.customAirline.name,
      code: this.customAirline.code,
      fuselage: '#F4F7FC',
      tail: this.customAirline.tailColor,
      stripe: this.customAirline.primaryColor,
      accent: this.customAirline.tailColor,
      engine: this.customAirline.primaryColor,
    };
  }

  private getStaffMult(dept: StaffDeptId): number {
    const s = this.staff[dept];
    const shiftBoost = s.shiftMode === 'peak' ? 1.2 : s.shiftMode === 'economy' ? 0.85 : 1.0;
    return (1 + (s.level - 1) * 0.08) * shiftBoost;
  }

  public computeAirportValue(): number {
    let val = 25000 + Math.round(this.economySystem.credits);
    for (const def of UPGRADE_DEFS) {
      const lvl = this.upgradeSystem.getLevel(def.id);
      for (let i = 0; i < lvl; i++) {
        val += Math.round(def.cost * Math.pow(1.45, i) * 1.15);
      }
    }
    for (const land of LAND_EXPANSION_DEFS) {
      if (this.unlockedLand.includes(land.id)) val += land.bonusAirportValue;
    }
    for (const def of CLASH_BUILDING_DEFS) {
      const lvl = this.buildingLevels[def.id] ?? 1;
      val += lvl * 1800;
    }
    for (const pb of this.placedBuildings) {
      const def = PLACEABLE_BUILDING_DEFS.find((d) => d.kind === pb.kind);
      if (def) val += def.valueBonus * pb.level;
    }
    for (const r of this.runwaySystem.runways) {
      if (r.customBuilt) {
        val += this.runwaySystem.getRunwayLengthTiles(r) * 750 + (r.lightingLevel ?? 1) * 1400;
      }
    }
    val += this.taxiwaySystem.customSegments.length * 600;
    val += this.stats.departuresCompleted * 350;
    val += this.level * 2500;
    return Math.max(0, Math.round(val));
  }

  public getBuildingLevel(id: string): number {
    return this.buildingLevels[id] ?? 1;
  }

  private getCollectorStoredMap(): Record<string, number> {
    const m: Record<string, number> = {};
    for (const c of this.collectorStates) m[c.buildingId] = Math.floor(c.stored);
    return m;
  }

  private getCollectorCapMap(): Record<string, number> {
    const m: Record<string, number> = {};
    for (const def of CLASH_BUILDING_DEFS) {
      if (!def.collectorKind) continue;
      m[def.id] = getCollectorStats(def, this.getBuildingLevel(def.id)).capacity;
    }
    return m;
  }

  public selectBuilding(id: string | null): void {
    this.selectedBuildingId = id;
    if (id) {
      this.selectedAircraftId = null;
      this.selectedGateId = null;
      this.selectedPlacedId = null;
      this.audioManager.playClick();
    }
    this.emitNow();
  }

  public getBuildersBusyCount(): number {
    return (
      this.activeJobs.length +
      this.placedBuildings.filter((b) => b.buildRemainingSec > 0).length
    );
  }

  public selectPlacedBuilding(id: string | null): void {
    this.selectedPlacedId = id;
    if (id) {
      this.selectedAircraftId = null;
      this.selectedGateId = null;
      this.selectedBuildingId = null;
      this.audioManager.playClick();
    }
    this.emitNow();
  }

  public spawnBuildCelebration(cx: number, cy: number, z = 1.6, color = '#FFD866', maxRadius = 110): void {
    this.buildShockwaves.push({ x: cx, y: cy, z, age: 0, maxAge: 0.95, color, maxRadius });
    const palette = ['#FFD866', '#20D4E6', '#FFFFFF', '#34D399', '#F57B20'];
    for (let i = 0; i < 18; i++) {
      const angle = (Math.PI * 2 * i) / 18 + Math.random() * 0.25;
      const spd = 1.2 + Math.random() * 1.9;
      this.particles.push({
        x: cx,
        y: cy,
        z: z + Math.random() * 0.5,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        vz: 1.6 + Math.random() * 2.2,
        life: 0,
        maxLife: 0.75 + Math.random() * 0.45,
        radius: 2.5 + Math.random() * 3.2,
        color: palette[i % palette.length],
        alpha: 1,
      });
    }
  }

  public startPlaceBuilding(kind: PlacedBuildingKind): boolean {
    const def = PLACEABLE_BUILDING_DEFS.find((d) => d.kind === kind);
    if (!def) return false;
    if (this.level < def.levelRequired) {
      this.pushAlert(`برای ساخت «${def.nameFa}» باید به سطح ${formatPersianNumber(def.levelRequired)} برسید.`, 'warning');
      return false;
    }
    if (this.getBuildersBusyCount() >= this.buildersMax) {
      this.pushAlert('تمام تیم‌های ساخت‌وساز مشغول هستند. تیم جدید استخدام کنید یا ساخت فعلی را با الماس تمام کنید.', 'warning');
      return false;
    }
    if (this.economySystem.credits < def.baseCostCredits) {
      this.pushAlert(`اعتبار کافی نیست (نیاز به ${formatPersianNumber(def.baseCostCredits)} اعتبار).`, 'warning');
      return false;
    }
    if (this.fuelReserves < def.baseCostFuel) {
      this.pushAlert(`سوخت ذخیره کافی نیست (نیاز به ${formatPersianNumber(def.baseCostFuel)} سوخت).`, 'warning');
      return false;
    }
    this.selectedBuildingId = null;
    this.selectedPlacedId = null;
    this.selectedAircraftId = null;
    const defaultPos = this.findOpenBuildingSpot(def.w, def.h);
    const check = defaultPos
      ? this.validateBuildingPlacement(def.kind, def.w, def.h, defaultPos.x, defaultPos.y)
      : { valid: false, reasonFa: 'مکان آزاد برای ساخت پیدا نشد.' };
    this.constructionTool = {
      mode: 'place_building',
      kind,
      rotation: 0,
      hoverWorld: defaultPos,
      valid: check.valid,
      reasonFa: check.reasonFa,
      cost: def.baseCostCredits,
      fuelCost: def.baseCostFuel,
    };
    this.audioManager.playClick();
    this.emitNow();
    return true;
  }

  public startMovePlacedBuilding(id: string): boolean {
    const pb = this.placedBuildings.find((b) => b.id === id);
    if (!pb) return false;
    this.selectedPlacedId = null;
    this.constructionTool = {
      mode: 'place_building',
      kind: pb.kind,
      rotation: pb.rotation,
      hoverWorld: { x: pb.x, y: pb.y },
      valid: true,
      reasonFa: null,
      cost: 0,
      fuelCost: 0,
      moveId: pb.id,
    };
    this.audioManager.playClick();
    this.emitNow();
    return true;
  }

  public rotateConstructionBuilding(): void {
    if (this.constructionTool.mode !== 'place_building') return;
    const tool = this.constructionTool;
    const def = PLACEABLE_BUILDING_DEFS.find((d) => d.kind === tool.kind);
    if (!def) return;
    const nextRot: 0 | 1 = tool.rotation === 0 ? 1 : 0;
    const w = nextRot === 0 ? def.w : def.h;
    const h = nextRot === 0 ? def.h : def.w;
    const hover = tool.hoverWorld;
    const check = hover
      ? this.validateBuildingPlacement(def.kind, w, h, hover.x, hover.y, tool.moveId)
      : { valid: false, reasonFa: null };
    this.constructionTool = {
      ...tool,
      rotation: nextRot,
      valid: check.valid,
      reasonFa: check.reasonFa,
    };
    this.audioManager.playClick();
    this.emitNow();
  }

  private findOpenBuildingSpot(w: number, h: number): Vec2 | null {
    const candidates: Vec2[] = [
      { x: 24, y: 1.5 }, { x: 28, y: 1.5 }, { x: 32, y: 1.5 }, { x: -3, y: 1.5 }, { x: -7, y: 1.5 },
      { x: 31, y: 5 }, { x: 31, y: 8 }, { x: 34, y: 5 }, { x: -6, y: 5 }, { x: -6, y: 8 },
      { x: 10, y: -4 }, { x: 15, y: -4 }, { x: 20, y: -4 }, { x: 5, y: -4 },
    ];
    for (const c of candidates) {
      if (this.validateBuildingPlacement('palm_plaza', w, h, c.x, c.y).valid) {
        return c;
      }
    }
    return { x: 14, y: -4 };
  }

  public validateBuildingPlacement(
    _kind: PlacedBuildingKind,
    w: number,
    h: number,
    x: number,
    y: number,
    ignorePlacedId?: string
  ): { valid: boolean; reasonFa: string | null } {
    const rect = { x, y, w, h };
    if (!isRectInOwnedLand(rect, this.unlockedLand)) {
      return { valid: false, reasonFa: 'این زمین هنوز خریداری نشده است.' };
    }
    // Check overlap with core Clash buildings
    for (const def of CLASH_BUILDING_DEFS) {
      if (rectsOverlap(rect, def.pos, 0.15)) {
        return { valid: false, reasonFa: `تداخل با «${def.nameFa}»` };
      }
    }
    // Check overlap with ALL static MAP_BUILDINGS (terminal wing, hangar, garage, cargo, depot, etc.)
    for (const b of Object.values(MAP_BUILDINGS)) {
      if (rectsOverlap(rect, b, 0.18)) {
        return { valid: false, reasonFa: 'روی تأسیسات اصلی فرودگاه قرار می‌گیرد.' };
      }
    }
    // Check overlap with city highway boulevard, terminal entrance plaza & visitor parking
    if (rectsOverlap(rect, CITY_HIGHWAY_RECT, 0.15)) {
      return { valid: false, reasonFa: 'ساخت روی بزرگراه شهری مجاز نیست.' };
    }
    if (rectsOverlap(rect, TERMINAL_PLAZA_RECT, 0.15)) {
      return { valid: false, reasonFa: 'مسیر ورودی و میدان ترمینال نباید مسدود شود.' };
    }
    if (rectsOverlap(rect, VISITOR_PARKING_RECT, 0.12)) {
      return { valid: false, reasonFa: 'روی پارکینگ مراجعان مجاز نیست.' };
    }
    // Check overlap with main taxiway A & apron taxilane B
    for (const tr of CORE_TAXIWAY_RECTS) {
      if (rectsOverlap(rect, tr, 0.15)) {
        return { valid: false, reasonFa: 'مسیر حرکت تاکسی‌وی هواپیماها مسدود می‌شود.' };
      }
    }
    // Check overlap with custom player-built taxiways
    for (const seg of this.taxiwaySystem.customSegments) {
      if (this.segmentIntersectsRect(seg.from, seg.to, rect, 0.65)) {
        return { valid: false, reasonFa: 'روی مسیر تاکسی‌وی ساخته‌شده قرار می‌گیرد.' };
      }
    }
    // Check overlap with runways (and reserve RWY2 corridor so unlocking it later never hits a building!)
    for (const r of this.runwaySystem.runways) {
      const isReservedRwy2 = !r.unlocked && r.id === 'RWY2';
      if (!r.unlocked && !isReservedRwy2) continue;
      const rr =
        r.orientation === 'NS'
          ? {
              x: (r.xCenter ?? r.xStart) - 2.2,
              y: (r.yStart ?? r.y) - 0.8,
              w: 4.4,
              h: ((r.yEnd ?? r.y + 18) - (r.yStart ?? r.y)) + 1.6,
            }
          : {
              x: r.xStart - 0.8,
              y: r.y - 2.2,
              w: r.xEnd - r.xStart + 1.6,
              h: 4.4,
            };
      if (rectsOverlap(rect, rr, 0.1)) {
        return {
          valid: false,
          reasonFa: isReservedRwy2
            ? 'این فضا برای باند دوم (09R) ذخیره شده است.'
            : 'روی حریم ایمنی باند پرواز مجاز نیست.',
        };
      }
    }
    // Check overlap with gates/apron core
    for (const g of this.gateManagement.gates) {
      if (!g.unlocked) continue;
      if (rectsOverlap(rect, { x: g.position.x - 1.3, y: g.position.y - 1.3, w: 2.6, h: 2.6 }, 0.1)) {
        return { valid: false, reasonFa: 'حریم پارکینگ هواپیما و گیت‌ها اشغال می‌شود.' };
      }
    }
    // Check overlap with other placed buildings
    for (const pb of this.placedBuildings) {
      if (pb.id === ignorePlacedId) continue;
      if (rectsOverlap(rect, { x: pb.x, y: pb.y, w: pb.w, h: pb.h }, 0.12)) {
        return { valid: false, reasonFa: 'روی ساختمان دیگری قرار می‌گیرد.' };
      }
    }
    return { valid: true, reasonFa: null };
  }

  public confirmPlaceBuilding(explicitWorld?: Vec2): boolean {
    if (this.constructionTool.mode !== 'place_building') return false;
    const tool = this.constructionTool;
    const def = PLACEABLE_BUILDING_DEFS.find((d) => d.kind === tool.kind);
    if (!def) return false;
    const pos = explicitWorld
      ? { x: Math.round(explicitWorld.x), y: Math.round(explicitWorld.y) }
      : tool.hoverWorld;
    if (!pos) return false;
    const w = tool.rotation === 0 ? def.w : def.h;
    const h = tool.rotation === 0 ? def.h : def.w;
    const check = this.validateBuildingPlacement(def.kind, w, h, pos.x, pos.y, tool.moveId);
    if (!check.valid) {
      this.pushAlert(check.reasonFa ?? 'مکان انتخاب‌شده معتبر نیست.', 'warning');
      this.emitNow();
      return false;
    }

    // Move existing placed building
    if (tool.moveId) {
      const pb = this.placedBuildings.find((b) => b.id === tool.moveId);
      if (pb) {
        pb.x = pos.x;
        pb.y = pos.y;
        pb.w = w;
        pb.h = h;
        pb.rotation = tool.rotation;
        pb.popAnim = 1;
        this.spawnBuildCelebration(pos.x + w / 2, pos.y + h / 2, 0.8, '#20D4E6', 65);
        this.audioManager.playAssign();
        this.pushAlert(`«${def.nameFa}» با موفقیت جابجا شد.`, 'success');
      }
      this.constructionTool = { mode: 'none' };
      this.saveGame(true);
      this.emitNow();
      return true;
    }

    // Construct brand-new building
    if (this.getBuildersBusyCount() >= this.buildersMax) {
      this.pushAlert('تمام تیم‌های ساخت‌وساز مشغول هستند.', 'warning');
      return false;
    }
    if (this.economySystem.credits < def.baseCostCredits || this.fuelReserves < def.baseCostFuel) {
      this.pushAlert('اعتبار یا سوخت کافی برای شروع ساخت وجود ندارد.', 'warning');
      return false;
    }
    this.economySystem.spend(def.baseCostCredits);
    this.fuelReserves -= def.baseCostFuel;
    this.stats.creditsSpent += def.baseCostCredits;

    const newBldg: PlacedBuilding = {
      id: `pb_${def.kind}_${Date.now()}_${Math.floor(Math.random() * 999)}`,
      kind: def.kind,
      x: pos.x,
      y: pos.y,
      w,
      h,
      level: 0,
      rotation: tool.rotation,
      stored: 0,
      buildRemainingSec: def.baseBuildSec,
      buildTotalSec: def.baseBuildSec,
      targetLevel: 1,
      placedAtMs: Date.now(),
      popAnim: 1,
    };
    this.placedBuildings.push(newBldg);
    this.constructionTool = { mode: 'none' };
    this.audioManager.playAssign();
    this.addFloatingText(pos.x + w / 2, pos.y + h / 2, 1.8, `شروع ساخت ${def.nameFa}`, '#FFD866');
    this.pushAlert(`ساخت «${def.nameFa}» آغاز شد!`, 'info');
    this.saveGame(true);
    this.emitNow();
    return true;
  }

  public upgradePlacedBuilding(id: string): boolean {
    const pb = this.placedBuildings.find((b) => b.id === id);
    if (!pb) return false;
    const def = PLACEABLE_BUILDING_DEFS.find((d) => d.kind === pb.kind);
    if (!def) return false;
    if (pb.buildRemainingSec > 0) return false;
    if (pb.level >= def.maxLevel) return false;
    if (this.getBuildersBusyCount() >= this.buildersMax) {
      this.pushAlert('تمام تیم‌های ساخت‌وساز مشغول هستند.', 'warning');
      return false;
    }
    const cost = getPlacedUpgradeCost(def, pb.level);
    if (this.economySystem.credits < cost.credits || this.fuelReserves < cost.fuel) {
      this.pushAlert('اعتبار یا سوخت کافی برای ارتقا وجود ندارد.', 'warning');
      return false;
    }
    this.economySystem.spend(cost.credits);
    this.fuelReserves -= cost.fuel;
    this.stats.creditsSpent += cost.credits;
    pb.buildRemainingSec = cost.durationSec;
    pb.buildTotalSec = cost.durationSec;
    pb.targetLevel = pb.level + 1;
    this.audioManager.playAssign();
    this.addFloatingText(pb.x + pb.w / 2, pb.y + pb.h / 2, 1.9, `ارتقا به سطح ${formatPersianNumber(pb.targetLevel)}`, '#FFD866');
    this.saveGame(true);
    this.emitNow();
    return true;
  }

  public instantFinishPlacedBuilding(id: string): boolean {
    const pb = this.placedBuildings.find((b) => b.id === id);
    if (!pb || pb.buildRemainingSec <= 0) return false;
    const gemCost = getInstantFinishGems(pb.buildRemainingSec);
    if (this.gems < gemCost) {
      this.pushAlert(`الماس کافی نیست (نیاز به ${formatPersianNumber(gemCost)} الماس).`, 'warning');
      return false;
    }
    this.gems -= gemCost;
    pb.buildRemainingSec = 0;
    this.completePlacedBuilding(pb);
    this.saveGame(true);
    this.emitNow();
    return true;
  }

  private completePlacedBuilding(pb: PlacedBuilding): void {
    const def = PLACEABLE_BUILDING_DEFS.find((d) => d.kind === pb.kind);
    pb.level = Math.max(1, pb.targetLevel);
    pb.buildRemainingSec = 0;
    pb.popAnim = 1;
    this.stats.upgradesPurchased += 1;
    const prevLevel = this.level;
    this.xp += 85 + pb.level * 22;
    this.level = computeLevelFromXp(this.xp);
    if (this.level > prevLevel) {
      this.gems += 8;
      this.audioManager.playLevelUp();
    } else {
      this.audioManager.playUpgrade();
    }
    this.spawnBuildCelebration(pb.x + pb.w / 2, pb.y + pb.h / 2, 1.4, def?.accent ?? '#FFD866', 95);
    if (def) {
      this.addFloatingText(pb.x + pb.w / 2, pb.y + pb.h / 2, 2.3, `${def.nameFa} سطح ${formatPersianNumber(pb.level)}!`, '#34D399');
      this.pushAlert(`«${def.nameFa}» به سطح ${formatPersianNumber(pb.level)} رسید!`, 'success');
    }
    this.evaluateAchievements();
  }

  public collectFromPlacedBuilding(id: string): number {
    const pb = this.placedBuildings.find((b) => b.id === id);
    if (!pb || pb.level <= 0) return 0;
    const def = PLACEABLE_BUILDING_DEFS.find((d) => d.kind === pb.kind);
    if (!def || !def.collectorKind) return 0;
    const amount = Math.floor(pb.stored);
    if (amount <= 0) return 0;
    pb.stored = 0;
    if (def.collectorKind === 'credits') {
      this.economySystem.addCredits(amount);
      this.stats.creditsEarned += amount;
      this.addFloatingText(pb.x + pb.w / 2, pb.y + pb.h / 2, 2.1, `+${formatPersianNumber(amount)} اعتبار`, '#FFD866');
    } else {
      this.fuelReserves += amount;
      this.addFloatingText(pb.x + pb.w / 2, pb.y + pb.h / 2, 2.1, `+${formatPersianNumber(amount)} سوخت`, '#38BDF8');
    }
    this.audioManager.playCollectTick();
    this.saveGame(false);
    this.emitNow();
    return amount;
  }

  public sellPlacedBuilding(id: string): boolean {
    const idx = this.placedBuildings.findIndex((b) => b.id === id);
    if (idx < 0) return false;
    const pb = this.placedBuildings[idx];
    const def = PLACEABLE_BUILDING_DEFS.find((d) => d.kind === pb.kind);
    if (!def) return false;
    const refund = Math.round(def.baseCostCredits * 0.5 * Math.max(1, pb.level));
    this.placedBuildings.splice(idx, 1);
    this.economySystem.addCredits(refund);
    if (this.selectedPlacedId === id) this.selectedPlacedId = null;
    this.spawnBuildCelebration(pb.x + pb.w / 2, pb.y + pb.h / 2, 0.9, '#94A3B8', 58);
    this.addFloatingText(pb.x + pb.w / 2, pb.y + pb.h / 2, 1.8, `+${formatPersianNumber(refund)} بازپرداخت`, '#FFD866');
    this.pushAlert(`«${def.nameFa}» فروخته شد (+${formatPersianNumber(refund)} اعتبار).`, 'info');
    this.audioManager.playClick();
    this.saveGame(true);
    this.emitNow();
    return true;
  }

  public startBuildingUpgrade(buildingId: string): boolean {
    const def = CLASH_BUILDING_DEFS.find((d) => d.id === buildingId);
    if (!def) return false;
    const current = this.getBuildingLevel(buildingId);
    if (current >= def.maxLevel) return false;
    if (this.activeJobs.some((j) => j.buildingId === buildingId)) {
      this.pushAlert(`«${def.nameFa}» هم‌اکنون در حال ارتقا است.`, 'warning');
      return false;
    }
    if (this.getBuildersBusyCount() >= this.buildersMax) {
      this.pushAlert('تمام تیم‌های ساخت‌وساز مشغول هستند. با الماس تمام کنید یا تیم جدید بگیرید.', 'warning');
      return false;
    }
    const hqLevel = this.getBuildingLevel('hq');
    if (def.id !== 'hq' && current >= hqLevel) {
      this.pushAlert(`ابتدا باید ترمینال مرکزی (HQ) را به سطح ${formatPersianNumber(current + 1)} ارتقا دهید.`, 'warning');
      return false;
    }
    const cost = getClashUpgradeCost(def, current);
    if (this.economySystem.credits < cost.credits) {
      this.pushAlert(`اعتبار کافی نیست (نیاز به ${formatPersianNumber(cost.credits)} اعتبار).`, 'warning');
      return false;
    }
    if (this.fuelReserves < cost.fuel) {
      this.pushAlert(`سوخت ذخیره کافی نیست (نیاز به ${formatPersianNumber(cost.fuel)} سوخت).`, 'warning');
      return false;
    }
    this.economySystem.spend(cost.credits);
    this.fuelReserves -= cost.fuel;
    this.stats.creditsSpent += cost.credits;

    const job: BuildJob = {
      id: `job_${buildingId}_${Date.now()}`,
      buildingId,
      targetLevel: current + 1,
      startedAtMs: Date.now(),
      durationSec: cost.durationSec,
      totalSec: cost.durationSec,
    };
    this.activeJobs.push(job);
    this.audioManager.playAssign();
    this.addFloatingText(
      def.pos.x + def.pos.w / 2,
      def.pos.y + def.pos.h / 2,
      2.2,
      `شروع ارتقا → سطح ${formatPersianNumber(job.targetLevel)}`,
      '#FFD866'
    );
    this.pushAlert(`ارتقای «${def.nameFa}» به سطح ${formatPersianNumber(job.targetLevel)} آغاز شد!`, 'info');
    this.saveGame(true);
    this.emitNow();
    return true;
  }

  public instantFinishJob(jobId: string): boolean {
    const idx = this.activeJobs.findIndex((j) => j.id === jobId);
    if (idx < 0) return false;
    const job = this.activeJobs[idx];
    const gemCost = getInstantFinishGems(job.durationSec);
    if (this.gems < gemCost) {
      this.pushAlert(`الماس کافی نیست (نیاز به ${formatPersianNumber(gemCost)} الماس).`, 'warning');
      return false;
    }
    this.gems -= gemCost;
    this.activeJobs.splice(idx, 1);
    this.completeBuildJob(job);
    this.saveGame(true);
    this.emitNow();
    return true;
  }

  private completeBuildJob(job: BuildJob): void {
    const def = CLASH_BUILDING_DEFS.find((d) => d.id === job.buildingId);
    this.buildingLevels[job.buildingId] = job.targetLevel;
    this.stats.upgradesPurchased += 1;
    const prevLevel = this.level;
    this.xp += 110 + job.targetLevel * 28;
    this.level = computeLevelFromXp(this.xp);
    if (job.buildingId === 'hq') {
      this.gems += 12;
      this.passengerSystem.queues.capacity += 60;
      this.audioManager.playLevelUp();
    } else if (this.level > prevLevel) {
      this.gems += 8;
      this.audioManager.playLevelUp();
    } else {
      this.audioManager.playUpgrade();
    }
    if (def) {
      this.spawnBuildCelebration(
        def.pos.x + def.pos.w / 2,
        def.pos.y + def.pos.h / 2,
        def.id === 'atc_tower' ? 4.2 : 2.1,
        def.accent,
        def.id === 'hq' ? 145 : 105
      );
      this.addFloatingText(
        def.pos.x + def.pos.w / 2,
        def.pos.y + def.pos.h / 2,
        2.5,
        `سطح ${formatPersianNumber(job.targetLevel)} تکمیل شد!`,
        '#34D399'
      );
      this.pushAlert(`«${def.nameFa}» به سطح ${formatPersianNumber(job.targetLevel)} رسید!`, 'success');
    }
    this.evaluateAchievements();
  }

  public buyExtraBuilder(): boolean {
    if (this.buildersMax >= MAX_BUILDERS) return false;
    const nextNum = this.buildersMax + 1;
    const cost = BUILDER_GEM_COSTS[nextNum] ?? 300;
    if (this.gems < cost) {
      this.pushAlert(`برای استخدام تیم ساخت ${formatPersianNumber(nextNum)} نیاز به ${formatPersianNumber(cost)} الماس است.`, 'warning');
      return false;
    }
    this.gems -= cost;
    this.buildersMax = nextNum;
    this.audioManager.playLevelUp();
    this.pushAlert(`تیم ساخت‌وساز ${formatPersianNumber(nextNum)} استخدام شد!`, 'success');
    this.saveGame(true);
    this.emitNow();
    return true;
  }

  public collectFromBuilding(buildingId: string): number {
    const def = CLASH_BUILDING_DEFS.find((d) => d.id === buildingId);
    const col = this.collectorStates.find((c) => c.buildingId === buildingId);
    if (!def || !def.collectorKind || !col) return 0;
    const amount = Math.floor(col.stored);
    if (amount <= 0) return 0;
    col.stored = 0;
    col.lastUpdatedAtMs = Date.now();
    if (def.collectorKind === 'credits') {
      this.economySystem.addCredits(amount);
      this.stats.creditsEarned += amount;
      this.addFloatingText(def.pos.x + def.pos.w / 2, def.pos.y + def.pos.h / 2, 2.2, `+${formatPersianNumber(amount)} اعتبار`, '#FFD866');
    } else {
      this.fuelReserves += amount;
      this.addFloatingText(def.pos.x + def.pos.w / 2, def.pos.y + def.pos.h / 2, 2.2, `+${formatPersianNumber(amount)} سوخت`, '#38BDF8');
    }
    this.audioManager.playCollectTick();
    this.saveGame(false);
    this.emitNow();
    return amount;
  }

  public collectAllResources(): { credits: number; fuel: number } {
    let credits = 0;
    let fuel = 0;
    for (const def of CLASH_BUILDING_DEFS) {
      if (!def.collectorKind) continue;
      const got = this.collectFromBuilding(def.id);
      if (def.collectorKind === 'credits') credits += got;
      else fuel += got;
    }
    for (const pb of this.placedBuildings) {
      const def = PLACEABLE_BUILDING_DEFS.find((d) => d.kind === pb.kind);
      if (!def?.collectorKind) continue;
      const got = this.collectFromPlacedBuilding(pb.id);
      if (def.collectorKind === 'credits') credits += got;
      else fuel += got;
    }
    return { credits, fuel };
  }

  public clearObstacle(obstacleId: string): boolean {
    const obs = this.obstacles.find((o) => o.id === obstacleId && !o.cleared);
    if (!obs) return false;
    if (!this.economySystem.spend(obs.clearCost)) {
      this.pushAlert(`برای پاکسازی به ${formatPersianNumber(obs.clearCost)} اعتبار نیاز است.`, 'warning');
      return false;
    }
    obs.cleared = true;
    this.gems += obs.gemReward;
    this.stats.creditsSpent += obs.clearCost;
    this.xp += 35;
    this.level = computeLevelFromXp(this.xp);
    this.audioManager.playMission();
    this.addFloatingText(obs.x, obs.y, 1.5, `+${formatPersianNumber(obs.gemReward)} الماس`, '#67E8F9');
    this.pushAlert(`محوطه پاکسازی شد! +${formatPersianNumber(obs.gemReward)} الماس جایزه گرفتید.`, 'success');
    this.saveGame(true);
    this.emitNow();
    return true;
  }

  private updateBuildJobsAndCollectors(dt: number): void {
    // Update golden shockwave completion rings
    for (let i = this.buildShockwaves.length - 1; i >= 0; i--) {
      const sw = this.buildShockwaves[i];
      sw.age += dt;
      if (sw.age >= sw.maxAge) this.buildShockwaves.splice(i, 1);
    }

    if (this.menuDemoMode) return;
    let completedAny = false;
    for (let i = this.activeJobs.length - 1; i >= 0; i--) {
      const job = this.activeJobs[i];
      job.durationSec -= dt;
      if (job.durationSec <= 0) {
        this.activeJobs.splice(i, 1);
        this.completeBuildJob(job);
        completedAny = true;
      }
    }

    // Update placed buildings build timers & pop bounce animations
    for (const pb of this.placedBuildings) {
      if (pb.popAnim && pb.popAnim > 0) {
        pb.popAnim = Math.max(0, pb.popAnim - dt * 2.2);
      }
      if (pb.buildRemainingSec > 0) {
        pb.buildRemainingSec -= dt;
        if (pb.buildRemainingSec <= 0) {
          this.completePlacedBuilding(pb);
          completedAny = true;
        }
      }
    }

    // Ambient golden welding/hammering sparks at active construction sites
    this.buildSparkTimer += dt;
    if (this.buildSparkTimer >= 0.42) {
      this.buildSparkTimer = 0;
      for (const job of this.activeJobs) {
        const def = CLASH_BUILDING_DEFS.find((d) => d.id === job.buildingId);
        if (!def) continue;
        this.particles.push({
          x: def.pos.x + Math.random() * def.pos.w,
          y: def.pos.y + Math.random() * def.pos.h,
          z: 0.9 + Math.random() * 1.4,
          vx: (Math.random() - 0.5) * 0.9,
          vy: (Math.random() - 0.5) * 0.9,
          vz: 1.2 + Math.random() * 1.2,
          life: 0,
          maxLife: 0.55,
          radius: 2 + Math.random() * 1.8,
          color: Math.random() > 0.4 ? '#FFD866' : '#F4F7FC',
          alpha: 0.95,
        });
      }
      for (const pb of this.placedBuildings) {
        if (pb.buildRemainingSec <= 0) continue;
        this.particles.push({
          x: pb.x + Math.random() * pb.w,
          y: pb.y + Math.random() * pb.h,
          z: 0.6 + Math.random() * 1.1,
          vx: (Math.random() - 0.5) * 0.85,
          vy: (Math.random() - 0.5) * 0.85,
          vz: 1.1 + Math.random() * 1.1,
          life: 0,
          maxLife: 0.5,
          radius: 2 + Math.random() * 1.6,
          color: Math.random() > 0.4 ? '#FFD866' : '#20D4E6',
          alpha: 0.95,
        });
      }
    }

    if (completedAny) {
      this.saveGame(true);
    }

    this.collectorTickTimer += dt;
    if (this.collectorTickTimer >= 0.5) {
      const step = this.collectorTickTimer;
      this.collectorTickTimer = 0;
      const now = Date.now();
      for (const col of this.collectorStates) {
        const def = CLASH_BUILDING_DEFS.find((d) => d.id === col.buildingId);
        if (!def || !def.collectorKind) continue;
        const { prodPerMin, capacity } = getCollectorStats(def, this.getBuildingLevel(def.id));
        col.stored = Math.min(capacity, col.stored + (prodPerMin / 60) * step);
        col.lastUpdatedAtMs = now;
      }
      for (const pb of this.placedBuildings) {
        if (pb.level <= 0 || pb.buildRemainingSec > 0) continue;
        const def = PLACEABLE_BUILDING_DEFS.find((d) => d.kind === pb.kind);
        if (!def || !def.collectorKind) continue;
        const { prodPerMin, capacity } = getPlacedCollectorStats(def, pb.level);
        pb.stored = Math.min(capacity, pb.stored + (prodPerMin / 60) * step);
      }
    }
  }

  public computeDevelopmentProgress(): number {
    const totalUpgradeLevels = UPGRADE_DEFS.reduce((sum, u) => sum + u.maxLevel, 0);
    const doneUpgradeLevels = UPGRADE_DEFS.reduce(
      (sum, u) => sum + Math.min(u.maxLevel, this.upgradeSystem.getLevel(u.id)),
      0
    );
    const landRatio = this.unlockedLand.length / Math.max(1, LAND_EXPANSION_DEFS.length);
    const upgradeRatio = doneUpgradeLevels / Math.max(1, totalUpgradeLevels);
    const missionRatio = this.missionSystem.toArray().length / Math.max(1, MISSION_DEFS.length);
    const levelRatio = Math.min(1, (this.level - 1) / 7);
    const pct = 5 + upgradeRatio * 42 + landRatio * 23 + missionRatio * 18 + levelRatio * 12;
    return Math.max(0, Math.min(100, Math.round(pct)));
  }

  private evaluateAchievements(): boolean {
    let unlockedAny = false;
    for (const ach of ACHIEVEMENT_DEFS) {
      if (this.achievements.includes(ach.id)) continue;
      let val = 0;
      switch (ach.metric) {
        case 'departures':
          val = this.stats.departuresCompleted;
          break;
        case 'passengers':
          val = this.stats.passengersHandled;
          break;
        case 'upgrades':
          val = this.stats.upgradesPurchased;
          break;
        case 'land_unlocked':
          val = this.unlockedLand.length;
          break;
        case 'level':
          val = this.level;
          break;
        case 'credits_earned':
          val = this.stats.creditsEarned;
          break;
        case 'ontime':
          val = this.stats.onTimeFlights;
          break;
        case 'cargo':
          val = this.stats.cargoTonsHandled;
          break;
      }
      if (val >= ach.target) {
        this.achievements.push(ach.id);
        unlockedAny = true;
        if (!this.menuDemoMode) {
          this.pushAlert(`دستاورد جدید آزاد شد: «${ach.titleFa}»`, 'success');
        }
      }
    }
    return unlockedAny;
  }

  private recordUniqueTx(txId: string): boolean {
    if (this.processedTxIds.includes(txId)) return false;
    this.processedTxIds.push(txId);
    if (this.processedTxIds.length > 60) {
      this.processedTxIds = this.processedTxIds.slice(-60);
    }
    return true;
  }

  public renameAirport(name: string): void {
    const clean = name.trim().slice(0, 36);
    if (clean.length < 2) return;
    this.airportName = clean;
    this.saveGame(true);
    this.emitNow();
  }

  public hasLand(id: string): boolean {
    return this.unlockedLand.includes(id);
  }

  public purchaseLand(def: LandExpansionDef): boolean {
    if (this.unlockedLand.includes(def.id)) return false;
    if (this.level < def.levelRequired) return false;
    if (!this.economySystem.spend(def.cost)) return false;

    const txId = `land_${def.id}_${Date.now()}`;
    this.recordUniqueTx(txId);
    this.unlockedLand.push(def.id);
    this.stats.creditsSpent += def.cost;
    const prevLevel = this.level;
    this.xp += def.bonusXp;
    this.level = computeLevelFromXp(this.xp);
    if (this.level > prevLevel) {
      this.audioManager.playLevelUp();
      this.pushAlert(`تبریک! فرودگاه به سطح ${formatPersianNumber(this.level)} ارتقا یافت.`, 'success');
    }
    if (def.id === 'land_east') {
      this.passengerSystem.queues.capacity += 100;
    } else if (def.id === 'land_far_east') {
      this.passengerSystem.queues.capacity += 140;
    }
    this.evaluateAchievements();
    this.audioManager.playUpgrade();
    this.pushAlert(`${def.nameFa} با موفقیت انجام شد!`, 'success');
    if (this.onCloudTx) {
      this.onCloudTx(txId, 'land_purchase', -def.cost, this.economySystem.credits, def.nameFa);
    }
    this.saveGame(true);
    this.emitNow();
    return true;
  }

  public signContract(contractId: string): boolean {
    const def = AIRLINE_CONTRACT_DEFS.find((d) => d.id === contractId);
    if (!def) return false;
    let state = this.contracts.find((c) => c.id === contractId);
    if (!state) {
      state = { id: contractId, signed: false, reputation: 50, flightsCompleted: 0 };
      this.contracts.push(state);
    }
    if (state.signed) return false;
    if (this.level < def.levelRequired) {
      this.pushAlert(`برای قرارداد با ${def.nameFa} به سطح ${formatPersianNumber(def.levelRequired)} نیاز است.`, 'warning');
      return false;
    }
    if (!this.economySystem.spend(def.signFee)) {
      this.pushAlert(`اعتبار کافی برای امضای قرارداد با ${def.nameFa} نیست.`, 'warning');
      return false;
    }
    state.signed = true;
    state.reputation = 65;
    this.stats.creditsSpent += def.signFee;
    const prevLevel = this.level;
    this.xp += 110;
    this.level = computeLevelFromXp(this.xp);
    if (this.level > prevLevel) {
      this.audioManager.playLevelUp();
    } else {
      this.audioManager.playMission();
    }
    this.addFloatingText(14, 7, 1.8, `قرارداد ${def.nameFa}`, '#20D4E6');
    this.pushAlert(`قرارداد رسمی با «${def.nameFa}» امضا شد! پاداش +${formatPersianNumber(def.bonusPerFlight)} اعتبار در هر پرواز.`, 'success');
    this.saveGame(true);
    this.emitNow();
    return true;
  }

  public respondToEvent(accept: boolean): void {
    const ev = this.activeEvent;
    if (!ev) return;
    this.activeEvent = null;
    this.eventCooldown = 58 + Math.random() * 28;

    if (!accept) {
      this.audioManager.playClick();
      this.pushAlert(`رویداد «${ev.titleFa}» رد شد.`, 'info');
      this.emitNow();
      return;
    }

    if (ev.cost > 0 && !this.economySystem.spend(ev.cost)) {
      this.pushAlert('اعتبار کافی برای پذیرش این درخواست نیست.', 'warning');
      this.emitNow();
      return;
    }
    if (ev.cost > 0) this.stats.creditsSpent += ev.cost;
    this.stats.eventsResolved = (this.stats.eventsResolved ?? 0) + 1;

    const unlockedMedium = this.upgradeSystem.getLevel('fleet_medium') > 0;
    if (ev.kind === 'emergency_landing') {
      const ac = this.aircraftSystem.createIncoming(unlockedMedium, this.simTime, 'narrow');
      ac.priority = true;
      ac.specialTag = 'emergency';
      ac.maintenanceCondition = 44;
      ac.etaSeconds = 2;
      this.stats.arrivalsReceived += 1;
      this.selectedAircraftId = ac.id;
      this.audioManager.playEventAlert();
      this.pushAlert(`پرواز اضطراری ${ac.flightNumber} آماده فرود فوری است! (+۳٬۵۰۰ اعتبار پاداش)`, 'warning', ac.id);
    } else if (ev.kind === 'vip_charter') {
      const vipLivery = AIRLINE_LIVERIES.find((l) => l.id === 'sahab') ?? AIRLINE_LIVERIES[0];
      const ac = this.aircraftSystem.createIncoming(false, this.simTime, 'regional');
      ac.livery = vipLivery;
      ac.flightNumber = `SV-${100 + Math.floor(Math.random() * 800)}`;
      ac.priority = true;
      ac.specialTag = 'vip';
      ac.etaSeconds = 2;
      this.stats.arrivalsReceived += 1;
      this.selectedAircraftId = ac.id;
      this.audioManager.playAssign();
      this.pushAlert(`جت وی‌آی‌پی ${ac.flightNumber} در مسیر تقرب است! (+۱٬۸۵۰ اعتبار پاداش)`, 'success', ac.id);
    } else if (ev.kind === 'rush_surge') {
      this.rushSurgeUntilSim = this.simTime + 1100;
      this.spawnTimer = Math.min(this.spawnTimer, 3);
      this.audioManager.playStreak();
      this.addFloatingText(14, 11, 2.0, 'موج تقاضا فعال شد!', '#FFD866');
      this.pushAlert('موج مسافر فعال شد! تمامی پروازها تا مدت محدود +۳۵٪ درآمد بیشتر دارند.', 'success');
    } else if (ev.kind === 'safety_audit') {
      const reward = 1800;
      this.economySystem.addCredits(reward);
      this.stats.creditsEarned += reward;
      const prevLevel = this.level;
      this.xp += 120;
      this.level = computeLevelFromXp(this.xp);
      if (this.level > prevLevel) this.audioManager.playLevelUp();
      else this.audioManager.playMission();
      this.addFloatingText(14, 5, 2.0, `+${formatPersianNumber(reward)} بازرسی`, '#34D399');
      this.pushAlert('بازرسی ایمنی با نمره عالی انجام شد! +۱٬۸۰۰ اعتبار پاداش و ارتقای اعتبار فرودگاه.', 'success');
    }

    this.saveGame(true);
    this.emitNow();
  }

  public dispatchAllPending(): number {
    let count = 0;
    const incoming = this.aircraftSystem.aircraft
      .filter((a) => a.state === 'incoming')
      .sort((a, b) => Number(b.priority) - Number(a.priority));
    for (const ac of incoming) {
      if (this.assignRunwayAndGate(ac.id, undefined, undefined, 'standard', true)) {
        count += 1;
      }
    }
    const ready = this.aircraftSystem.aircraft
      .filter((a) => a.state === 'ready_departure' && !a.maintenanceInProgress)
      .sort((a, b) => Number(b.priority) - Number(a.priority));
    for (const ac of ready) {
      if (this.clearForDeparture(ac.id, undefined, true)) {
        count += 1;
      }
    }
    const waitingRunway = this.aircraftSystem.aircraft
      .filter((a) => a.state === 'waiting_runway' && !a.runwayAccessApproved)
      .sort((a, b) => Number(b.priority) - Number(a.priority));
    for (const ac of waitingRunway) {
      if (this.authorizeRunwayAccess(ac.id, ac.departureRunwayId ?? undefined, true)) {
        count += 1;
      }
    }
    if (count > 0) {
      this.audioManager.playAssign();
      this.pushAlert(`${formatPersianNumber(count)} پرواز به‌صورت خودکار اعزام و هدایت شد.`, 'success');
      this.emitNow();
    } else {
      this.pushAlert('در حال حاضر باند یا گیت آزاد برای اعزام خودکار موجود نیست.', 'warning');
    }
    return count;
  }

  private computeTutorialStep(): number {
    if (this.stats.gatesAssigned < 1) return 0;
    if (this.stats.aircraftRefueled < 1) return 1;
    if (this.stats.departuresCompleted < 1) return 2;
    if (this.stats.upgradesPurchased < 1 && !this.tutorialOpenedBuild && this.placedBuildings.length < 1) return 3;
    if (this.placedBuildings.length < 1 && this.unlockedLand.length < 1 && this.stats.upgradesPurchased < 1) return 4;
    return 5;
  }

  public completeTutorial(): void {
    this.tutorialCompleted = true;
    this.saveGame(true);
    this.emitNow();
  }

  public reopenTutorial(): void {
    this.tutorialCompleted = false;
    this.emitNow();
  }

  public markBuildOpened(): void {
    if (!this.tutorialOpenedBuild) {
      this.tutorialOpenedBuild = true;
      this.saveGame(false);
      this.emitNow();
    }
  }

  public seedLiveDemo(): void {
    this.menuDemoMode = true;
    this.weather = 'clear';
    this.taxiwaySystem.reset();
    this.runwaySystem.reset();
    this.gateManagement.reset();
    this.aircraftSystem.reset();
    this.scheduleSystem.reset();
    this.passengerSystem.reset();
    this.groundServiceSystem.reset();
    this.floatingTexts = [];
    this.particles = [];
    this.skyDrops = [];
    this.skyDropTimer = 18;
    this.skyDropSeq = 0;
    this.activeEvent = null;
    this.activeCrisis = null;
    this.rushSurgeUntilSim = 0;
    this.simTime = 18000;
    this.paused = false;
    this.speedMultiplier = 1;

    const ac1 = this.aircraftSystem.createIncoming(false, this.simTime, 'regional');
    const g1 = this.gateManagement.getById('G1')!;
    ac1.state = 'servicing';
    ac1.position = { ...g1.position };
    ac1.altitude = 0;
    ac1.heading = -Math.PI / 2;
    ac1.pitch = 0;
    ac1.assignedGateId = g1.id;
    ac1.assignedRunwayId = 'RWY1';
    ac1.dockProgress = 1;
    ac1.fuelLevel = 62;
    ac1.services = { passengers_out: 1, baggage: 0.55, refuel: 0.45, cabin: 0.3, passengers_in: 0.2 };
    ac1.baggageStage = 'sorting';
    this.gateManagement.markOccupied(g1.id, ac1.id);
    this.groundServiceSystem.dispatchForGate(ac1.id, g1, 'fuel', 'refuel');
    this.groundServiceSystem.dispatchForGate(ac1.id, g1, 'baggage', 'baggage');

    const ac2 = this.aircraftSystem.createIncoming(false, this.simTime, 'narrow');
    const g2 = this.gateManagement.getById('G2')!;
    ac2.state = 'servicing';
    ac2.position = { ...g2.position };
    ac2.altitude = 0;
    ac2.heading = -Math.PI / 2;
    ac2.pitch = 0;
    ac2.assignedGateId = g2.id;
    ac2.assignedRunwayId = 'RWY1';
    ac2.dockProgress = 1;
    ac2.fuelLevel = 78;
    ac2.services = { passengers_out: 0.7, baggage: 0.4, refuel: 0.65, cabin: 0.5, passengers_in: 0.1 };
    ac2.baggageStage = 'unloading';
    this.gateManagement.markOccupied(g2.id, ac2.id);
    this.groundServiceSystem.dispatchForGate(ac2.id, g2, 'catering', 'cabin');

    const ac3 = this.aircraftSystem.createIncoming(false, this.simTime, 'narrow');
    this.assignRunwayAndGate(ac3.id, 'RWY1', 'G3', 'standard', true);
    this.spawnTimer = 18;
  }

  public startNewGame(mode: GameMode, airportName?: string): void {
    this.audioManager.unlock();
    this.audioManager.playClick();
    this.menuDemoMode = false;
    this.mode = mode;
    this.weather = 'clear';
    if (airportName?.trim()) this.airportName = airportName.trim();

    this.taxiwaySystem.reset();
    this.runwaySystem.reset();
    this.gateManagement.reset();
    this.aircraftSystem.reset();
    this.scheduleSystem.reset();
    this.passengerSystem.reset();
    this.baggageSystem.reset();
    this.clearanceSystem.reset();
    this.clearanceSystem.setMode(this.settings.flightControlMode ?? 'semi_auto');
    if (this.settings.manualClearancePrefs) {
      this.clearanceSystem.updatePrefs(this.settings.manualClearancePrefs);
    }
    this.groundServiceSystem.reset();
    this.economySystem.reset(
      mode === 'free_play' ? 22000 : mode === 'rush_hour' ? 9000 : INITIAL_CREDITS
    );
    this.upkeepTimer = 32;
    this.upgradeSystem.reset();
    this.missionSystem.reset();

    this.xp = 0;
    this.level = 1;
    this.simTime = mode === 'rush_hour' ? 14400 : 3600;
    this.speedMultiplier = 1;
    this.paused = false;
    this.stats = emptyStats();
    this.alerts = [];
    this.floatingTexts = [];
    this.particles = [];
    this.skyDrops = [];
    this.skyDropTimer = 18;
    this.skyDropSeq = 0;
    this.selectedAircraftId = null;
    this.selectedGateId = null;
    this.tutorialCompleted = false;
    this.tutorialOpenedBuild = false;
    this.unlockedLand = [];
    this.achievements = [];
    this.contracts = defaultContracts();
    this.activeEvent = null;
    this.activeCrisis = null;
    this.rushSurgeUntilSim = 0;
    this.eventCooldown = 50;
    this.crisisCooldown = 34;
    this.fuelReserves = INITIAL_FUEL_RESERVES;
    this.gems = INITIAL_GEMS;
    this.buildersMax = 2;
    this.buildingLevels = defaultBuildingLevels();
    this.activeJobs = [];
    this.collectorStates = defaultCollectors();
    this.obstacles = defaultObstacles();
    this.selectedBuildingId = null;
    this.selectedPlacedId = null;
    this.placedBuildings = [];
    this.buildShockwaves = [];
    this.constructionTool = { mode: 'none' };
    this.staff = defaultStaff();
    this.transitLevels = defaultTransit();
    this.customization = defaultCustomization();
    this.customAirline = defaultCustomAirline();
    this.activeSeasonal = defaultActiveSeasonal();
    this.trophies = [];
    this.processedTxIds = [];
    this.saveRevision = Math.max(1, this.saveRevision + 1);

    this.scheduleSystem.ensureUpcoming(this.simTime, false, 5);
    const firstEntry = this.scheduleSystem.takeNextScheduled(this.simTime, false);
    firstEntry.category = 'regional';
    const first = this.aircraftSystem.createFromSchedule(firstEntry, this.simTime);
    first.etaSeconds = 5;
    first.clearanceStatus = this.clearanceSystem.requiresApproval('arrival_request')
      ? 'pending_approval'
      : 'approved';
    if (this.clearanceSystem.requiresApproval('arrival_request')) {
      const freeGate = this.gateManagement.getCompatibleFreeGates(first.category)[0];
      const freeRwy = this.runwaySystem.findFreeRunway('landing', first.category);
      this.clearanceSystem.ensureRequest(first, 'arrival_request', this.simTime, freeGate?.id ?? null, freeRwy?.id ?? null);
    }
    this.stats.arrivalsReceived += 1;
    this.selectedAircraftId = first.id;
    this.pushAlert(`پرواز ${first.flightNumber} از ${first.originFa} در انتظار تخصیص باند و گیت است.`, 'info', first.id);

    if (mode === 'rush_hour') {
      const secondEntry = this.scheduleSystem.takeNextScheduled(this.simTime, false);
      const second = this.aircraftSystem.createFromSchedule(secondEntry, this.simTime);
      second.etaSeconds = 9;
      this.stats.arrivalsReceived += 1;
    }

    this.scheduleSystem.syncFromAircraft(this.aircraftSystem.aircraft);
    this.spawnTimer = mode === 'rush_hour' ? 15 : 24;
    this.weatherTimer = 140;
    this.saveGame(true);
    this.emitNow();
  }

  public continueGame(overrideData?: SaveData | null): boolean {
    const data = overrideData ?? this.saveManager.load();
    if (!data) {
      this.startNewGame('career');
      return false;
    }
    this.audioManager.unlock();
    this.audioManager.playClick();
    this.menuDemoMode = false;
    this.airportName = data.airportName || this.airportName;
    this.mode = data.mode || 'career';
    this.weather = data.weather ?? 'clear';
    this.economySystem.credits = data.credits;
    this.economySystem.ledger = data.ledger ?? [];
    if (data.dailyFinance) this.economySystem.daily = { ...data.dailyFinance };
    this.xp = data.xp ?? 0;
    this.level = data.level ?? computeLevelFromXp(this.xp);
    this.simTime = data.simTime ?? 3600;
    this.upgradeSystem.load(data.upgrades ?? {});
    this.unlockedLand = Array.isArray(data.unlockedLand) ? [...data.unlockedLand] : [];
    this.achievements = Array.isArray(data.achievements) ? [...data.achievements] : [];
    if (Array.isArray(data.contracts) && data.contracts.length > 0) {
      this.contracts = AIRLINE_CONTRACT_DEFS.map((def) => {
        const found = data.contracts?.find((c) => c.id === def.id);
        return found
          ? { ...found }
          : { id: def.id, signed: def.signFee === 0, reputation: def.signFee === 0 ? 72 : 50, flightsCompleted: 0 };
      });
    } else {
      this.contracts = defaultContracts();
    }
    this.rushSurgeUntilSim = typeof data.rushSurgeUntilSim === 'number' ? data.rushSurgeUntilSim : 0;
    this.activeEvent = null;
    this.eventCooldown = 52;
    // Load Clash progression with offline catch-up!
    const elapsedRealSec = Math.max(0, Math.min(86400, (Date.now() - (data.savedAt ?? Date.now())) / 1000));
    this.fuelReserves = typeof data.fuelReserves === 'number' ? data.fuelReserves : INITIAL_FUEL_RESERVES;
    this.gems = typeof data.gems === 'number' ? data.gems : INITIAL_GEMS;
    this.buildersMax = typeof data.buildersMax === 'number' ? Math.max(2, Math.min(MAX_BUILDERS, data.buildersMax)) : 2;
    this.buildingLevels = { ...defaultBuildingLevels(), ...(data.buildingLevels ?? {}) };
    this.obstacles = Array.isArray(data.obstacles) && data.obstacles.length > 0
      ? data.obstacles.map((o) => ({ ...o }))
      : defaultObstacles();
    this.selectedBuildingId = null;
    this.selectedPlacedId = null;
    this.buildShockwaves = [];
    this.skyDrops = [];
    this.skyDropTimer = 22;
    this.skyDropSeq = 0;
    this.placedBuildings = Array.isArray(data.placedBuildings)
      ? data.placedBuildings.map((b) => {
          const left = b.buildRemainingSec > 0 ? b.buildRemainingSec - elapsedRealSec : 0;
          const completedOffline = b.buildRemainingSec > 0 && left <= 0;
          const nextLevel = completedOffline ? Math.max(1, b.targetLevel) : b.level;
          const def = PLACEABLE_BUILDING_DEFS.find((d) => d.kind === b.kind);
          const colGain =
            def && def.collectorKind && nextLevel > 0
              ? (getPlacedCollectorStats(def, nextLevel).prodPerMin / 60) * elapsedRealSec
              : 0;
          const cap = def && def.collectorKind ? getPlacedCollectorStats(def, nextLevel).capacity : 0;
          return {
            ...b,
            level: nextLevel,
            buildRemainingSec: Math.max(0, left),
            stored: Math.min(cap, (b.stored ?? 0) + colGain),
            popAnim: 0,
          };
        })
      : [];

    if (Array.isArray(data.activeJobs)) {
      const remaining: BuildJob[] = [];
      for (const job of data.activeJobs) {
        const left = job.durationSec - elapsedRealSec;
        if (left <= 0) {
          this.buildingLevels[job.buildingId] = job.targetLevel;
        } else {
          remaining.push({ ...job, durationSec: left });
        }
      }
      this.activeJobs = remaining;
    } else {
      this.activeJobs = [];
    }

    const baseCols = defaultCollectors();
    this.collectorStates = baseCols.map((base) => {
      const found = data.collectors?.find((c) => c.buildingId === base.buildingId);
      const def = CLASH_BUILDING_DEFS.find((d) => d.id === base.buildingId);
      const { prodPerMin, capacity } = def
        ? getCollectorStats(def, this.getBuildingLevel(def.id))
        : { prodPerMin: 20, capacity: 200 };
      const startStored = found ? found.stored : base.stored;
      const gained = (prodPerMin / 60) * elapsedRealSec;
      return {
        buildingId: base.buildingId,
        stored: Math.min(capacity, startStored + gained),
        lastUpdatedAtMs: Date.now(),
      };
    });
    this.processedTxIds = Array.isArray(data.processedTxIds) ? [...data.processedTxIds].slice(-60) : [];
    this.saveRevision = typeof data.saveRevision === 'number' ? data.saveRevision : 1;
    this.missionSystem.load(data.claimedMissions ?? []);
    this.stats = { ...emptyStats(), ...(data.stats ?? {}) };
    this.settings = { ...DEFAULT_SETTINGS, ...(data.settings ?? {}) };
    this.clearanceSystem.reset();
    this.clearanceSystem.loadState({
      mode: data.flightControlMode ?? this.settings.flightControlMode ?? 'semi_auto',
      prefs: data.manualClearancePrefs ?? this.settings.manualClearancePrefs,
      pending: data.pendingClearances,
      history: data.clearanceHistory,
    });
    this.settings.flightControlMode = this.clearanceSystem.mode;
    this.settings.manualClearancePrefs = { ...this.clearanceSystem.prefs };
    this.tutorialCompleted = Boolean(data.tutorialCompleted);
    this.tutorialOpenedBuild = this.stats.upgradesPurchased > 0;
    this.audioManager.updateSettings(this.settings);
    this.lastSavedAt = data.savedAt ?? null;
    if (this.unlockedLand.includes('land_east') && this.passengerSystem.queues.capacity < 320) {
      this.passengerSystem.syncCapacity(this.upgradeSystem.getLevel('terminal_wing'));
      this.passengerSystem.queues.capacity += 100;
    }

    this.taxiwaySystem.reset();
    this.runwaySystem.reset();
    this.runwaySystem.loadCustomAndOverrides(data.customRunways, data.runwayOverrides);
    this.runwaySystem.syncUnlocks(this.upgradeSystem.levels);
    for (const r of this.runwaySystem.runways) {
      if (r.customBuilt) {
        this.registerCustomRunwayNodes(r);
      }
    }
    this.taxiwaySystem.loadCustomSegments(data.customTaxiways);
    this.constructionTool = { mode: 'none' };
    this.gateManagement.reset();
    this.gateManagement.syncUnlocks(this.upgradeSystem.levels);
    this.groundServiceSystem.reset();
    this.groundServiceSystem.loadState(data.vehicleStates);
    this.floatingTexts = [];
    this.particles = [];
    this.alerts = [];
    this.selectedAircraftId = null;
    this.selectedGateId = null;
    this.paused = false;
    this.speedMultiplier = 1;

    if (data.terminalQueues) {
      this.passengerSystem.loadQueues(data.terminalQueues);
    } else {
      this.passengerSystem.reset();
    }
    this.passengerSystem.loadState(data.passengerGroups, data.terminalFacilities);
    this.baggageSystem.reset();
    this.baggageSystem.loadBatches(data.baggageBatches);
    this.staff = {
      atc: data.staff?.atc ? { ...data.staff.atc } : { id: 'atc', level: 1, shiftMode: 'balanced' },
      ground: data.staff?.ground ? { ...data.staff.ground } : { id: 'ground', level: 1, shiftMode: 'balanced' },
      security: data.staff?.security ? { ...data.staff.security } : { id: 'security', level: 1, shiftMode: 'balanced' },
      maintenance: data.staff?.maintenance ? { ...data.staff.maintenance } : { id: 'maintenance', level: 1, shiftMode: 'balanced' },
    };
    this.transitLevels = data.transitLevels ? { ...data.transitLevels } : defaultTransit();
    this.customization = data.customization
      ? {
          ...data.customization,
          unlockedThemes: [...(data.customization.unlockedThemes ?? ['navy_gold'])],
          runwayNames: { ...(data.customization.runwayNames ?? {}) },
        }
      : defaultCustomization();
    this.customAirline = data.customAirline
      ? {
          ...data.customAirline,
          fleet: { ...defaultCustomAirline().fleet, ...(data.customAirline.fleet ?? {}) },
          unlockedRoutes: [...(data.customAirline.unlockedRoutes ?? ['rt_dubai'])],
        }
      : defaultCustomAirline();
    this.activeSeasonal = data.activeSeasonal ? { ...data.activeSeasonal } : defaultActiveSeasonal();
    this.trophies = Array.isArray(data.trophies) ? [...data.trophies] : [];
    this.audioManager.setWeatherAmbience(this.weather);

    if (data.schedule && data.schedule.length > 0) {
      this.scheduleSystem.load(data.schedule);
    } else {
      this.scheduleSystem.reset();
      this.scheduleSystem.ensureUpcoming(this.simTime, this.upgradeSystem.getLevel('fleet_medium') > 0, 5);
    }

    // Recover active aircraft positions, states & occupancy cleanly!
    if (data.activeAircraft && data.activeAircraft.length > 0) {
      this.aircraftSystem.load(data.activeAircraft);
      for (const ac of this.aircraftSystem.aircraft) {
        if (ac.assignedGateId && (ac.state === 'servicing' || ac.state === 'docking' || ac.state === 'ready_departure')) {
          this.gateManagement.markOccupied(ac.assignedGateId, ac.id);
        } else if (ac.assignedGateId && (ac.state === 'landing' || ac.state === 'runway_exit' || ac.state === 'taxi_to_gate')) {
          this.gateManagement.reserve(ac.assignedGateId, ac.id);
        }
        if (ac.assignedRunwayId && ac.state === 'landing') {
          this.runwaySystem.reserve(ac.assignedRunwayId, ac.id, 'landing');
        }
        if (ac.departureRunwayId && ac.state === 'taking_off') {
          this.runwaySystem.reserve(ac.departureRunwayId, ac.id, 'takeoff');
        }
      }
      this.pushAlert('وضعیت قبلی فرودگاه با موفقیت بازیابی شد.', 'success');
    } else {
      this.aircraftSystem.reset();
      const entry = this.scheduleSystem.takeNextScheduled(
        this.simTime,
        this.upgradeSystem.getLevel('fleet_medium') > 0
      );
      const ac = this.aircraftSystem.createFromSchedule(entry, this.simTime);
      this.stats.arrivalsReceived += 1;
      this.selectedAircraftId = ac.id;
      this.pushAlert(`پرواز ${ac.flightNumber} وارد محدوده فرودگاه شد.`, 'info', ac.id);
    }

    this.scheduleSystem.syncFromAircraft(this.aircraftSystem.aircraft);
    this.spawnTimer = 20;
    this.emitNow();
    return true;
  }

  public buildSaveData(pendingSync = true): SaveData {
    const now = Date.now();
    return {
      version: 3,
      saveRevision: this.saveRevision,
      airportName: this.airportName,
      mode: this.mode,
      credits: this.economySystem.credits,
      xp: this.xp,
      level: this.level,
      simTime: this.simTime,
      upgrades: { ...this.upgradeSystem.levels },
      unlockedLand: [...this.unlockedLand],
      claimedMissions: this.missionSystem.toArray(),
      achievements: [...this.achievements],
      processedTxIds: [...this.processedTxIds].slice(-60),
      stats: { ...this.stats },
      ledger: [...this.economySystem.ledger].slice(0, 30),
      dailyFinance: { ...this.economySystem.daily },
      schedule: this.scheduleSystem.flights.slice(-20).map((f) => ({ ...f })),
      activeAircraft: this.aircraftSystem.aircraft
        .filter((a) => a.state !== 'departed')
        .slice(0, 16)
        .map((a) => ({
          ...a,
          position: { ...a.position },
          services: { ...a.services },
          path: a.path.slice(0, 12).map((p) => ({ ...p })),
          pathNodeIds: [...a.pathNodeIds].slice(0, 12),
          reservedEdgeKeys: [],
        })),
      terminalQueues: { ...this.passengerSystem.queues },
      weather: this.weather,
      tutorialCompleted: this.tutorialCompleted,
      contracts: this.contracts.map((c) => ({ ...c })),
      rushSurgeUntilSim: this.rushSurgeUntilSim,
      fuelReserves: Math.round(this.fuelReserves),
      gems: Math.round(this.gems),
      buildersMax: this.buildersMax,
      buildingLevels: { ...this.buildingLevels },
      activeJobs: this.activeJobs.map((j) => ({ ...j })),
      collectors: this.collectorStates.map((c) => ({ ...c })),
      obstacles: this.obstacles.map((o) => ({ ...o })),
      placedBuildings: this.placedBuildings.map((b) => ({ ...b })),
      customRunways: this.runwaySystem.exportCustomRunways(),
      customTaxiways: this.taxiwaySystem.customSegments.map((s) => ({
        ...s,
        from: { ...s.from },
        to: { ...s.to },
      })),
      runwayOverrides: this.runwaySystem.exportOverrides(),
      flightControlMode: this.clearanceSystem.mode,
      manualClearancePrefs: { ...this.clearanceSystem.prefs },
      pendingClearances: this.clearanceSystem.exportState().pending,
      clearanceHistory: this.clearanceSystem.exportState().history,
      passengerGroups: this.passengerSystem.exportState().groups,
      terminalFacilities: this.passengerSystem.exportState().facilities,
      baggageBatches: this.baggageSystem.exportBatches(),
      vehicleStates: this.groundServiceSystem.exportState(),
      staff: {
        atc: { ...this.staff.atc },
        ground: { ...this.staff.ground },
        security: { ...this.staff.security },
        maintenance: { ...this.staff.maintenance },
      },
      transitLevels: { ...this.transitLevels },
      customization: {
        ...this.customization,
        unlockedThemes: [...this.customization.unlockedThemes],
        runwayNames: { ...this.customization.runwayNames },
      },
      customAirline: {
        ...this.customAirline,
        fleet: { ...this.customAirline.fleet },
        unlockedRoutes: [...this.customAirline.unlockedRoutes],
      },
      activeSeasonal: this.activeSeasonal ? { ...this.activeSeasonal } : null,
      trophies: [...this.trophies],
      settings: { ...this.settings },
      savedAt: now,
      pendingSync,
    };
  }

  public buildCloudProfilePatch(): CloudProfilePatch {
    return {
      airportName: this.airportName,
      airportLevel: this.level,
      airportValue: this.computeAirportValue(),
      credits: this.economySystem.credits,
      totalPassengers: this.stats.passengersHandled,
      totalFlights: this.stats.departuresCompleted,
      achievements: [...this.achievements],
      developmentProgress: this.computeDevelopmentProgress(),
    };
  }

  public saveGame(immediateCloud = false): void {
    if (this.menuDemoMode) return;
    this.saveRevision += 1;
    const payload = this.buildSaveData(true);
    if (this.saveManager.save(payload)) {
      this.lastSavedAt = payload.savedAt;
    }
    if (this.onSaveRequest) {
      this.onSaveRequest(payload, this.buildCloudProfilePatch(), immediateCloud);
    }
  }

  public markCloudSynced(): void {
    const existing = this.saveManager.load();
    if (existing && existing.saveRevision === this.saveRevision) {
      this.saveManager.save({ ...existing, pendingSync: false });
    }
  }

  public updateSettings(partial: Partial<GameSettings>): void {
    this.settings = { ...this.settings, ...partial };
    if (partial.flightControlMode) {
      this.clearanceSystem.setMode(partial.flightControlMode);
      this.settings.manualClearancePrefs = { ...this.clearanceSystem.prefs };
      this.settings.autoAssign = partial.flightControlMode === 'auto';
    } else if (typeof partial.autoAssign === 'boolean' && !partial.manualClearancePrefs) {
      const mapped: FlightControlMode = partial.autoAssign ? 'auto' : 'semi_auto';
      this.clearanceSystem.setMode(mapped);
      this.settings.flightControlMode = mapped;
      this.settings.manualClearancePrefs = { ...this.clearanceSystem.prefs };
    }
    if (partial.manualClearancePrefs) {
      this.clearanceSystem.updatePrefs(partial.manualClearancePrefs);
      this.settings.manualClearancePrefs = { ...this.clearanceSystem.prefs };
    }
    this.audioManager.updateSettings(this.settings);
    this.saveGame(false);
    this.emitNow();
  }

  // ─── Phase 8: 3-Mode Flight Clearance Control API ────────────────────────

  public setFlightControlMode(mode: FlightControlMode): void {
    this.clearanceSystem.setMode(mode);
    this.settings.flightControlMode = mode;
    this.settings.manualClearancePrefs = { ...this.clearanceSystem.prefs };
    this.settings.autoAssign = mode === 'auto';
    this.audioManager.playClick();
    const label =
      mode === 'auto'
        ? 'تمام‌خودکار (هوش مصنوعی)'
        : mode === 'semi_auto'
        ? 'نیمه‌خودکار (توصیه‌شده)'
        : 'تمام‌دستی (حرفه‌ای)';
    this.pushAlert(`حالت کنترل مجوز پرواز به «${label}» تغییر یافت.`, 'info');
    this.saveGame(false);
    this.emitNow();
  }

  public updateManualClearancePrefs(partial: Partial<ManualClearancePrefs>): void {
    this.clearanceSystem.updatePrefs(partial);
    this.settings.manualClearancePrefs = { ...this.clearanceSystem.prefs };
    this.audioManager.playClick();
    this.saveGame(false);
    this.emitNow();
  }

  public approveClearance(requestId: string, customRunwayId?: string, customGateId?: string): boolean {
    const req = this.clearanceSystem.getPendingById(requestId);
    if (!req) return false;
    const ac = this.aircraftSystem.getById(req.aircraftId);
    if (!ac) {
      this.clearanceSystem.resolveRequest(requestId, 'rejected', 'player', this.simTime, 'پرواز دیگر فعال نیست');
      this.emitNow();
      return false;
    }

    if (req.kind === 'arrival_request') {
      const ok = this.assignRunwayAndGate(
        ac.id,
        customRunwayId ?? req.suggestedRunwayId ?? undefined,
        customGateId ?? req.suggestedGateId ?? undefined,
        ac.routePreference,
        false
      );
      if (ok) {
        ac.isHeld = false;
        ac.clearanceStatus = 'landing';
        this.clearanceSystem.resolveRequest(requestId, 'approved', 'player', this.simTime);
      }
      return ok;
    }

    if (req.kind === 'runway_access') {
      const rwyId = customRunwayId ?? ac.departureRunwayId ?? req.suggestedRunwayId ?? undefined;
      return this.authorizeRunwayAccess(ac.id, rwyId);
    }

    // departure_clearance
    const ok = this.clearForDeparture(ac.id, customRunwayId ?? req.suggestedRunwayId ?? undefined, false);
    if (ok) {
      ac.isHeld = false;
      ac.departureApproved = true;
      ac.clearanceStatus = 'authorized';
      this.clearanceSystem.resolveRequest(requestId, 'authorized', 'player', this.simTime);
    }
    return ok;
  }

  public rejectClearance(requestId: string): boolean {
    const req = this.clearanceSystem.getPendingById(requestId);
    if (!req) return false;
    const ac = this.aircraftSystem.getById(req.aircraftId);
    if (req.kind === 'arrival_request' && ac && ac.state === 'incoming') {
      this.passengerSystem.cancelFlightGroups(ac.id);
      ac.state = 'departed';
      ac.clearanceStatus = 'rejected';
      if (this.selectedAircraftId === ac.id) this.selectedAircraftId = null;
      this.stats.delayedFlights += 1;
      this.pushAlert(`درخواست ورود پرواز ${ac.flightNumber} رد شد و به فرودگاه جایگزین هدایت گردید.`, 'warning');
    } else if (ac) {
      ac.isHeld = true;
      ac.clearanceStatus = 'on_hold';
      this.pushAlert(`مجوز خروج پرواز ${ac.flightNumber} فعلاً متوقف شد.`, 'warning', ac.id);
    }
    this.clearanceSystem.resolveRequest(requestId, 'rejected', 'player', this.simTime, 'رد توسط مدیر برج مراقبت');
    this.audioManager.playClick();
    this.saveGame(false);
    this.emitNow();
    return true;
  }

  public holdClearance(requestId: string): boolean {
    const req = this.clearanceSystem.getPendingById(requestId);
    if (!req) return false;
    const nextHold = req.status !== 'on_hold';
    this.clearanceSystem.setHold(requestId, nextHold);
    const ac = this.aircraftSystem.getById(req.aircraftId);
    if (ac) {
      ac.isHeld = nextHold;
      ac.clearanceStatus = nextHold ? 'on_hold' : 'pending_approval';
    }
    this.audioManager.playClick();
    this.pushAlert(
      nextHold
        ? `پرواز ${req.flightNumber} در حالت انتظار موقت (HOLD) قرار گرفت.`
        : `حالت HOLD پرواز ${req.flightNumber} برداشته شد.`,
      'info',
      req.aircraftId
    );
    this.emitNow();
    return true;
  }

  public authorizeRunwayAccess(aircraftId: string, runwayId?: string, silent = false): boolean {
    const ac = this.aircraftSystem.getById(aircraftId);
    if (!ac) return false;
    if (ac.state !== 'waiting_runway') return false;
    const targetRwyId = runwayId ?? ac.departureRunwayId ?? 'RWY1';
    const rwy = this.runwaySystem.getById(targetRwyId);
    if (!rwy || !rwy.unlocked || rwy.closedForMaintenance) {
      if (!silent) this.pushAlert('باند انتخاب‌شده بسته یا غیرفعال است.', 'warning', ac.id);
      return false;
    }
    if (!this.runwaySystem.supportsOperation(rwy, 'takeoff')) {
      if (!silent) this.pushAlert(`باند ${rwy.label} برای برخاست تنظیم نشده است.`, 'warning', ac.id);
      return false;
    }
    if (!this.runwaySystem.supportsCategory(rwy, ac.category)) {
      if (!silent) this.pushAlert(`طول یا رده باند ${rwy.label} برای این هواپیما مناسب نیست.`, 'warning', ac.id);
      return false;
    }
    if (rwy.occupiedBy && rwy.occupiedBy !== ac.id) {
      if (!silent) this.pushAlert(`باند ${rwy.label} هم‌اکنون اشغال است — امکان صدور مجوز نیست.`, 'warning', ac.id);
      return false;
    }
    ac.departureRunwayId = rwy.id;
    ac.runwayAccessApproved = true;
    ac.isHeld = false;
    ac.waitingForClearance = false;
    ac.blockedReasonFa = null;
    ac.clearanceStatus = 'departing';
    this.clearanceSystem.resolveForAircraft(ac.id, 'runway_access', 'authorized', silent ? 'auto' : 'player', this.simTime);
    if (!silent) {
      this.audioManager.playAssign();
      this.pushAlert(`مجوز ورود به باند ${rwy.label} برای ${ac.flightNumber} صادر شد.`, 'success', ac.id);
    }
    this.emitNow();
    return true;
  }

  public toggleAircraftHold(aircraftId: string): void {
    const ac = this.aircraftSystem.getById(aircraftId);
    if (!ac) return;
    ac.isHeld = !ac.isHeld;
    ac.clearanceStatus = ac.isHeld ? 'on_hold' : ac.state === 'incoming' ? 'pending_approval' : 'awaiting_departure';
    const req = this.clearanceSystem.getPendingForAircraft(ac.id);
    if (req) this.clearanceSystem.setHold(req.id, ac.isHeld);
    this.audioManager.playClick();
    this.pushAlert(
      ac.isHeld
        ? `پرواز ${ac.flightNumber} موقتاً متوقف (HOLD) شد.`
        : `پرواز ${ac.flightNumber} آزاد شد.`,
      'info',
      ac.id
    );
    this.emitNow();
  }

  public setSpeed(mult: number): void {
    this.audioManager.playClick();
    this.speedMultiplier = mult;
    this.paused = mult === 0;
    this.emitNow();
  }

  public selectAircraft(id: string | null): void {
    this.selectedAircraftId = id;
    if (id) {
      this.selectedGateId = null;
      this.audioManager.playClick();
    }
    this.emitNow();
  }

  public selectGate(id: string | null): void {
    this.selectedGateId = id;
    if (id) {
      const g = this.gateManagement.getById(id);
      if (g?.occupiedBy) {
        this.selectedAircraftId = g.occupiedBy;
        this.selectedGateId = null;
      } else {
        this.selectedAircraftId = null;
      }
      this.audioManager.playClick();
    }
    this.emitNow();
  }

  public toggleFlightPriority(aircraftOrScheduleId: string): void {
    const ac = this.aircraftSystem.getById(aircraftOrScheduleId);
    if (ac) {
      ac.priority = !ac.priority;
      if (ac.scheduleId) this.scheduleSystem.togglePriority(ac.scheduleId);
      this.audioManager.playAssign();
      this.pushAlert(
        ac.priority
          ? `پرواز ${ac.flightNumber} در اولویت فوری قرار گرفت.`
          : `اولویت پرواز ${ac.flightNumber} به حالت عادی برگشت.`,
        'info',
        ac.id
      );
      this.scheduleSystem.syncFromAircraft(this.aircraftSystem.aircraft);
      this.emitNow();
      return;
    }
    this.scheduleSystem.togglePriority(aircraftOrScheduleId);
    this.audioManager.playClick();
    this.emitNow();
  }

  public dispatchMaintenance(aircraftId: string): boolean {
    const ac = this.aircraftSystem.getById(aircraftId);
    if (!ac || (ac.state !== 'servicing' && ac.state !== 'ready_departure')) return false;
    if (ac.maintenanceInProgress || ac.maintenanceCondition >= 98) return false;
    const cost = 240;
    if (!this.economySystem.spend(cost)) {
      this.pushAlert('اعتبار کافی برای اعزام تیم تعمیرات نیست.', 'warning', ac.id);
      return false;
    }
    this.stats.creditsSpent += cost;
    ac.maintenanceInProgress = true;
    ac.maintenanceProgress = 0;
    const gate = ac.assignedGateId ? this.gateManagement.getById(ac.assignedGateId) : undefined;
    if (gate) {
      this.groundServiceSystem.dispatchForGate(ac.id, gate, 'maintenance', 'maintenance');
    }
    this.audioManager.playAssign();
    this.addFloatingText(ac.position.x, ac.position.y, 1.5, 'اعزام تعمیرات فنی', '#60A5FA');
    this.pushAlert(`تیم فنی به گیت ${ac.assignedGateId ?? ''} برای سرویس ${ac.flightNumber} اعزام شد.`, 'info', ac.id);
    this.emitNow();
    return true;
  }

  public pushAlert(textFa: string, severity: GameAlert['severity'], aircraftId?: string): void {
    if (this.menuDemoMode) return;
    this.alerts.unshift({
      id: `al_${this.seq++}`,
      textFa,
      severity,
      createdAt: this.simTime,
      aircraftId,
    });
    if (this.alerts.length > 10) this.alerts.pop();
  }

  private addFloatingText(x: number, y: number, z: number, text: string, color: string): void {
    this.floatingTexts.push({
      id: `ft_${this.seq++}`,
      position: { x, y },
      z,
      text,
      color,
      life: 0,
      maxLife: 2.3,
    });
  }

  private spawnSmoke(x: number, y: number, z: number, count: number, color = '#E8EEF5'): void {
    if (this.settings.quality === 'performance') return;
    const actual = this.settings.quality === 'balanced' ? Math.ceil(count / 2) : count;
    for (let i = 0; i < actual; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 0.35,
        y: y + (Math.random() - 0.5) * 0.35,
        z,
        vx: (Math.random() - 0.5) * 0.8,
        vy: (Math.random() - 0.5) * 0.8,
        vz: 0.4 + Math.random() * 0.6,
        radius: 5 + Math.random() * 7,
        alpha: 0.65,
        life: 0,
        maxLife: 0.7 + Math.random() * 0.5,
        color,
      });
    }
  }

  // ─── Phase 7: Runway & Taxiway Construction + Management ──────────────────

  public getRunwayBuildCost(
    category: RunwayCategory,
    lengthTiles: number,
    surface: RunwaySurface
  ): number {
    const def = RUNWAY_CATEGORY_DEFS.find((d) => d.category === category) ?? RUNWAY_CATEGORY_DEFS[0];
    const base = def.baseCost + Math.max(0, lengthTiles - def.minLen) * def.costPerTile;
    return Math.round(surface === 'concrete' ? base * 1.18 : base);
  }

  public getProposedRunwayRect(
    orientation: RunwayOrientation,
    lengthTiles: number,
    center: Vec2
  ): { x: number; y: number; w: number; h: number } {
    const cx = Math.round(center.x);
    const cy = Math.round(center.y);
    if (orientation === 'NS') {
      return {
        x: cx - 1.4,
        y: cy - lengthTiles / 2 - 1.2,
        w: 2.8,
        h: lengthTiles + 2.4,
      };
    }
    return {
      x: cx - lengthTiles / 2 - 1.2,
      y: cy - 1.4,
      w: lengthTiles + 2.4,
      h: 2.8,
    };
  }

  private segmentIntersectsRect(
    a: Vec2,
    b: Vec2,
    rect: { x: number; y: number; w: number; h: number },
    margin = 0
  ): boolean {
    const minX = rect.x - margin;
    const maxX = rect.x + rect.w + margin;
    const minY = rect.y - margin;
    const maxY = rect.y + rect.h + margin;
    const dist = Math.hypot(b.x - a.x, b.y - a.y);
    const steps = Math.max(2, Math.ceil(dist / 0.45));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const px = a.x + (b.x - a.x) * t;
      const py = a.y + (b.y - a.y) * t;
      if (px >= minX && px <= maxX && py >= minY && py <= maxY) {
        return true;
      }
    }
    return false;
  }

  private validateRunwayRect(
    rect: { x: number; y: number; w: number; h: number },
    ignoreRunwayId?: string
  ): { valid: boolean; reasonFa: string | null } {
    if (!isRectInOwnedLand(rect, this.unlockedLand)) {
      return { valid: false, reasonFa: 'باند باید روی اراضی خریداری‌شده قرار گیرد.' };
    }
    // Block crossing the city boulevard highway, terminal plaza/driveways, and visitor parking
    if (rectsOverlap(rect, CITY_HIGHWAY_RECT, 0.55)) {
      return {
        valid: false,
        reasonFa: 'احداث باند روی بزرگراه شهری مجاز نیست — آن را در شمال یا جنوب بزرگراه بسازید.',
      };
    }
    if (rectsOverlap(rect, TERMINAL_PLAZA_RECT, 0.6)) {
      return { valid: false, reasonFa: 'تداخل با میدان و مسیر ورودی ترمینال.' };
    }
    if (rectsOverlap(rect, VISITOR_PARKING_RECT, 0.4)) {
      return { valid: false, reasonFa: 'تداخل با پارکینگ مراجعان.' };
    }
    // Check overlap with existing core airport buildings
    for (const b of Object.values(MAP_BUILDINGS)) {
      if (rectsOverlap(rect, b, 0.9)) {
        return { valid: false, reasonFa: 'تداخل با ساختمان‌ها یا ترمینال فرودگاه.' };
      }
    }
    for (const def of CLASH_BUILDING_DEFS) {
      if (rectsOverlap(rect, def.pos, 0.85)) {
        return { valid: false, reasonFa: `تداخل با «${def.nameFa}»` };
      }
    }
    // Check overlap with player free-placed Clash buildings
    for (const pb of this.placedBuildings) {
      if (rectsOverlap(rect, { x: pb.x, y: pb.y, w: pb.w, h: pb.h }, 0.75)) {
        return { valid: false, reasonFa: 'تداخل با ساختمان‌های ساخته‌شده روی نقشه.' };
      }
    }
    // Check overlap with apron stands / gates & core taxiway lanes
    for (const g of this.gateManagement.gates) {
      if (rectsOverlap(rect, { x: g.position.x - 1.5, y: g.position.y - 1.5, w: 3.0, h: 3.0 }, 0.5)) {
        return { valid: false, reasonFa: 'تداخل با پارکینگ و گیت‌های هواپیما.' };
      }
    }
    for (const tr of CORE_TAXIWAY_RECTS) {
      if (rectsOverlap(rect, tr, 0.45)) {
        return { valid: false, reasonFa: 'تداخل با شبکه تاکسی‌وی اصلی فرودگاه.' };
      }
    }
    // Check overlap with existing runways (keep safety separation)
    for (const r of this.runwaySystem.runways) {
      if (r.id === ignoreRunwayId) continue;
      const rr = this.runwaySystem.getRunwayRect(r, 2.4);
      if (rectsOverlap(rect, rr, 0)) {
        return { valid: false, reasonFa: `فاصله ایمنی با ${r.label} رعایت نشده است.` };
      }
    }
    return { valid: true, reasonFa: null };
  }

  public validateTaxiwaySegment(
    from: Vec2,
    to: Vec2,
    ignoreRunwayId?: string
  ): { valid: boolean; reasonFa: string | null } {
    // Allow crossing the city highway ONLY inside the west or east controlled overpass corridors
    const dist = Math.hypot(to.x - from.x, to.y - from.y);
    const steps = Math.max(3, Math.ceil(dist / 0.5));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const px = from.x + (to.x - from.x) * t;
      const py = from.y + (to.y - from.y) * t;
      if (
        px >= CITY_HIGHWAY_RECT.x &&
        px <= CITY_HIGHWAY_RECT.x + CITY_HIGHWAY_RECT.w &&
        py >= CITY_HIGHWAY_RECT.y &&
        py <= CITY_HIGHWAY_RECT.y + CITY_HIGHWAY_RECT.h
      ) {
        const inOverpass = HIGHWAY_OVERPASS_ZONES.some((z) => px >= z.minX && px <= z.maxX);
        if (!inOverpass) {
          return {
            valid: false,
            reasonFa: 'عبور تاکسی‌وی از وسط بزرگراه مجاز نیست — از مسیر غربی یا شرقی (پل هوایی) عبور دهید.',
          };
        }
      }
    }
    // Prevent taxiways slicing straight through core buildings or placed Clash buildings
    for (const b of Object.values(MAP_BUILDINGS)) {
      if (this.segmentIntersectsRect(from, to, b, 0.25)) {
        return { valid: false, reasonFa: 'تاکسی‌وی نباید از داخل ساختمان یا ترمینال عبور کند.' };
      }
    }
    for (const pb of this.placedBuildings) {
      if (this.segmentIntersectsRect(from, to, { x: pb.x, y: pb.y, w: pb.w, h: pb.h }, 0.2)) {
        return { valid: false, reasonFa: 'تاکسی‌وی با یکی از سازه‌های ساخته‌شده برخورد می‌کند.' };
      }
    }
    // Prevent taxiways crossing through the interior of another runway (only endpoints may touch threshold/exit)
    for (const r of this.runwaySystem.runways) {
      if (!r.unlocked || r.id === ignoreRunwayId) continue;
      const rr = this.runwaySystem.getRunwayRect(r, -0.35);
      // Sample only interior points (skip first & last 12% so legitimate runway connections succeed!)
      for (let i = 1; i < steps; i++) {
        const t = i / steps;
        if (t < 0.14 || t > 0.86) continue;
        const px = from.x + (to.x - from.x) * t;
        const py = from.y + (to.y - from.y) * t;
        if (px >= rr.x && px <= rr.x + rr.w && py >= rr.y && py <= rr.y + rr.h) {
          return {
            valid: false,
            reasonFa: `تاکسی‌وی نباید از روی باند ${r.label} عبور کند — از کنار باند دور بزنید.`,
          };
        }
      }
    }
    return { valid: true, reasonFa: null };
  }

  public validateRunwayPlacement(
    category: RunwayCategory,
    orientation: RunwayOrientation,
    lengthTiles: number,
    center: Vec2
  ): { valid: boolean; reasonFa: string | null } {
    const def = RUNWAY_CATEGORY_DEFS.find((d) => d.category === category);
    if (!def) return { valid: false, reasonFa: 'رده باند نامعتبر است.' };
    if (this.level < def.levelRequired) {
      return {
        valid: false,
        reasonFa: `نیاز به سطح فرودگاه ${formatPersianNumber(def.levelRequired)} است.`,
      };
    }
    const rect = this.getProposedRunwayRect(orientation, lengthTiles, center);
    return this.validateRunwayRect(rect);
  }

  private registerCustomRunwayNodes(rwy: Runway): void {
    if (rwy.orientation === 'NS') {
      const xc = rwy.xCenter ?? rwy.xStart;
      const ys = rwy.yStart ?? rwy.y;
      const ye = rwy.yEnd ?? rwy.y + 18;
      const len = ye - ys;
      this.taxiwaySystem.registerDynamicNode(rwy.entryNodeWest, { x: xc, y: ys + 2.2 }, 'runway');
      this.taxiwaySystem.registerDynamicNode(rwy.exitNodeMid, { x: xc, y: ys + len * 0.5 }, 'runway');
      this.taxiwaySystem.registerDynamicNode(rwy.exitNodeEast, { x: xc, y: ye - 2.2 }, 'runway');
    } else {
      const len = rwy.xEnd - rwy.xStart;
      this.taxiwaySystem.registerDynamicNode(rwy.entryNodeWest, { x: rwy.xStart + 2.2, y: rwy.y }, 'runway');
      this.taxiwaySystem.registerDynamicNode(rwy.exitNodeMid, { x: rwy.xStart + len * 0.5, y: rwy.y }, 'runway');
      this.taxiwaySystem.registerDynamicNode(rwy.exitNodeEast, { x: rwy.xEnd - 2.2, y: rwy.y }, 'runway');
    }
    this.taxiwaySystem.registerDynamicEdge(rwy.entryNodeWest, rwy.exitNodeMid);
    this.taxiwaySystem.registerDynamicEdge(rwy.exitNodeMid, rwy.exitNodeEast);
  }

  public setConstructionTool(tool: ConstructionTool): void {
    this.constructionTool = tool;
    if (tool.mode !== 'none') {
      this.selectedAircraftId = null;
      this.selectedGateId = null;
      this.selectedBuildingId = null;
      this.selectedPlacedId = null;
      this.audioManager.playClick();
    }
    this.emitNow();
  }

  public rotateConstructionRunway(): void {
    if (this.constructionTool.mode !== 'place_runway') return;
    const next: RunwayOrientation = this.constructionTool.orientation === 'EW' ? 'NS' : 'EW';
    const hover = this.constructionTool.hoverWorld;
    const check = hover
      ? this.validateRunwayPlacement(
          this.constructionTool.category,
          next,
          this.constructionTool.lengthTiles,
          hover
        )
      : { valid: false, reasonFa: null };
    this.constructionTool = {
      ...this.constructionTool,
      orientation: next,
      valid: check.valid,
      reasonFa: check.reasonFa,
    };
    this.audioManager.playClick();
    this.emitNow();
  }

  public setConstructionRunwayLength(lengthTiles: number): void {
    const tool = this.constructionTool;
    if (tool.mode !== 'place_runway') return;
    const def =
      RUNWAY_CATEGORY_DEFS.find((d) => d.category === tool.category) ??
      RUNWAY_CATEGORY_DEFS[0];
    const clamped = Math.max(def.minLen, Math.min(def.maxLen, Math.round(lengthTiles)));
    const cost = this.getRunwayBuildCost(tool.category, clamped, tool.surface);
    const hover = tool.hoverWorld;
    const check = hover
      ? this.validateRunwayPlacement(tool.category, tool.orientation, clamped, hover)
      : { valid: false, reasonFa: null };
    this.constructionTool = {
      ...tool,
      lengthTiles: clamped,
      cost,
      valid: check.valid,
      reasonFa: check.reasonFa,
    };
    this.emitNow();
  }

  public toggleConstructionSurface(): void {
    if (this.constructionTool.mode !== 'place_runway') return;
    const next: RunwaySurface = this.constructionTool.surface === 'asphalt' ? 'concrete' : 'asphalt';
    const cost = this.getRunwayBuildCost(
      this.constructionTool.category,
      this.constructionTool.lengthTiles,
      next
    );
    this.constructionTool = {
      ...this.constructionTool,
      surface: next,
      cost,
    };
    this.audioManager.playClick();
    this.emitNow();
  }

  public updateConstructionHover(worldPos: Vec2 | null): void {
    if (this.constructionTool.mode === 'none') return;
    if (!worldPos) {
      this.constructionTool = { ...this.constructionTool, hoverWorld: null };
      return;
    }
    const snapped: Vec2 = { x: Math.round(worldPos.x), y: Math.round(worldPos.y) };
    if (this.constructionTool.mode === 'place_runway') {
      const check = this.validateRunwayPlacement(
        this.constructionTool.category,
        this.constructionTool.orientation,
        this.constructionTool.lengthTiles,
        snapped
      );
      this.constructionTool = {
        ...this.constructionTool,
        hoverWorld: snapped,
        valid: check.valid,
        reasonFa: check.reasonFa,
      };
    } else if (this.constructionTool.mode === 'place_taxiway') {
      const near = this.taxiwaySystem.findNearestNode(snapped, 3.2);
      this.constructionTool = {
        ...this.constructionTool,
        hoverWorld: near ? { ...near.node.pos } : snapped,
      };
    } else if (this.constructionTool.mode === 'place_building') {
      const tool = this.constructionTool;
      const def = PLACEABLE_BUILDING_DEFS.find((d) => d.kind === tool.kind);
      if (def) {
        const w = tool.rotation === 0 ? def.w : def.h;
        const h = tool.rotation === 0 ? def.h : def.w;
        const check = this.validateBuildingPlacement(
          def.kind,
          w,
          h,
          snapped.x,
          snapped.y,
          tool.moveId
        );
        this.constructionTool = {
          ...tool,
          hoverWorld: snapped,
          valid: check.valid,
          reasonFa: check.reasonFa,
        };
      }
    }
  }

  public confirmPlaceRunway(worldPos: Vec2): boolean {
    if (this.constructionTool.mode !== 'place_runway') return false;
    const { category, orientation, lengthTiles, surface } = this.constructionTool;
    const center: Vec2 = { x: Math.round(worldPos.x), y: Math.round(worldPos.y) };
    const check = this.validateRunwayPlacement(category, orientation, lengthTiles, center);
    if (!check.valid) {
      this.pushAlert(check.reasonFa ?? 'مکان انتخاب‌شده مناسب ساخت باند نیست.', 'warning');
      this.emitNow();
      return false;
    }
    const cost = this.getRunwayBuildCost(category, lengthTiles, surface);
    if (!this.economySystem.spend(cost)) {
      this.pushAlert(`اعتبار کافی نیست (نیاز به ${formatPersianNumber(cost)} اعتبار).`, 'warning');
      this.emitNow();
      return false;
    }
    this.stats.creditsSpent += cost;

    const customIndex = this.runwaySystem.runways.filter((r) => r.customBuilt).length + 1;
    const rwyId = `RWY_C${Date.now().toString(36).slice(-4)}_${customIndex}`;
    const numBase = orientation === 'EW' ? 9 : 18;
    const numOpp = orientation === 'EW' ? 27 : 36;
    const suffixA = customIndex % 2 === 1 ? 'C' : 'R';
    const suffixB = customIndex % 2 === 1 ? 'C' : 'L';
    const designatorA = `${String(numBase).padStart(2, '0')}${suffixA}`;
    const designatorB = `${String(numOpp).padStart(2, '0')}${suffixB}`;

    const newRunway: Runway = {
      id: rwyId,
      label: `RWY ${designatorA}`,
      y: center.y,
      xStart: orientation === 'EW' ? Math.round(center.x - lengthTiles / 2) : center.x,
      xEnd: orientation === 'EW' ? Math.round(center.x + lengthTiles / 2) : center.x,
      xCenter: orientation === 'NS' ? center.x : undefined,
      yStart: orientation === 'NS' ? Math.round(center.y - lengthTiles / 2) : undefined,
      yEnd: orientation === 'NS' ? Math.round(center.y + lengthTiles / 2) : undefined,
      unlocked: true,
      occupiedBy: null,
      operation: null,
      entryNodeWest: `${rwyId}_w`,
      exitNodeMid: `${rwyId}_m`,
      exitNodeEast: `${rwyId}_e`,
      category,
      orientation,
      surface,
      lightingLevel: 1,
      assignmentMode: 'both',
      closedForMaintenance: false,
      customBuilt: true,
      designatorA,
      designatorB,
    };

    this.runwaySystem.addCustomRunway(newRunway);
    this.registerCustomRunwayNodes(newRunway);

    // Smart perimeter-aware taxiway auto-connection (NEVER cuts across buildings, mid-highway, or other runways!)
    const connectPointsClean = (
      waypoints: { id: string; pos: Vec2 }[],
      prefix: string
    ) => {
      for (let i = 0; i < waypoints.length - 1; i++) {
        const a = waypoints[i];
        const b = waypoints[i + 1];
        if (Math.hypot(b.pos.x - a.pos.x, b.pos.y - a.pos.y) < 0.35) {
          this.taxiwaySystem.registerDynamicEdge(a.id, b.id);
          continue;
        }
        this.taxiwaySystem.addCustomSegment({
          id: `${prefix}_${i}`,
          from: { ...a.pos },
          to: { ...b.pos },
          fromNodeId: a.id,
          toNodeId: b.id,
          kind: 'straight',
        });
      }
    };

    const isRouteClean = (pts: Vec2[]): boolean => {
      for (let i = 0; i < pts.length - 1; i++) {
        if (!this.validateTaxiwaySegment(pts[i], pts[i + 1], rwyId).valid) return false;
      }
      return true;
    };

    const routeLength = (pts: Vec2[]): number => {
      let total = 0;
      for (let i = 0; i < pts.length - 1; i++) {
        total += Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
      }
      return total;
    };

    // Candidate runway attachment nodes (prefer ends & midpoint)
    const rwyAttachNodes = [
      newRunway.entryNodeWest,
      newRunway.exitNodeMid,
      newRunway.exitNodeEast,
    ]
      .map((id) => ({ id, pos: this.taxiwaySystem.getNodePos(id) }))
      .filter((n): n is { id: string; pos: Vec2 } => Boolean(n.pos));

    const targetAnchors = [
      { id: 'twyA_1', pos: MAP_NODES.twyA_1.pos },
      { id: 'twyA_4', pos: MAP_NODES.twyA_4.pos },
      { id: 'twyA_7', pos: MAP_NODES.twyA_7.pos },
      { id: 'twyN_w', pos: MAP_NODES.twyN_w.pos },
      { id: 'twyE_mid', pos: MAP_NODES.twyE_mid.pos },
    ];

    // Add perimeter highway overpass bypass nodes so north/south runways loop cleanly around the airport
    const westBypassX = -2.2;
    const eastBypassX = 30.2;
    let bestCandidate: { waypoints: { id: string; pos: Vec2 }[]; len: number } | null = null;

    for (const rn of rwyAttachNodes) {
      for (const tn of targetAnchors) {
        const directPaths: { id: string; pos: Vec2 }[][] = [
          [rn, tn],
          [rn, { id: `twy_auto_${rwyId}_a`, pos: { x: rn.pos.x, y: tn.pos.y } }, tn],
          [rn, { id: `twy_auto_${rwyId}_b`, pos: { x: tn.pos.x, y: rn.pos.y } }, tn],
          // West overpass / perimeter loop around RWY1 & terminal & highway
          [
            rn,
            { id: `twy_auto_${rwyId}_w1`, pos: { x: westBypassX, y: rn.pos.y } },
            { id: `twy_auto_${rwyId}_w2`, pos: { x: westBypassX, y: 10.2 } },
            { id: 'twyA_1', pos: MAP_NODES.twyA_1.pos },
          ],
          // East overpass / perimeter loop around RWY1 & terminal & highway
          [
            rn,
            { id: `twy_auto_${rwyId}_e1`, pos: { x: eastBypassX, y: rn.pos.y } },
            { id: `twy_auto_${rwyId}_e2`, pos: { x: eastBypassX, y: 10.2 } },
            { id: 'twyA_7', pos: MAP_NODES.twyA_7.pos },
          ],
        ];
        for (const cand of directPaths) {
          const pts = cand.map((c) => c.pos);
          if (!isRouteClean(pts)) continue;
          const len = routeLength(pts);
          if (!bestCandidate || len < bestCandidate.len) {
            bestCandidate = { waypoints: cand, len };
          }
        }
      }
    }

    if (bestCandidate) {
      connectPointsClean(bestCandidate.waypoints, `seg_${rwyId}`);
      // Ensure west/east entry also links to the same clean hub if runway is far south/north
    } else {
      // Fallback: always use outer west/east perimeter overpass (outside highway & core runways)
      const useWest = center.x <= 14;
      const bypassX = useWest ? westBypassX : eastBypassX;
      const anchor = useWest
        ? { id: 'twyA_1', pos: MAP_NODES.twyA_1.pos }
        : { id: 'twyA_7', pos: MAP_NODES.twyA_7.pos };
      const rn = rwyAttachNodes[0];
      if (rn) {
        connectPointsClean(
          [
            rn,
            { id: `twy_auto_${rwyId}_p1`, pos: { x: bypassX, y: rn.pos.y } },
            { id: `twy_auto_${rwyId}_p2`, pos: { x: bypassX, y: anchor.pos.y } },
            anchor,
          ],
          `seg_perim_${rwyId}`
        );
      }
    }

    const prevLevel = this.level;
    this.xp += 180;
    this.level = computeLevelFromXp(this.xp);
    if (this.level > prevLevel) this.audioManager.playLevelUp();
    else this.audioManager.playUpgrade();

    this.constructionTool = { mode: 'none' };
    this.addFloatingText(center.x, center.y, 2.2, `احداث ${newRunway.label}!`, '#34D399');
    this.pushAlert(`باند جدید «${newRunway.label}» ساخته و به شبکه تاکسی‌وی متصل شد!`, 'success');
    this.evaluateAchievements();
    this.saveGame(true);
    this.emitNow();
    return true;
  }

  public handleTaxiwayToolClick(worldPos: Vec2): boolean {
    if (this.constructionTool.mode !== 'place_taxiway') return false;
    const raw: Vec2 = { x: Math.round(worldPos.x), y: Math.round(worldPos.y) };
    const snap = this.taxiwaySystem.findNearestNode(raw, 3.6);
    const point = snap ? { ...snap.node.pos } : raw;

    if (!this.constructionTool.anchorWorld) {
      this.constructionTool = {
        ...this.constructionTool,
        anchorWorld: point,
        hoverWorld: point,
      };
      this.audioManager.playClick();
      this.emitNow();
      return true;
    }

    const from = this.constructionTool.anchorWorld;
    const dist = Math.hypot(point.x - from.x, point.y - from.y);
    if (dist < 1.5) {
      this.constructionTool = { ...this.constructionTool, anchorWorld: null };
      this.emitNow();
      return false;
    }

    const check = this.validateTaxiwaySegment(from, point);
    if (!check.valid) {
      this.pushAlert(check.reasonFa ?? 'این مسیر تاکسی‌وی مجاز نیست.', 'warning');
      this.emitNow();
      return false;
    }

    const segCost = Math.round(this.constructionTool.cost + dist * 95);
    if (!this.economySystem.spend(segCost)) {
      this.pushAlert(`اعتبار کافی نیست (نیاز به ${formatPersianNumber(segCost)} اعتبار).`, 'warning');
      return false;
    }
    this.stats.creditsSpent += segCost;

    const fromSnap = this.taxiwaySystem.findNearestNode(from, 1.8);
    const toSnap = this.taxiwaySystem.findNearestNode(point, 1.8);
    const segId = `twy_${Date.now().toString(36)}_${this.taxiwaySystem.customSegments.length}`;
    const fromNodeId = fromSnap ? fromSnap.node.id : `${segId}_a`;
    const toNodeId = toSnap ? toSnap.node.id : `${segId}_b`;

    this.taxiwaySystem.addCustomSegment({
      id: segId,
      from: fromSnap ? { ...fromSnap.node.pos } : { ...from },
      to: toSnap ? { ...toSnap.node.pos } : { ...point },
      fromNodeId,
      toNodeId,
      kind: this.constructionTool.kind,
    });

    this.constructionTool = {
      ...this.constructionTool,
      anchorWorld: toSnap ? { ...toSnap.node.pos } : { ...point },
      hoverWorld: null,
    };
    this.audioManager.playUpgrade();
    this.addFloatingText(point.x, point.y, 1.4, `تاکسی‌وی جدید (-${formatPersianNumber(segCost)})`, '#20D4E6');
    this.pushAlert('قطعه تاکسی‌وی جدید ساخته و به مسیرهای هوشمند اضافه شد.', 'success');
    this.saveGame(true);
    this.emitNow();
    return true;
  }

  public extendRunway(runwayId: string): boolean {
    const r = this.runwaySystem.getById(runwayId);
    if (!r || !r.unlocked) return false;
    const def = RUNWAY_CATEGORY_DEFS.find((d) => d.category === (r.category ?? 'international')) ?? RUNWAY_CATEGORY_DEFS[2];
    const currLen = this.runwaySystem.getRunwayLengthTiles(r);
    if (currLen >= def.maxLen) {
      this.pushAlert(`${r.label} به حداکثر طول استاندارد این رده رسیده است.`, 'info');
      return false;
    }
    // Validate the proposed extended footprint before charging credits!
    const nextRect =
      r.orientation === 'NS'
        ? {
            x: (r.xCenter ?? r.xStart) - 1.4,
            y: (r.yStart ?? r.y) - 3.2,
            w: 2.8,
            h: ((r.yEnd ?? r.y + currLen) + 2) - ((r.yStart ?? r.y) - 2) + 2.4,
          }
        : {
            x: r.xStart - 3.2,
            y: r.y - 1.4,
            w: (r.xEnd + 2) - (r.xStart - 2) + 2.4,
            h: 2.8,
          };
    const extCheck = this.validateRunwayRect(nextRect, r.id);
    if (!extCheck.valid) {
      this.pushAlert(`امکان افزایش طول ${r.label} نیست: ${extCheck.reasonFa ?? 'محدودیت زمین'}`, 'warning');
      this.emitNow();
      return false;
    }
    const cost = 2400;
    if (!this.economySystem.spend(cost)) {
      this.pushAlert(`اعتبار کافی نیست (نیاز به ${formatPersianNumber(cost)} اعتبار).`, 'warning');
      return false;
    }
    if (r.orientation === 'NS') {
      r.yStart = (r.yStart ?? r.y) - 2;
      r.yEnd = (r.yEnd ?? r.y + currLen) + 2;
    } else {
      r.xStart -= 2;
      r.xEnd += 2;
    }
    if (r.customBuilt) this.registerCustomRunwayNodes(r);
    this.stats.creditsSpent += cost;
    this.audioManager.playUpgrade();
    this.pushAlert(`${r.label} به طول ${formatPersianNumber(this.runwaySystem.getRunwayLengthTiles(r))} تایل توسعه یافت!`, 'success');
    this.saveGame(true);
    this.emitNow();
    return true;
  }

  public upgradeRunwayLighting(runwayId: string): boolean {
    const r = this.runwaySystem.getById(runwayId);
    if (!r || !r.unlocked) return false;
    const lvl = r.lightingLevel ?? 1;
    if (lvl >= 3) return false;
    const cost = lvl === 1 ? 1800 : 3200;
    if (!this.economySystem.spend(cost)) {
      this.pushAlert(`اعتبار کافی نیست (نیاز به ${formatPersianNumber(cost)} اعتبار).`, 'warning');
      return false;
    }
    r.lightingLevel = lvl + 1;
    this.stats.creditsSpent += cost;
    this.audioManager.playUpgrade();
    this.pushAlert(`سیستم روشنایی و ILS باند ${r.label} به سطح ${formatPersianNumber(lvl + 1)} ارتقا یافت.`, 'success');
    this.saveGame(true);
    this.emitNow();
    return true;
  }

  public toggleRunwaySurface(runwayId: string): boolean {
    const r = this.runwaySystem.getById(runwayId);
    if (!r || !r.unlocked) return false;
    const next: RunwaySurface = (r.surface ?? 'asphalt') === 'asphalt' ? 'concrete' : 'asphalt';
    const cost = 1500;
    if (!this.economySystem.spend(cost)) {
      this.pushAlert(`اعتبار کافی نیست (نیاز به ${formatPersianNumber(cost)} اعتبار).`, 'warning');
      return false;
    }
    r.surface = next;
    this.stats.creditsSpent += cost;
    this.audioManager.playUpgrade();
    this.pushAlert(`روکش ${r.label} به ${next === 'concrete' ? 'بتن تقویت‌شده' : 'آسفالت استاندارد'} تغییر یافت.`, 'success');
    this.saveGame(true);
    this.emitNow();
    return true;
  }

  public cycleRunwayAssignment(runwayId: string): void {
    const r = this.runwaySystem.getById(runwayId);
    if (!r) return;
    const order: ('both' | 'landing' | 'takeoff')[] = ['both', 'landing', 'takeoff'];
    const idx = order.indexOf(r.assignmentMode ?? 'both');
    r.assignmentMode = order[(idx + 1) % order.length];
    this.audioManager.playClick();
    const label =
      r.assignmentMode === 'both'
        ? 'فرود و برخاست'
        : r.assignmentMode === 'landing'
        ? 'فقط فرود'
        : 'فقط برخاست';
    this.pushAlert(`تخصیص عملیاتی ${r.label}: ${label}`, 'info');
    this.saveGame(false);
    this.emitNow();
  }

  public toggleRunwayClosed(runwayId: string): void {
    const r = this.runwaySystem.getById(runwayId);
    if (!r) return;
    r.closedForMaintenance = !r.closedForMaintenance;
    this.audioManager.playClick();
    this.pushAlert(
      r.closedForMaintenance
        ? `${r.label} برای تعمیرات دوره‌ای موقتاً بسته شد.`
        : `${r.label} مجدداً بازگشایی و فعال شد.`,
      r.closedForMaintenance ? 'warning' : 'success'
    );
    this.saveGame(false);
    this.emitNow();
  }

  public assignRunwayAndGate(
    aircraftId: string,
    runwayId?: string,
    gateId?: string,
    routePreference: RoutePreference = 'standard',
    silent = false
  ): boolean {
    const ac = this.aircraftSystem.getById(aircraftId);
    if (!ac || ac.state !== 'incoming') return false;

    if (this.activeCrisis?.closesRunway && !this.menuDemoMode) {
      if (!silent) {
        this.pushAlert('باند پرواز به دلیل هشدار ایمنی موقتاً بسته است! ابتدا چالش را برطرف کنید.', 'warning', ac.id);
      }
      return false;
    }

    const rwy = runwayId
      ? this.runwaySystem.getById(runwayId)
      : this.runwaySystem.findFreeRunway('landing', ac.category);

    if (
      !rwy ||
      !rwy.unlocked ||
      rwy.closedForMaintenance ||
      (rwy.occupiedBy && rwy.occupiedBy !== ac.id)
    ) {
      if (!silent) this.pushAlert('باند آزاد و مناسبی در حال حاضر موجود نیست. لطفاً کمی صبر کنید.', 'warning', ac.id);
      return false;
    }
    if (!this.runwaySystem.supportsOperation(rwy, 'landing')) {
      if (!silent) this.pushAlert(`باند ${rwy.label} برای فرود تنظیم نشده است.`, 'warning', ac.id);
      return false;
    }
    if (!this.runwaySystem.supportsCategory(rwy, ac.category)) {
      if (!silent) this.pushAlert(`طول یا رده باند ${rwy.label} برای این هواپیما کافی نیست.`, 'warning', ac.id);
      return false;
    }

    const compatibleGates = this.gateManagement.getCompatibleFreeGates(ac.category);
    const gate = gateId
      ? this.gateManagement.getById(gateId)
      : compatibleGates[0];

    if (!gate || !gate.unlocked || gate.occupiedBy || gate.reservedBy) {
      if (!silent) this.pushAlert('هیچ گیت خالی مناسبی در دسترس نیست (تداخل گیت).', 'warning', ac.id);
      return false;
    }
    if (!gate.allowedCategories.includes(ac.category)) {
      if (!silent) this.pushAlert(`گیت ${gate.label} مناسب این رده هواپیما نیست.`, 'warning', ac.id);
      return false;
    }
    if (!this.taxiwaySystem.hasValidPath(rwy.exitNodeMid, gate.entryNodeId)) {
      if (!silent) {
        this.pushAlert(`مسیر تاکسی‌وی بین ${rwy.label} و گیت ${gate.label} متصل نیست!`, 'warning', ac.id);
      }
      return false;
    }

    if (routePreference === 'north_rwy' && (this.upgradeSystem.getLevel('runway_2') ?? 0) === 0) {
      routePreference = 'standard';
    }

    this.runwaySystem.reserve(rwy.id, ac.id, 'landing');
    this.gateManagement.reserve(gate.id, ac.id);

    ac.assignedRunwayId = rwy.id;
    ac.assignedGateId = gate.id;
    ac.routePreference = routePreference;
    ac.state = 'landing';
    ac.isHeld = false;
    ac.clearanceStatus = 'landing';
    this.clearanceSystem.resolveForAircraft(ac.id, 'arrival_request', 'approved', silent ? 'auto' : 'player', this.simTime);
    // Spawn real departing passengers journeying from access road -> check-in -> security -> lounge -> gate
    if (!this.menuDemoMode) {
      this.passengerSystem.spawnDepartingJourney(ac.id, ac.flightNumber, ac.destinationFa, gate, ac.passengers);
      this.baggageSystem.ensureDepartingBatch(ac.id, ac.flightNumber, ac.baggageCount, this.simTime);
    }
    // Keep current holding position & heading so the aircraft smoothly turns onto final approach!
    ac.speed = AIRCRAFT_SPECS[ac.category].speedRunway * 0.92;
    ac.pitch = -0.04;

    if (!this.menuDemoMode) {
      this.stats.gatesAssigned += 1;
      if (!silent) {
        this.audioManager.playAssign();
        this.pushAlert(`پرواز ${ac.flightNumber} مجوز فرود در ${rwy.label} و گیت ${gate.label} را گرفت.`, 'success', ac.id);
      }
    }
    this.scheduleSystem.syncFromAircraft(this.aircraftSystem.aircraft);
    this.emitNow();
    return true;
  }

  public boostServices(aircraftId: string): boolean {
    const ac = this.aircraftSystem.getById(aircraftId);
    if (!ac || ac.state !== 'servicing') return false;
    if (ac.turnaroundBoost) return false;
    const cost = 180;
    if (!this.economySystem.spend(cost)) {
      this.pushAlert('اعتبار کافی برای تسریع سرویس وجود ندارد.', 'warning', ac.id);
      return false;
    }
    ac.turnaroundBoost = true;
    this.stats.creditsSpent += cost;
    this.audioManager.playAssign();
    this.addFloatingText(ac.position.x, ac.position.y, 1.5, 'تسریع سرویس ×۲', '#20D4E6');
    const gate = ac.assignedGateId ? this.gateManagement.getById(ac.assignedGateId) : undefined;
    if (gate) {
      this.groundServiceSystem.dispatchForGate(ac.id, gate, 'safety', 'escort');
    }
    this.emitNow();
    return true;
  }

  public clearForDeparture(aircraftId: string, runwayId?: string, silent = false): boolean {
    const ac = this.aircraftSystem.getById(aircraftId);
    if (!ac || ac.state !== 'ready_departure') return false;

    if (ac.maintenanceInProgress) {
      if (!silent) this.pushAlert('عملیات تعمیرات هنوز کامل نشده است.', 'warning', ac.id);
      return false;
    }
    if (ac.deiceRequired && (ac.deiceProgress ?? 0) < 1) {
      if (!silent) this.pushAlert('هواپیما پیش از برخاست در شرایط برفی نیاز به یخ‌زدایی دارد!', 'warning', ac.id);
      return false;
    }

    const rwy = runwayId
      ? this.runwaySystem.getById(runwayId)
      : this.runwaySystem.findFreeRunway('takeoff', ac.category);

    if (!rwy || !rwy.unlocked || rwy.closedForMaintenance) {
      if (!silent) this.pushAlert('باند انتخاب‌شده فعال نیست یا برای تعمیرات بسته است.', 'warning', ac.id);
      return false;
    }
    if (!this.runwaySystem.supportsOperation(rwy, 'takeoff')) {
      if (!silent) this.pushAlert(`باند ${rwy.label} برای برخاست تنظیم نشده است.`, 'warning', ac.id);
      return false;
    }
    if (!this.runwaySystem.supportsCategory(rwy, ac.category)) {
      if (!silent) this.pushAlert(`طول یا رده باند ${rwy.label} برای این هواپیما کافی نیست.`, 'warning', ac.id);
      return false;
    }

    const gate = ac.assignedGateId ? this.gateManagement.getById(ac.assignedGateId) : undefined;
    if (gate && !this.taxiwaySystem.hasValidPath(gate.taxiNodeId, rwy.entryNodeWest)) {
      if (!silent) {
        this.pushAlert(`مسیر تاکسی‌وی از گیت ${gate.label} به ${rwy.label} متصل نیست!`, 'warning', ac.id);
      }
      return false;
    }
    if (gate) {
      this.groundServiceSystem.dispatchForGate(ac.id, gate, 'tug', 'pushback');
    }
    this.groundServiceSystem.releaseAircraftVehicles(ac.id);

    ac.departureRunwayId = rwy.id;
    ac.state = 'pushback';
    ac.dockProgress = 1;
    ac.speed = 1.0;
    ac.isHeld = false;
    ac.departureApproved = true;
    ac.runwayAccessApproved = !this.clearanceSystem.requiresApproval('runway_access');
    ac.clearanceStatus = 'authorized';
    this.clearanceSystem.resolveForAircraft(ac.id, 'departure_clearance', 'authorized', silent ? 'auto' : 'player', this.simTime);

    if (!silent && !this.menuDemoMode) {
      this.audioManager.playAssign();
      this.pushAlert(`پرواز ${ac.flightNumber} آماده پوش‌بک به سمت ${rwy.label}.`, 'info', ac.id);
    }
    this.scheduleSystem.syncFromAircraft(this.aircraftSystem.aircraft);
    this.emitNow();
    return true;
  }

  public purchaseUpgrade(def: UpgradeDef): boolean {
    const cost = this.upgradeSystem.getNextCost(def);
    if (!this.upgradeSystem.canPurchase(def, this.level, this.economySystem.credits)) return false;
    if (!this.economySystem.spend(cost)) return false;
    const newLevel = this.upgradeSystem.purchase(def);
    const txId = `upg_${def.id}_${newLevel}_${Date.now()}`;
    this.recordUniqueTx(txId);
    this.stats.creditsSpent += cost;
    this.stats.upgradesPurchased += 1;
    const prevLevel = this.level;
    this.xp += 95;
    this.level = computeLevelFromXp(this.xp);
    if (this.level > prevLevel) {
      this.audioManager.playLevelUp();
      this.pushAlert(`تبریک! فرودگاه به سطح ${formatPersianNumber(this.level)} ارتقا یافت.`, 'success');
    }
    this.runwaySystem.syncUnlocks(this.upgradeSystem.levels);
    this.gateManagement.syncUnlocks(this.upgradeSystem.levels);
    this.passengerSystem.syncCapacity(this.upgradeSystem.getLevel('terminal_wing'));
    if (this.unlockedLand.includes('land_east')) {
      this.passengerSystem.queues.capacity += 100;
    }
    this.evaluateAchievements();
    this.audioManager.playUpgrade();
    this.pushAlert(`${def.nameFa} (سطح ${formatPersianNumber(newLevel)}) با موفقیت ساخته شد.`, 'success');
    if (this.onCloudTx) {
      this.onCloudTx(txId, 'upgrade', -cost, this.economySystem.credits, `${def.nameFa} (سطح ${newLevel})`);
    }
    this.saveGame(true);
    this.emitNow();
    return true;
  }

  public claimMission(missionId: string): MissionDef | null {
    const txId = `mission_${missionId}`;
    if (this.processedTxIds.includes(txId)) return null;
    const def = this.missionSystem.claim(missionId, this.stats);
    if (!def) return null;
    this.recordUniqueTx(txId);
    this.economySystem.addCredits(def.rewardCredits);
    this.gems += 6;
    this.stats.creditsEarned += def.rewardCredits;
    const prevLevel = this.level;
    this.xp += def.rewardXp;
    this.level = computeLevelFromXp(this.xp);
    if (this.level > prevLevel) {
      this.audioManager.playLevelUp();
      this.pushAlert(`تبریک! فرودگاه به سطح ${formatPersianNumber(this.level)} ارتقا یافت.`, 'success');
    }
    this.evaluateAchievements();
    this.audioManager.playMission();
    this.pushAlert(`پاداش مأموریت «${def.titleFa}» دریافت شد: +${formatPersianNumber(def.rewardCredits)} اعتبار`, 'success');
    if (this.onCloudTx) {
      this.onCloudTx(txId, 'mission_reward', def.rewardCredits, this.economySystem.credits, `پاداش ${def.titleFa}`);
    }
    this.saveGame(true);
    this.emitNow();
    return def;
  }

  public update(rawDt: number): void {
    const clampedDt = Math.min(rawDt, 0.05);
    const dt = this.paused ? 0 : clampedDt * (this.menuDemoMode ? 1 : this.speedMultiplier);

    if (!this.menuDemoMode) {
      this.updateBuildJobsAndCollectors(clampedDt);
    }

    if (dt > 0) {
      this.simTime += dt * (this.menuDemoMode ? 1.2 : 10);
      this.economySystem.syncDay(this.simTime);
      this.updateWeather(dt);
      this.updateCrises(dt);
      this.updateEvents(dt);
      this.updateSpawner(dt);
      this.updateAircraft(dt);
      this.passengerSystem.update(
        dt,
        this.upgradeSystem.getLevel('terminal_wing') + (this.getBuildingLevel('hq') - 1) * 0.35 + (this.getStaffMult('security') - 1) * 2.5,
        this.upgradeSystem.getLevel('baggage_pro') + (this.getBuildingLevel('baggage_hub') - 1) * 0.45,
        this.upgradeSystem.getLevel('cafe_lounge') + (this.getBuildingLevel('commercial_hub') - 1) * 0.4,
        this.gateManagement.getUnlockedGates().length
      );
      this.passengerSystem.setOccupiedGatesCount(
        this.gateManagement.getUnlockedGates().filter((g) => Boolean(g.occupiedBy)).length
      );
      this.clearanceSystem.pruneMissingAircraft(
        new Set(this.aircraftSystem.aircraft.filter((a) => a.state !== 'departed').map((a) => a.id))
      );
      this.groundServiceSystem.update(dt, (acId) => {
        const a = this.aircraftSystem.getById(acId);
        return Boolean(
          a && (a.state === 'servicing' || a.state === 'docking' || a.state === 'ready_departure')
        );
      });
      this.gateManagement.updateJetbridges(dt, (acId) => {
        const a = this.aircraftSystem.getById(acId);
        return a ? a.dockProgress : 0;
      });
      this.scheduleSystem.syncFromAircraft(this.aircraftSystem.aircraft);
      this.updateParticles(dt);
      this.updateFloatingTexts(dt);
      if (!this.menuDemoMode) {
        this.updateSkyDrops(dt);
      }

      if (!this.menuDemoMode) {
        this.upkeepTimer -= dt;
        if (this.upkeepTimer <= 0) {
          this.upkeepTimer = 32;
          const bldgSum = Object.values(this.buildingLevels).reduce((a, b) => a + b, 0);
          const gatesCount = this.gateManagement.getUnlockedGates().length;
          const rwyCount = this.runwaySystem.runways.filter((r) => r.unlocked).length;
          const customRwyUpkeep = this.runwaySystem.runways
            .filter((r) => r.customBuilt)
            .reduce((sum, r) => {
              const def = RUNWAY_CATEGORY_DEFS.find((d) => d.category === r.category);
              return sum + (def?.upkeepPerCycle ?? 90);
            }, 0);
          const staffPayroll = STAFF_DEPT_DEFS.reduce((sum, def) => {
            const st = this.staff[def.id];
            const shiftMult = st.shiftMode === 'peak' ? 1.35 : st.shiftMode === 'economy' ? 0.72 : 1.0;
            return sum + Math.round(def.basePayroll * st.level * shiftMult);
          }, 0);
          const payroll =
            140 + gatesCount * 75 + Math.min(2, rwyCount) * 120 + customRwyUpkeep + bldgSum * 18 + staffPayroll;
          this.economySystem.credits -= payroll;
          this.economySystem.daily.expenses += payroll;
          this.economySystem.daily.profit -= payroll;
          this.stats.creditsSpent += payroll;
          this.addFloatingText(11, 3.2, 2.2, `-${formatPersianNumber(payroll)} هزینه جاری`, '#F87171');
          if (this.economySystem.credits < 1200) {
            this.pushAlert(
              `هشدار بودجه: هزینه جاری پرسنل (-${formatPersianNumber(payroll)}) کسر شد! پروازها را سریع‌تر اعزام کنید.`,
              'warning'
            );
          }
        }

        if (this.bailoutCooldown > 0) this.bailoutCooldown = Math.max(0, this.bailoutCooldown - dt);
        if (this.economySystem.credits < -2500 && this.bailoutCooldown <= 0) {
          this.bailoutCooldown = 120;
          const grant = 5000;
          this.economySystem.addCredits(grant);
          this.economySystem.daily.revenue += grant;
          this.economySystem.daily.profit += grant;
          this.audioManager.playMission();
          this.addFloatingText(14, 7, 2.2, `+${formatPersianNumber(grant)} کمک اضطراری`, '#34D399');
          this.pushAlert(
            `کمک‌هزینه اضطراری سازمان هواپیمایی (+${formatPersianNumber(grant)} اعتبار) برای جلوگیری از توقف فرودگاه واریز شد.`,
            'success'
          );
        }

        this.saveTimer += clampedDt;
        if (this.saveTimer >= 28) {
          this.saveTimer = 0;
          this.saveGame(false);
        }
      }
    }

    this.emitTimer += clampedDt;
    if (this.emitTimer >= 0.28) {
      this.emitTimer = 0;
      this.emitNow();
    }
  }

  public toggleAiAtc(): void {
    const order: FlightControlMode[] = ['auto', 'semi_auto', 'manual'];
    const current = this.clearanceSystem.mode;
    const next = order[(order.indexOf(current) + 1) % order.length];
    this.setFlightControlMode(next);
  }

  public buyFuelReserves(amount = 120, cost = 280): boolean {
    if (!this.economySystem.spend(cost)) {
      this.pushAlert(
        `اعتبار کافی برای خرید سریع سوخت (${formatPersianNumber(cost)}) وجود ندارد.`,
        'warning'
      );
      return false;
    }
    this.fuelReserves += amount;
    this.stats.creditsSpent += cost;
    this.audioManager.playAssign();
    this.addFloatingText(12.5, 4.5, 1.8, `+${formatPersianNumber(amount)} سوخت`, '#38BDF8');
    this.pushAlert(
      `${formatPersianNumber(amount)} واحد سوخت ذخیره به مبلغ ${formatPersianNumber(cost)} اعتبار خریداری شد.`,
      'success'
    );
    this.saveGame(false);
    this.emitNow();
    return true;
  }

  public isDailyRewardReady(): boolean {
    try {
      const today = new Date().toISOString().slice(0, 10);
      const uid = this.saveManager.getActiveUid() || 'local';
      return localStorage.getItem(`ae_daily_reward_${uid}`) !== today;
    } catch {
      return false;
    }
  }

  public claimDailyShiftReward(): boolean {
    if (!this.isDailyRewardReady()) return false;
    try {
      const today = new Date().toISOString().slice(0, 10);
      const uid = this.saveManager.getActiveUid() || 'local';
      localStorage.setItem(`ae_daily_reward_${uid}`, today);
    } catch {
      return false;
    }
    const creditBonus = 750 + this.level * 120;
    const fuelBonus = 95;
    const gemBonus = 3;
    this.economySystem.addCredits(creditBonus);
    this.fuelReserves += fuelBonus;
    this.gems += gemBonus;
    this.audioManager.playLevelUp();
    this.addFloatingText(14, 10, 2.5, `+${formatPersianNumber(creditBonus)} هدیه روزانه`, '#FFD866');
    this.pushAlert(
      `هدیه روزانه شیفت دریافت شد: +${formatPersianNumber(creditBonus)} اعتبار، +${formatPersianNumber(fuelBonus)} سوخت و +${formatPersianNumber(gemBonus)} الماس!`,
      'success'
    );
    this.saveGame(true);
    this.emitNow();
    return true;
  }

  // ─── Phase 9 Empire Systems: Staff, Transit, Airline, Themes, Seasonal & De-icing ───

  public upgradeStaffDept(deptId: StaffDeptId): boolean {
    const def = STAFF_DEPT_DEFS.find((d) => d.id === deptId);
    if (!def) return false;
    const st = this.staff[deptId];
    if (st.level >= def.maxLevel) return false;
    const cost = Math.round(def.baseCost * Math.pow(1.45, st.level - 1));
    if (!this.economySystem.spend(cost)) {
      this.pushAlert(`اعتبار کافی برای ارتقای ${def.nameFa} وجود ندارد.`, 'warning');
      return false;
    }
    st.level += 1;
    this.stats.creditsSpent += cost;
    this.xp += 85;
    this.level = computeLevelFromXp(this.xp);
    this.audioManager.playUpgrade();
    this.pushAlert(`${def.nameFa} به سطح ${formatPersianNumber(st.level)} ارتقا یافت.`, 'success');
    this.saveGame(true);
    this.emitNow();
    return true;
  }

  public setStaffShift(deptId: StaffDeptId, mode: StaffShiftMode): void {
    this.staff[deptId].shiftMode = mode;
    this.audioManager.playClick();
    this.saveGame(false);
    this.emitNow();
  }

  public upgradeTransit(id: keyof TransitLevels): boolean {
    const def = TRANSIT_DEFS.find((d) => d.id === id);
    if (!def) return false;
    const lvl = this.transitLevels[id];
    if (lvl >= def.maxLevel) return false;
    const cost = Math.round(def.baseCost * Math.pow(1.55, lvl));
    if (!this.economySystem.spend(cost)) {
      this.pushAlert(`اعتبار کافی برای توسعه ${def.nameFa} وجود ندارد.`, 'warning');
      return false;
    }
    this.transitLevels[id] = lvl + 1;
    this.stats.creditsSpent += cost;
    this.xp += 110;
    this.level = computeLevelFromXp(this.xp);
    this.audioManager.playUpgrade();
    this.pushAlert(`${def.nameFa} به سطح ${formatPersianNumber(lvl + 1)} ارتقا یافت.`, 'success');
    this.saveGame(true);
    this.emitNow();
    return true;
  }

  public selectTerminalTheme(themeId: TerminalThemeId): boolean {
    const def = TERMINAL_THEMES.find((t) => t.id === themeId);
    if (!def) return false;
    if (!this.customization.unlockedThemes.includes(themeId)) {
      if (!this.economySystem.spend(def.unlockCost)) {
        this.pushAlert(`اعتبار کافی برای بازکردن طرح ${def.nameFa} وجود ندارد.`, 'warning');
        return false;
      }
      this.stats.creditsSpent += def.unlockCost;
      this.customization.unlockedThemes.push(themeId);
    }
    this.customization.terminalTheme = themeId;
    this.audioManager.playUpgrade();
    this.pushAlert(`طرح ظاهری ترمینال به «${def.nameFa}» تغییر یافت.`, 'success');
    this.saveGame(true);
    this.emitNow();
    return true;
  }

  public renameRunway(runwayId: string, newName: string): void {
    const trimmed = newName.trim().slice(0, 22);
    if (!trimmed) return;
    this.customization.runwayNames[runwayId] = trimmed;
    const r = this.runwaySystem.getById(runwayId);
    if (r) r.label = trimmed;
    this.audioManager.playClick();
    this.saveGame(false);
    this.emitNow();
  }

  public setTerminalName(name: string): void {
    const trimmed = name.trim().slice(0, 28);
    if (!trimmed) return;
    this.customization.terminalName = trimmed;
    this.audioManager.playClick();
    this.saveGame(false);
    this.emitNow();
  }

  public updateCustomAirline(patch: { name?: string; code?: string; primaryColor?: string; tailColor?: string }): void {
    if (patch.name !== undefined && patch.name.trim()) this.customAirline.name = patch.name.trim().slice(0, 22);
    if (patch.code !== undefined && patch.code.trim()) this.customAirline.code = patch.code.trim().toUpperCase().slice(0, 3);
    if (patch.primaryColor) this.customAirline.primaryColor = patch.primaryColor;
    if (patch.tailColor) this.customAirline.tailColor = patch.tailColor;
    this.audioManager.playClick();
    this.saveGame(false);
    this.emitNow();
  }

  public buyCustomFleetAircraft(cat: AircraftCategory): boolean {
    const costs: Record<AircraftCategory, number> = {
      regional: 3800,
      narrow: 7200,
      medium: 12800,
      widebody: 21500,
    };
    const cost = costs[cat];
    if (!this.economySystem.spend(cost)) {
      this.pushAlert('اعتبار کافی برای خرید این هواپیما وجود ندارد.', 'warning');
      return false;
    }
    this.customAirline.fleet[cat] = (this.customAirline.fleet[cat] ?? 0) + 1;
    this.stats.creditsSpent += cost;
    this.xp += 140;
    this.level = computeLevelFromXp(this.xp);
    this.audioManager.playMission();
    this.pushAlert(`یک فروند ${AIRCRAFT_SPECS[cat].nameFa} به ناوگان ${this.customAirline.name} افزوده شد!`, 'success');
    this.saveGame(true);
    this.emitNow();
    return true;
  }

  public unlockWorldRoute(routeId: string): boolean {
    const def = WORLD_ROUTE_DEFS.find((r) => r.id === routeId);
    if (!def) return false;
    if (this.customAirline.unlockedRoutes.includes(routeId)) return false;
    if (!this.economySystem.spend(def.openCost)) {
      this.pushAlert(`اعتبار کافی برای افتتاح خط پروازی ${def.cityFa} وجود ندارد.`, 'warning');
      return false;
    }
    this.customAirline.unlockedRoutes.push(routeId);
    this.stats.creditsSpent += def.openCost;
    this.xp += 120;
    this.level = computeLevelFromXp(this.xp);
    this.audioManager.playMission();
    this.pushAlert(`خط پروازی بین‌المللی ${def.cityFa} (${def.countryFa}) افتتاح شد!`, 'success');
    this.saveGame(true);
    this.emitNow();
    return true;
  }

  public startSeasonalEvent(eventId?: string): void {
    const def = eventId
      ? SEASONAL_EVENT_DEFS.find((e) => e.id === eventId)
      : SEASONAL_EVENT_DEFS[Math.floor(Math.random() * SEASONAL_EVENT_DEFS.length)];
    if (!def) return;
    this.activeSeasonal = { id: def.id, progress: 0, completed: false, remainingSec: 600 };
    this.audioManager.playEventAlert();
    this.pushAlert(`رویداد فصلی جدید آغاز شد: ${def.titleFa}!`, 'info');
    this.saveGame(false);
    this.emitNow();
  }

  public dispatchDeice(aircraftId: string): boolean {
    const ac = this.aircraftSystem.getById(aircraftId);
    if (!ac || !ac.deiceRequired || ac.deiceInProgress || (ac.deiceProgress ?? 0) >= 1) return false;
    const gate = ac.assignedGateId ? this.gateManagement.getById(ac.assignedGateId) : undefined;
    if (gate) {
      this.groundServiceSystem.dispatchForGate(ac.id, gate, 'deice', 'deice');
    }
    ac.deiceInProgress = true;
    this.audioManager.playAssign();
    this.pushAlert(`خودروی یخ‌زدایی برای پرواز ${ac.flightNumber} اعزام شد.`, 'info', ac.id);
    this.emitNow();
    return true;
  }

  public resolveActiveCrisis(): boolean {
    const crisis = this.activeCrisis;
    if (!crisis) return false;
    if (crisis.resolveCost > 0 && !this.economySystem.spend(crisis.resolveCost)) {
      this.pushAlert(
        `اعتبار کافی برای رفع فوری «${crisis.titleFa}» (${formatPersianNumber(crisis.resolveCost)}) وجود ندارد.`,
        'warning'
      );
      this.emitNow();
      return false;
    }
    if (crisis.resolveCost > 0) {
      this.stats.creditsSpent += crisis.resolveCost;
    }
    if (crisis.kind === 'fuel_disruption') {
      this.fuelReserves += 140;
    }
    this.stats.eventsResolved = (this.stats.eventsResolved ?? 0) + 1;
    const prevLevel = this.level;
    this.xp += 45;
    this.level = computeLevelFromXp(this.xp);
    if (this.level > prevLevel) this.audioManager.playLevelUp();
    else this.audioManager.playUpgrade();

    this.addFloatingText(14, 11, 2.2, `رفع شد: ${crisis.titleFa}`, '#34D399');
    this.pushAlert(`چالش «${crisis.titleFa}» با موفقیت مدیریت شد (+۴۵ تجربه).`, 'success');
    this.activeCrisis = null;
    this.crisisCooldown = 44 + Math.random() * 24;
    this.saveGame(true);
    this.emitNow();
    return true;
  }

  private updateCrises(dt: number): void {
    if (this.menuDemoMode) return;
    if (this.activeCrisis) {
      this.activeCrisis.remainingSec -= dt;
      if (this.activeCrisis.kind === 'fuel_disruption') {
        this.fuelReserves = Math.max(0, this.fuelReserves - dt * 1.15);
      }
      if (this.activeCrisis.remainingSec <= 0) {
        this.pushAlert(`وضعیت «${this.activeCrisis.titleFa}» به پایان رسید.`, 'info');
        this.activeCrisis = null;
        this.crisisCooldown = 42 + Math.random() * 28;
      }
      return;
    }

    if (this.stats.departuresCompleted < 1 && this.simTime < 3950) return;
    this.crisisCooldown -= dt;
    if (this.crisisCooldown > 0) return;

    const pool: Omit<AirportCrisis, 'id' | 'remainingSec'>[] = [
      {
        kind: 'fod_birdstrike',
        titleFa: 'بسته شدن باند (پرنده / FOD)',
        descFa: 'بقایای پرنده و جسم خارجی روی باند اصلی مشاهده شد؛ تا پاک‌سازی باند هیچ هواپیمایی اجازه فرود یا برخاست ندارد.',
        effectFa: 'باند موقتاً بسته · خطر دایورت پروازها',
        resolveLabelFa: 'اعزام فوری تیم پاک‌سازی',
        resolveCost: 380,
        totalSec: 24,
        closesRunway: true,
      },
      {
        kind: 'crosswind',
        titleFa: 'باد جانبی شدید',
        descFa: 'وزش باد جانبی سنگین باعث کاهش سرعت تقرب، فرود و برخاست هواپیماهای هوش مصنوعی شده است.',
        effectFa: '-۳۵٪ سرعت باند و تاکسی‌وی',
        resolveLabelFa: 'پروتکل کمکی باد',
        resolveCost: 290,
        totalSec: 32,
        closesRunway: false,
      },
      {
        kind: 'fog_storm',
        titleFa: 'مه غلیظ و دید محدود',
        descFa: 'کاهش شدید دید افقی عملیات فرودگاه را کند کرده است. رادار پیشرفته اثر این چالش را کم می‌کند.',
        effectFa: '-۲۸٪ سرعت کل عملیات',
        resolveLabelFa: 'فعال‌سازی ILS اضطراری',
        resolveCost: 340,
        totalSec: 34,
        closesRunway: false,
      },
      {
        kind: 'staff_shortage',
        titleFa: 'کمبود تیم زمینی',
        descFa: 'شیفت خدمات زمینی با کمبود نیرو مواجه شده و تخلیه بار و مسافران به نصف سرعت رسیده است.',
        effectFa: '-۵۰٪ سرعت سرویس در گیت',
        resolveLabelFa: 'اضافه‌کاری فوری پرسنل',
        resolveCost: 360,
        totalSec: 30,
        closesRunway: false,
      },
      {
        kind: 'fuel_disruption',
        titleFa: 'اختلال تأمین سوخت',
        descFa: 'تانکرهای اصلی سوخت با تأخیر می‌رسند؛ ذخیره سوخت در حال افت است و سوخت‌رسانی کند شده.',
        effectFa: 'کاهش سوخت + کندی سوخت‌رسانی',
        resolveLabelFa: 'خرید سوخت اضطراری (+۱۴۰)',
        resolveCost: 420,
        totalSec: 28,
        closesRunway: false,
      },
      {
        kind: 'peak_wave',
        titleFa: 'هجوم پروازهای ساعت اوج',
        descFa: 'چند پرواز هم‌زمان وارد فضای فرودگاه شدند! اگر گیت‌ها پر شوند هواپیماها معطل و جریمه می‌شوند.',
        effectFa: 'ترافیک سنگین ورودی هوش مصنوعی',
        resolveLabelFa: 'مدیریت موج و اعزام سریع',
        resolveCost: 260,
        totalSec: 26,
        closesRunway: false,
      },
    ];

    const picked = pool[Math.floor(Math.random() * pool.length)];
    this.activeCrisis = {
      ...picked,
      id: `crs_${Math.round(this.simTime)}`,
      remainingSec: picked.totalSec,
    };
    if (picked.kind === 'peak_wave') {
      const unlockedMedium = this.upgradeSystem.getLevel('fleet_medium') > 0;
      for (let i = 0; i < 2; i++) {
        const entry = this.scheduleSystem.takeNextScheduled(this.simTime, unlockedMedium);
        const ac = this.aircraftSystem.createFromSchedule(entry, this.simTime);
        ac.etaSeconds = 3 + i * 3;
        this.stats.arrivalsReceived += 1;
      }
      this.spawnTimer = 6;
    }
    this.audioManager.playEventAlert();
    this.pushAlert(`چالش فرودگاه: ${picked.titleFa} — ${picked.effectFa}`, 'warning');
    this.emitNow();
  }

  private updateEvents(dt: number): void {
    if (this.menuDemoMode) return;
    if (this.activeEvent) {
      if (this.simTime >= this.activeEvent.expiresAtSim) {
        this.activeEvent = null;
        this.eventCooldown = 42;
      }
      return;
    }
    // Wait until player has at least started managing flights
    if (this.stats.gatesAssigned < 1) return;
    this.eventCooldown -= dt;
    if (this.eventCooldown > 0) return;

    const pool: LiveEvent[] = [
      {
        id: `ev_emg_${Math.round(this.simTime)}`,
        kind: 'emergency_landing',
        titleFa: 'درخواست فرود اضطراری',
        descFa: 'یک پرواز منطقه‌ای دچار نقص فنی جزئی شده و تقاضای فرود فوری در فرودگاه شما دارد.',
        acceptLabelFa: 'صدور مجوز فوری',
        declineLabelFa: 'هدایت به فرودگاه دیگر',
        rewardTextFa: 'پاداش عملیات موفق: +۳٬۵۰۰ اعتبار',
        cost: 0,
        expiresAtSim: this.simTime + 450,
      },
      {
        id: `ev_vip_${Math.round(this.simTime)}`,
        kind: 'vip_charter',
        titleFa: 'پرواز چارتر وی‌آی‌پی',
        descFa: 'یک هیئت تجاری با جت اختصاصی سحاب مایل به توقف و دریافت خدمات تشریفاتی است.',
        acceptLabelFa: 'پذیرش پرواز ویژه',
        declineLabelFa: 'رد درخواست',
        rewardTextFa: 'پاداش ویژه: +۱٬۸۵۰ اعتبار',
        cost: 0,
        expiresAtSim: this.simTime + 450,
      },
      {
        id: `ev_rush_${Math.round(this.simTime)}`,
        kind: 'rush_surge',
        titleFa: 'موج مسافر و اوج تقاضا',
        descFa: 'یک رویداد بزرگ در شهر آغاز شده و ایرلاین‌ها بلیت‌های گران‌تری به مقصد شما می‌فروشند.',
        acceptLabelFa: 'فعال‌سازی کمپین',
        declineLabelFa: 'فعلاً خیر',
        rewardTextFa: '+۳۵٪ درآمد پروازها در بازه کوتاه',
        cost: 600,
        expiresAtSim: this.simTime + 450,
      },
      {
        id: `ev_audit_${Math.round(this.simTime)}`,
        kind: 'safety_audit',
        titleFa: 'بازرسی ایمنی هوانوردی',
        descFa: 'بازرسان سازمان هواپیمایی آماده ارزیابی ایمنی باندها و کیفیت خدمات زمینی شما هستند.',
        acceptLabelFa: 'شروع بازرسی',
        declineLabelFa: 'تعویق به بعد',
        rewardTextFa: 'پاداش +۱٬۸۰۰ اعتبار و +۱۲۰ تجربه',
        cost: 0,
        expiresAtSim: this.simTime + 450,
      },
    ];
    this.activeEvent = pool[Math.floor(Math.random() * pool.length)];
    this.audioManager.playEventAlert();
    this.emitNow();
  }

  private updateWeather(dt: number): void {
    if (this.menuDemoMode) return;
    if (this.activeSeasonal && !this.activeSeasonal.completed) {
      this.activeSeasonal.remainingSec = Math.max(0, this.activeSeasonal.remainingSec - dt);
      if (this.activeSeasonal.remainingSec <= 0) {
        const nextIdx = (SEASONAL_EVENT_DEFS.findIndex((e) => e.id === this.activeSeasonal?.id) + 1) % SEASONAL_EVENT_DEFS.length;
        this.activeSeasonal = {
          id: SEASONAL_EVENT_DEFS[nextIdx].id,
          progress: 0,
          completed: false,
          remainingSec: 600,
        };
      }
    }
    this.weatherTimer -= dt;
    if (this.weatherTimer <= 0) {
      const r = Math.random();
      this.weather = r < 0.42 ? 'clear' : r < 0.62 ? 'cloudy' : r < 0.78 ? 'rain' : r < 0.9 ? 'fog' : 'snow';
      this.weatherTimer = 85 + Math.random() * 75;
      this.audioManager.setWeatherAmbience(this.weather);
      const lbl =
        this.weather === 'clear'
          ? 'هوای صاف و دید کامل در فرودگاه.'
          : this.weather === 'cloudy'
          ? 'آسمان نیمه‌ابری بر فراز فرودگاه.'
          : this.weather === 'rain'
          ? 'بارش ملایم آغاز شد؛ سرویس‌ها کمی آهسته‌تر انجام می‌شوند.'
          : this.weather === 'fog'
          ? 'مه‌گرفتگی غلیظ! دید خلبان‌ها کاهش یافته و پروازهای ایمن پاداش بیشتری دارند.'
          : 'بارش برف آغاز شد! هواپیماها قبل از برخاست به یخ‌زدایی نیاز دارند.';
      this.pushAlert(lbl, this.weather === 'fog' || this.weather === 'snow' ? 'warning' : 'info');
    }
  }

  private updateSpawner(dt: number): void {
    const activeCount = this.aircraftSystem.aircraft.filter((a) => a.state !== 'departed').length;
    const unlockedGates = this.gateManagement.getUnlockedGates().length;
    const maxActive = this.menuDemoMode ? 3 : unlockedGates + (this.mode === 'rush_hour' ? 3 : 2);

    this.scheduleSystem.ensureUpcoming(
      this.simTime,
      this.upgradeSystem.getLevel('fleet_medium') > 0,
      5
    );

    if (activeCount >= maxActive) return;

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      const unlockedMedium = this.upgradeSystem.getLevel('fleet_medium') > 0;
      if (this.menuDemoMode) {
        const ac = this.aircraftSystem.createIncoming(unlockedMedium, this.simTime);
        const freeGate = this.gateManagement.getCompatibleFreeGates(ac.category)[0];
        const freeRwy = this.runwaySystem.findFreeRunway();
        if (freeGate && freeRwy) {
          this.assignRunwayAndGate(ac.id, freeRwy.id, freeGate.id, 'standard', true);
        } else {
          ac.state = 'departed';
        }
        this.spawnTimer = 14;
      } else {
        const entry = this.scheduleSystem.takeNextScheduled(this.simTime, unlockedMedium);
        const signedDefs = AIRLINE_CONTRACT_DEFS.filter((d) =>
          this.contracts.some((c) => c.id === d.id && c.signed)
        );
        if (signedDefs.length > 0 && Math.random() < 0.65) {
          const picked = signedDefs[Math.floor(Math.random() * signedDefs.length)];
          const liv = AIRLINE_LIVERIES.find((l) => l.id === picked.liveryId);
          if (liv) {
            entry.liveryId = liv.id;
            entry.liveryNameFa = liv.nameFa;
          }
        }
        const customTotalFleet = Object.values(this.customAirline.fleet).reduce((a, b) => a + b, 0);
        let customLiv: AirlineLivery | undefined;
        if (customTotalFleet > 0 && Math.random() < Math.min(0.45, 0.14 + customTotalFleet * 0.05)) {
          customLiv = this.getCustomLivery();
          const ownedCats = (Object.keys(this.customAirline.fleet) as AircraftCategory[]).filter(
            (c) => this.customAirline.fleet[c] > 0
          );
          if (ownedCats.length > 0) {
            const pickCat = ownedCats[Math.floor(Math.random() * ownedCats.length)];
            entry.category = pickCat;
            entry.isCargo = false;
          }
          const openRt = WORLD_ROUTE_DEFS.filter((r) => this.customAirline.unlockedRoutes.includes(r.id));
          if (openRt.length > 0) {
            const rt = openRt[Math.floor(Math.random() * openRt.length)];
            entry.destinationFa = rt.cityFa;
          }
          entry.liveryNameFa = this.customAirline.name;
          entry.flightNumber = `${this.customAirline.code}-${Math.floor(100 + Math.random() * 899)}`;
          entry.isCustomAirline = true;
        }
        const ac = this.aircraftSystem.createFromSchedule(entry, this.simTime, customLiv);
        this.stats.arrivalsReceived += 1;
        this.audioManager.playAtcChime();
        this.audioManager.playRadioChatter();
        this.pushAlert(
          ac.isCargo
            ? `پرواز باربری ${ac.flightNumber} از ${ac.originFa} (${ac.cargoTons} تن بار)`
            : ac.isCustomAirline
            ? `پرواز ناوگان اختصاصی ${ac.flightNumber} به مقصد ${ac.destinationFa}`
            : `پرواز ورودی ${ac.flightNumber} از ${ac.originFa} (${ac.passengers} مسافر)`,
          'info',
          ac.id
        );
        const rushMult = this.rushSurgeUntilSim > this.simTime ? 0.72 : 1.0;
        const seasonalMult = this.activeSeasonal && !this.activeSeasonal.completed
          ? (SEASONAL_EVENT_DEFS.find((e) => e.id === this.activeSeasonal?.id)?.demandMult ?? 1.0)
          : 1.0;
        const transitFlowBonus =
          1 - Math.min(0.28, (this.transitLevels.taxi * 0.02 + this.transitLevels.bus * 0.03 + this.transitLevels.metro * 0.04));
        const intervalBase = this.mode === 'rush_hour' ? 15 : 26;
        this.spawnTimer = Math.max(
          9,
          Math.round((intervalBase - Math.min(5, unlockedGates - 3)) * rushMult * seasonalMult * transitFlowBonus)
        );
        if (!this.clearanceSystem.requiresApproval('arrival_request')) {
          this.assignRunwayAndGate(ac.id, undefined, undefined, 'standard', true);
        } else {
          ac.clearanceStatus = 'pending_approval';
          const freeGate = this.gateManagement.getCompatibleFreeGates(ac.category)[0];
          const freeRwy = this.runwaySystem.findFreeRunway('landing', ac.category);
          this.clearanceSystem.ensureRequest(
            ac,
            'arrival_request',
            this.simTime,
            freeGate?.id ?? null,
            freeRwy?.id ?? null
          );
        }
      }
    }
  }

  private updateAircraft(dt: number): void {
    const bagLevel = this.upgradeSystem.getLevel('baggage_pro') + (this.getBuildingLevel('baggage_hub') - 1) * 0.45;
    const fuelLevel = this.upgradeSystem.getLevel('fuel_farm') + (this.getBuildingLevel('fuel_depot') - 1) * 0.45;
    const termLevel = this.upgradeSystem.getLevel('terminal_wing') + (this.getBuildingLevel('hq') - 1) * 0.35;
    const hangarLevel = this.upgradeSystem.getLevel('hangar') + (this.getBuildingLevel('maintenance_hangar') - 1) * 0.45;
    const radarLevel = this.upgradeSystem.getLevel('radar_array') + (this.getBuildingLevel('atc_tower') >= 3 ? 1 : 0);
    const cafeLevel = this.upgradeSystem.getLevel('cafe_lounge') + (this.getBuildingLevel('commercial_hub') - 1) * 0.4;
    const weatherFactor =
      this.weather === 'rain'
        ? radarLevel > 0 ? 0.96 : 0.85
        : this.weather === 'fog'
        ? radarLevel > 0 ? 0.92 : 0.78
        : this.weather === 'snow'
        ? radarLevel > 0 ? 0.88 : 0.74
        : 1.0;
    const radarBoost = radarLevel > 0 ? 1.18 : 1.0;
    const groundStaffMult = this.getStaffMult('ground');
    const maintStaffMult = this.getStaffMult('maintenance');

    // Safety guard: release any runway still marked occupied by a departed/missing aircraft
    for (const r of this.runwaySystem.runways) {
      if (r.occupiedBy) {
        const holder = this.aircraftSystem.getById(r.occupiedBy);
        if (!holder || holder.state === 'departed' || holder.state === 'servicing' || holder.state === 'ready_departure') {
          r.occupiedBy = null;
          r.operation = null;
        }
      }
    }

    let incomingSlot = 0;
    for (const ac of this.aircraftSystem.aircraft) {
      ac.beaconPhase += dt * 5.2;
      const spec = AIRCRAFT_SPECS[ac.category];

      // Handle ongoing maintenance task
      if (ac.maintenanceInProgress) {
        const maintRate = (hangarLevel > 0 ? 0.14 : 0.095) * weatherFactor * maintStaffMult;
        ac.maintenanceProgress = Math.min(1, ac.maintenanceProgress + maintRate * dt);
        if (ac.maintenanceProgress >= 1) {
          ac.maintenanceInProgress = false;
          ac.maintenanceCondition = 100;
          if (!this.menuDemoMode) {
            this.stats.maintenanceCompleted += 1;
            this.pushAlert(`بازرسی و تعمیر ${ac.flightNumber} با موفقیت کامل شد.`, 'success', ac.id);
          }
        }
      }

      // Handle ongoing de-icing task (cold weather safety!)
      if (ac.deiceInProgress) {
        const deiceRate = 0.2 * groundStaffMult;
        ac.deiceProgress = Math.min(1, (ac.deiceProgress ?? 0) + deiceRate * dt);
        if (ac.deiceProgress >= 1) {
          ac.deiceInProgress = false;
          ac.deiceRequired = false;
          this.pushAlert(`یخ‌زدایی پرواز ${ac.flightNumber} با موفقیت کامل شد.`, 'success', ac.id);
        }
      }

      switch (ac.state) {
        case 'incoming': {
          // Real continuous racetrack/oval holding-pattern orbit (never frozen in mid-air!)
          const slot = incomingSlot++;
          const holdCx = -8.5 - (slot % 2) * 1.4;
          const holdCy = 7.2 + (slot % 3) * 1.8;
          const holdRx = 5.4 + (slot % 2) * 1.1;
          const holdRy = 4.1 + (slot % 2) * 0.8;
          const targetAlt = 4.3 + (slot % 4) * 0.65;

          const curAngle = Math.atan2(
            (ac.position.y - holdCy) / holdRy,
            (ac.position.x - holdCx) / holdRx
          );
          const angularSpeed = 0.68 + (slot % 2) * 0.08;
          const nextAngle = curAngle + angularSpeed * dt;
          const tx = holdCx + Math.cos(nextAngle) * holdRx;
          const ty = holdCy + Math.sin(nextAngle) * holdRy;
          const dx = tx - ac.position.x;
          const dy = ty - ac.position.y;
          const targetHeading = Math.atan2(dy, dx);

          ac.position.x = tx;
          ac.position.y = ty;
          ac.heading = this.lerpHeading(ac.heading, targetHeading, dt * 6.5);
          ac.altitude += (targetAlt - ac.altitude) * Math.min(1, dt * 2.5);
          ac.pitch = Math.sin(this.simTime * 0.03 + slot) * 0.025;
          ac.speed = spec.speedRunway * 0.56;

          if (Math.random() < dt * 2.8 && this.settings.quality === 'high') {
            this.spawnSmoke(
              ac.position.x - Math.cos(ac.heading) * 0.7,
              ac.position.y - Math.sin(ac.heading) * 0.7,
              ac.altitude,
              1,
              'rgba(226, 238, 255, 0.55)'
            );
          }

          ac.waitingSeconds += dt;
          if (ac.etaSeconds > 0) ac.etaSeconds = Math.max(0, ac.etaSeconds - dt);
          if (ac.waitingSeconds > 16) {
            ac.satisfaction = Math.max(25, ac.satisfaction - dt * 0.85);
            ac.delaySeconds += dt * 1.1;
          }
          if (!this.menuDemoMode && ac.waitingSeconds > 62) {
            // Flight diverts to another airport due to excessive holding time (even under AI if gridlocked!)
            const fine = 600;
            this.economySystem.credits -= fine;
            this.economySystem.daily.expenses += fine;
            this.economySystem.daily.profit -= fine;
            this.stats.creditsSpent += fine;
            this.stats.delayedFlights += 1;
            this.stats.onTimeStreak = 0;
            this.addFloatingText(10, 12, 2.3, `-${formatPersianNumber(fine)} دایورت پرواز!`, '#F87171');
            this.pushAlert(
              `پرواز ${ac.flightNumber} به علت تراکم و انتظار طولانی دایورت شد (-${formatPersianNumber(fine)} اعتبار جریمه).`,
              'warning'
            );
            ac.state = 'departed';
            if (this.selectedAircraftId === ac.id) this.selectedAircraftId = null;
            break;
          }
          if (this.clearanceSystem.requiresApproval('arrival_request')) {
            const freeGate = this.gateManagement.getCompatibleFreeGates(ac.category)[0];
            const freeRwy = this.runwaySystem.findFreeRunway('landing', ac.category);
            this.clearanceSystem.ensureRequest(
              ac,
              'arrival_request',
              this.simTime,
              freeGate?.id ?? null,
              freeRwy?.id ?? null
            );
            this.clearanceSystem.syncSuggestions(ac.id, freeGate?.id ?? null, freeRwy?.id ?? null, ac);
            if (!ac.isHeld) ac.clearanceStatus = 'pending_approval';
          } else if (!ac.isHeld && !this.activeCrisis?.closesRunway) {
            const pref: RoutePreference =
              this.upgradeSystem.getLevel('runway_2') > 0 && ac.category === 'medium'
                ? 'north_rwy'
                : ac.category === 'medium'
                ? 'east_exit'
                : 'standard';
            this.assignRunwayAndGate(ac.id, undefined, undefined, pref, true);
          }
          break;
        }

        case 'landing': {
          const rwy = ac.assignedRunwayId ? this.runwaySystem.getById(ac.assignedRunwayId) : undefined;
          if (!rwy) break;
          const exitNodeId =
            ac.routePreference === 'east_exit' || ac.category === 'medium'
              ? rwy.exitNodeEast
              : rwy.exitNodeMid;
          const exitPos = this.taxiwaySystem.getNodePos(exitNodeId) ?? { x: rwy.xEnd - 4, y: rwy.y };

          if (rwy.orientation === 'NS') {
            const xc = rwy.xCenter ?? rwy.xStart;
            const ys = rwy.yStart ?? rwy.y;
            const approachY = ys - 7.5;
            const touchdownY = ys + 3.0;
            const exitY = exitPos.y;

            // Phase 1: Smooth intercept from holding pattern onto NS final approach vector
            if (Math.abs(ac.position.x - xc) > 0.35 && ac.position.y < touchdownY - 0.5) {
              const dx = xc - ac.position.x;
              const dy = approachY - ac.position.y;
              const dist = Math.hypot(dx, dy);
              const speed = spec.speedRunway * 0.88;
              ac.speed = speed;
              ac.heading = this.lerpHeading(ac.heading, Math.atan2(dy, dx), dt * 5.2);
              if (dist > 0.2) {
                const step = Math.min(dist, speed * dt);
                ac.position.x += (dx / dist) * step;
                ac.position.y += (dy / dist) * step;
              }
              ac.altitude += (3.8 - ac.altitude) * Math.min(1, dt * 2.8);
              ac.pitch = -0.04;
            } else if (ac.position.y < touchdownY) {
              ac.position.x += (xc - ac.position.x) * Math.min(1, dt * 5.5);
              ac.heading = this.lerpHeading(ac.heading, Math.PI / 2, dt * 6.5);
              ac.speed = spec.speedRunway * 0.92;
              ac.position.y += ac.speed * dt;
              const progress = Math.max(0, Math.min(1, (ac.position.y - approachY) / (touchdownY - approachY)));
              ac.altitude = Math.max(0, 3.8 * (1 - progress * progress));
              ac.pitch = progress > 0.78 ? 0.05 : -0.05;
              if (ac.position.y >= touchdownY) {
                ac.position.x = xc;
                ac.heading = Math.PI / 2;
                ac.altitude = 0;
                ac.pitch = 0.02;
                this.spawnSmoke(ac.position.x, ac.position.y, 0.05, 8, '#E6EDF7');
                if (!this.menuDemoMode) this.audioManager.playLanding();
              }
            } else {
              ac.position.x = xc;
              ac.heading = Math.PI / 2;
              const remain = exitY - ac.position.y;
              ac.speed = Math.max(2.1, Math.min(spec.speedRunway * 0.78, 1.9 + remain * 0.5));
              ac.position.y += ac.speed * dt;
              ac.altitude = 0;
              ac.pitch *= 0.85;
              if (ac.position.y >= exitY - 0.1) {
                ac.position.y = exitY;
                ac.pitch = 0;
                ac.state = 'runway_exit';
                const gate = ac.assignedGateId ? this.gateManagement.getById(ac.assignedGateId) : undefined;
                if (gate) {
                  const nodes = this.taxiwaySystem.findPathWithPreference(
                    exitNodeId,
                    gate.entryNodeId,
                    ac.routePreference,
                    this.upgradeSystem.getLevel('runway_2') > 0
                  );
                  ac.pathNodeIds = nodes;
                  ac.path = this.taxiwaySystem.nodesToPositions(nodes);
                  ac.currentEdgeIndex = 0;
                  ac.waitingForClearance = false;
                  ac.blockedReasonFa = null;
                }
              }
            }
          } else {
            const approachX = rwy.xStart - 7.8;
            const touchdownX = rwy.xStart + 2.8;
            const exitX = exitPos.x;

            // Phase 1: Smooth intercept from holding pattern onto EW final approach vector
            if (Math.abs(ac.position.y - rwy.y) > 0.35 && ac.position.x < touchdownX - 0.5) {
              const dx = approachX - ac.position.x;
              const dy = rwy.y - ac.position.y;
              const dist = Math.hypot(dx, dy);
              const speed = spec.speedRunway * 0.88;
              ac.speed = speed;
              ac.heading = this.lerpHeading(ac.heading, Math.atan2(dy, dx), dt * 5.2);
              if (dist > 0.2) {
                const step = Math.min(dist, speed * dt);
                ac.position.x += (dx / dist) * step;
                ac.position.y += (dy / dist) * step;
              }
              ac.altitude += (3.8 - ac.altitude) * Math.min(1, dt * 2.8);
              ac.pitch = -0.04;
            } else if (ac.position.x < touchdownX) {
              ac.position.y += (rwy.y - ac.position.y) * Math.min(1, dt * 5.5);
              ac.heading = this.lerpHeading(ac.heading, 0, dt * 6.5);
              ac.speed = spec.speedRunway * 0.92;
              ac.position.x += ac.speed * dt;
              const progress = Math.max(0, Math.min(1, (ac.position.x - approachX) / (touchdownX - approachX)));
              ac.altitude = Math.max(0, 3.8 * (1 - progress * progress));
              ac.pitch = progress > 0.78 ? 0.05 : -0.05;
              if (ac.position.x >= touchdownX) {
                ac.position.y = rwy.y;
                ac.heading = 0;
                ac.altitude = 0;
                ac.pitch = 0.02;
                this.spawnSmoke(ac.position.x, ac.position.y, 0.05, 8, '#E6EDF7');
                if (!this.menuDemoMode) this.audioManager.playLanding();
              }
            } else {
              ac.position.y = rwy.y;
              ac.heading = 0;
              const remain = exitX - ac.position.x;
              ac.speed = Math.max(2.1, Math.min(spec.speedRunway * 0.78, 1.9 + remain * 0.5));
              ac.position.x += ac.speed * dt;
              ac.altitude = 0;
              ac.pitch *= 0.85;
              if (ac.position.x >= exitX - 0.1) {
                ac.position.x = exitX;
                ac.pitch = 0;
                ac.state = 'runway_exit';
                const gate = ac.assignedGateId ? this.gateManagement.getById(ac.assignedGateId) : undefined;
                if (gate) {
                  const nodes = this.taxiwaySystem.findPathWithPreference(
                    exitNodeId,
                    gate.entryNodeId,
                    ac.routePreference,
                    this.upgradeSystem.getLevel('runway_2') > 0
                  );
                  ac.pathNodeIds = nodes;
                  ac.path = this.taxiwaySystem.nodesToPositions(nodes);
                  ac.currentEdgeIndex = 0;
                  ac.waitingForClearance = false;
                  ac.blockedReasonFa = null;
                }
              }
            }
          }
          break;
        }

        case 'runway_exit': {
          this.followPathSafe(ac, spec.speedTaxi, dt, () => {
            this.taxiwaySystem.releaseEdges(ac.id);
            this.runwaySystem.release(ac.id);
            ac.state = 'taxi_to_gate';
          });
          // Release runway only after the aircraft has physically vacated its safety strip (fixes RWY2 early-release bug!)
          const assignedRwy = ac.assignedRunwayId ? this.runwaySystem.getById(ac.assignedRunwayId) : undefined;
          if (!assignedRwy) {
            this.runwaySystem.release(ac.id);
            ac.state = 'taxi_to_gate';
          } else {
            const cleared =
              assignedRwy.orientation === 'NS'
                ? Math.abs(ac.position.x - (assignedRwy.xCenter ?? assignedRwy.xStart)) > 1.85
                : Math.abs(ac.position.y - assignedRwy.y) > 1.85;
            if (cleared) {
              this.runwaySystem.release(ac.id);
              ac.state = 'taxi_to_gate';
            }
          }
          break;
        }

        case 'taxi_to_gate': {
          this.followPathSafe(ac, spec.speedTaxi, dt, () => {
            this.taxiwaySystem.releaseEdges(ac.id);
            ac.waitingForClearance = false;
            ac.blockedReasonFa = null;
            ac.state = 'docking';
            ac.dockProgress = 0;
            if (ac.assignedGateId) {
              this.gateManagement.markOccupied(ac.assignedGateId, ac.id);
            }
          });
          break;
        }

        case 'docking': {
          ac.heading = this.lerpHeading(ac.heading, -Math.PI / 2, dt * 3.0);
          ac.dockProgress = Math.min(1, ac.dockProgress + dt * 0.45);
          if (ac.dockProgress >= 1) {
            ac.heading = -Math.PI / 2;
            ac.state = 'servicing';
            ac.clearanceStatus = 'parked';
            const gate = ac.assignedGateId ? this.gateManagement.getById(ac.assignedGateId) : undefined;
            if (gate) {
              const isRemoteStand = gate.id === 'G4' || gate.id === 'G5';
              ac.remoteStandBusRequired = isRemoteStand;
              this.passengerSystem.spawnUnloadingBurst(gate, ac.passengers);
              this.passengerSystem.spawnArrivingJourney(
                ac.id,
                ac.flightNumber,
                ac.originFa,
                gate,
                ac.passengers,
                isRemoteStand
              );
              this.groundServiceSystem.dispatchForGate(ac.id, gate, 'fuel', 'refuel');
              this.groundServiceSystem.dispatchForGate(ac.id, gate, 'baggage', 'baggage');
              this.groundServiceSystem.dispatchForGate(ac.id, gate, 'catering', 'cabin');
              if (ac.category === 'medium' || isRemoteStand) {
                this.groundServiceSystem.dispatchForGate(ac.id, gate, 'bus', 'passengers_out');
              }
              if (ac.specialTag === 'emergency') {
                this.groundServiceSystem.dispatchForGate(ac.id, gate, 'fire_rescue', 'escort');
              }
              const simHour = ((this.simTime / 3600) + 6) % 24;
              const freezingRain = this.weather === 'rain' && (simHour >= 21 || simHour < 5);
              if (!this.menuDemoMode && (this.weather === 'snow' || freezingRain)) {
                ac.deiceRequired = true;
                ac.deiceProgress = 0;
                if (this.settings.autoAssign) {
                  this.dispatchDeice(ac.id);
                } else {
                  this.pushAlert(`هشدار یخ‌زدگی: پرواز ${ac.flightNumber} پیش از برخاست به یخ‌زدایی نیاز دارد.`, 'warning', ac.id);
                }
              }
            }
            // Autonomous AI maintenance decision (only auto-repairs if budget allows!)
            if (
              !this.menuDemoMode &&
              this.settings.autoAssign &&
              ac.maintenanceCondition < 58 &&
              !ac.maintenanceInProgress
            ) {
              if (this.economySystem.credits >= 240) {
                this.dispatchMaintenance(ac.id);
              } else {
                this.pushAlert(
                  `نقص فنی در ${ac.flightNumber}: بودجه برای تعمیر خودکار کافی نیست!`,
                  'warning',
                  ac.id
                );
              }
            }
          }
          break;
        }

        case 'servicing': {
          const boost = ac.turnaroundBoost ? 2.0 : 1.0;
          const westBonus = this.unlockedLand.includes('land_west') ? 1.08 : 1.0;
          const staffMult = this.activeCrisis?.kind === 'staff_shortage' ? 0.5 : 1.0;
          const fogMult = this.activeCrisis?.kind === 'fog_storm' ? (radarLevel > 0 ? 0.88 : 0.72) : 1.0;
          const speedMult = boost * weatherFactor * westBonus * radarBoost * staffMult * fogMult * groundStaffMult;
          const paxRate = this.passengerSystem.computeBoardingRate(termLevel) * 0.1 * speedMult;
          const bagRate = (1 / this.baggageSystem.getTaskDurationSeconds(ac.baggageCount, bagLevel)) * speedMult;
          const fuelShortageMult = !this.menuDemoMode && this.fuelReserves <= 0 ? 0.38 : 1.0;
          const fuelCrisisMult = this.activeCrisis?.kind === 'fuel_disruption' ? 0.55 : 1.0;
          const fuelRate = 0.072 * (1 + fuelLevel * 0.32) * speedMult * fuelShortageMult * fuelCrisisMult;
          const cabinRate = 0.08 * (hangarLevel > 0 ? 1.25 : 1.0) * speedMult;

          const prevPaxOut = ac.services.passengers_out;
          const prevRefuel = ac.services.refuel;

          ac.services.passengers_out = Math.min(1, ac.services.passengers_out + paxRate * dt);
          ac.services.baggage = Math.min(1, ac.services.baggage + bagRate * dt);
          ac.baggageStage = this.baggageSystem.getStageFromProgress(ac.services.baggage);
          const bagSync = this.baggageSystem.syncAircraftBaggage(
            ac.id,
            ac.flightNumber,
            ac.baggageCount,
            ac.services.baggage,
            true,
            this.simTime
          );
          ac.baggageUnloadedUnits = bagSync.unloadedUnits;
          ac.baggageLoadedUnits = bagSync.loadedUnits;
          ac.services.refuel = Math.min(1, ac.services.refuel + fuelRate * dt);
          ac.fuelLevel = Math.min(100, Math.round(25 + ac.services.refuel * 75));
          ac.services.cabin = Math.min(1, ac.services.cabin + cabinRate * dt);
          ac.serviceBlockedReasonFa =
            !this.menuDemoMode && this.fuelReserves <= 0
              ? 'کمبود سوخت ذخیره فرودگاه (سوخت‌رسانی کند شده)'
              : this.activeCrisis?.kind === 'staff_shortage'
              ? 'کمبود نیروی انسانی زمینی'
              : this.passengerSystem.queues.avgWaitSeconds > 28
              ? 'ازدحام صف‌های ترمینال'
              : ac.maintenanceInProgress
              ? 'در انتظار تکمیل تعمیرات فنی'
              : null;

          if (ac.services.passengers_out >= 0.7) {
            const prevIn = ac.services.passengers_in;
            ac.services.passengers_in = Math.min(1, ac.services.passengers_in + paxRate * 0.92 * dt);
            if (prevIn === 0 && ac.services.passengers_in > 0 && ac.assignedGateId) {
              const gate = this.gateManagement.getById(ac.assignedGateId);
              if (gate) this.passengerSystem.spawnBoardingBurst(gate, ac.passengers);
            }
          }

          if (!this.menuDemoMode) {
            if (prevPaxOut < 1 && ac.services.passengers_out >= 1) {
              this.stats.passengersHandled += ac.passengers;
            }
            if (prevRefuel < 1 && ac.services.refuel >= 1) {
              this.stats.aircraftRefueled += 1;
              const fuelUsed = ac.category === 'medium' ? 48 : ac.category === 'narrow' ? 30 : 16;
              if (this.fuelReserves >= fuelUsed) {
                this.fuelReserves -= fuelUsed;
              } else {
                this.fuelReserves = 0;
                const emergencyFuelCost = 340;
                this.economySystem.credits -= emergencyFuelCost;
                this.stats.creditsSpent += emergencyFuelCost;
                this.pushAlert(
                  `کمبود سوخت ذخیره! خرید اضطراری سوخت برای ${ac.flightNumber} (-${formatPersianNumber(emergencyFuelCost)} اعتبار).`,
                  'warning',
                  ac.id
                );
              }
            }
          }

          const allDone =
            ac.services.passengers_out >= 1 &&
            ac.services.baggage >= 1 &&
            ac.services.refuel >= 1 &&
            ac.services.cabin >= 1 &&
            ac.services.passengers_in >= 1 &&
            !ac.maintenanceInProgress &&
            (!ac.deiceRequired || (ac.deiceProgress ?? 0) >= 1);

          if (allDone) {
            ac.serviceBlockedReasonFa = null;
            ac.satisfaction = Math.min(
              100,
              ac.satisfaction + this.passengerSystem.computeSatisfactionBonus(termLevel) * 0.35 + cafeLevel * 6
            );
            ac.state = 'ready_departure';
            ac.clearanceStatus = 'awaiting_departure';
            if (this.menuDemoMode || !this.clearanceSystem.requiresApproval('departure_clearance')) {
              this.clearForDeparture(ac.id, undefined, true);
            } else {
              const freeRwy = this.runwaySystem.findFreeRunway('takeoff', ac.category);
              this.clearanceSystem.ensureRequest(
                ac,
                'departure_clearance',
                this.simTime,
                ac.assignedGateId,
                freeRwy?.id ?? null
              );
              this.pushAlert(`پرواز ${ac.flightNumber} آماده خروج است و منتظر مجوز شماست.`, 'success', ac.id);
              this.audioManager.playAtcChime();
            }
          }
          break;
        }

        case 'ready_departure': {
          ac.waitingSeconds += dt;
          if (ac.waitingSeconds > 40) {
            ac.satisfaction = Math.max(50, ac.satisfaction - dt * 0.18);
            ac.delaySeconds += dt * 0.6;
          }
          if (this.menuDemoMode || (!ac.isHeld && !this.clearanceSystem.requiresApproval('departure_clearance'))) {
            this.clearForDeparture(ac.id, undefined, true);
          } else {
            const freeRwy = this.runwaySystem.findFreeRunway('takeoff', ac.category);
            this.clearanceSystem.ensureRequest(
              ac,
              'departure_clearance',
              this.simTime,
              ac.assignedGateId,
              freeRwy?.id ?? null
            );
          }
          break;
        }

        case 'pushback': {
          ac.dockProgress = Math.max(0, ac.dockProgress - dt * 0.9);
          ac.position.y += 0.82 * dt;
          ac.heading = this.lerpHeading(ac.heading, Math.PI, dt * 1.15);
          const gate = ac.assignedGateId ? this.gateManagement.getById(ac.assignedGateId) : undefined;
          const stopY = gate ? gate.position.y + 1.9 : 7.4;
          if (ac.position.y >= stopY) {
            ac.dockProgress = 0;
            this.gateManagement.release(ac.id);
            const rwy = this.runwaySystem.getById(ac.departureRunwayId ?? 'RWY1') ?? this.runwaySystem.runways[0];
            const startNode = gate ? gate.taxiNodeId : 'ap_g2';
            const nodes = this.taxiwaySystem.findPathNodes(startNode, rwy.entryNodeWest);
            ac.pathNodeIds = nodes;
            ac.path = this.taxiwaySystem.nodesToPositions(nodes);
            ac.currentEdgeIndex = 0;
            ac.waitingForClearance = false;
            ac.blockedReasonFa = null;
            ac.state = 'taxi_to_runway';
          }
          break;
        }

        case 'taxi_to_runway': {
          this.followPathSafe(ac, spec.speedTaxi * 1.05, dt, () => {
            this.taxiwaySystem.releaseEdges(ac.id);
            ac.waitingForClearance = false;
            ac.blockedReasonFa = null;
            ac.state = 'waiting_runway';
          });
          break;
        }

        case 'waiting_runway': {
          if (this.activeCrisis?.closesRunway && !this.menuDemoMode) {
            ac.waitingForClearance = true;
            ac.blockedReasonFa = 'باند برای پاک‌سازی ایمنی بسته است';
            ac.delaySeconds += dt;
            break;
          }
          const rwy = this.runwaySystem.getById(ac.departureRunwayId ?? 'RWY1') ?? this.runwaySystem.runways[0];
          if (
            !this.menuDemoMode &&
            this.clearanceSystem.requiresApproval('runway_access') &&
            !ac.runwayAccessApproved
          ) {
            ac.waitingForClearance = true;
            ac.blockedReasonFa = `منتظر مجوز ورود به باند ${rwy.label}`;
            ac.clearanceStatus = 'pending_approval';
            this.clearanceSystem.ensureRequest(ac, 'runway_access', this.simTime, ac.assignedGateId, rwy.id);
            ac.delaySeconds += dt * 0.5;
            break;
          }
          if (this.runwaySystem.reserve(rwy.id, ac.id, 'takeoff')) {
            ac.waitingForClearance = false;
            ac.blockedReasonFa = null;
            ac.clearanceStatus = 'departing';
            const entryPos = this.taxiwaySystem.getNodePos(rwy.entryNodeWest) ?? MAP_NODES.rwy1_w.pos;
            ac.position = { ...entryPos };
            ac.heading = rwy.orientation === 'NS' ? Math.PI / 2 : 0;
            ac.pitch = 0;
            ac.speed = 1.4;
            ac.state = 'taking_off';
            if (!this.menuDemoMode) this.audioManager.playTakeoff();
          } else {
            ac.waitingForClearance = true;
            ac.blockedReasonFa = rwy.closedForMaintenance
              ? `باند ${rwy.label} برای تعمیرات بسته است`
              : `باند ${rwy.label} اشغال است`;
            ac.delaySeconds += dt;
          }
          break;
        }

        case 'taking_off': {
          const rwy = this.runwaySystem.getById(ac.departureRunwayId ?? 'RWY1') ?? this.runwaySystem.runways[0];
          const isNS = rwy.orientation === 'NS';
          ac.speed = Math.min(spec.speedRunway * 1.25, ac.speed + dt * 2.8);
          let alongPos: number;
          let liftThreshold: number;
          let releasePos: number;
          let settlePos: number;
          let despawnPos: number;

          if (isNS) {
            const ys = rwy.yStart ?? rwy.y;
            const ye = rwy.yEnd ?? rwy.y + 18;
            ac.position.y += ac.speed * dt;
            ac.heading = Math.PI / 2;
            alongPos = ac.position.y;
            liftThreshold = ys + (ye - ys) * 0.6;
            releasePos = ye - 5.5;
            settlePos = ye - 1.5;
            despawnPos = ye + 13;
          } else {
            ac.position.x += ac.speed * dt;
            ac.heading = 0;
            alongPos = ac.position.x;
            liftThreshold = rwy.xStart + (rwy.xEnd - rwy.xStart) * 0.6;
            releasePos = rwy.xEnd - 6.0;
            settlePos = rwy.xEnd - 2.0;
            despawnPos = rwy.xEnd + 13;
          }

          if (alongPos > liftThreshold) {
            const climbRatio = (alongPos - liftThreshold) / 16;
            ac.altitude = climbRatio * climbRatio * 9.5;
            ac.pitch = Math.min(0.18, climbRatio * 0.25);
            if (Math.random() < 0.45) {
              this.spawnSmoke(
                isNS ? ac.position.x : ac.position.x - 0.6,
                isNS ? ac.position.y - 0.6 : ac.position.y,
                ac.altitude * 0.5,
                1,
                '#DCE8FA'
              );
            }
          }
          if (alongPos > releasePos) {
            this.runwaySystem.release(ac.id);
          }
          if (!ac.rewardSettled && alongPos > settlePos) {
            ac.rewardSettled = true;
            ac.clearanceStatus = 'completed';
            this.clearanceSystem.resolveForAircraft(ac.id, 'departure_clearance', 'completed', 'auto', this.simTime);
            this.scheduleSystem.markCompleted(ac.scheduleId);
            if (!this.menuDemoMode) {
              const txId = `flt_${ac.id}_${ac.flightNumber}`;
              if (!this.recordUniqueTx(txId)) break;
              const atcPenaltyMult = 1 / this.getStaffMult('atc');
              const tx = this.economySystem.settleFlight(ac, this.upgradeSystem.levels, this.simTime, atcPenaltyMult);
              let extraBonus = 0;
              if (this.unlockedLand.includes('land_east')) extraBonus += 120;
              if (this.unlockedLand.includes('land_north')) extraBonus += 180;
              if (this.unlockedLand.includes('land_south')) extraBonus += Math.round(tx.netProfit * 0.1);
              if (this.unlockedLand.includes('land_north_hub')) extraBonus += Math.round(tx.netProfit * 0.15);
              if (this.unlockedLand.includes('land_south_hub')) extraBonus += Math.round(tx.netProfit * 0.18);

              // Custom airline & world route bonus
              if (ac.isCustomAirline) {
                extraBonus += Math.max(320, Math.round(Math.max(0, tx.netProfit) * 0.45));
                const rt = WORLD_ROUTE_DEFS.find((r) => r.cityFa === ac.destinationFa && this.customAirline.unlockedRoutes.includes(r.id));
                if (rt) extraBonus += rt.bonusPerFlight;
              }
              // Hard visibility (fog/snow) safe dispatch bonus
              if (this.weather === 'fog' || this.weather === 'snow') {
                extraBonus += 320;
              }
              // City transit passenger bonus revenue
              extraBonus += Math.round(
                ac.passengers * (this.transitLevels.taxi * 1.5 + this.transitLevels.bus * 2.4 + this.transitLevels.metro * 4.0)
              );

              // Seasonal event progress & trophy award
              if (this.activeSeasonal && !this.activeSeasonal.completed) {
                const sDef = SEASONAL_EVENT_DEFS.find((e) => e.id === this.activeSeasonal?.id);
                if (sDef) {
                  extraBonus += Math.round(Math.max(0, tx.netProfit) * (sDef.bonusPct / 100));
                  this.activeSeasonal.progress += 1;
                  if (this.activeSeasonal.progress >= sDef.targetFlights) {
                    this.activeSeasonal.completed = true;
                    const alreadyEarned = this.trophies.includes(sDef.id);
                    const creditReward = alreadyEarned
                      ? Math.round(sDef.rewardCredits * 0.35)
                      : sDef.rewardCredits;
                    this.economySystem.addCredits(creditReward);
                    if (!alreadyEarned) {
                      this.gems += sDef.rewardGems;
                      this.trophies.push(sDef.id);
                    }
                    this.audioManager.playLevelUp();
                    this.pushAlert(
                      alreadyEarned
                        ? `رویداد «${sDef.titleFa}» دوباره تکمیل شد (+${formatPersianNumber(creditReward)} اعتبار).`
                        : `تبریک! رویداد «${sDef.titleFa}» تکمیل شد و «${sDef.trophyNameFa}» به ویترین افتخارات اضافه شد (+${formatPersianNumber(creditReward)} اعتبار)!`,
                      'success'
                    );
                    this.saveGame(true);
                  }
                }
              }

              // Signed airline contract bonus & trust update
              const ctrDef = AIRLINE_CONTRACT_DEFS.find((d) => d.liveryId === ac.livery.id);
              const ctrState = ctrDef ? this.contracts.find((c) => c.id === ctrDef.id) : undefined;
              if (ctrDef && ctrState && ctrState.signed) {
                const trustMult = 0.85 + (ctrState.reputation / 100) * 0.4;
                extraBonus += Math.round(ctrDef.bonusPerFlight * trustMult);
                ctrState.flightsCompleted += 1;
                ctrState.reputation = Math.max(20, Math.min(100, ctrState.reputation + (tx.delayed ? -4 : 3)));
              }

              // On-time streak combo bonus
              let currentStreak = this.stats.onTimeStreak ?? 0;
              if (tx.delayed) {
                currentStreak = 0;
                this.stats.delayedFlights += 1;
              } else {
                currentStreak += 1;
                this.stats.onTimeFlights += 1;
                if (currentStreak >= 2) {
                  const streakMult = getStreakMultiplier(currentStreak);
                  extraBonus += Math.round(tx.netProfit * (streakMult - 1));
                }
              }
              this.stats.onTimeStreak = currentStreak;
              if (currentStreak > (this.stats.bestOnTimeStreak ?? 0)) {
                this.stats.bestOnTimeStreak = currentStreak;
              }

              // Rush surge multiplier bonus
              if (this.rushSurgeUntilSim > this.simTime) {
                extraBonus += Math.round(tx.netProfit * 0.35);
              }

              // Commercial hub synergy bonus (fuel comes primarily from fuel_depot collector!)
              extraBonus += (this.getBuildingLevel('commercial_hub') - 1) * 42;
              this.fuelReserves += 6;

              if (extraBonus > 0) {
                tx.bonusRevenue += extraBonus;
                tx.netProfit += extraBonus;
                this.economySystem.addCredits(extraBonus);
                this.economySystem.daily.revenue += extraBonus;
                this.economySystem.daily.profit += extraBonus;
              }

              this.stats.departuresCompleted += 1;
              this.stats.cargoTonsHandled = Number((this.stats.cargoTonsHandled + ac.cargoTons).toFixed(1));
              if (tx.netProfit > 0) this.stats.creditsEarned += tx.netProfit;
              this.stats.creditsSpent +=
                tx.fuelCost +
                tx.serviceCost +
                tx.maintenanceCost +
                tx.upkeepCost +
                (tx.delayPenalty ?? 0) +
                (tx.safetyFine ?? 0);
              if (this.economySystem.daily.profit > this.stats.bestDailyProfit) {
                this.stats.bestDailyProfit = this.economySystem.daily.profit;
              }

              const prevLevel = this.level;
              this.xp += ac.category === 'medium' ? 88 : ac.category === 'narrow' ? 62 : 44;
              if (ac.specialTag === 'emergency' || ac.specialTag === 'vip') this.xp += 50;
              this.level = computeLevelFromXp(this.xp);
              this.evaluateAchievements();
              this.lastTx = tx;

              if (this.level > prevLevel) {
                this.audioManager.playLevelUp();
                this.addFloatingText(14, 9, 2.2, `سطح ${formatPersianNumber(this.level)}!`, '#FFD866');
                this.pushAlert(`تبریک! فرودگاه شما به سطح ${formatPersianNumber(this.level)} ارتقا یافت.`, 'success');
              } else if (tx.netProfit >= 0 && currentStreak >= 2) {
                this.audioManager.playStreak();
              } else if (tx.netProfit >= 0) {
                this.audioManager.playCash();
              }

              const isLoss = tx.netProfit < 0;
              this.addFloatingText(
                18,
                11,
                1.8,
                isLoss
                  ? `${formatPersianNumber(tx.netProfit)} زیان!`
                  : currentStreak >= 2
                  ? `+${formatPersianNumber(tx.netProfit)} (زنجیره ×${formatPersianNumber(currentStreak)})`
                  : `+${formatPersianNumber(tx.netProfit)} اعتبار`,
                isLoss ? '#F87171' : '#FFD866'
              );
              this.pushAlert(
                isLoss
                  ? `پرواز ${ac.flightNumber} زیان‌ده شد (${formatPersianNumber(tx.netProfit)}) — علت: تأخیر یا نقص فنی.`
                  : `پرواز ${ac.flightNumber} به ${ac.destinationFa} انجام شد (+${formatPersianNumber(tx.netProfit)})`,
                isLoss ? 'warning' : 'success'
              );
              if (this.onCloudTx) {
                this.onCloudTx(
                  txId,
                  'flight_income',
                  tx.netProfit,
                  this.economySystem.credits,
                  `پرواز ${ac.flightNumber} به ${ac.destinationFa}`
                );
              }
              if (this.onTxCallback) this.onTxCallback(tx);
              this.saveGame(true);
            }
          }
          if (alongPos > despawnPos) {
            ac.state = 'departed';
            this.taxiwaySystem.releaseEdges(ac.id);
            this.edgeWaitMap.delete(ac.id);
            if (this.selectedAircraftId === ac.id) this.selectedAircraftId = null;
          }
          break;
        }
      }
    }

    this.aircraftSystem.removeDeparted();
  }

  private followPathSafe(ac: Aircraft, speed: number, dt: number, onArrive: () => void): void {
    if (ac.path.length === 0) {
      onArrive();
      return;
    }

    // Segment-by-segment occupancy conflict check (prevents overlapping taxiways!)
    const currNode = ac.pathNodeIds[ac.currentEdgeIndex];
    const nextNode = ac.pathNodeIds[ac.currentEdgeIndex + 1];
    if (currNode && nextNode) {
      const acquired = this.taxiwaySystem.tryAcquireEdge(currNode, nextNode, ac.id);
      if (!acquired) {
        const waited = (this.edgeWaitMap.get(ac.id) ?? 0) + dt;
        this.edgeWaitMap.set(ac.id, waited);
        const blockerId = this.taxiwaySystem.getBlockingAircraftId(currNode, nextNode, ac.id);
        const blocker = blockerId ? this.aircraftSystem.getById(blockerId) : undefined;
        const staleOrDeadlocked =
          !blocker ||
          blocker.state === 'departed' ||
          (waited >= 12 && blocker.waitingForClearance);

        if (staleOrDeadlocked) {
          if (blockerId) this.taxiwaySystem.releaseSingleEdge(currNode, nextNode, blockerId);
          this.taxiwaySystem.tryAcquireEdge(currNode, nextNode, ac.id);
          this.edgeWaitMap.delete(ac.id);
          ac.waitingForClearance = false;
          ac.blockedReasonFa = null;
        } else {
          if (!ac.waitingForClearance) {
            ac.waitingForClearance = true;
            ac.blockedReasonFa = 'تاکسی‌وی پیش‌رو اشغال است — توقف ایمن';
            this.pushAlert(`ترافیک تاکسی‌وی: پرواز ${ac.flightNumber} در انتظار آزاد شدن مسیر.`, 'warning', ac.id);
          }
          ac.delaySeconds += dt * 0.5;
          return;
        }
      } else {
        this.edgeWaitMap.delete(ac.id);
        ac.waitingForClearance = false;
        ac.blockedReasonFa = null;
      }
    }

    const target = ac.path[0];
    const dx = target.x - ac.position.x;
    const dy = target.y - ac.position.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.14) {
      ac.position.x = target.x;
      ac.position.y = target.y;
      if (ac.currentEdgeIndex > 0 && ac.pathNodeIds[ac.currentEdgeIndex - 1] && ac.pathNodeIds[ac.currentEdgeIndex]) {
        this.taxiwaySystem.releaseSingleEdge(
          ac.pathNodeIds[ac.currentEdgeIndex - 1],
          ac.pathNodeIds[ac.currentEdgeIndex],
          ac.id
        );
      }
      ac.currentEdgeIndex += 1;
      ac.path.shift();
      if (ac.path.length === 0) onArrive();
      return;
    }
    const targetHeading = Math.atan2(dy, dx);
    ac.heading = this.lerpHeading(ac.heading, targetHeading, dt * 6.0);
    const step = Math.min(dist, speed * dt);
    ac.position.x += (dx / dist) * step;
    ac.position.y += (dy / dist) * step;
  }

  private lerpHeading(current: number, target: number, t: number): number {
    return current + angleDiff(current, target) * Math.min(1, t);
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        p.radius += dt * 10;
        p.alpha = 0.6 * (1 - p.life / p.maxLife);
      }
    }
  }

  private updateFloatingTexts(dt: number): void {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life += dt;
      ft.z += dt * 1.1;
      if (ft.life >= ft.maxLife) {
        this.floatingTexts.splice(i, 1);
      }
    }
  }

  private updateSkyDrops(dt: number): void {
    for (let i = this.skyDrops.length - 1; i >= 0; i--) {
      const d = this.skyDrops[i];
      d.swayPhase += dt * 2.4;
      if (d.altitude > 0) {
        d.altitude = Math.max(0, d.altitude - dt * 1.15);
      } else {
        d.lifeLeftSec -= dt;
        if (d.lifeLeftSec <= 0) {
          this.skyDrops.splice(i, 1);
        }
      }
    }

    if (this.skyDrops.length >= 1) return;
    this.skyDropTimer -= dt;
    if (this.skyDropTimer <= 0) {
      this.spawnSkyDrop();
      this.skyDropTimer = 44 + Math.random() * 20;
    }
  }

  private isSkyDropSpotClear(x: number, y: number): boolean {
    const pad = 1.05;
    for (const pb of this.placedBuildings) {
      if (x >= pb.x - pad && x <= pb.x + pb.w + pad && y >= pb.y - pad && y <= pb.y + pb.h + pad) {
        return false;
      }
    }
    for (const b of Object.values(MAP_BUILDINGS)) {
      if (x >= b.x - pad && x <= b.x + b.w + pad && y >= b.y - pad && y <= b.y + b.h + pad) {
        return false;
      }
    }
    for (const r of this.runwaySystem.runways) {
      if (!r.unlocked) continue;
      if (r.orientation === 'NS' && typeof r.xCenter === 'number' && typeof r.yStart === 'number' && typeof r.yEnd === 'number') {
        if (Math.abs(x - r.xCenter) < 1.9 && y >= r.yStart - 1.2 && y <= r.yEnd + 1.2) {
          return false;
        }
      } else if (x >= r.xStart - 1.2 && x <= r.xEnd + 1.2 && Math.abs(y - r.y) < 1.9) {
        return false;
      }
    }
    return true;
  }

  private spawnSkyDrop(): void {
    const candidateSpots: Vec2[] = [
      { x: 9.2, y: 15.2 },
      { x: 14.5, y: 14.8 },
      { x: 19.4, y: 15.3 },
      { x: 12.1, y: 16.4 },
      { x: 17.6, y: 16.2 },
      { x: 7.4, y: 15.6 },
      { x: 4.5, y: 15.5 },
      { x: 22.8, y: 15.6 },
      { x: 11.2, y: 17.6 },
      { x: 16.2, y: 17.4 },
      { x: 6.2, y: 18.0 },
      { x: 20.5, y: 17.8 },
    ];
    let chosen: Vec2 | null = null;
    const shuffled = [...candidateSpots].sort(() => Math.random() - 0.5);
    for (const s of shuffled) {
      const tx = s.x + (Math.random() - 0.5) * 0.6;
      const ty = s.y + (Math.random() - 0.5) * 0.4;
      if (this.isSkyDropSpotClear(tx, ty)) {
        chosen = { x: tx, y: ty };
        break;
      }
    }
    // Last-resort safe apron spot
    if (!chosen) {
      chosen = { x: 14, y: 15.2 };
    }

    const roll = Math.random();
    let rewardKind: SkyDropRewardKind = 'credits';
    let rewardAmount = Math.round((320 + this.level * 120) / 10) * 10;
    let labelFa = `+${formatPersianNumber(rewardAmount)} اعتبار`;

    if (roll < 0.24) {
      rewardKind = 'gems';
      rewardAmount = 4 + Math.min(8, Math.floor(this.level / 2));
      labelFa = `+${formatPersianNumber(rewardAmount)} الماس`;
    } else if (roll < 0.48) {
      rewardKind = 'fuel';
      rewardAmount = 75 + this.level * 15;
      labelFa = `+${formatPersianNumber(rewardAmount)} سوخت`;
    } else if (roll < 0.65) {
      rewardKind = 'golden_boost';
      rewardAmount = 60;
      labelFa = 'موج طلایی ×۱.۳۵';
    }

    this.skyDropSeq += 1;
    this.skyDrops.push({
      id: `skydrop_${this.skyDropSeq}_${Date.now()}`,
      position: chosen,
      altitude: 5.8,
      rewardKind,
      rewardAmount,
      lifeLeftSec: 38,
      maxLifeSec: 38,
      swayPhase: Math.random() * Math.PI * 2,
      labelFa,
    });
    if (this.stats.departuresCompleted >= 1 || this.tutorialCompleted || this.level >= 2) {
      this.pushAlert('بسته هدیه هوایی در حال فرود روی فرودگاه است!', 'info');
    }
  }

  public collectSkyDrop(id: string): boolean {
    const idx = this.skyDrops.findIndex((d) => d.id === id);
    if (idx < 0) return false;
    const drop = this.skyDrops[idx];
    this.skyDrops.splice(idx, 1);

    let floatText = drop.labelFa;
    let color = '#FFD866';
    if (drop.rewardKind === 'credits') {
      this.economySystem.addCredits(drop.rewardAmount);
      this.economySystem.daily.revenue += drop.rewardAmount;
      this.economySystem.daily.profit += drop.rewardAmount;
      this.stats.creditsEarned += drop.rewardAmount;
      floatText = `+${formatPersianNumber(drop.rewardAmount)} اعتبار`;
      color = '#FFE48A';
    } else if (drop.rewardKind === 'gems') {
      this.gems += drop.rewardAmount;
      floatText = `+${formatPersianNumber(drop.rewardAmount)} الماس`;
      color = '#67E8F9';
    } else if (drop.rewardKind === 'fuel') {
      this.fuelReserves += drop.rewardAmount;
      floatText = `+${formatPersianNumber(drop.rewardAmount)} سوخت`;
      color = '#7DD3FC';
    } else {
      this.rushSurgeUntilSim = Math.max(this.rushSurgeUntilSim, this.simTime + 900);
      this.economySystem.addCredits(220);
      floatText = 'موج طلایی فعال شد!';
      color = '#34D399';
    }

    this.floatingTexts.push({
      id: `ft_drop_${Date.now()}`,
      position: { ...drop.position },
      z: drop.altitude + 1.1,
      text: floatText,
      color,
      life: 0,
      maxLife: 1.9,
    });
    for (let i = 0; i < 10; i++) {
      const ang = (Math.PI * 2 * i) / 10;
      this.particles.push({
        x: drop.position.x,
        y: drop.position.y,
        z: drop.altitude + 0.5,
        vx: Math.cos(ang) * 1.4,
        vy: Math.sin(ang) * 1.4,
        vz: 1.2 + Math.random() * 0.8,
        radius: 3.5 + Math.random() * 2.5,
        alpha: 0.9,
        color,
        life: 0,
        maxLife: 0.75 + Math.random() * 0.35,
      });
    }
    this.audioManager.playMission();
    this.pushAlert(`پاداش بسته هوایی دریافت شد: ${floatText}`, 'success');
    this.emitNow();
    this.saveGame();
    return true;
  }

  public computeRivalLeagueInfo(): {
    tierNameFa: string;
    nextTierScore: number | null;
    entries: RivalAirportEntry[];
  } {
    const rating = this.ratingSystem.compute(
      this.stats,
      this.aircraftSystem.aircraft,
      this.passengerSystem.queues,
      this.gateManagement.getUnlockedGates().length
    );
    const playerScore = Math.round(
      this.computeAirportValue() * 0.14 +
        this.stats.departuresCompleted * 180 +
        rating.stars * 420 +
        this.level * 300
    );
    const simDrift = Math.floor(this.simTime / 450);

    let tierNameFa = 'لیگ منطقه‌ای';
    let nextTierScore: number | null = 7200;
    let baseRivalScores = [6800, 5100, 3900, 2600, 1450];
    let levelOffset = 0;

    if (playerScore >= 24000) {
      tierNameFa = 'سوپرلیگ جهانی';
      nextTierScore = null;
      baseRivalScores = [46000, 39500, 34000, 29500, 25200];
      levelOffset = 8;
    } else if (playerScore >= 7200) {
      tierNameFa = 'لیگ قاره‌ای';
      nextTierScore = 24000;
      baseRivalScores = [22500, 18800, 15200, 11800, 8600];
      levelOffset = 4;
    }

    const rivals: RivalAirportEntry[] = RIVAL_AIRPORT_SEEDS.map((seed, i) => ({
      ...seed,
      score: Math.round(baseRivalScores[i] + simDrift * (18 + i * 7)),
      level: Math.max(1, 7 - i + levelOffset),
      stars: Number(Math.min(5.0, Math.max(3.2, 4.9 - i * 0.3 + levelOffset * 0.04)).toFixed(1)),
    }));
    const entries: RivalAirportEntry[] = [
      ...rivals,
      {
        id: 'player_airport',
        nameFa: this.airportName,
        cityFa: 'فرودگاه شما',
        accent: '#FFD866',
        score: playerScore,
        level: this.level,
        stars: Number(rating.stars.toFixed(1)),
        isPlayer: true,
      },
    ].sort((a, b) => b.score - a.score);

    return { tierNameFa, nextTierScore, entries };
  }

  public computeRivalLeague(): RivalAirportEntry[] {
    return this.computeRivalLeagueInfo().entries;
  }

  public getLastTransaction(): EconomyTransaction | null {
    return this.lastTx;
  }

  public dispose(): void {
    this.saveGame();
    this.audioManager.dispose();
  }
}
