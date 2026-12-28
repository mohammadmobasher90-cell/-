export type GameScreen = 'MENU' | 'PLAYING';
export type GameMode = 'career' | 'free_play' | 'rush_hour';
export type GraphicsQuality = 'high' | 'balanced' | 'performance';
export type AircraftCategory = 'regional' | 'narrow' | 'medium' | 'widebody';
export type WeatherKind = 'clear' | 'cloudy' | 'rain' | 'fog' | 'snow';
export type RoutePreference = 'standard' | 'east_exit' | 'north_rwy';

export type AircraftState =
  | 'incoming'
  | 'landing'
  | 'runway_exit'
  | 'taxi_to_gate'
  | 'docking'
  | 'servicing'
  | 'ready_departure'
  | 'pushback'
  | 'taxi_to_runway'
  | 'waiting_runway'
  | 'taking_off'
  | 'departed';

export type ScheduleStatus =
  | 'scheduled'
  | 'approaching'
  | 'landing'
  | 'taxiing'
  | 'at_gate'
  | 'unloading'
  | 'boarding'
  | 'refueling'
  | 'servicing'
  | 'ready_departure'
  | 'departing'
  | 'completed'
  | 'delayed';

export type BaggageStage = 'pending' | 'unloading' | 'sorting' | 'loading' | 'done';

export type ServiceTaskKey = 'passengers_out' | 'baggage' | 'refuel' | 'cabin' | 'passengers_in';

export type VehicleKind = 'fuel' | 'baggage' | 'catering' | 'tug' | 'bus' | 'maintenance' | 'safety' | 'fire_rescue' | 'deice';

export type FlightControlMode = 'auto' | 'semi_auto' | 'manual';

export interface ManualClearancePrefs {
  requireArrivalApproval: boolean;
  requireRunwayApproval: boolean;
  requireDepartureApproval: boolean;
}

export type ClearanceKind = 'arrival_request' | 'runway_access' | 'departure_clearance';

export type ClearanceStatus =
  | 'requested'
  | 'pending_approval'
  | 'approved'
  | 'rejected'
  | 'on_hold'
  | 'approaching'
  | 'landing'
  | 'taxiing'
  | 'parked'
  | 'awaiting_departure'
  | 'authorized'
  | 'departing'
  | 'completed';

export interface ClearanceRequest {
  id: string;
  kind: ClearanceKind;
  aircraftId: string;
  flightNumber: string;
  airlineNameFa: string;
  category: AircraftCategory;
  originFa: string;
  destinationFa: string;
  passengers: number;
  requestedAtSim: number;
  suggestedGateId: string | null;
  suggestedRunwayId: string | null;
  status: ClearanceStatus;
  reasonFa: string | null;
  decidedAtSim: number | null;
  decidedBy: 'player' | 'auto' | null;
  servicesCompleted: boolean;
  boardingCompleted: boolean;
  baggageCompleted: boolean;
}

export type PassengerJourneyStage =
  | 'road_arrival'
  | 'checkin_queue'
  | 'security_queue'
  | 'lounge'
  | 'boarding'
  | 'disembarking'
  | 'bus_transfer'
  | 'arrivals_corridor'
  | 'baggage_claim'
  | 'road_exit';

export interface PassengerGroup {
  id: string;
  flightId: string;
  flightNumber: string;
  direction: 'departing' | 'arriving';
  count: number;
  destinationFa: string;
  stage: PassengerJourneyStage;
  gateId: string;
  baggageCount: number;
  waitSeconds: number;
  stageTimer: number;
  position: Vec2;
  target: Vec2;
  waypoints: Vec2[];
  speed: number;
  shirtColor: string;
  bobPhase: number;
}

export type TerminalFacilityId =
  | 'checkin'
  | 'security'
  | 'lounge'
  | 'gates'
  | 'arrivals'
  | 'baggage_claim'
  | 'info_screens'
  | 'restrooms'
  | 'cafe'
  | 'seating';

export interface TerminalFacility {
  id: TerminalFacilityId;
  nameFa: string;
  level: number;
  capacity: number;
  occupied: number;
  avgWaitSec: number;
  status: 'operational' | 'busy' | 'full' | 'unavailable';
}

export type BaggageBatchStage =
  | 'checkin_tag'
  | 'sorting'
  | 'cart_transfer'
  | 'loading'
  | 'loaded'
  | 'unloading'
  | 'carousel'
  | 'collected';

export interface BaggageBatch {
  id: string;
  flightId: string;
  flightNumber: string;
  direction: 'departing' | 'arriving';
  units: number;
  stage: BaggageBatchStage;
  progress: number; // 0..1
  carouselId: string | null;
  verified: boolean;
  createdAtSim: number;
}

export type PanelTab = 'flights' | 'operations' | 'build' | 'empire' | 'economy' | 'missions' | 'account' | 'settings' | null;

export type AvatarKey = 'pilot' | 'captain' | 'tower' | 'gold' | 'cyan' | 'orange';

export type SaveSyncStatus = 'idle' | 'saving' | 'saved' | 'local_only' | 'offline' | 'error';

export type CloudTxKind = 'flight_income' | 'upgrade' | 'land_purchase' | 'mission_reward' | 'service_cost';

export interface CloudProfilePatch {
  username?: string;
  avatarKey?: AvatarKey;
  airportName: string;
  airportLevel: number;
  airportValue: number;
  credits: number;
  totalPassengers: number;
  totalFlights: number;
  achievements: string[];
  developmentProgress: number;
}

export interface PlayerProfile {
  uid: string;
  username: string;
  displayName?: string;
  avatarKey: AvatarKey;
  airportName: string;
  airportLevel: number;
  airportValue: number;
  credits: number;
  totalPassengers: number;
  totalFlights: number;
  achievements: string[];
  developmentProgress: number;
  lastCloudSaveAtMs: number | null;
  lastLocalSaveAtMs?: number | null;
  createdAtMs: number;
  updatedAtMs: number;
  passwordChangedAtMs?: number | null;
  recoveryCodeUpdatedAtMs?: number | null;
  accountOrigin?: 'local_auto' | 'cloud_migrated';
  cloudRegistered?: boolean;
  email?: string;
  emailVerified?: boolean;
  provider?: 'local_auto' | 'password' | 'google';
}

export interface LandExpansionDef {
  id:
    | 'land_west'
    | 'land_east'
    | 'land_south'
    | 'land_north'
    | 'land_far_west'
    | 'land_far_east'
    | 'land_south_hub'
    | 'land_north_hub';
  nameFa: string;
  descFa: string;
  effectFa: string;
  cost: number;
  levelRequired: number;
  bonusAirportValue: number;
  bonusXp: number;
  districtKind?: 'maintenance' | 'terminal' | 'runway' | 'cargo' | 'hospitality';
}

export interface AchievementDef {
  id: string;
  titleFa: string;
  descFa: string;
  metric:
    | 'departures'
    | 'passengers'
    | 'upgrades'
    | 'land_unlocked'
    | 'level'
    | 'credits_earned'
    | 'ontime'
    | 'cargo';
  target: number;
}

export interface Vec2 {
  x: number;
  y: number;
}

export interface AirlineLivery {
  id: string;
  nameFa: string;
  code: string;
  fuselage: string;
  tail: string;
  stripe: string;
  accent: string;
  engine: string;
}

export interface AirlineContractDef {
  id: string;
  liveryId: string;
  nameFa: string;
  code: string;
  taglineFa: string;
  levelRequired: number;
  signFee: number;
  bonusPerFlight: number;
  accent: string;
  primaryCategory: AircraftCategory;
}

export interface AirlineContractState {
  id: string;
  signed: boolean;
  reputation: number; // 0..100
  flightsCompleted: number;
}

export type LiveEventKind = 'emergency_landing' | 'vip_charter' | 'rush_surge' | 'safety_audit';

export interface LiveEvent {
  id: string;
  kind: LiveEventKind;
  titleFa: string;
  descFa: string;
  acceptLabelFa: string;
  declineLabelFa: string;
  rewardTextFa: string;
  cost: number;
  expiresAtSim: number;
}

export type AirportCrisisKind =
  | 'fod_birdstrike'
  | 'crosswind'
  | 'fog_storm'
  | 'staff_shortage'
  | 'fuel_disruption'
  | 'peak_wave';

export interface AirportCrisis {
  id: string;
  kind: AirportCrisisKind;
  titleFa: string;
  descFa: string;
  effectFa: string;
  resolveLabelFa: string;
  resolveCost: number;
  remainingSec: number;
  totalSec: number;
  closesRunway: boolean;
}

export interface AircraftSpec {
  category: AircraftCategory;
  nameFa: string;
  model: string;
  capacity: number;
  baggageUnits: number;
  cargoTons: number;
  fuelLiters: number;
  baseTicketPrice: number;
  landingFee: number;
  serviceCost: number;
  lengthScale: number;
  wingSpanScale: number;
  engineType: 'prop' | 'jet_twin' | 'jet_wide';
  speedTaxi: number;
  speedRunway: number;
  unlockUpgradeId?: string;
}

export interface ServiceProgress {
  passengers_out: number; // 0..1
  baggage: number;        // 0..1
  refuel: number;         // 0..1
  cabin: number;          // 0..1
  passengers_in: number;  // 0..1
}

export interface ScheduledFlight {
  id: string;
  flightNumber: string;
  liveryId: string;
  liveryNameFa: string;
  category: AircraftCategory;
  originFa: string;
  destinationFa: string;
  capacity: number;
  passengers: number;
  cargoTons: number;
  scheduledArrivalSim: number;
  scheduledDepartureSim: number;
  status: ScheduleStatus;
  assignedRunwayId: string | null;
  assignedGateId: string | null;
  priority: boolean;
  delayed: boolean;
  aircraftId: string | null;
  isCargo?: boolean;
  isCustomAirline?: boolean;
}

export interface Aircraft {
  id: string;
  flightNumber: string;
  scheduleId?: string;
  category: AircraftCategory;
  livery: AirlineLivery;
  originFa: string;
  destinationFa: string;
  passengers: number;
  baggageCount: number;
  cargoTons: number;
  etaSeconds: number;
  state: AircraftState;
  position: Vec2;
  altitude: number; // 0 on ground, >0 in air
  heading: number;  // radians in world space
  pitch: number;    // visual tilt for landing flare / takeoff lift
  speed: number;
  assignedRunwayId: string | null;
  assignedGateId: string | null;
  departureRunwayId: string | null;
  routePreference: RoutePreference;
  path: Vec2[];
  pathNodeIds: string[];
  currentEdgeIndex: number;
  waitingForClearance: boolean;
  blockedReasonFa: string | null;
  reservedEdgeKeys: string[];
  targetGateNodeId: string | null;
  services: ServiceProgress;
  baggageStage: BaggageStage;
  fuelLevel: number;            // 0..100
  maintenanceCondition: number; // 0..100
  maintenanceInProgress: boolean;
  maintenanceProgress: number;  // 0..1
  priority: boolean;
  satisfaction: number;         // 0..100
  waitingSeconds: number;
  dockProgress: number;         // 0..1 jetbridge extension
  turnaroundBoost: boolean;
  dispatchedVehicles: VehicleKind[];
  arrivalSimTime: number;
  scheduledDepartureSim: number;
  delaySeconds: number;
  rewardSettled: boolean;
  engineHeat: number;
  beaconPhase: number;
  specialTag?: 'emergency' | 'vip' | null;
  // Phase 8 Realistic Simulation & Clearance Control fields
  clearanceStatus?: ClearanceStatus;
  isHeld?: boolean;
  runwayAccessApproved?: boolean;
  departureApproved?: boolean;
  remoteStandBusRequired?: boolean;
  arrivingPaxDisembarked?: number;
  departingPaxBoarded?: number;
  baggageUnloadedUnits?: number;
  // Phase 9 Deep Airport Empire fields
  isCargo?: boolean;
  isCustomAirline?: boolean;
  deiceRequired?: boolean;
  deiceInProgress?: boolean;
  deiceProgress?: number; // 0..1
  baggageLoadedUnits?: number;
  serviceBlockedReasonFa?: string | null;
}

export interface Gate {
  id: string;
  label: string;
  position: Vec2;       // where nose stops
  standCenter: Vec2;    // apron painted center
  taxiNodeId: string;
  entryNodeId: string;
  terminalAnchor: Vec2; // where jetbridge attaches to terminal
  allowedCategories: AircraftCategory[];
  unlocked: boolean;
  unlockUpgradeId?: string;
  occupiedBy: string | null; // aircraft id
  reservedBy: string | null; // aircraft id
  jetbridgeExtension: number; // 0..1
}

export type RunwayCategory = 'regional' | 'commercial' | 'international' | 'heavy';
export type RunwayOrientation = 'EW' | 'NS';
export type RunwaySurface = 'asphalt' | 'concrete';
export type RunwayAssignmentMode = 'both' | 'landing' | 'takeoff';

export interface Runway {
  id: string;
  label: string;
  y: number;
  xStart: number;
  xEnd: number;
  unlocked: boolean;
  unlockUpgradeId?: string;
  occupiedBy: string | null;
  operation: 'landing' | 'takeoff' | null;
  entryNodeWest: string;
  exitNodeMid: string;
  exitNodeEast: string;
  // Phase 7 Massive World & Construction fields (optional for backward compatibility)
  category?: RunwayCategory;
  orientation?: RunwayOrientation;
  /** For NS runways, fixed world X coordinate; yStart/yEnd define span */
  xCenter?: number;
  yStart?: number;
  yEnd?: number;
  surface?: RunwaySurface;
  lightingLevel?: number; // 1..3
  assignmentMode?: RunwayAssignmentMode;
  closedForMaintenance?: boolean;
  customBuilt?: boolean;
  designatorA?: string;
  designatorB?: string;
}

export interface RunwayCategoryDef {
  category: RunwayCategory;
  nameFa: string;
  descFa: string;
  minLen: number;
  maxLen: number;
  defaultLen: number;
  baseCost: number;
  costPerTile: number;
  levelRequired: number;
  allowedCategories: AircraftCategory[];
  upkeepPerCycle: number;
}

export interface CustomTaxiwaySegment {
  id: string;
  from: Vec2;
  to: Vec2;
  fromNodeId: string;
  toNodeId: string;
  kind: 'straight' | 'high_speed' | 'hold' | 'apron_link';
}

export interface RunwayOverrideState {
  id: string;
  xStart?: number;
  xEnd?: number;
  yStart?: number;
  yEnd?: number;
  surface?: RunwaySurface;
  lightingLevel?: number;
  assignmentMode?: RunwayAssignmentMode;
  closedForMaintenance?: boolean;
}

export type ConstructionTool =
  | { mode: 'none' }
  | {
      mode: 'place_runway';
      category: RunwayCategory;
      orientation: RunwayOrientation;
      lengthTiles: number;
      surface: RunwaySurface;
      hoverWorld: Vec2 | null;
      valid: boolean;
      reasonFa: string | null;
      cost: number;
    }
  | {
      mode: 'place_taxiway';
      kind: CustomTaxiwaySegment['kind'];
      anchorWorld: Vec2 | null;
      hoverWorld: Vec2 | null;
      cost: number;
    }
  | {
      mode: 'place_building';
      kind: PlacedBuildingKind;
      rotation: 0 | 1;
      hoverWorld: Vec2 | null;
      valid: boolean;
      reasonFa: string | null;
      cost: number;
      fuelCost: number;
      moveId?: string;
    };

export interface ServiceVehicle {
  id: string;
  kind: VehicleKind;
  homePos: Vec2;
  position: Vec2;
  heading: number;
  targetPos: Vec2 | null;
  waypoints: Vec2[];
  assignedAircraftId: string | null;
  assignedTask: ServiceTaskKey | 'pushback' | 'escort' | 'maintenance' | 'cargo' | 'deice' | null;
  state: 'idle' | 'to_pickup' | 'to_gate' | 'working' | 'returning';
  workTimer: number;
  beaconPhase: number;
  completedTasks?: number;
  availability?: 'available' | 'busy' | 'returning';
  operationalStatusFa?: string;
}

export interface TerminalQueues {
  checkIn: number;
  security: number;
  lounge: number;
  baggageClaim: number;
  capacity: number;
  avgWaitSeconds: number;
  throughputPerMin: number;
}

export interface PassengerFigure {
  id: string;
  position: Vec2;
  target: Vec2;
  speed: number;
  shirtColor: string;
  state: 'walking_in' | 'waiting' | 'boarding' | 'claim';
  gateId: string;
  bobPhase: number;
}

export interface FloatingText {
  id: string;
  position: Vec2;
  z: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface SmokeParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  radius: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface EconomyTransaction {
  id: string;
  flightNumber: string;
  category: AircraftCategory;
  destinationFa: string;
  passengers: number;
  cargoTons: number;
  satisfaction: number;
  delayed: boolean;
  ticketRevenue: number;
  passengerServiceRevenue: number;
  cargoRevenue: number;
  landingFee: number;
  bonusRevenue: number;
  fuelCost: number;
  serviceCost: number;
  maintenanceCost: number;
  upkeepCost: number;
  delayPenalty?: number;
  safetyFine?: number;
  netProfit: number;
  timestamp: number; // simTime
  day: number;
}

export interface DailyFinance {
  day: number;
  revenue: number;
  expenses: number;
  profit: number;
  flightsCompleted: number;
  onTimeFlights: number;
}

export interface AirportRating {
  overall: number;       // 0..100
  stars: number;         // 1.0..5.0
  onTimeScore: number;   // 0..100
  passengerScore: number;// 0..100
  serviceScore: number;  // 0..100
  maintenanceScore: number;
  efficiencyScore: number;
  summaryFa: string;
}

export interface UpgradeDef {
  id: string;
  nameFa: string;
  shortDescFa: string;
  cost: number;
  levelRequired: number;
  maxLevel: number;
  kind: 'facility' | 'service' | 'fleet' | 'expansion';
  effectFa: string;
}

export interface MissionDef {
  id: string;
  titleFa: string;
  descFa: string;
  rewardCredits: number;
  rewardXp: number;
  target: number;
  metric:
    | 'arrivals_received'
    | 'gates_assigned'
    | 'passengers_handled'
    | 'aircraft_refueled'
    | 'departures_completed'
    | 'credits_earned'
    | 'upgrades_purchased'
    | 'ontime_flights'
    | 'maintenance_completed'
    | 'cargo_tons'
    | 'daily_profit';
}

export interface GameAlert {
  id: string;
  textFa: string;
  severity: 'info' | 'warning' | 'success';
  createdAt: number;
  aircraftId?: string;
}

export interface GameSettings {
  sfxEnabled: boolean;
  musicEnabled: boolean;
  sfxVolume: number;
  musicVolume: number;
  quality: GraphicsQuality;
  autoAssign: boolean;
  ambientEnabled?: boolean;
  flightControlMode?: FlightControlMode;
  manualClearancePrefs?: ManualClearancePrefs;
}

export interface GameStats {
  arrivalsReceived: number;
  gatesAssigned: number;
  passengersHandled: number;
  aircraftRefueled: number;
  departuresCompleted: number;
  onTimeFlights: number;
  delayedFlights: number;
  maintenanceCompleted: number;
  cargoTonsHandled: number;
  creditsEarned: number;
  creditsSpent: number;
  upgradesPurchased: number;
  bestDailyProfit: number;
  onTimeStreak?: number;
  bestOnTimeStreak?: number;
  eventsResolved?: number;
}

export interface BuildJob {
  id: string;
  buildingId: string;
  targetLevel: number;
  startedAtMs: number;
  durationSec: number;
  totalSec: number;
}

export interface ObstacleItem {
  id: string;
  kind: 'crate' | 'rock' | 'shrub';
  x: number;
  y: number;
  clearCost: number;
  gemReward: number;
  cleared: boolean;
}

export interface CollectorState {
  buildingId: string;
  stored: number;
  lastUpdatedAtMs: number;
}

export interface ClashBuildingDef {
  id: string;
  nameFa: string;
  shortDescFa: string;
  maxLevel: number;
  baseCostCredits: number;
  baseCostFuel: number;
  baseBuildSec: number;
  costScale: number;
  timeScale: number;
  hqGateInterval: number; // e.g. 1 => can match HQ level; 0 => HQ itself
  collectorKind?: 'credits' | 'fuel';
  baseProdPerMin?: number;
  baseCap?: number;
  pos: { x: number; y: number; w: number; h: number };
  accent: string;
}

export interface SaveData {
  version: number;
  saveRevision?: number;
  airportName: string;
  mode: GameMode;
  credits: number;
  xp: number;
  level: number;
  simTime: number; // seconds since 06:00 day 1
  upgrades: Record<string, number>;
  unlockedLand?: string[];
  claimedMissions: string[];
  achievements?: string[];
  processedTxIds?: string[];
  stats: GameStats;
  ledger: EconomyTransaction[];
  dailyFinance?: DailyFinance;
  schedule?: ScheduledFlight[];
  activeAircraft?: Aircraft[];
  terminalQueues?: TerminalQueues;
  weather?: WeatherKind;
  tutorialCompleted?: boolean;
  contracts?: AirlineContractState[];
  rushSurgeUntilSim?: number;
  // Clash-style endless progression fields (all optional for full save compatibility)
  fuelReserves?: number;
  gems?: number;
  buildersMax?: number;
  buildingLevels?: Record<string, number>;
  activeJobs?: BuildJob[];
  collectors?: CollectorState[];
  obstacles?: ObstacleItem[];
  // Phase 7 Massive World & Construction persistence
  customRunways?: Runway[];
  customTaxiways?: CustomTaxiwaySegment[];
  runwayOverrides?: RunwayOverrideState[];
  // Phase 8 Realistic Sim & Clearance persistence
  flightControlMode?: FlightControlMode;
  manualClearancePrefs?: ManualClearancePrefs;
  pendingClearances?: ClearanceRequest[];
  clearanceHistory?: ClearanceRequest[];
  passengerGroups?: PassengerGroup[];
  baggageBatches?: BaggageBatch[];
  terminalFacilities?: TerminalFacility[];
  vehicleStates?: ServiceVehicle[];
  // Phase 9 Airport Empire Expansion fields
  staff?: Record<StaffDeptId, StaffDepartmentState>;
  transitLevels?: TransitLevels;
  customization?: AirportCustomizationState;
  customAirline?: CustomAirlineState;
  placedBuildings?: PlacedBuilding[];
  activeSeasonal?: ActiveSeasonalState | null;
  trophies?: string[];
  settings: GameSettings;
  savedAt: number;
  pendingSync?: boolean;
}

export type StaffDeptId = 'atc' | 'ground' | 'security' | 'maintenance';
export type StaffShiftMode = 'balanced' | 'peak' | 'economy';

export interface StaffDepartmentState {
  id: StaffDeptId;
  level: number;
  shiftMode: StaffShiftMode;
}

export interface StaffDeptDef {
  id: StaffDeptId;
  nameFa: string;
  effectFa: string;
  baseCost: number;
  basePayroll: number;
  maxLevel: number;
}

export type TerminalThemeId = 'navy_gold' | 'emerald_sky' | 'sunset_coral' | 'arctic_white';

export interface TerminalThemeDef {
  id: TerminalThemeId;
  nameFa: string;
  podiumTop: string;
  podiumLeft: string;
  podiumRight: string;
  trim: string;
  trimDark: string;
  roofA: string;
  roofB: string;
  glassTint: string;
  unlockCost: number;
}

export interface WorldRouteDef {
  id: string;
  cityFa: string;
  countryFa: string;
  distanceKm: number;
  requiredCategory: AircraftCategory;
  openCost: number;
  bonusPerFlight: number;
}

export interface CustomAirlineState {
  name: string;
  code: string;
  primaryColor: string;
  tailColor: string;
  fleet: Record<AircraftCategory, number>;
  unlockedRoutes: string[];
}

export interface AirportCustomizationState {
  terminalTheme: TerminalThemeId;
  unlockedThemes: TerminalThemeId[];
  terminalName: string;
  runwayNames: Record<string, string>;
}

export interface TransitLevels {
  taxi: number;
  bus: number;
  metro: number;
}

export interface TransitDef {
  id: keyof TransitLevels;
  nameFa: string;
  descFa: string;
  baseCost: number;
  maxLevel: number;
  paxFlowBonusPct: number;
  revenuePerPax: number;
}

export interface SeasonalEventDef {
  id: string;
  titleFa: string;
  descFa: string;
  trophyNameFa: string;
  demandMult: number; // < 1 spawns faster
  bonusPct: number;
  targetFlights: number;
  rewardCredits: number;
  rewardGems: number;
  accent: string;
}

export interface ActiveSeasonalState {
  id: string;
  progress: number;
  completed: boolean;
  remainingSec: number;
}

export const BRAND_COLORS = {
  navy: '#0B1437',
  deepNavy: '#0F1B4C',
  royalBlue: '#223B9E',
  brightRoyal: '#2E52CC',
  gold: '#F7B928',
  goldLight: '#FFD866',
  goldDark: '#C97A0C',
  orange: '#F57B20',
  orangeDeep: '#D95314',
  cyan: '#20D4E6',
  cyanDark: '#0FA0B8',
  white: '#F4F7FC',
};

export const AIRLINE_LIVERIES: AirlineLivery[] = [
  {
    id: 'simorgh',
    nameFa: 'سیمرغ ایر',
    code: 'SM',
    fuselage: '#F4F7FC',
    tail: '#19C8DC',
    stripe: '#1A3494',
    accent: '#F7B928',
    engine: '#142663',
  },
  {
    id: 'khorshid',
    nameFa: 'خورشید آسمان',
    code: 'KA',
    fuselage: '#F8F9FC',
    tail: '#F57B20',
    stripe: '#F7B928',
    accent: '#182A6E',
    engine: '#E05A14',
  },
  {
    id: 'atlas',
    nameFa: 'اطلس پارس',
    code: 'AP',
    fuselage: '#EEF3FA',
    tail: '#1B348E',
    stripe: '#20D4E6',
    accent: '#F57B20',
    engine: '#2544AD',
  },
  {
    id: 'zarin',
    nameFa: 'زرین بال',
    code: 'ZB',
    fuselage: '#F9F8F4',
    tail: '#E5A216',
    stripe: '#0F1B4C',
    accent: '#20D4E6',
    engine: '#C7820A',
  },
  {
    id: 'caspian',
    nameFa: 'کاسپین کارگو',
    code: 'CC',
    fuselage: '#E8EEF5',
    tail: '#0FA0B8',
    stripe: '#0B1437',
    accent: '#F57B20',
    engine: '#0E7490',
  },
  {
    id: 'sahab',
    nameFa: 'سحاب وی‌آی‌پی',
    code: 'SV',
    fuselage: '#162452',
    tail: '#F7B928',
    stripe: '#20D4E6',
    accent: '#FFD866',
    engine: '#0B1437',
  },
];

export const AIRLINE_CONTRACT_DEFS: AirlineContractDef[] = [
  {
    id: 'ctr_simorgh',
    liveryId: 'simorgh',
    nameFa: 'سیمرغ ایر',
    code: 'SM',
    taglineFa: 'پروازهای داخلی پرتردد و قابل اعتماد',
    levelRequired: 1,
    signFee: 0,
    bonusPerFlight: 75,
    accent: '#20D4E6',
    primaryCategory: 'regional',
  },
  {
    id: 'ctr_khorshid',
    liveryId: 'khorshid',
    nameFa: 'خورشید آسمان',
    code: 'KA',
    taglineFa: 'خطوط پرطرفدار کیش، شیراز و مشهد',
    levelRequired: 1,
    signFee: 3200,
    bonusPerFlight: 145,
    accent: '#F57B20',
    primaryCategory: 'narrow',
  },
  {
    id: 'ctr_atlas',
    liveryId: 'atlas',
    nameFa: 'اطلس پارس',
    code: 'AP',
    taglineFa: 'مسیرهای منطقه‌ای دبی، دوحه و استانبول',
    levelRequired: 2,
    signFee: 5800,
    bonusPerFlight: 220,
    accent: '#60A5FA',
    primaryCategory: 'narrow',
  },
  {
    id: 'ctr_zarin',
    liveryId: 'zarin',
    nameFa: 'زرین بال',
    code: 'ZB',
    taglineFa: 'جت‌های پرتقاضای توریستی و تجاری',
    levelRequired: 2,
    signFee: 7800,
    bonusPerFlight: 290,
    accent: '#F7B928',
    primaryCategory: 'medium',
  },
  {
    id: 'ctr_caspian',
    liveryId: 'caspian',
    nameFa: 'کاسپین کارگو',
    code: 'CC',
    taglineFa: 'پاداش ویژه برای پروازهای باری و سنگین',
    levelRequired: 3,
    signFee: 10500,
    bonusPerFlight: 390,
    accent: '#20D4E6',
    primaryCategory: 'medium',
  },
  {
    id: 'ctr_sahab',
    liveryId: 'sahab',
    nameFa: 'سحاب وی‌آی‌پی',
    code: 'SV',
    taglineFa: 'خطوط لوکس تشریفاتی با حاشیه سود عالی',
    levelRequired: 4,
    signFee: 15500,
    bonusPerFlight: 560,
    accent: '#FFD866',
    primaryCategory: 'medium',
  },
];

export const CITIES_FA = [
  'مشهد',
  'اصفهان',
  'شیراز',
  'تبریز',
  'کیش',
  'دبی',
  'استانبول',
  'دوحه',
  'مسقط',
  'باکو',
  'تهران',
  'اهواز',
  'بندرعباس',
  'ایروان',
  'کویت',
];

export const AIRCRAFT_SPECS: Record<AircraftCategory, AircraftSpec> = {
  regional: {
    category: 'regional',
    nameFa: 'منطقه‌ای کوچک',
    model: 'AE-120',
    capacity: 60,
    baggageUnits: 45,
    cargoTons: 1.5,
    fuelLiters: 1800,
    baseTicketPrice: 24,
    landingFee: 210,
    serviceCost: 490,
    lengthScale: 0.8,
    wingSpanScale: 0.82,
    engineType: 'prop',
    speedTaxi: 1.55,
    speedRunway: 6.4,
  },
  narrow: {
    category: 'narrow',
    nameFa: 'باریک‌پیکر استاندارد',
    model: 'AE-320',
    capacity: 150,
    baggageUnits: 120,
    cargoTons: 4.0,
    fuelLiters: 4200,
    baseTicketPrice: 26,
    landingFee: 360,
    serviceCost: 1190,
    lengthScale: 1.0,
    wingSpanScale: 1.02,
    engineType: 'jet_twin',
    speedTaxi: 1.38,
    speedRunway: 7.0,
  },
  medium: {
    category: 'medium',
    nameFa: 'متوسط پهن‌پیکر',
    model: 'AE-760',
    capacity: 240,
    baggageUnits: 210,
    cargoTons: 8.5,
    fuelLiters: 7600,
    baseTicketPrice: 29,
    landingFee: 560,
    serviceCost: 1980,
    lengthScale: 1.24,
    wingSpanScale: 1.22,
    engineType: 'jet_wide',
    speedTaxi: 1.24,
    speedRunway: 7.6,
    unlockUpgradeId: 'fleet_medium',
  },
  widebody: {
    category: 'widebody',
    nameFa: 'پهن‌پیکر فرامنطقه‌ای',
    model: 'AE-380',
    capacity: 310,
    baggageUnits: 290,
    cargoTons: 28.0,
    fuelLiters: 11800,
    baseTicketPrice: 34,
    landingFee: 920,
    serviceCost: 2950,
    lengthScale: 1.42,
    wingSpanScale: 1.38,
    engineType: 'jet_wide',
    speedTaxi: 1.1,
    speedRunway: 8.1,
    unlockUpgradeId: 'fleet_medium',
  },
};

export const UPGRADE_DEFS: UpgradeDef[] = [
  {
    id: 'gate_4',
    nameFa: 'گیت پارکینگ ۴',
    shortDescFa: 'ساخت گیت چهارم با پل سوار شدن شیشه‌ای در بخش شرقی ترمینال.',
    cost: 6500,
    levelRequired: 1,
    maxLevel: 1,
    kind: 'expansion',
    effectFa: '+۱ گیت فعال',
  },
  {
    id: 'baggage_pro',
    nameFa: 'تجهیزات مدرن بار',
    shortDescFa: 'نوار نقاله خودکار و تراکتور بار اضافی برای تخلیه و تفکیک سریع‌تر.',
    cost: 4200,
    levelRequired: 1,
    maxLevel: 3,
    kind: 'service',
    effectFa: '+۳۵٪ سرعت باربری هر سطح',
  },
  {
    id: 'fuel_farm',
    nameFa: 'توسعه جایگاه سوخت',
    shortDescFa: 'مخازن پرفشار جدید برای کاهش زمان سوخت‌رسانی و هزینه سوخت.',
    cost: 4800,
    levelRequired: 1,
    maxLevel: 3,
    kind: 'service',
    effectFa: '+۳۵٪ سرعت و -۱۲٪ هزینه سوخت',
  },
  {
    id: 'terminal_wing',
    nameFa: 'توسعه سالن ترمینال',
    shortDescFa: 'افزایش ظرفیت پذیرش، گیت‌های بازرسی و سرعت عبور مسافران.',
    cost: 8500,
    levelRequired: 2,
    maxLevel: 2,
    kind: 'expansion',
    effectFa: '+۱۲۰ ظرفیت ترمینال و +۲۵٪ سرعت',
  },
  {
    id: 'fleet_medium',
    nameFa: 'مجوز هواپیمای متوسط',
    shortDescFa: 'پذیرش جت‌های پهن‌پیکر AE-760 با ظرفیت ۲۴۰ مسافر و درآمد بالا.',
    cost: 9500,
    levelRequired: 2,
    maxLevel: 1,
    kind: 'fleet',
    effectFa: 'باز شدن AE-760',
  },
  {
    id: 'hangar',
    nameFa: 'آشیانه تعمیرات',
    shortDescFa: 'کاهش هزینه نگهداری و افزایش سرعت تعمیر و بازرسی هواپیماها.',
    cost: 11000,
    levelRequired: 2,
    maxLevel: 1,
    kind: 'facility',
    effectFa: '-۲۰٪ نگهداری و +۴۰٪ سرعت تعمیر',
  },
  {
    id: 'parking_garage',
    nameFa: 'پارکینگ طبقاتی',
    shortDescFa: 'درآمد جانبی ثابت از مسافران هر پرواز خروجی.',
    cost: 7800,
    levelRequired: 1,
    maxLevel: 1,
    kind: 'facility',
    effectFa: '+۲۵۰ اعتبار در هر پرواز',
  },
  {
    id: 'cargo_terminal',
    nameFa: 'ترمینال بار هوایی',
    shortDescFa: 'انبار و تجهیزات حمل بار هوایی با درآمد مستقیم از هر تن بار.',
    cost: 13500,
    levelRequired: 3,
    maxLevel: 1,
    kind: 'expansion',
    effectFa: '+۹۰ اعتبار به ازای هر تن بار',
  },
  {
    id: 'gate_5',
    nameFa: 'گیت پارکینگ ۵',
    shortDescFa: 'گیت پنجم در منتهی‌الیه شرقی رمپ برای ترافیک ساعت اوج.',
    cost: 12000,
    levelRequired: 3,
    maxLevel: 1,
    kind: 'expansion',
    effectFa: '+۱ گیت فعال',
  },
  {
    id: 'runway_2',
    nameFa: 'باند پرواز دوم',
    shortDescFa: 'باند موازی شمالی برای فرود و برخاست هم‌زمان هواپیماها.',
    cost: 22000,
    levelRequired: 4,
    maxLevel: 1,
    kind: 'expansion',
    effectFa: '۲ باند فعال هم‌زمان',
  },
  {
    id: 'duty_free',
    nameFa: 'فروشگاه دیوتی-فری',
    shortDescFa: 'فروشگاه‌های معاف از مالیات در سالن خروجی برای درآمد مستمر از مسافران.',
    cost: 6200,
    levelRequired: 1,
    maxLevel: 3,
    kind: 'facility',
    effectFa: '+۸ اعتبار به ازای هر مسافر',
  },
  {
    id: 'cafe_lounge',
    nameFa: 'کافه و رستوران ترمینال',
    shortDescFa: 'افزایش رفاه، رضایت مسافران در صف انتظار و درآمد جانبی پروازها.',
    cost: 5400,
    levelRequired: 1,
    maxLevel: 2,
    kind: 'facility',
    effectFa: '+۱۰٪ رضایت و +۵ اعتبار هر مسافر',
  },
  {
    id: 'vip_lounge',
    nameFa: 'لانژ VIP و تجاری',
    shortDescFa: 'پذیرایی ویژه از مسافران بیزینس و پروازهای متوسط و پهن‌پیکر.',
    cost: 10500,
    levelRequired: 2,
    maxLevel: 2,
    kind: 'facility',
    effectFa: '+۳۸۰ اعتبار در پروازهای بزرگ',
  },
  {
    id: 'radar_array',
    nameFa: 'رادار پیشرفته تقرب',
    shortDescFa: 'گنبد راداری مدرن برای هدایت سریع‌تر پروازها و کاهش اثر باران.',
    cost: 8800,
    levelRequired: 2,
    maxLevel: 1,
    kind: 'service',
    effectFa: '+۱۸٪ سرعت عملیات در هر هوا',
  },
];

export const MISSION_DEFS: MissionDef[] = [
  {
    id: 'm1_first_arrival',
    titleFa: 'دریافت اولین پرواز ورودی',
    descFa: 'اولین هواپیمای ورودی را در فرودگاه بپذیرید.',
    rewardCredits: 450,
    rewardXp: 80,
    target: 1,
    metric: 'arrivals_received',
  },
  {
    id: 'm2_assign_gate',
    titleFa: 'تخصیص گیت پارکینگ',
    descFa: 'برای یک هواپیما باند و گیت پارکینگ مشخص کنید.',
    rewardCredits: 550,
    rewardXp: 100,
    target: 1,
    metric: 'gates_assigned',
  },
  {
    id: 'm3_passengers',
    titleFa: 'تکمیل جابه‌جایی مسافران',
    descFa: 'حداقل ۶۰ مسافر را تخلیه و سوار کنید.',
    rewardCredits: 700,
    rewardXp: 120,
    target: 60,
    metric: 'passengers_handled',
  },
  {
    id: 'm4_refuel',
    titleFa: 'سوخت‌رسانی به هواپیما',
    descFa: 'عملیات سوخت‌رسانی یک پرواز را کامل کنید.',
    rewardCredits: 650,
    rewardXp: 110,
    target: 1,
    metric: 'aircraft_refueled',
  },
  {
    id: 'm5_first_departure',
    titleFa: 'اولین برخاست موفق',
    descFa: 'یک هواپیما را تا تکمیل پرواز خروجی هدایت کنید.',
    rewardCredits: 950,
    rewardXp: 180,
    target: 1,
    metric: 'departures_completed',
  },
  {
    id: 'm6_earn_5k',
    titleFa: 'کسب ۵٬۰۰۰ اعتبار',
    descFa: 'مجموع درآمد پروازها را به ۵٬۰۰۰ اعتبار برسانید.',
    rewardCredits: 1300,
    rewardXp: 240,
    target: 5000,
    metric: 'credits_earned',
  },
  {
    id: 'm7_first_upgrade',
    titleFa: 'ارتقای اولین تأسیسات',
    descFa: 'یکی از ارتقاها یا توسعه‌های فرودگاه را خریداری کنید.',
    rewardCredits: 1400,
    rewardXp: 260,
    target: 1,
    metric: 'upgrades_purchased',
  },
  {
    id: 'm8_ontime_5',
    titleFa: '۵ پرواز بدون تأخیر',
    descFa: 'پنج پرواز را به‌موقع و بدون تأخیر به مقصد اعزام کنید.',
    rewardCredits: 1750,
    rewardXp: 300,
    target: 5,
    metric: 'ontime_flights',
  },
  {
    id: 'm9_pax_500',
    titleFa: 'جابه‌جایی ۵۰۰ مسافر',
    descFa: 'در مجموع ۵۰۰ مسافر را در ترمینال پذیرش و اعزام کنید.',
    rewardCredits: 1900,
    rewardXp: 320,
    target: 500,
    metric: 'passengers_handled',
  },
  {
    id: 'm10_maintenance',
    titleFa: 'بازرسی و تعمیر فنی',
    descFa: 'برای ۲ هواپیما خودروی تعمیرات اعزام و عملیات را کامل کنید.',
    rewardCredits: 1350,
    rewardXp: 220,
    target: 2,
    metric: 'maintenance_completed',
  },
  {
    id: 'm11_cargo',
    titleFa: 'حمل ۲۰ تن بار هوایی',
    descFa: 'حداقل ۲۰ تن بار همراه پروازها را مدیریت و ارسال کنید.',
    rewardCredits: 2100,
    rewardXp: 340,
    target: 20,
    metric: 'cargo_tons',
  },
  {
    id: 'm12_daily_profit',
    titleFa: 'سود روزانه ۱۰٬۰۰۰ اعتبار',
    descFa: 'سود خالص یک روز عملیاتی را به ۱۰٬۰۰۰ اعتبار برسانید.',
    rewardCredits: 2800,
    rewardXp: 420,
    target: 10000,
    metric: 'daily_profit',
  },
];

export const AVATAR_OPTIONS: { key: AvatarKey; labelFa: string; bg: string; accent: string }[] = [
  { key: 'pilot', labelFa: 'خلبان ارشد', bg: 'from-[#1B348E] to-[#20D4E6]', accent: '#20D4E6' },
  { key: 'captain', labelFa: 'کاپیتان طلایی', bg: 'from-[#C97A0C] to-[#F7B928]', accent: '#FFD866' },
  { key: 'tower', labelFa: 'مدیر برج', bg: 'from-[#15286B] to-[#2E52CC]', accent: '#60A5FA' },
  { key: 'gold', labelFa: 'تاجر آسمان', bg: 'from-[#B86E08] to-[#FFD866]', accent: '#F7B928' },
  { key: 'cyan', labelFa: 'ناوگان مدرن', bg: 'from-[#0B5A6B] to-[#20D4E6]', accent: '#67E8F9' },
  { key: 'orange', labelFa: 'فرمانده عملیات', bg: 'from-[#9A3412] to-[#F57B20]', accent: '#FDBA74' },
];

export const RUNWAY_CATEGORY_DEFS: RunwayCategoryDef[] = [
  {
    category: 'regional',
    nameFa: 'باند منطقه‌ای کوتاه',
    descFa: 'مناسب هواپیماهای سبک منطقه‌ای (AE-120) و پروازهای سریع داخلی.',
    minLen: 12,
    maxLen: 20,
    defaultLen: 14,
    baseCost: 4200,
    costPerTile: 240,
    levelRequired: 1,
    allowedCategories: ['regional'],
    upkeepPerCycle: 65,
  },
  {
    category: 'commercial',
    nameFa: 'باند تجاری متوسط',
    descFa: 'پذیرش هواپیماهای منطقه‌ای و باریک‌پیکر استاندارد (AE-320).',
    minLen: 18,
    maxLen: 28,
    defaultLen: 22,
    baseCost: 7800,
    costPerTile: 320,
    levelRequired: 2,
    allowedCategories: ['regional', 'narrow'],
    upkeepPerCycle: 110,
  },
  {
    category: 'international',
    nameFa: 'باند بین‌المللی بلند',
    descFa: 'مناسب تمام ناوگان تجاری و جت‌های پهن‌پیکر (AE-760) با روشنایی دقیق.',
    minLen: 26,
    maxLen: 38,
    defaultLen: 28,
    baseCost: 13500,
    costPerTile: 410,
    levelRequired: 3,
    allowedCategories: ['regional', 'narrow', 'medium', 'widebody'],
    upkeepPerCycle: 165,
  },
  {
    category: 'heavy',
    nameFa: 'باند سنگین فرامنطقه‌ای',
    descFa: 'پهنای بالا و مقاومت بتنی برای پروازهای سنگین بین‌المللی و کارگو.',
    minLen: 32,
    maxLen: 46,
    defaultLen: 36,
    baseCost: 21000,
    costPerTile: 520,
    levelRequired: 4,
    allowedCategories: ['regional', 'narrow', 'medium', 'widebody'],
    upkeepPerCycle: 230,
  },
];

export const STAFF_DEPT_DEFS: StaffDeptDef[] = [
  { id: 'atc', nameFa: 'اپراتورهای برج مراقبت', effectFa: '+سرعت گردش باند و کاهش جریمه تأخیر', baseCost: 1400, basePayroll: 45, maxLevel: 10 },
  { id: 'ground', nameFa: 'تیم عملیات زمینی', effectFa: '+سرعت سوخت‌رسانی، بارگیری و یخ‌زدایی', baseCost: 1200, basePayroll: 40, maxLevel: 10 },
  { id: 'security', nameFa: 'امنیت و کنترل گذرنامه', effectFa: '+سرعت صف چک‌این و گیت‌های بازرسی', baseCost: 1100, basePayroll: 35, maxLevel: 10 },
  { id: 'maintenance', nameFa: 'مهندسان فنی و تعمیر', effectFa: '+کاهش استهلاک ناوگان و سرعت تعمیرات', baseCost: 1500, basePayroll: 50, maxLevel: 10 },
];

export const TERMINAL_THEMES: TerminalThemeDef[] = [
  {
    id: 'navy_gold',
    nameFa: 'سرمه‌ای و طلایی امپایر',
    podiumTop: '#1D337A',
    podiumLeft: '#13245B',
    podiumRight: '#0D1942',
    trim: '#F7B928',
    trimDark: '#C97A0C',
    roofA: '#F4F7FC',
    roofB: '#DFE7F2',
    glassTint: '#20D4E6',
    unlockCost: 0,
  },
  {
    id: 'emerald_sky',
    nameFa: 'زمردی و فیروزه‌ای',
    podiumTop: '#0D5C54',
    podiumLeft: '#09433D',
    podiumRight: '#062E2A',
    trim: '#34D399',
    trimDark: '#059669',
    roofA: '#ECFDF5',
    roofB: '#D1FAE5',
    glassTint: '#38BDF8',
    unlockCost: 2400,
  },
  {
    id: 'sunset_coral',
    nameFa: 'غروب مرجانی و مس',
    podiumTop: '#7C2D12',
    podiumLeft: '#5A1F0B',
    podiumRight: '#431407',
    trim: '#FB923C',
    trimDark: '#C2410C',
    roofA: '#FFF7ED',
    roofB: '#FED7AA',
    glassTint: '#FBBF24',
    unlockCost: 3200,
  },
  {
    id: 'arctic_white',
    nameFa: 'یخی مدرن شمال',
    podiumTop: '#334155',
    podiumLeft: '#1E293B',
    podiumRight: '#0F172A',
    trim: '#38BDF8',
    trimDark: '#0284C7',
    roofA: '#F8FAFC',
    roofB: '#E2E8F0',
    glassTint: '#67E8F9',
    unlockCost: 4200,
  },
];

export const WORLD_ROUTE_DEFS: WorldRouteDef[] = [
  { id: 'rt_dubai', cityFa: 'دبی', countryFa: 'امارات', distanceKm: 1220, requiredCategory: 'regional', openCost: 0, bonusPerFlight: 280 },
  { id: 'rt_istanbul', cityFa: 'استانبول', countryFa: 'ترکیه', distanceKm: 2040, requiredCategory: 'narrow', openCost: 2600, bonusPerFlight: 480 },
  { id: 'rt_frankfurt', cityFa: 'فرانکفورت', countryFa: 'آلمان', distanceKm: 3520, requiredCategory: 'narrow', openCost: 4800, bonusPerFlight: 720 },
  { id: 'rt_paris', cityFa: 'پاریس', countryFa: 'فرانسه', distanceKm: 4210, requiredCategory: 'medium', openCost: 7200, bonusPerFlight: 980 },
  { id: 'rt_london', cityFa: 'لندن', countryFa: 'بریتانیا', distanceKm: 4410, requiredCategory: 'medium', openCost: 8500, bonusPerFlight: 1150 },
  { id: 'rt_tokyo', cityFa: 'توکیو', countryFa: 'ژاپن', distanceKm: 7680, requiredCategory: 'widebody', openCost: 12500, bonusPerFlight: 1850 },
  { id: 'rt_newyork', cityFa: 'نیویورک', countryFa: 'آمریکا', distanceKm: 9840, requiredCategory: 'widebody', openCost: 16500, bonusPerFlight: 2400 },
];

export const TRANSIT_DEFS: TransitDef[] = [
  { id: 'taxi', nameFa: 'ایستگاه تاکسی هوشمند', descFa: 'جذب سریع مسافران شهری به ورودی ترمینال', baseCost: 1200, maxLevel: 5, paxFlowBonusPct: 10, revenuePerPax: 1.5 },
  { id: 'bus', nameFa: 'اتوبوس تندروی فرودگاه', descFa: 'افزایش چشمگیر حجم مسافر در ساعت‌های اوج', baseCost: 2200, maxLevel: 5, paxFlowBonusPct: 16, revenuePerPax: 2.4 },
  { id: 'metro', nameFa: 'خط متروی سریع‌السیر', descFa: 'ارتباط مستقیم با مرکز شهر و بالاترین درآمد ترانزیت', baseCost: 4800, maxLevel: 5, paxFlowBonusPct: 24, revenuePerPax: 4.0 },
];

export const SEASONAL_EVENT_DEFS: SeasonalEventDef[] = [
  {
    id: 'nowruz_rush',
    titleFa: 'موج سفرهای نوروزی',
    descFa: 'اوج سفرهای خانوادگی داخلی و منطقه‌ای با پاداش ویژه بهار.',
    trophyNameFa: 'جام طلایی نوروز',
    demandMult: 0.78,
    bonusPct: 30,
    targetFlights: 8,
    rewardCredits: 3200,
    rewardGems: 20,
    accent: '#34D399',
  },
  {
    id: 'hajj_season',
    titleFa: 'فصل پروازهای حج و زیارتی',
    descFa: 'افزایش پروازهای پهن‌پیکر و بار مسافران با تمرکز بر سرعت سرویس.',
    trophyNameFa: 'نشان افتخار کاروان آسمان',
    demandMult: 0.72,
    bonusPct: 40,
    targetFlights: 10,
    rewardCredits: 4600,
    rewardGems: 28,
    accent: '#F7B928',
  },
  {
    id: 'world_cup',
    titleFa: 'هفته جام جهانی فوتبال',
    descFa: 'هجوم هواداران و پروازهای چارتری ویژه از سراسر جهان.',
    trophyNameFa: 'کاپ قهرمانی امپایر',
    demandMult: 0.68,
    bonusPct: 50,
    targetFlights: 12,
    rewardCredits: 6500,
    rewardGems: 35,
    accent: '#20D4E6',
  },
  {
    id: 'winter_expo',
    titleFa: 'نمایشگاه هوایی و فصل زمستان',
    descFa: 'نمایش پروازهای کارگو و پهن‌پیکر همراه با چالش برف و یخ‌زدایی.',
    trophyNameFa: 'مدال یخ‌شکن آسمان',
    demandMult: 0.8,
    bonusPct: 38,
    targetFlights: 9,
    rewardCredits: 4800,
    rewardGems: 30,
    accent: '#60A5FA',
  },
];

export const LAND_EXPANSION_DEFS: LandExpansionDef[] = [
  {
    id: 'land_west',
    nameFa: 'تملک زمین توسعه غربی',
    descFa: 'آزادسازی اراضی غربی فرودگاه برای رمپ تعمیراتی و آشیانه جدید.',
    effectFa: '+۸٪ سرعت سرویس زمینی و فضای ساخت باند کوتاه',
    cost: 7500,
    levelRequired: 1,
    bonusAirportValue: 16000,
    bonusXp: 140,
    districtKind: 'maintenance',
  },
  {
    id: 'land_east',
    nameFa: 'تملک زمین توسعه شرقی',
    descFa: 'خرید پلاک شرقی متصل به بزرگراه برای ترمینال بین‌الملل ۲.',
    effectFa: '+۱۰۰ ظرفیت ترمینال و +۱۲۰ اعتبار هر پرواز',
    cost: 12500,
    levelRequired: 2,
    bonusAirportValue: 26000,
    bonusXp: 210,
    districtKind: 'terminal',
  },
  {
    id: 'land_south',
    nameFa: 'تملک اراضی ذخیره جنوب',
    descFa: 'تکمیل مالکیت نوار جنوبی برای پارکینگ هواپیما و باند موازی.',
    effectFa: '+۱۰٪ پاداش پروازها و فضای ساخت باند بلند',
    cost: 18500,
    levelRequired: 2,
    bonusAirportValue: 40000,
    bonusXp: 300,
    districtKind: 'runway',
  },
  {
    id: 'land_north',
    nameFa: 'توسعه شمالی (کارگو و خدمات)',
    descFa: 'منطقه وسیع شمالی پشت بزرگراه برای ترمینال کارگو، سوخت و باند ۲.',
    effectFa: 'فضای بزرگ ساخت‌وساز شمالی و +۱۸۰ اعتبار بار',
    cost: 22000,
    levelRequired: 3,
    bonusAirportValue: 48000,
    bonusXp: 340,
    districtKind: 'cargo',
  },
  {
    id: 'land_far_west',
    nameFa: 'زون غربی باند سنگین',
    descFa: 'زمین فوق‌العاده وسیع در منتهی‌الیه غرب برای آشیانه و باند جدید.',
    effectFa: 'بازگشایی ساخت باند تا طول ۳۸ تایل در غرب',
    cost: 32000,
    levelRequired: 3,
    bonusAirportValue: 68000,
    bonusXp: 420,
    districtKind: 'runway',
  },
  {
    id: 'land_far_east',
    nameFa: 'زون شرقی ترمینال ماهواره‌ای',
    descFa: 'اراضی شرقی برای ترمینال‌های ماهواره‌ای و انبارهای لجستیک.',
    effectFa: '+۱۴۰ ظرفیت مسافر و فضای ساخت شرقی',
    cost: 38000,
    levelRequired: 4,
    bonusAirportValue: 78000,
    bonusXp: 480,
    districtKind: 'terminal',
  },
  {
    id: 'land_north_hub',
    nameFa: 'شهرک هتل و پارکینگ شمال',
    descFa: 'منطقه رفاهی شمال شامل هتل فرودگاهی، پارکینگ طبقاتی و پایانه اتوبوس.',
    effectFa: '+۱۵٪ درآمد غیرفعال و رضایت مسافران',
    cost: 44000,
    levelRequired: 4,
    bonusAirportValue: 92000,
    bonusXp: 540,
    districtKind: 'hospitality',
  },
  {
    id: 'land_south_hub',
    nameFa: 'هاب مگاباند بین‌المللی جنوب',
    descFa: 'پهن‌ترین زمین قابل خرید برای احداث باند سنگین ۴۶ تایلی و هاب جهانی.',
    effectFa: 'ظرفیت نهایی هاب بین‌المللی و +۱۸٪ پاداش کل',
    cost: 62000,
    levelRequired: 5,
    bonusAirportValue: 135000,
    bonusXp: 700,
    districtKind: 'runway',
  },
];

export const ACHIEVEMENT_DEFS: AchievementDef[] = [
  {
    id: 'ach_first_flight',
    titleFa: 'اولین پرواز موفق',
    descFa: 'اولین هواپیمای خروجی را با موفقیت اعزام کنید.',
    metric: 'departures',
    target: 1,
  },
  {
    id: 'ach_pax_1000',
    titleFa: 'میزبان ۱٬۰۰۰ مسافر',
    descFa: 'حداقل ۱٬۰۰۰ مسافر را در فرودگاه جابه‌جا کنید.',
    metric: 'passengers',
    target: 1000,
  },
  {
    id: 'ach_landowner',
    titleFa: 'مالک اراضی توسعه',
    descFa: 'حداقل یک زمین توسعه اطراف فرودگاه را تملک کنید.',
    metric: 'land_unlocked',
    target: 1,
  },
  {
    id: 'ach_empire_land',
    titleFa: 'امپراتور زمین‌های فرودگاه',
    descFa: 'هر سه زمین توسعه غربی، شرقی و جنوبی را خریداری کنید.',
    metric: 'land_unlocked',
    target: 3,
  },
  {
    id: 'ach_builder_5',
    titleFa: 'معمار هوانوردی',
    descFa: 'پنج ارتقا یا توسعه تأسیسات فرودگاه را تکمیل کنید.',
    metric: 'upgrades',
    target: 5,
  },
  {
    id: 'ach_ontime_10',
    titleFa: 'نظم مثال‌زدنی',
    descFa: 'ده پرواز را به‌موقع و بدون تأخیر اعزام کنید.',
    metric: 'ontime',
    target: 10,
  },
  {
    id: 'ach_wealth_50k',
    titleFa: 'سرمایه‌دار آسمان‌ها',
    descFa: 'مجموع درآمد پروازها را به ۵۰٬۰۰۰ اعتبار برسانید.',
    metric: 'credits_earned',
    target: 50000,
  },
  {
    id: 'ach_hub_level5',
    titleFa: 'هاب بین‌المللی',
    descFa: 'سطح فرودگاه را به سطح ۵ یا بالاتر برسانید.',
    metric: 'level',
    target: 5,
  },
];

export const INITIAL_CREDITS = 6800;
export const INITIAL_FUEL_RESERVES = 280;
export const INITIAL_GEMS = 45;
export const MAX_BUILDERS = 5;
export const BUILDER_GEM_COSTS: Record<number, number> = {
  3: 80,
  4: 160,
  5: 280,
};

export const CLASH_BUILDING_DEFS: ClashBuildingDef[] = [
  {
    id: 'hq',
    nameFa: 'ترمینال مرکزی (HQ)',
    shortDescFa: 'قلب فرودگاه! با ارتقای آن سقف سطح تمام ساختمان‌ها، ظرفیت مسافر و شکوه بصری فرودگاه بالا می‌رود.',
    maxLevel: 10,
    baseCostCredits: 2200,
    baseCostFuel: 180,
    baseBuildSec: 18,
    costScale: 1.55,
    timeScale: 1.5,
    hqGateInterval: 0,
    pos: { x: 4.5, y: 1.9, w: 14.5, h: 2.3 },
    accent: '#FFD866',
  },
  {
    id: 'atc_tower',
    nameFa: 'برج مراقبت',
    shortDescFa: 'سرعت هدایت پروازها، ایمنی باندها و برد رادار را با هر سطح بالاتر می‌برد و بلندتر می‌شود.',
    maxLevel: 10,
    baseCostCredits: 1600,
    baseCostFuel: 120,
    baseBuildSec: 14,
    costScale: 1.48,
    timeScale: 1.42,
    hqGateInterval: 1,
    pos: { x: 2.1, y: 7.2, w: 1.7, h: 1.7 },
    accent: '#20D4E6',
  },
  {
    id: 'fuel_depot',
    nameFa: 'مخزن و پمپ سوخت',
    shortDescFa: 'به‌طور خودکار سوخت ذخیره تولید می‌کند و سرعت سوخت‌رسانی به هواپیماها را بالا می‌برد.',
    maxLevel: 10,
    baseCostCredits: 1100,
    baseCostFuel: 0,
    baseBuildSec: 10,
    costScale: 1.42,
    timeScale: 1.38,
    hqGateInterval: 1,
    collectorKind: 'fuel',
    baseProdPerMin: 20,
    baseCap: 190,
    pos: { x: 1.8, y: 4.3, w: 2.2, h: 1.8 },
    accent: '#38BDF8',
  },
  {
    id: 'commercial_hub',
    nameFa: 'مرکز خرید و فری‌شاپ',
    shortDescFa: 'درآمد غیرفعال مستمر تولید می‌کند و سود بلیت هر پرواز را بیشتر می‌نماید.',
    maxLevel: 10,
    baseCostCredits: 1650,
    baseCostFuel: 110,
    baseBuildSec: 14,
    costScale: 1.48,
    timeScale: 1.42,
    hqGateInterval: 1,
    collectorKind: 'credits',
    baseProdPerMin: 52,
    baseCap: 460,
    pos: { x: 19.0, y: 1.9, w: 7.4, h: 2.3 },
    accent: '#F7B928',
  },
  {
    id: 'baggage_hub',
    nameFa: 'سالن هوشمند بار',
    shortDescFa: 'سرعت تخلیه و بارگیری چمدان‌ها را به شکل محسوسی افزایش می‌دهد.',
    maxLevel: 10,
    baseCostCredits: 1350,
    baseCostFuel: 100,
    baseBuildSec: 13,
    costScale: 1.45,
    timeScale: 1.4,
    hqGateInterval: 1,
    pos: { x: 1.8, y: 1.9, w: 2.1, h: 1.9 },
    accent: '#F57B20',
  },
  {
    id: 'maintenance_hangar',
    nameFa: 'آشیانه و تعمیرگاه',
    shortDescFa: 'سرعت بازرسی فنی و رضایت ایرلاین‌ها را افزایش می‌دهد و هزینه تعمیرات را کم می‌کند.',
    maxLevel: 10,
    baseCostCredits: 1900,
    baseCostFuel: 160,
    baseBuildSec: 16,
    costScale: 1.48,
    timeScale: 1.44,
    hqGateInterval: 1,
    pos: { x: 27.2, y: 4.2, w: 2.2, h: 2.1 },
    accent: '#34D399',
  },
];

export function getClashUpgradeCost(def: ClashBuildingDef, currentLevel: number): {
  credits: number;
  fuel: number;
  durationSec: number;
} {
  const step = Math.max(0, currentLevel);
  return {
    credits: Math.round(def.baseCostCredits * Math.pow(def.costScale, step)),
    fuel: def.baseCostFuel > 0 ? Math.round(def.baseCostFuel * Math.pow(def.costScale * 0.94, step)) : 0,
    durationSec: Math.min(240, Math.round(def.baseBuildSec * Math.pow(def.timeScale, step))),
  };
}

export function getCollectorStats(def: ClashBuildingDef, level: number): {
  prodPerMin: number;
  capacity: number;
} {
  const effLvl = Math.max(1, level);
  const prod = Math.round((def.baseProdPerMin ?? 0) * Math.pow(1.28, effLvl - 1));
  const cap = Math.round((def.baseCap ?? 0) * Math.pow(1.36, effLvl - 1));
  return { prodPerMin: prod, capacity: cap };
}

export function getInstantFinishGems(remainingSeconds: number): number {
  return Math.max(1, Math.ceil(remainingSeconds / 18));
}

export function formatTimerShort(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export const LEVEL_XP_THRESHOLDS = [0, 260, 620, 1150, 1900, 2900, 4200, 5800, 7800, 10200];

export function computeLevelFromXp(xp: number): number {
  let lvl = 1;
  for (let i = 1; i < LEVEL_XP_THRESHOLDS.length; i++) {
    if (xp >= LEVEL_XP_THRESHOLDS[i]) lvl = i + 1;
  }
  return lvl;
}

export function getSimDay(simSeconds: number): number {
  return Math.floor((simSeconds + 6 * 3600) / (24 * 3600)) + 1;
}

export function formatPersianNumber(n: number): string {
  return Math.round(n).toLocaleString('fa-IR');
}

export function formatSimClock(simSeconds: number): string {
  const totalMinutes = Math.floor(simSeconds / 60) + 6 * 60; // starts at 06:00
  const hour = Math.floor(totalMinutes / 60) % 24;
  const minute = totalMinutes % 60;
  const h = String(hour).padStart(2, '0');
  const m = String(minute).padStart(2, '0');
  return `${h}:${m}`;
}

// ─── Clash-of-Clans Free-Placeable Airport Structures ───

export type PlacedBuildingKind =
  | 'fuel_tank'
  | 'duty_shop'
  | 'vip_lounge'
  | 'radar_dish'
  | 'solar_farm'
  | 'helipad'
  | 'cargo_annex'
  | 'palm_plaza';

export interface PlacedBuildingDef {
  kind: PlacedBuildingKind;
  nameFa: string;
  categoryFa: string;
  shortDescFa: string;
  w: number;
  h: number;
  maxLevel: number;
  baseCostCredits: number;
  baseCostFuel: number;
  baseBuildSec: number;
  costScale: number;
  timeScale: number;
  levelRequired: number;
  collectorKind?: 'credits' | 'fuel';
  baseProdPerMin?: number;
  baseCap?: number;
  valueBonus: number;
  accent: string;
}

export interface PlacedBuilding {
  id: string;
  kind: PlacedBuildingKind;
  x: number;
  y: number;
  w: number;
  h: number;
  level: number;
  rotation: 0 | 1;
  stored: number;
  buildRemainingSec: number;
  buildTotalSec: number;
  targetLevel: number;
  placedAtMs: number;
  popAnim?: number; // 0..1 completion bounce
}

export const PLACEABLE_BUILDING_DEFS: PlacedBuildingDef[] = [
  {
    kind: 'fuel_tank',
    nameFa: 'مخزن سوخت جدید',
    categoryFa: 'تولید سوخت',
    shortDescFa: 'تولید خودکار سوخت جت برای تغذیه پروازهای بیشتر.',
    w: 2,
    h: 2,
    maxLevel: 5,
    baseCostCredits: 950,
    baseCostFuel: 0,
    baseBuildSec: 9,
    costScale: 1.5,
    timeScale: 1.45,
    levelRequired: 1,
    collectorKind: 'fuel',
    baseProdPerMin: 16,
    baseCap: 150,
    valueBonus: 1200,
    accent: '#38BDF8',
  },
  {
    kind: 'duty_shop',
    nameFa: 'گالری و فری‌شاپ',
    categoryFa: 'درآمد غیرفعال',
    shortDescFa: 'درآمد مستمر از خرید مسافران و زیبایی گنبد طلایی.',
    w: 2,
    h: 2,
    maxLevel: 5,
    baseCostCredits: 1250,
    baseCostFuel: 60,
    baseBuildSec: 11,
    costScale: 1.52,
    timeScale: 1.45,
    levelRequired: 1,
    collectorKind: 'credits',
    baseProdPerMin: 42,
    baseCap: 380,
    valueBonus: 1650,
    accent: '#F7B928',
  },
  {
    kind: 'palm_plaza',
    nameFa: 'میدان نخل و آبنما',
    categoryFa: 'دکوراسیون و رضایت',
    shortDescFa: 'افزایش اعتبار فرودگاه و آرامش مسافران با آبنمای زنده.',
    w: 2,
    h: 2,
    maxLevel: 3,
    baseCostCredits: 620,
    baseCostFuel: 0,
    baseBuildSec: 5,
    costScale: 1.45,
    timeScale: 1.35,
    levelRequired: 1,
    valueBonus: 950,
    accent: '#34D399',
  },
  {
    kind: 'solar_farm',
    nameFa: 'نیروگاه خورشیدی',
    categoryFa: 'درآمد سبز',
    shortDescFa: 'کاهش هزینه انرژی و تولید مستمر اعتبار پاک.',
    w: 3,
    h: 2,
    maxLevel: 5,
    baseCostCredits: 1450,
    baseCostFuel: 40,
    baseBuildSec: 12,
    costScale: 1.5,
    timeScale: 1.45,
    levelRequired: 2,
    collectorKind: 'credits',
    baseProdPerMin: 48,
    baseCap: 420,
    valueBonus: 1900,
    accent: '#60A5FA',
  },
  {
    kind: 'radar_dish',
    nameFa: 'ایستگاه رادار پیشرفته',
    categoryFa: 'عملیات و XP',
    shortDescFa: 'آنتن چرخان واقعی؛ افزایش ایمنی پرواز و امتیاز ارزش فرودگاه.',
    w: 2,
    h: 2,
    maxLevel: 5,
    baseCostCredits: 1750,
    baseCostFuel: 85,
    baseBuildSec: 14,
    costScale: 1.55,
    timeScale: 1.48,
    levelRequired: 2,
    valueBonus: 2600,
    accent: '#20D4E6',
  },
  {
    kind: 'cargo_annex',
    nameFa: 'انبار کانتینری کارگو',
    categoryFa: 'لجستیک و بار',
    shortDescFa: 'درآمد غیرفعال از پردازش محموله‌های تجاری و بار هوایی.',
    w: 3,
    h: 2,
    maxLevel: 5,
    baseCostCredits: 1950,
    baseCostFuel: 100,
    baseBuildSec: 15,
    costScale: 1.55,
    timeScale: 1.5,
    levelRequired: 2,
    collectorKind: 'credits',
    baseProdPerMin: 64,
    baseCap: 560,
    valueBonus: 2800,
    accent: '#F57B20',
  },
  {
    kind: 'vip_lounge',
    nameFa: 'پاویون لوکس VIP',
    categoryFa: 'تشریفات ویژه',
    shortDescFa: 'درآمد بالای تشریفات و افزایش جذابیت برند فرودگاه.',
    w: 3,
    h: 3,
    maxLevel: 5,
    baseCostCredits: 2600,
    baseCostFuel: 120,
    baseBuildSec: 18,
    costScale: 1.58,
    timeScale: 1.5,
    levelRequired: 3,
    collectorKind: 'credits',
    baseProdPerMin: 88,
    baseCap: 760,
    valueBonus: 3900,
    accent: '#FFD866',
  },
  {
    kind: 'helipad',
    nameFa: 'پد فرود بالگرد VIP',
    categoryFa: 'حمل‌ونقل سریع',
    shortDescFa: 'درآمد ثابت از انتقال فوری مسافران ویژه با بالگرد اختصاصی.',
    w: 3,
    h: 3,
    maxLevel: 5,
    baseCostCredits: 3200,
    baseCostFuel: 140,
    baseBuildSec: 20,
    costScale: 1.6,
    timeScale: 1.5,
    levelRequired: 3,
    collectorKind: 'credits',
    baseProdPerMin: 112,
    baseCap: 920,
    valueBonus: 4800,
    accent: '#A78BFA',
  },
];

export function getPlacedUpgradeCost(def: PlacedBuildingDef, currentLevel: number): {
  credits: number;
  fuel: number;
  durationSec: number;
} {
  const step = Math.max(0, currentLevel);
  return {
    credits: Math.round(def.baseCostCredits * Math.pow(def.costScale, step)),
    fuel: def.baseCostFuel > 0 ? Math.round(def.baseCostFuel * Math.pow(def.costScale * 0.92, step)) : 0,
    durationSec: Math.min(180, Math.round(def.baseBuildSec * Math.pow(def.timeScale, step))),
  };
}

export function getPlacedCollectorStats(def: PlacedBuildingDef, level: number): {
  prodPerMin: number;
  capacity: number;
} {
  const effLvl = Math.max(1, level);
  return {
    prodPerMin: Math.round((def.baseProdPerMin ?? 0) * Math.pow(1.32, effLvl - 1)),
    capacity: Math.round((def.baseCap ?? 0) * Math.pow(1.38, effLvl - 1)),
  };
}

export type SkyDropRewardKind = 'credits' | 'gems' | 'fuel' | 'golden_boost';

export interface SkyDropCrate {
  id: string;
  position: Vec2;
  /** World height in tiles while parachuting down (0 = landed on apron/grass) */
  altitude: number;
  rewardKind: SkyDropRewardKind;
  rewardAmount: number;
  lifeLeftSec: number;
  maxLifeSec: number;
  swayPhase: number;
  labelFa: string;
}

export interface RivalAirportEntry {
  id: string;
  nameFa: string;
  cityFa: string;
  accent: string;
  score: number;
  level: number;
  stars: number;
  isPlayer?: boolean;
}

export const RIVAL_AIRPORT_SEEDS: Omit<RivalAirportEntry, 'score' | 'level' | 'stars'>[] = [
  { id: 'rival_persia', nameFa: 'امپراتوری آسمان پارس', cityFa: 'تهران', accent: '#F7B928' },
  { id: 'rival_gulf', nameFa: 'هاب خلیج طلایی', cityFa: 'دبی', accent: '#20D4E6' },
  { id: 'rival_bosphorus', nameFa: 'فرودگاه بسفر', cityFa: 'استانبول', accent: '#34D399' },
  { id: 'rival_zagros', nameFa: 'پایانه زاگرس اکسپرس', cityFa: 'اصفهان', accent: '#A78BFA' },
  { id: 'rival_caspian', nameFa: 'بندر هوایی خزر', cityFa: 'رشت', accent: '#FB7185' },
];

export function getStreakMultiplier(streak: number): number {
  if (streak < 2) return 1.0;
  return Math.min(2.0, Number((1 + (streak - 1) * 0.15).toFixed(2)));
}

