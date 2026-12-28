import React, { useState } from 'react';
import { Building2, Check, Clock, Droplets, Gem, Hammer, Handshake, LayoutList, Lock, Map, Plane, Save, Sparkles, Star, Trash2, Trophy, X } from 'lucide-react';
import { LiveFlightBoard, RivalLeagueBoard } from './FlightBoardAndLeague';
import { EngineSnapshot } from '../game/GameEngine';
import {
  AIRCRAFT_SPECS,
  AIRLINE_CONTRACT_DEFS,
  AircraftCategory,
  AvatarKey,
  BUILDER_GEM_COSTS,
  CLASH_BUILDING_DEFS,
  FlightControlMode,
  GameSettings,
  GraphicsQuality,
  LAND_EXPANSION_DEFS,
  LandExpansionDef,
  MAX_BUILDERS,
  MISSION_DEFS,
  ManualClearancePrefs,
  PLACEABLE_BUILDING_DEFS,
  PanelTab,
  PlacedBuildingKind,
  PlayerProfile,
  RUNWAY_CATEGORY_DEFS,
  RunwayCategory,
  RunwayOrientation,
  RunwaySurface,
  SaveSyncStatus,
  ScheduleStatus,
  StaffDeptId,
  StaffShiftMode,
  TerminalThemeId,
  TransitLevels,
  UPGRADE_DEFS,
  UpgradeDef,
  VehicleKind,
  formatPersianNumber,
  formatSimClock,
  formatTimerShort,
  getClashUpgradeCost,
  getInstantFinishGems,
} from '../game/types';
import { CLEARANCE_STATUS_LABEL_FA, FLIGHT_CONTROL_MODE_META } from '../game/ClearanceControlSystem';
import { BAGGAGE_BATCH_STAGE_FA } from '../game/BaggageSystem';
import { AccountProfilePanel, AccountSectionTab } from './AccountProfilePanel';
import { EmpirePanel } from './EmpirePanel';
import { BackupPreviewInfo } from '../services/BackupManager';
import { PasswordStrengthResult } from '../services/CredentialManager';
import { CORE_BUILDING_ART, PLACED_BUILDING_ART } from '../game/buildingArt';
import terminalBuildArtUrl from '../assets/images/terminal_build_art_1797840876054.jpg';

interface DockPanelsProps {
  activeTab: PanelTab;
  snap: EngineSnapshot;
  profile: PlayerProfile | null;
  syncStatus: SaveSyncStatus;
  lastLocalSaveAtMs: number | null;
  cloudStatusMessageFa: string;
  cloudProviderNameFa: string;
  isCloudEnabled?: boolean;
  initialAccountSection?: AccountSectionTab;
  onClose: () => void;
  onOpenAccount?: (section?: AccountSectionTab) => void;
  onPurchaseUpgrade: (def: UpgradeDef) => void;
  onPurchaseLand: (def: LandExpansionDef) => void;
  onSignContract: (contractId: string) => void;
  onStartBuildingUpgrade: (buildingId: string) => void;
  onInstantFinishJob: (jobId: string) => void;
  onBuyBuilder: () => void;
  onCollectAll: () => void;
  onClaimMission: (missionId: string) => void;
  onUpdateSettings: (partial: Partial<GameSettings>) => void;
  onManualSave: () => void;
  onResetSave: () => void;
  onSelectAircraft: (id: string) => void;
  onTogglePriority: (id: string) => void;
  onSaveProfile: (displayName: string, avatarKey: AvatarKey, airportName: string) => Promise<void>;
  onChangePassword: (
    currentPassword: string,
    newPassword: string,
    confirmPassword: string
  ) => Promise<{ ok: boolean; errorFa?: string }>;
  onRegenerateRecoveryCode: (
    currentPassword: string
  ) => Promise<{ ok: boolean; code?: string; errorFa?: string }>;
  onDownloadRecoveryCode: (code: string) => void;
  onEvaluatePasswordStrength: (pw: string) => PasswordStrengthResult;
  onExportBackup: (
    secret: string,
    keySource: 'backup_password' | 'recovery_code'
  ) => Promise<{ ok: boolean; errorFa?: string }>;
  onVerifyBackup: (rawJson: string, secret: string) => Promise<BackupPreviewInfo>;
  onConfirmRestoreBackup: (preview: BackupPreviewInfo) => Promise<void>;
  onLogout: () => Promise<void>;
  onDeleteLocalAccount: () => Promise<void>;
  onStartPlaceRunway: (
    category: RunwayCategory,
    orientation: RunwayOrientation,
    lengthTiles: number,
    surface: RunwaySurface
  ) => void;
  onStartPlaceTaxiway: (kind: 'straight' | 'high_speed' | 'hold' | 'apron_link') => void;
  onStartPlaceBuilding: (kind: PlacedBuildingKind) => void;
  onExtendRunway: (runwayId: string) => void;
  onUpgradeRunwayLighting: (runwayId: string) => void;
  onToggleRunwaySurface: (runwayId: string) => void;
  onCycleRunwayAssignment: (runwayId: string) => void;
  onToggleRunwayClosed: (runwayId: string) => void;
  // Phase 8 Clearance Control callbacks
  onSetFlightControlMode?: (mode: FlightControlMode) => void;
  onUpdateManualClearancePrefs?: (partial: Partial<ManualClearancePrefs>) => void;
  onApproveClearance?: (requestId: string) => void;
  onRejectClearance?: (requestId: string) => void;
  onHoldClearance?: (requestId: string) => void;
  // Phase 9 Airport Empire callbacks
  onUpgradeStaff: (deptId: StaffDeptId) => void;
  onSetStaffShift: (deptId: StaffDeptId, mode: StaffShiftMode) => void;
  onUpgradeTransit: (id: keyof TransitLevels) => void;
  onSelectTheme: (themeId: TerminalThemeId) => void;
  onRenameRunway: (runwayId: string, name: string) => void;
  onSetTerminalName: (name: string) => void;
  onUpdateAirline: (patch: { name?: string; code?: string; primaryColor?: string; tailColor?: string }) => void;
  onBuyFleet: (cat: AircraftCategory) => void;
  onUnlockRoute: (routeId: string) => void;
  onStartSeasonal: (eventId?: string) => void;
}

const TITLES: Record<Exclude<PanelTab, null>, string> = {
  flights: 'برنامه پروازها و وضعیت گیت‌ها',
  operations: 'مرکز عملیات ترمینال، ناوگان و ترافیک',
  build: 'ساخت‌وساز، توسعه زمین و ارتقای فرودگاه',
  empire: 'مدیریت امپراتوری: پرسنل، ایرلاین، ترانزیت، ظاهر و رویدادها',
  economy: 'اقتصاد نسخه ۲ و رتبه عملکرد فرودگاه',
  missions: 'مأموریت‌ها و چالش‌های مدیریتی',
  account: 'پروفایل بازیکن، دستاوردها و اطلاعات حساب',
  settings: 'تنظیمات صدا، گرافیک و ذخیره محلی',
};

const SCH_STATUS_LABEL: Record<ScheduleStatus, string> = {
  scheduled: 'برنامه‌ریزی شده',
  approaching: 'در حال تقرب',
  landing: 'فرود',
  taxiing: 'تاکسی',
  at_gate: 'در گیت',
  unloading: 'تخلیه',
  boarding: 'سوارگیری',
  refueling: 'سوخت‌رسانی',
  servicing: 'سرویس‌دهی',
  ready_departure: 'آماده خروج',
  departing: 'در حال برخاست',
  completed: 'تکمیل شد',
  delayed: 'با تأخیر',
};

const VEHICLE_LABEL: Record<VehicleKind, string> = {
  fuel: 'خودروی سوخت‌رسان',
  baggage: 'تراکتور باربری',
  catering: 'کامیون پذیرایی',
  tug: 'بکسل پوش‌بک',
  bus: 'اتوبوس فرودگاهی',
  maintenance: 'خودروی تعمیرات',
  safety: 'ایمنی و راهنما',
  fire_rescue: 'آتش‌نشانی و نجات',
  deice: 'خودروی یخ‌زدایی',
};

const VEHICLE_STATE_LABEL = {
  idle: 'آماده به کار',
  to_pickup: 'در مسیر دریافت بار',
  to_gate: 'در مسیر گیت',
  working: 'در حال انجام عملیات',
  returning: 'بازگشت به پایگاه',
};

export const DockPanels: React.FC<DockPanelsProps> = ({
  activeTab,
  snap,
  profile,
  syncStatus,
  lastLocalSaveAtMs,
  cloudStatusMessageFa,
  cloudProviderNameFa,
  isCloudEnabled,
  initialAccountSection,
  onClose,
  onOpenAccount,
  onPurchaseUpgrade,
  onPurchaseLand,
  onSignContract,
  onStartBuildingUpgrade,
  onInstantFinishJob,
  onBuyBuilder,
  onCollectAll,
  onClaimMission,
  onUpdateSettings,
  onManualSave,
  onResetSave,
  onSelectAircraft,
  onTogglePriority,
  onSaveProfile,
  onChangePassword,
  onRegenerateRecoveryCode,
  onDownloadRecoveryCode,
  onEvaluatePasswordStrength,
  onExportBackup,
  onVerifyBackup,
  onConfirmRestoreBackup,
  onLogout,
  onDeleteLocalAccount,
  onStartPlaceRunway,
  onStartPlaceTaxiway,
  onStartPlaceBuilding,
  onExtendRunway,
  onUpgradeRunwayLighting,
  onToggleRunwaySurface,
  onCycleRunwayAssignment,
  onToggleRunwayClosed,
  onSetFlightControlMode,
  onUpdateManualClearancePrefs,
  onApproveClearance,
  onRejectClearance,
  onHoldClearance,
  onUpgradeStaff,
  onSetStaffShift,
  onUpgradeTransit,
  onSelectTheme,
  onRenameRunway,
  onSetTerminalName,
  onUpdateAirline,
  onBuyFleet,
  onUnlockRoute,
  onStartSeasonal,
}) => {
  const [flightsView, setFlightsView] = useState<'schedule' | 'board' | 'clearances' | 'contracts' | 'league'>('schedule');
  const [buildSection, setBuildSection] = useState<'free' | 'core' | 'runways' | 'land'>('free');
  const [buildBannerFailed, setBuildBannerFailed] = useState(false);
  const [failedArtKeys, setFailedArtKeys] = useState<Record<string, boolean>>({});
  const [rwyCat, setRwyCat] = useState<RunwayCategory>('regional');
  const [rwyOrient, setRwyOrient] = useState<RunwayOrientation>('EW');
  const [rwySurface, setRwySurface] = useState<RunwaySurface>('asphalt');
  const [rwyLen, setRwyLen] = useState<number>(14);

  const selectedRwyDef =
    RUNWAY_CATEGORY_DEFS.find((d) => d.category === rwyCat) ?? RUNWAY_CATEGORY_DEFS[0];
  const rwyEstCost = Math.round(
    (selectedRwyDef.baseCost +
      Math.max(0, rwyLen - selectedRwyDef.minLen) * selectedRwyDef.costPerTile) *
      (rwySurface === 'concrete' ? 1.18 : 1)
  );

  if (!activeTab) return null;

  const totalRev = snap.ledger.reduce(
    (s, tx) => s + tx.ticketRevenue + tx.passengerServiceRevenue + tx.cargoRevenue + tx.landingFee + tx.bonusRevenue,
    0
  );
  const totalExp = snap.ledger.reduce(
    (s, tx) =>
      s +
      tx.fuelCost +
      tx.serviceCost +
      tx.maintenanceCost +
      tx.upkeepCost +
      (tx.delayPenalty ?? 0) +
      (tx.safetyFine ?? 0),
    0
  );

  const getMissionMetric = (metric: (typeof MISSION_DEFS)[number]['metric']): number => {
    switch (metric) {
      case 'arrivals_received':
        return snap.stats.arrivalsReceived;
      case 'gates_assigned':
        return snap.stats.gatesAssigned;
      case 'passengers_handled':
        return snap.stats.passengersHandled;
      case 'aircraft_refueled':
        return snap.stats.aircraftRefueled;
      case 'departures_completed':
        return snap.stats.departuresCompleted;
      case 'credits_earned':
        return snap.stats.creditsEarned;
      case 'upgrades_purchased':
        return snap.stats.upgradesPurchased;
      case 'ontime_flights':
        return snap.stats.onTimeFlights;
      case 'maintenance_completed':
        return snap.stats.maintenanceCompleted;
      case 'cargo_tons':
        return snap.stats.cargoTonsHandled;
      case 'daily_profit':
        return snap.stats.bestDailyProfit;
    }
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-2.5 sm:p-3 bg-[#050B21]/68 backdrop-blur-[2px] overscroll-none"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[740px] max-h-[84dvh] flex flex-col rounded-2xl bg-[#0B1437]/96 border border-[#F7B928]/35 shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#F4F7FC]/12">
          <h2 className="text-sm sm:text-base font-extrabold text-[#FFD866]">
            {TITLES[activeTab]}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#AFC0E3] hover:bg-[#1A2D70]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto panel-scroll p-4">
          {activeTab === 'flights' && (
            <div className="space-y-4">
              {/* Sub-tab switch between schedule, live FIDS board, clearances, contracts & rival league */}
              <div className="flex items-center gap-1 p-1 rounded-xl bg-[#08102B]/85 overflow-x-auto no-scrollbar">
                <button
                  type="button"
                  onClick={() => setFlightsView('schedule')}
                  className={`h-9 px-2.5 rounded-lg text-[11px] font-extrabold transition whitespace-nowrap shrink-0 ${
                    flightsView === 'schedule'
                      ? 'btn-3d-gold !h-9 !px-2.5 !text-[11px] !border-b-[2px] !rounded-lg'
                      : 'text-[#AFC0E3] hover:text-[#F4F7FC]'
                  }`}
                >
                  برنامه
                </button>
                <button
                  type="button"
                  onClick={() => setFlightsView('board')}
                  className={`h-9 px-2.5 rounded-lg text-[11px] font-extrabold flex items-center gap-1 transition whitespace-nowrap shrink-0 ${
                    flightsView === 'board'
                      ? 'btn-3d-cyan !h-9 !px-2.5 !text-[11px] !border-b-[2px] !rounded-lg'
                      : 'text-[#AFC0E3] hover:text-[#F4F7FC]'
                  }`}
                >
                  <LayoutList className="w-3.5 h-3.5" />
                  <span>تابلو</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFlightsView('clearances')}
                  className={`h-9 px-2.5 rounded-lg text-[11px] font-extrabold transition whitespace-nowrap shrink-0 flex items-center gap-1 ${
                    flightsView === 'clearances'
                      ? 'btn-3d-gold !h-9 !px-2.5 !text-[11px] !border-b-[2px] !rounded-lg'
                      : 'text-[#AFC0E3] hover:text-[#F4F7FC]'
                  }`}
                >
                  <span>مجوزها</span>
                  {snap.pendingClearances.length > 0 && (
                    <span className="rounded-md bg-[#F57B20] px-1.5 text-[10px] font-black text-[#0B1437] tabular-nums">
                      {formatPersianNumber(snap.pendingClearances.length)}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setFlightsView('contracts')}
                  className={`h-9 px-2.5 rounded-lg text-[11px] font-extrabold flex items-center gap-1 transition whitespace-nowrap shrink-0 ${
                    flightsView === 'contracts'
                      ? 'btn-3d-gold !h-9 !px-2.5 !text-[11px] !border-b-[2px] !rounded-lg'
                      : 'text-[#AFC0E3] hover:text-[#F4F7FC]'
                  }`}
                >
                  <Handshake className="w-3.5 h-3.5" />
                  <span>ایرلاین‌ها</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFlightsView('league')}
                  className={`h-9 px-2.5 rounded-lg text-[11px] font-extrabold flex items-center gap-1 transition whitespace-nowrap shrink-0 ${
                    flightsView === 'league'
                      ? 'btn-3d-gold !h-9 !px-2.5 !text-[11px] !border-b-[2px] !rounded-lg'
                      : 'text-[#AFC0E3] hover:text-[#F4F7FC]'
                  }`}
                >
                  <Trophy className="w-3.5 h-3.5" />
                  <span>لیگ رقیبان</span>
                </button>
              </div>

              {flightsView === 'board' ? (
                <LiveFlightBoard
                  aircraft={snap.aircraft}
                  onTimeStreak={snap.onTimeStreak}
                  streakMultiplier={snap.streakMultiplier}
                  onSelectAircraft={onSelectAircraft}
                  onClose={onClose}
                />
              ) : flightsView === 'league' ? (
                <RivalLeagueBoard
                  entries={snap.rivalLeague}
                  tierNameFa={snap.leagueTierFa}
                  nextTierScore={snap.leagueNextTierScore}
                />
              ) : flightsView === 'clearances' ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between rounded-xl bg-[#111E55]/85 border border-[#20D4E6]/30 px-3 py-2 text-xs">
                    <span className="text-[#AFC0E3]">حالت فعال کنترل مجوز:</span>
                    <span className="font-bold text-[#FFD866]">
                      {FLIGHT_CONTROL_MODE_META[snap.flightControlMode].labelFa}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-xs font-bold text-[#AFC0E3] mb-2">
                      درخواست‌های در انتظار تصمیم ({formatPersianNumber(snap.pendingClearances.length)})
                    </h3>
                    {snap.pendingClearances.length === 0 ? (
                      <div className="rounded-xl bg-[#0F1B4C]/70 border border-white/10 p-3 text-center text-xs text-[#9FB2D8]">
                        هیچ درخواست مجوز معلقی وجود ندارد.
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {snap.pendingClearances.map((req) => (
                          <div
                            key={req.id}
                            className="rounded-xl bg-[#102057]/90 border border-[#F7B928]/35 p-2.5 text-xs space-y-2"
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <span dir="ltr" className="font-display text-sm font-black text-[#FFD866]">
                                  {req.flightNumber}
                                </span>
                                <span className="text-[#DCE6F5]">
                                  {req.kind === 'arrival_request'
                                    ? 'فرود ورودی'
                                    : req.kind === 'runway_access'
                                    ? 'ورود به باند'
                                    : 'خروج و برخاست'}
                                </span>
                              </div>
                              <span className="text-[10px] font-bold text-[#67E8F9]">
                                {CLEARANCE_STATUS_LABEL_FA[req.status]}
                              </span>
                            </div>
                            <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10.5px] text-[#AFC0E3]">
                              <span>{req.airlineNameFa}</span>
                              <span>مسافر: {formatPersianNumber(req.passengers)}</span>
                              <span>باند: {req.suggestedRunwayId ?? '—'}</span>
                              <span>گیت: {req.suggestedGateId ?? '—'}</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              {onApproveClearance && (
                                <button
                                  type="button"
                                  onClick={() => onApproveClearance(req.id)}
                                  className="flex-1 h-7 rounded-lg bg-[#10B981] text-[#051B14] text-[11px] font-extrabold"
                                >
                                  تأیید و صدور مجوز
                                </button>
                              )}
                              {onHoldClearance && (
                                <button
                                  type="button"
                                  onClick={() => onHoldClearance(req.id)}
                                  className="h-7 px-3 rounded-lg bg-[#1B336B] border border-[#F7B928]/40 text-[#FFD866] text-[10.5px] font-bold"
                                >
                                  {req.status === 'on_hold' ? 'ادامه' : 'HOLD'}
                                </button>
                              )}
                              {onRejectClearance && (
                                <button
                                  type="button"
                                  onClick={() => onRejectClearance(req.id)}
                                  className="h-7 px-3 rounded-lg bg-[#451A25] border border-[#EF4444]/40 text-[#FCA5A5] text-[10.5px] font-bold"
                                >
                                  رد
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <h3 className="text-xs font-bold text-[#AFC0E3] mb-2">تاریخچه مجوزها</h3>
                    <div className="space-y-1 max-h-48 overflow-y-auto panel-scroll">
                      {snap.clearanceHistory.length === 0 ? (
                        <div className="text-[11px] text-[#9FB2D8]">هنوز مجوزی ثبت نشده است.</div>
                      ) : (
                        snap.clearanceHistory.slice(0, 12).map((h) => (
                          <div
                            key={h.id}
                            className="flex items-center justify-between rounded-lg bg-[#0F1B4C]/70 border border-white/8 px-2.5 py-1.5 text-[10.5px]"
                          >
                            <div className="flex items-center gap-2">
                              <span dir="ltr" className="font-display font-bold text-white">
                                {h.flightNumber}
                              </span>
                              <span className="text-[#AFC0E3]">
                                {h.kind === 'arrival_request'
                                  ? 'فرود'
                                  : h.kind === 'runway_access'
                                  ? 'باند'
                                  : 'خروج'}
                              </span>
                            </div>
                            <span
                              className={
                                h.status === 'rejected'
                                  ? 'text-[#F87171] font-bold'
                                  : 'text-[#34D399] font-bold'
                              }
                            >
                              {CLEARANCE_STATUS_LABEL_FA[h.status]} ({h.decidedBy === 'auto' ? 'AI' : 'مدیر'})
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              ) : flightsView === 'contracts' ? (
                <div className="space-y-2.5">
                  <p className="text-[11px] text-[#AFC0E3] leading-relaxed">
                    با امضای قرارداد رسمی با ایرلاین‌ها، پروازهای آن‌ها بیشتر به فرودگاه شما می‌آیند و روی هر پرواز سود و پاداش وفاداری می‌گیرید.
                  </p>
                  <div className="grid sm:grid-cols-2 gap-2.5">
                    {AIRLINE_CONTRACT_DEFS.map((def) => {
                      const st = snap.contracts.find((c) => c.id === def.id) ?? {
                        id: def.id,
                        signed: false,
                        reputation: 50,
                        flightsCompleted: 0,
                      };
                      const levelLocked = snap.level < def.levelRequired;
                      const canSign = !st.signed && !levelLocked && snap.credits >= def.signFee;

                      return (
                        <div
                          key={def.id}
                          className={`rounded-xl p-3 border flex flex-col justify-between gap-2.5 ${
                            st.signed
                              ? 'bg-[#0E2B3D]/80 border-[#20D4E6]/50'
                              : 'bg-[#111E55]/85 border-[#2E52CC]/35'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <span
                                  className="w-8 h-8 rounded-lg font-display text-sm font-extrabold text-[#0B1437] flex items-center justify-center shrink-0"
                                  style={{ backgroundColor: def.accent }}
                                >
                                  {def.code}
                                </span>
                                <div className="min-w-0">
                                  <div className="text-xs font-extrabold text-[#F4F7FC] truncate">
                                    {def.nameFa}
                                  </div>
                                  <div className="text-[10px] text-[#FFD866] tabular-nums">
                                    پاداش: +{formatPersianNumber(def.bonusPerFlight)} اعتبار / پرواز
                                  </div>
                                </div>
                              </div>
                              <span className="text-[10px] text-[#AFC0E3] whitespace-nowrap">
                                {AIRCRAFT_SPECS[def.primaryCategory].model}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#B8C7E6] mt-1.5 leading-snug">
                              {def.taglineFa}
                            </p>
                          </div>

                          {st.signed ? (
                            <div className="space-y-1">
                              <div className="flex items-center justify-between text-[10px] text-[#CBD6EC] tabular-nums">
                                <span>اعتماد ایرلاین: {formatPersianNumber(st.reputation)}٪</span>
                                <span>{formatPersianNumber(st.flightsCompleted)} پرواز موفق</span>
                              </div>
                              <div className="h-1.5 bg-[#08102B] rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-[#20D4E6]"
                                  style={{ width: `${Math.round(st.reputation)}%` }}
                                />
                              </div>
                            </div>
                          ) : levelLocked ? (
                            <div className="h-8 rounded-lg bg-[#08102B]/70 text-[#9FB2D8] text-[11px] font-semibold flex items-center justify-center gap-1">
                              <Lock className="w-3.5 h-3.5" />
                              <span>نیاز به سطح {formatPersianNumber(def.levelRequired)}</span>
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={!canSign}
                              onClick={() => onSignContract(def.id)}
                              className="h-8 rounded-lg bg-gradient-to-l from-[#F57B20] to-[#F7B928] text-[#0B1437] text-[11px] font-extrabold disabled:opacity-35 hover:brightness-110 transition tabular-nums whitespace-nowrap"
                            >
                              امضای قرارداد · {formatPersianNumber(def.signFee)}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <>
                  <div>
                    <h3 className="text-xs font-bold text-[#AFC0E3] mb-2">وضعیت گیت‌ها و باندها</h3>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                      {snap.allGates.map((g) => (
                        <div
                          key={g.id}
                          className={`rounded-xl p-2 border text-xs ${
                            !g.unlocked
                              ? 'bg-[#08102B]/60 border-[#F4F7FC]/10 text-[#8FA2C9]'
                              : g.occupiedBy
                              ? 'bg-[#2B2012]/70 border-[#F57B20]/45 text-[#F4F7FC]'
                              : 'bg-[#11245C]/70 border-[#20D4E6]/35 text-[#F4F7FC]'
                          }`}
                        >
                          <div className="flex items-center justify-between font-bold">
                            <span className="font-display text-base">{g.label}</span>
                            <span className="text-[10px]">
                              {!g.unlocked ? 'قفل' : g.occupiedBy ? 'اشغال' : g.reservedBy ? 'رزرو' : 'آزاد'}
                            </span>
                          </div>
                          <div className="text-[10px] text-[#AFC0E3] mt-0.5 truncate">
                            {g.allowedCategories.map((c) => AIRCRAFT_SPECS[c].model).join(' · ')}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-xs font-bold text-[#AFC0E3] mb-2">جدول زمانی پروازها</h3>
                    <div className="space-y-1.5">
                      {snap.schedule.slice(0, 14).map((f) => {
                        const statusColor =
                          f.status === 'delayed'
                            ? 'text-[#F57B20]'
                            : f.status === 'ready_departure'
                            ? 'text-[#FFD866]'
                            : f.status === 'approaching'
                            ? 'text-[#20D4E6]'
                            : f.status === 'completed'
                            ? 'text-[#34D399]'
                            : 'text-[#CBD6EC]';

                        return (
                          <div
                            key={f.id}
                            className="rounded-xl bg-[#111E55]/85 border border-[#2E52CC]/30 p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <button
                                type="button"
                                disabled={f.status === 'completed'}
                                onClick={() => onTogglePriority(f.aircraftId ?? f.id)}
                                title="تغییر اولویت"
                                className={`w-6 h-6 rounded-md flex items-center justify-center transition ${
                                  f.priority
                                    ? 'bg-[#F7B928] text-[#0B1437]'
                                    : 'bg-[#08102B]/70 text-[#8FA2C9] hover:text-[#FFD866]'
                                }`}
                              >
                                <Star className="w-3.5 h-3.5 fill-current" />
                              </button>
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-display text-sm font-bold text-[#F4F7FC]" dir="ltr">
                                    {f.flightNumber}
                                  </span>
                                  <span className="text-[11px] text-[#AFC0E3]">{f.liveryNameFa}</span>
                                </div>
                                <div className="text-[11px] text-[#CBD6EC]">
                                  {f.originFa} → {f.destinationFa} · {formatPersianNumber(f.passengers)} مسافر · {f.cargoTons} تن بار
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              <div className="text-left text-[10px] text-[#9FB2D8] font-display tabular-nums" dir="ltr">
                                {formatSimClock(f.scheduledArrivalSim)} / {formatSimClock(f.scheduledDepartureSim)}
                              </div>
                              <span className={`text-[11px] font-bold whitespace-nowrap ${statusColor}`}>
                                {SCH_STATUS_LABEL[f.status]}
                              </span>
                              {f.aircraftId && f.status !== 'completed' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    onSelectAircraft(f.aircraftId!);
                                    onClose();
                                  }}
                                  className="h-7 px-2 rounded-lg bg-[#223B9E] text-[#F4F7FC] text-[10px] font-bold hover:bg-[#2E52CC]"
                                >
                                  مشاهده
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {activeTab === 'operations' && (
            <div className="space-y-4">
              {/* Top Operations KPI Summary */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div className="rounded-xl bg-[#102057]/90 border border-[#20D4E6]/35 p-2.5">
                  <div className="text-[10.5px] text-[#AFC0E3]">مسافران داخل فرودگاه</div>
                  <div className="font-display text-xl font-black text-[#67E8F9] tabular-nums">
                    {formatPersianNumber(snap.operationsSummary.totalPaxInAirport)}
                  </div>
                  <div className="text-[9.5px] text-white/60">
                    خروجی {formatPersianNumber(snap.operationsSummary.departingPax)} · ورودی {formatPersianNumber(snap.operationsSummary.arrivingPax)}
                  </div>
                </div>
                <div className="rounded-xl bg-[#102057]/90 border border-[#F7B928]/35 p-2.5">
                  <div className="text-[10.5px] text-[#AFC0E3]">مجوزهای معلق</div>
                  <div className="font-display text-xl font-black text-[#FFD866] tabular-nums">
                    {formatPersianNumber(snap.operationsSummary.pendingClearances)}
                  </div>
                  <div className="text-[9.5px] text-white/60">
                    حالت: {FLIGHT_CONTROL_MODE_META[snap.flightControlMode].shortFa}
                  </div>
                </div>
                <div className="rounded-xl bg-[#102057]/90 border border-[#34D399]/35 p-2.5">
                  <div className="text-[10.5px] text-[#AFC0E3]">ناوگان آماده / مشغول</div>
                  <div className="font-display text-xl font-black text-[#34D399] tabular-nums">
                    {formatPersianNumber(snap.operationsSummary.availableVehicles)} / {formatPersianNumber(snap.operationsSummary.busyVehicles)}
                  </div>
                  <div className="text-[9.5px] text-white/60">
                    تکمیل‌شده: {formatPersianNumber(snap.operationsSummary.completedVehicleTasks)}
                  </div>
                </div>
                <div className="rounded-xl bg-[#102057]/90 border border-[#F57B20]/35 p-2.5">
                  <div className="text-[10.5px] text-[#AFC0E3]">دسته بارهای فعال</div>
                  <div className="font-display text-xl font-black text-[#FDBA74] tabular-nums">
                    {formatPersianNumber(snap.operationsSummary.activeBaggageBatches)}
                  </div>
                  <div className="text-[9.5px] text-white/60">
                    پرواز با تأخیر: {formatPersianNumber(snap.operationsSummary.delayedFlights)}
                  </div>
                </div>
              </div>

              {/* Terminal Queues */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-bold text-[#AFC0E3]">صف‌ها و ظرفیت ترمینال مسافربری</h3>
                  <span className="text-[11px] text-[#20D4E6] tabular-nums">
                    ظرفیت: {formatPersianNumber(snap.queues.capacity)} · میانگین انتظار: {formatPersianNumber(snap.queues.avgWaitSeconds)} ثانیه
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { label: 'پذیرش (Check-in)', val: snap.queues.checkIn, color: '#20D4E6' },
                    { label: 'بازرسی امنیتی', val: snap.queues.security, color: '#F7B928' },
                    { label: 'سالن انتظار گیت‌ها', val: snap.queues.lounge, color: '#60A5FA' },
                    { label: 'تحویل بار ورودی', val: snap.queues.baggageClaim, color: '#F57B20' },
                  ].map((q) => {
                    const pct = Math.min(100, Math.round((q.val / Math.max(1, snap.queues.capacity * 0.45)) * 100));
                    return (
                      <div key={q.label} className="rounded-xl bg-[#111E55]/85 p-2.5 border border-[#2E52CC]/30">
                        <div className="text-[11px] text-[#AFC0E3]">{q.label}</div>
                        <div className="font-display text-xl font-extrabold text-[#F4F7FC] tabular-nums mt-0.5">
                          {formatPersianNumber(q.val)}
                        </div>
                        <div className="h-1.5 bg-[#08102B] rounded-full overflow-hidden mt-1.5">
                          <div className="h-full" style={{ width: `${pct}%`, backgroundColor: q.color }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Terminal Facilities Operational Status */}
              <div>
                <h3 className="text-xs font-bold text-[#AFC0E3] mb-2">وضعیت امکانات و ظرفیت ترمینال</h3>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                  {snap.terminalFacilities.map((f) => (
                    <div
                      key={f.id}
                      className={`rounded-xl border p-2 text-[10.5px] ${
                        f.status === 'full'
                          ? 'bg-[#3D1520]/80 border-[#EF4444]/50'
                          : f.status === 'busy'
                          ? 'bg-[#3A2810]/75 border-[#F57B20]/45'
                          : 'bg-[#0F1B4C]/85 border-white/10'
                      }`}
                    >
                      <div className="font-bold text-[#F4F7FC] truncate">{f.nameFa}</div>
                      <div className="flex items-center justify-between mt-1 tabular-nums text-[9.5px]">
                        <span className="text-white/65">
                          {formatPersianNumber(f.occupied)}/{formatPersianNumber(f.capacity)}
                        </span>
                        <span
                          className={
                            f.status === 'full'
                              ? 'text-[#FCA5A5] font-bold'
                              : f.status === 'busy'
                              ? 'text-[#FDBA74] font-bold'
                              : 'text-[#34D399]'
                          }
                        >
                          {f.status === 'full' ? 'پر' : f.status === 'busy' ? 'شلوغ' : 'عادی'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Live Baggage Batches */}
              {snap.baggageBatches.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold text-[#AFC0E3] mb-2">سیستم مدیریت و تفکیک بار</h3>
                  <div className="grid sm:grid-cols-2 gap-1.5 max-h-36 overflow-y-auto panel-scroll">
                    {snap.baggageBatches.slice(0, 8).map((b) => (
                      <div
                        key={b.id}
                        className="rounded-xl bg-[#0F1B4C]/80 border border-white/10 px-2.5 py-1.5 text-[10.5px] flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <span dir="ltr" className="font-display font-bold text-[#FFD866] mr-1">
                            {b.flightNumber}
                          </span>
                          <span className="text-white/70">
                            {b.direction === 'arriving' ? 'ورودی' : 'خروجی'} ({formatPersianNumber(b.units)})
                          </span>
                        </div>
                        <span className={b.verified ? 'text-[#34D399] font-bold shrink-0' : 'text-[#67E8F9] shrink-0'}>
                          {BAGGAGE_BATCH_STAGE_FA[b.stage]}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Traffic & Runways */}
              <div className="grid sm:grid-cols-3 gap-2">
                {snap.runways.map((r) => (
                  <div key={r.id} className="rounded-xl bg-[#111E55]/85 p-2.5 border border-[#2E52CC]/30 text-xs">
                    <div className="flex items-center justify-between font-bold">
                      <span className="font-display text-sm">{r.label}</span>
                      <span className={!r.unlocked ? 'text-[#8FA2C9]' : r.closedForMaintenance ? 'text-[#EF4444]' : r.occupiedBy ? 'text-[#F57B20]' : 'text-[#34D399]'}>
                        {!r.unlocked ? 'قفل' : r.closedForMaintenance ? 'بسته' : r.occupiedBy ? (r.operation === 'landing' ? 'فرود' : 'برخاست') : 'آزاد'}
                      </span>
                    </div>
                  </div>
                ))}
                <div className="rounded-xl bg-[#111E55]/85 p-2.5 border border-[#2E52CC]/30 text-xs">
                  <div className="flex items-center justify-between font-bold">
                    <span>بخش‌های اشغال تاکسی‌وی</span>
                    <span className="font-display text-sm text-[#FFD866] tabular-nums">
                      {formatPersianNumber(snap.occupiedEdgesCount)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Ground Service Fleet */}
              <div>
                <h3 className="text-xs font-bold text-[#AFC0E3] mb-2">ناوگان خودروهای خدماتی فرودگاه</h3>
                <div className="grid sm:grid-cols-3 gap-2">
                  {snap.vehicles.map((v) => (
                    <div key={v.id} className="rounded-xl bg-[#0F1B4C]/85 border border-[#F4F7FC]/10 p-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[#F4F7FC]">{VEHICLE_LABEL[v.kind]}</span>
                        <span className="text-[10px] text-white/50 tabular-nums">
                          {formatPersianNumber(v.completedTasks ?? 0)} مأموریت
                        </span>
                      </div>
                      <div className={`text-[10.5px] mt-0.5 ${v.state === 'idle' ? 'text-[#9FB2D8]' : 'text-[#20D4E6]'}`}>
                        {v.operationalStatusFa ?? VEHICLE_STATE_LABEL[v.state]}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'build' && (
            <div className="space-y-4">
              {/* Architectural terminal showcase banner */}
              <div className="relative h-24 sm:h-28 rounded-2xl overflow-hidden bg-gradient-to-l from-[#102057] to-[#0B1437] border border-[#F7B928]/45 shadow-lg">
                {!buildBannerFailed && (
                  <img
                    src={terminalBuildArtUrl}
                    alt="طرح توسعه ترمینال فرودگاه"
                    referrerPolicy="no-referrer"
                    onError={() => setBuildBannerFailed(true)}
                    className="w-full h-full object-cover"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-l from-[#0B1437]/94 via-[#0B1437]/62 to-transparent flex flex-col justify-center px-4">
                  <div className="text-xs sm:text-sm font-black text-[#FFD866] flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[#20D4E6]" />
                    <span>کارگاه ساخت‌وساز امپایر</span>
                  </div>
                  <p className="text-[11px] text-[#DCE6F5] mt-1 max-w-md leading-relaxed">
                    ساختمان‌های جدید را آزادانه روی زمین بچینید، جابجا کنید، با جرثقیل بسازید و تا حداکثر سطح ارتقا دهید.
                  </p>
                </div>
              </div>

              {/* Clash-style Builder Slots Header */}
              <div className="rounded-xl bg-[#0D1A4A]/92 border border-[#F7B928]/35 px-3 py-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1" dir="ltr">
                    {Array.from({ length: snap.buildersMax }).map((_, i) => {
                      const isFree = i < snap.buildersMax - snap.buildersBusy;
                      return (
                        <div
                          key={i}
                          title={isFree ? 'تیم ساخت آزاد' : 'در حال ساخت'}
                          className={`w-7 h-7 rounded-lg flex items-center justify-center border transition ${
                            isFree
                              ? 'bg-gradient-to-b from-[#FFE07A] to-[#F7B928] border-[#FFE8A3] text-[#1A1002] shadow-[0_0_8px_rgba(247,185,40,0.4)]'
                              : 'bg-[#14225C] border-white/15 text-[#9FB2D8]'
                          }`}
                        >
                          <Hammer className="w-3.5 h-3.5" />
                        </div>
                      );
                    })}
                  </div>
                  <div className="text-[11px] tabular-nums">
                    <div className="font-extrabold text-[#FFD866]">
                      {formatPersianNumber(Math.max(0, snap.buildersMax - snap.buildersBusy))}/{formatPersianNumber(snap.buildersMax)} تیم ساخت آزاد
                    </div>
                    <div className="text-[9.5px] text-[#AFC0E3]">
                      {formatPersianNumber(snap.placedBuildings.length)} سازه چیده‌شده
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {(Object.values(snap.collectors).some((v) => v >= 10) ||
                    snap.placedBuildings.some((b) => b.stored >= 8)) && (
                    <button
                      type="button"
                      onClick={onCollectAll}
                      className="h-8 px-2.5 rounded-lg bg-gradient-to-b from-[#5EEAD4] to-[#20D4E6] border-b-2 border-[#0E7490] active:translate-y-0.5 text-[#062229] text-[10px] font-black hover:brightness-105 transition whitespace-nowrap"
                    >
                      جمع‌آوری همه
                    </button>
                  )}
                  {snap.buildersMax < MAX_BUILDERS && (
                    <button
                      type="button"
                      onClick={onBuyBuilder}
                      className="h-8 px-2.5 rounded-lg bg-[#14225C] border border-[#67E8F9]/50 text-[#67E8F9] text-[10px] font-extrabold flex items-center gap-1 hover:bg-[#1E337F] transition whitespace-nowrap tabular-nums"
                    >
                      <Gem className="w-3 h-3" />
                      <span>
                        +۱ تیم ({formatPersianNumber(BUILDER_GEM_COSTS[snap.buildersMax + 1] ?? 300)})
                      </span>
                    </button>
                  )}
                </div>
              </div>

              {/* 4 Segmented Clash Build Shop Tabs */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 rounded-xl bg-[#070E28]/90 border border-white/10">
                {(
                  [
                    { id: 'free', label: 'ساخت آزاد', icon: Hammer },
                    { id: 'core', label: 'ساختمان‌های اصلی', icon: Building2 },
                    { id: 'runways', label: 'باند و تاکسی‌وی', icon: Plane },
                    { id: 'land', label: 'توسعه زمین', icon: Map },
                  ] as const
                ).map(({ id, label, icon: Icon }) => {
                  const active = buildSection === id;
                  const level2Hint = id === 'runways' && snap.level < 2;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setBuildSection(id)}
                      className={`h-9 rounded-lg text-[11px] font-extrabold flex items-center justify-center gap-1.5 transition whitespace-nowrap ${
                        active
                          ? 'bg-gradient-to-b from-[#FFE07A] to-[#F7B928] text-[#1A1002] border-b-2 border-[#9A5B06] shadow-md'
                          : level2Hint
                          ? 'text-[#9FB0D1]/80 hover:bg-white/5 hover:text-white'
                          : 'text-[#B8C7E6] hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span>{label}</span>
                      {level2Hint && (
                        <span
                          className={`text-[9px] font-black px-1.5 py-0.5 rounded-md ${
                            active
                              ? 'bg-[#1A1002]/20 text-[#1A1002]'
                              : 'bg-white/10 text-[#FFD866]'
                          }`}
                        >
                          سطح ۲
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* SUB-TAB 1: Free-Placeable Clash Buildings */}
              {buildSection === 'free' && (
                <div className="space-y-2.5">
                  <div className="text-[11px] text-[#AFC0E3] leading-relaxed">
                    هر سازه را انتخاب کنید تا با شبکه راهنمای سبز/قرمز در هر گوشه زمین‌های خود بچینید. بعد از ساخت می‌توانید آن را جابجا، ارتقا یا برداشت کنید.
                  </div>
                  <div className="grid sm:grid-cols-2 gap-2.5">
                    {PLACEABLE_BUILDING_DEFS.map((def) => {
                      const locked = snap.level < def.levelRequired;
                      const noBuilder = snap.buildersBusy >= snap.buildersMax;
                      const canAfford =
                        snap.credits >= def.baseCostCredits && snap.fuelReserves >= def.baseCostFuel;
                      const builtCount = snap.placedBuildings.filter((b) => b.kind === def.kind).length;
                      const artUrl = PLACED_BUILDING_ART[def.kind];
                      const artKey = `placed_${def.kind}`;

                      return (
                        <div
                          key={def.kind}
                          className="rounded-2xl p-2.5 border bg-[#101D52]/92 border-[#2E52CC]/45 hover:border-[#F7B928]/60 transition flex flex-col justify-between gap-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                        >
                          <div className="flex items-start gap-2.5">
                            <div
                              className="relative w-16 h-16 rounded-xl overflow-hidden shrink-0 border-2 shadow-md"
                              style={{
                                borderColor: `${def.accent}99`,
                                background: `linear-gradient(145deg, ${def.accent}44, #08102B)`,
                              }}
                            >
                              {artUrl && !failedArtKeys[artKey] ? (
                                <img
                                  src={artUrl}
                                  alt={def.nameFa}
                                  referrerPolicy="no-referrer"
                                  onError={() =>
                                    setFailedArtKeys((prev) => ({ ...prev, [artKey]: true }))
                                  }
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full flex flex-col items-center justify-center gap-0.5">
                                  <Hammer className="w-6 h-6" style={{ color: def.accent }} />
                                  <span
                                    className="text-[9.5px] font-black text-white/90 tabular-nums"
                                    dir="ltr"
                                  >
                                    {def.w}×{def.h}
                                  </span>
                                </div>
                              )}
                              <span
                                className="absolute bottom-0.5 left-0.5 px-1 py-0.5 rounded bg-[#08102B]/90 text-[9px] font-black text-[#DCE6F5] tabular-nums leading-none"
                                dir="ltr"
                              >
                                {def.w}×{def.h}
                              </span>
                            </div>

                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-xs font-black text-[#F4F7FC] truncate">
                                  {def.nameFa}
                                </span>
                                {builtCount > 0 && (
                                  <span className="text-[9.5px] font-bold text-[#67E8F9] tabular-nums shrink-0">
                                    ×{formatPersianNumber(builtCount)}
                                  </span>
                                )}
                              </div>
                              <div className="text-[10px] font-bold mt-0.5" style={{ color: def.accent }}>
                                {def.categoryFa}
                                {def.baseProdPerMin
                                  ? ` · +${formatPersianNumber(def.baseProdPerMin)}/دقیقه`
                                  : ''}
                              </div>
                              <p className="text-[10px] text-[#B8C7E6] mt-0.5 leading-snug line-clamp-2">
                                {def.shortDescFa}
                              </p>
                            </div>
                          </div>

                          {locked ? (
                            <div className="h-9 rounded-xl bg-[#08102B]/80 border border-white/10 text-[#9FB2D8] text-[11px] font-bold flex items-center justify-center gap-1.5">
                              <Lock className="w-3.5 h-3.5" />
                              <span>باز شدن در سطح {formatPersianNumber(def.levelRequired)}</span>
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={!canAfford || noBuilder}
                              onClick={() => onStartPlaceBuilding(def.kind)}
                              className="h-9 rounded-xl bg-gradient-to-b from-[#6EE7B7] via-[#10B981] to-[#059669] border-b-[3px] border-[#065F46] active:translate-y-0.5 active:border-b text-[#042318] text-[10.5px] font-black flex items-center justify-center gap-2 disabled:opacity-40 hover:brightness-105 transition tabular-nums whitespace-nowrap shadow-md"
                            >
                              <span>
                                {noBuilder ? 'تیم ساخت آزاد نیست' : `ساخت · ${formatPersianNumber(def.baseCostCredits)}`}
                              </span>
                              {!noBuilder && def.baseCostFuel > 0 && (
                                <span className="flex items-center gap-0.5">
                                  <Droplets className="w-3 h-3" />
                                  {formatPersianNumber(def.baseCostFuel)}
                                </span>
                              )}
                              {!noBuilder && (
                                <span className="flex items-center gap-0.5 opacity-85" dir="ltr">
                                  <Clock className="w-3 h-3" />
                                  {formatTimerShort(def.baseBuildSec)}
                                </span>
                              )}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* SUB-TAB 2: Core Clash-Style Evolving Buildings */}
              {buildSection === 'core' && (
                <div className="grid sm:grid-cols-2 gap-2.5">
                  {CLASH_BUILDING_DEFS.map((def) => {
                    const lvl = snap.buildingLevels[def.id] ?? 1;
                    const maxed = lvl >= def.maxLevel;
                    const job = snap.activeJobs.find((j) => j.buildingId === def.id);
                    const cost = getClashUpgradeCost(def, lvl);
                    const hqLocked = def.id !== 'hq' && lvl >= snap.hqLevel;
                    const noBuilder = !job && snap.buildersBusy >= snap.buildersMax;
                    const canAfford = snap.credits >= cost.credits && snap.fuelReserves >= cost.fuel;
                    const gemFinish = job ? getInstantFinishGems(job.durationSec) : 0;
                    const artUrl = CORE_BUILDING_ART[def.id];
                    const artKey = `core_${def.id}`;

                    return (
                      <div
                        key={def.id}
                        className={`rounded-2xl p-2.5 border flex flex-col justify-between gap-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] ${
                          job
                            ? 'bg-[#261D0D]/88 border-[#F7B928]/65'
                            : 'bg-[#101D52]/92 border-[#2E52CC]/45'
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          <div
                            className="relative w-16 h-16 rounded-xl overflow-hidden shrink-0 border-2 shadow-md"
                            style={{
                              borderColor: `${def.accent}AA`,
                              background: `linear-gradient(145deg, ${def.accent}33, #08102B)`,
                            }}
                          >
                            {artUrl && !failedArtKeys[artKey] ? (
                              <img
                                src={artUrl}
                                alt={def.nameFa}
                                referrerPolicy="no-referrer"
                                onError={() =>
                                  setFailedArtKeys((prev) => ({ ...prev, [artKey]: true }))
                                }
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center">
                                <Star className="w-6 h-6" style={{ color: def.accent }} />
                              </div>
                            )}
                            <span
                              className="absolute bottom-0.5 right-0.5 px-1.5 py-0.5 rounded bg-[#08102B]/90 text-[9.5px] font-black text-[#FFD866] tabular-nums leading-none"
                            >
                              {formatPersianNumber(lvl)}
                            </span>
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="text-xs font-black text-[#F4F7FC] truncate">
                                {def.nameFa}
                              </span>
                              <span className="text-[10.5px] font-bold text-[#FFD866] tabular-nums whitespace-nowrap">
                                {formatPersianNumber(lvl)}/{formatPersianNumber(def.maxLevel)}
                              </span>
                            </div>
                            <p className="text-[10px] text-[#B8C7E6] mt-0.5 leading-snug line-clamp-2">
                              {def.shortDescFa}
                            </p>
                            <div className="flex items-center gap-0.5 mt-1.5" dir="ltr">
                              {Array.from({ length: def.maxLevel }).map((_, i) => (
                                <span
                                  key={i}
                                  className="h-1 flex-1 rounded-sm"
                                  style={{
                                    backgroundColor:
                                      i < lvl ? def.accent : 'rgba(255,255,255,0.12)',
                                  }}
                                />
                              ))}
                            </div>
                          </div>
                        </div>

                        {job ? (
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-[10px] tabular-nums">
                              <span className="text-[#FFD866] font-extrabold">در حال ساخت...</span>
                              <span className="font-display text-[#20D4E6] font-black" dir="ltr">
                                {formatTimerShort(job.durationSec)}
                              </span>
                            </div>
                            <div className="h-2 bg-[#060C22] rounded-full overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-l from-[#20D4E6] via-[#34D399] to-[#F7B928]"
                                style={{
                                  width: `${Math.round(
                                    Math.max(
                                      5,
                                      Math.min(
                                        100,
                                        (1 - job.durationSec / Math.max(1, job.totalSec)) * 100
                                      )
                                    )
                                  )}%`,
                                }}
                              />
                            </div>
                            <button
                              type="button"
                              disabled={snap.gems < gemFinish}
                              onClick={() => onInstantFinishJob(job.id)}
                              className="w-full h-9 rounded-xl bg-gradient-to-b from-[#5EEAD4] to-[#0891B2] border-b-[3px] border-[#155E75] active:translate-y-0.5 active:border-b text-[#062229] text-[10.5px] font-black flex items-center justify-center gap-1 disabled:opacity-40 whitespace-nowrap tabular-nums"
                            >
                              <Gem className="w-3.5 h-3.5" />
                              <span>تکمیل فوری ({formatPersianNumber(gemFinish)})</span>
                            </button>
                          </div>
                        ) : maxed ? (
                          <div className="h-9 rounded-xl bg-[#34D399]/18 border border-[#34D399]/35 text-[#6EE7B7] text-[11px] font-extrabold flex items-center justify-center gap-1">
                            <Check className="w-3.5 h-3.5" />
                            <span>حداکثر سطح</span>
                          </div>
                        ) : hqLocked ? (
                          <div className="h-9 rounded-xl bg-[#08102B]/75 border border-[#F57B20]/35 text-[#FDBA74] text-[10px] font-bold flex items-center justify-center gap-1">
                            <Lock className="w-3 h-3" />
                            <span>نیاز به HQ سطح {formatPersianNumber(lvl + 1)}</span>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={!canAfford || noBuilder}
                            onClick={() => onStartBuildingUpgrade(def.id)}
                            className="h-9 rounded-xl bg-gradient-to-b from-[#FFE07A] via-[#F7B928] to-[#E58A10] border-b-[3px] border-[#9A5B06] active:translate-y-0.5 active:border-b text-[#1A1002] text-[10.5px] font-black flex items-center justify-center gap-1.5 disabled:opacity-35 hover:brightness-105 transition tabular-nums whitespace-nowrap"
                          >
                            <span>{formatPersianNumber(cost.credits)} اعتبار</span>
                            {cost.fuel > 0 && (
                              <span className="flex items-center gap-0.5">
                                <Droplets className="w-3 h-3" />
                                {formatPersianNumber(cost.fuel)}
                              </span>
                            )}
                            <span dir="ltr">· {formatTimerShort(cost.durationSec)}</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* SUB-TAB 3: Runway Construction & Management + Taxiway Builder */}
              {buildSection === 'runways' && (
              <div className="rounded-xl p-3.5 bg-[#0E1B4D]/88 border border-[#20D4E6]/35 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-extrabold text-[#67E8F9]">
                      احداث باند جدید و شبکه تاکسی‌وی
                    </div>
                    <p className="text-[10px] text-[#B8C7E6] mt-0.5">
                      باندهای جدید کاملاً عملیاتی هستند و به‌صورت خودکار به شبکه تاکسی‌وی متصل می‌شوند.
                    </p>
                  </div>
                  <span className="text-[10px] font-bold text-[#FFD866] tabular-nums">
                    {formatPersianNumber(snap.runways.filter((r) => r.unlocked).length)} باند فعال ·{' '}
                    {formatPersianNumber(snap.customTaxiways.length)} تاکسی‌وی جدید
                  </span>
                </div>

                {/* Runway Category Selector */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {RUNWAY_CATEGORY_DEFS.map((def) => {
                    const locked = snap.level < def.levelRequired;
                    const active = rwyCat === def.category;
                    return (
                      <button
                        key={def.category}
                        type="button"
                        disabled={locked}
                        onClick={() => {
                          setRwyCat(def.category);
                          setRwyLen(def.defaultLen);
                        }}
                        className={`rounded-xl p-2 text-right border transition disabled:opacity-40 ${
                          active
                            ? 'bg-[#20D4E6]/18 border-[#20D4E6] text-white'
                            : 'bg-[#08102B]/70 border-white/10 text-[#C6D4F0] hover:border-[#20D4E6]/45'
                        }`}
                      >
                        <div className="text-[10.5px] font-extrabold">{def.nameFa}</div>
                        <div className="text-[9.5px] text-[#FFD866] mt-0.5 tabular-nums">
                          {locked
                            ? `سطح ${formatPersianNumber(def.levelRequired)}`
                            : `${formatPersianNumber(def.minLen)} تا ${formatPersianNumber(def.maxLen)} تایل`}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Controls: Orientation, Surface, Length Slider, Place Button */}
                <div className="grid sm:grid-cols-3 gap-2.5 items-center bg-[#08102B]/60 rounded-xl p-2.5 border border-white/10">
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setRwyOrient('EW')}
                      className={`flex-1 h-8 rounded-lg text-[10px] font-bold border whitespace-nowrap ${
                        rwyOrient === 'EW'
                          ? 'bg-[#F7B928] text-[#0B1437] border-[#F7B928]'
                          : 'bg-white/5 text-white/80 border-white/12'
                      }`}
                    >
                      شرقی-غربی
                    </button>
                    <button
                      type="button"
                      onClick={() => setRwyOrient('NS')}
                      className={`flex-1 h-8 rounded-lg text-[10px] font-bold border whitespace-nowrap ${
                        rwyOrient === 'NS'
                          ? 'bg-[#F7B928] text-[#0B1437] border-[#F7B928]'
                          : 'bg-white/5 text-white/80 border-white/12'
                      }`}
                    >
                      شمالی-جنوبی
                    </button>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] text-[#C6D4F0] tabular-nums">
                      <span>طول باند</span>
                      <span className="font-bold text-[#FFD866]">{formatPersianNumber(rwyLen)} تایل</span>
                    </div>
                    <input
                      type="range"
                      min={selectedRwyDef.minLen}
                      max={selectedRwyDef.maxLen}
                      step={2}
                      value={rwyLen}
                      onChange={(e) => setRwyLen(Number(e.target.value))}
                      className="w-full accent-[#20D4E6]"
                    />
                  </div>

                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setRwySurface((s) => (s === 'asphalt' ? 'concrete' : 'asphalt'))}
                      className="h-8 px-2.5 rounded-lg bg-white/8 border border-white/15 text-[10px] font-bold text-[#E2E8F0] whitespace-nowrap"
                    >
                      {rwySurface === 'concrete' ? 'روکش بتن' : 'روکش آسفالت'}
                    </button>
                    <button
                      type="button"
                      disabled={snap.level < selectedRwyDef.levelRequired || snap.credits < rwyEstCost}
                      onClick={() => onStartPlaceRunway(rwyCat, rwyOrient, rwyLen, rwySurface)}
                      className="flex-1 h-8 px-2 rounded-lg bg-gradient-to-l from-[#14A6BE] to-[#20D4E6] text-[#0B1437] text-[10px] font-extrabold disabled:opacity-35 whitespace-nowrap tabular-nums"
                    >
                      جای‌گذاری · {formatPersianNumber(rwyEstCost)}
                    </button>
                  </div>
                </div>

                {/* Taxiway Builder Launchers */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-bold text-[#9FB2D8] ml-1">ساخت تاکسی‌وی:</span>
                  {(
                    [
                      ['straight', 'مستقیم'],
                      ['high_speed', 'خروجی سریع'],
                      ['hold', 'نقطه انتظار'],
                      ['apron_link', 'اتصال رمپ'],
                    ] as const
                  ).map(([kind, label]) => (
                    <button
                      key={kind}
                      type="button"
                      onClick={() => onStartPlaceTaxiway(kind)}
                      className="h-7 px-2.5 rounded-lg border border-[#F7B928]/35 bg-[#F7B928]/12 text-[10px] font-bold text-[#FFE082] hover:bg-[#F7B928]/24 whitespace-nowrap transition"
                    >
                      + {label}
                    </button>
                  ))}
                </div>

                {/* Active Runways Management List */}
                <div className="space-y-2 pt-1 border-t border-white/10">
                  {snap.runways
                    .filter((r) => r.unlocked)
                    .map((r) => {
                      const len =
                        r.orientation === 'NS'
                          ? Math.round((r.yEnd ?? r.y + 18) - (r.yStart ?? r.y))
                          : Math.round(r.xEnd - r.xStart);
                      const modeLabel =
                        (r.assignmentMode ?? 'both') === 'both'
                          ? 'هر دو'
                          : r.assignmentMode === 'landing'
                          ? 'فقط فرود'
                          : 'فقط برخاست';
                      const statusLabel = r.closedForMaintenance
                        ? 'بسته'
                        : r.occupiedBy
                        ? 'اشغال'
                        : 'آزاد';
                      const statusTone = r.closedForMaintenance
                        ? 'text-red-300 bg-red-500/20'
                        : r.occupiedBy
                        ? 'text-amber-200 bg-amber-500/20'
                        : 'text-emerald-300 bg-emerald-500/20';

                      return (
                        <div
                          key={r.id}
                          className="rounded-xl p-2.5 bg-[#08102B]/75 border border-white/10 flex flex-wrap items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-display font-bold text-xs text-white" dir="ltr">
                              {r.label}
                            </span>
                            <span className={`px-2 py-0.5 rounded-md text-[9.5px] font-bold ${statusTone}`}>
                              {statusLabel}
                            </span>
                            <span className="text-[10px] text-[#AFC0E3] tabular-nums">
                              {formatPersianNumber(len)} تایل · نور {formatPersianNumber(r.lightingLevel ?? 1)}/۳ ·{' '}
                              {r.surface === 'concrete' ? 'بتن' : 'آسفالت'}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onCycleRunwayAssignment(r.id)}
                              className="h-7 px-2 rounded-lg bg-white/8 text-[9.5px] font-bold text-[#67E8F9] hover:bg-white/15 whitespace-nowrap"
                            >
                              {modeLabel}
                            </button>
                            <button
                              type="button"
                              onClick={() => onExtendRunway(r.id)}
                              className="h-7 px-2 rounded-lg bg-[#20D4E6]/18 text-[9.5px] font-bold text-[#67E8F9] hover:bg-[#20D4E6]/30 whitespace-nowrap"
                            >
                              +۴ تایل
                            </button>
                            <button
                              type="button"
                              disabled={(r.lightingLevel ?? 1) >= 3}
                              onClick={() => onUpgradeRunwayLighting(r.id)}
                              className="h-7 px-2 rounded-lg bg-[#F7B928]/18 text-[9.5px] font-bold text-[#FFE082] hover:bg-[#F7B928]/30 disabled:opacity-35 whitespace-nowrap"
                            >
                              ارتقای نور
                            </button>
                            <button
                              type="button"
                              onClick={() => onToggleRunwaySurface(r.id)}
                              className="h-7 px-2 rounded-lg bg-white/8 text-[9.5px] font-bold text-white/80 hover:bg-white/15 whitespace-nowrap"
                            >
                              روکش
                            </button>
                            <button
                              type="button"
                              onClick={() => onToggleRunwayClosed(r.id)}
                              className={`h-7 px-2 rounded-lg text-[9.5px] font-bold whitespace-nowrap ${
                                r.closedForMaintenance
                                  ? 'bg-emerald-500/25 text-emerald-200'
                                  : 'bg-red-500/20 text-red-200'
                              }`}
                            >
                              {r.closedForMaintenance ? 'بازگشایی' : 'تعمیرات'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
              )}

              {/* SUB-TAB 4: Purchasable Expansion Land Parcels & Facilities */}
              {buildSection === 'land' && (
              <>
              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#FFD866] mb-2">
                  <Map className="w-4 h-4 text-[#20D4E6]" />
                  <span>تملک زمین‌های توسعه اطراف فرودگاه</span>
                </div>
                <div className="grid sm:grid-cols-3 gap-2.5">
                  {LAND_EXPANSION_DEFS.map((land) => {
                    const owned = snap.unlockedLand.includes(land.id);
                    const levelLocked = snap.level < land.levelRequired;
                    const canBuy = !owned && !levelLocked && snap.credits >= land.cost;
                    return (
                      <div
                        key={land.id}
                        className={`rounded-xl p-3 border flex flex-col justify-between gap-2 ${
                          owned
                            ? 'bg-[#0E2F35]/75 border-[#34D399]/50'
                            : 'bg-[#111E55]/90 border-[#F7B928]/30'
                        }`}
                      >
                        <div>
                          <div className="text-xs font-extrabold text-[#F4F7FC]">{land.nameFa}</div>
                          <p className="text-[10px] text-[#B8C7E6] mt-1 leading-relaxed">{land.descFa}</p>
                          <div className="text-[10px] font-semibold text-[#20D4E6] mt-1.5">{land.effectFa}</div>
                        </div>
                        {owned ? (
                          <div className="h-8 rounded-lg bg-[#34D399]/18 text-[#6EE7B7] text-[11px] font-bold flex items-center justify-center gap-1">
                            <Check className="w-3.5 h-3.5" />
                            <span>تملک شده</span>
                          </div>
                        ) : levelLocked ? (
                          <div className="h-8 rounded-lg bg-[#08102B]/70 text-[#9FB2D8] text-[11px] font-semibold flex items-center justify-center gap-1">
                            <Lock className="w-3.5 h-3.5" />
                            <span>سطح {formatPersianNumber(land.levelRequired)}</span>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={!canBuy}
                            onClick={() => onPurchaseLand(land)}
                            className="h-8 rounded-lg bg-gradient-to-l from-[#14A6BE] to-[#20D4E6] text-[#0B1437] text-[11px] font-extrabold disabled:opacity-35 hover:brightness-110 transition tabular-nums"
                          >
                            خرید · {formatPersianNumber(land.cost)}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold text-[#AFC0E3] mb-2">ساخت‌وساز و ارتقای تأسیسات</h3>
                <div className="grid sm:grid-cols-2 gap-3">
                  {UPGRADE_DEFS.map((def) => {
                    const lvl = snap.upgrades[def.id] ?? 0;
                    const maxed = lvl >= def.maxLevel;
                    const cost = Math.round(def.cost * Math.pow(1.45, lvl));
                    const levelLocked = snap.level < def.levelRequired;
                    const canBuy = !maxed && !levelLocked && snap.credits >= cost;

                    return (
                      <div
                        key={def.id}
                        className={`rounded-xl p-3 border flex flex-col justify-between gap-2 ${
                          maxed
                            ? 'bg-[#10234A]/65 border-[#20D4E6]/40'
                            : 'bg-[#111E55]/85 border-[#2E52CC]/35'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-bold text-[#F4F7FC]">{def.nameFa}</span>
                            <span className="text-[11px] text-[#20D4E6] tabular-nums whitespace-nowrap">
                              {formatPersianNumber(lvl)}/{formatPersianNumber(def.maxLevel)}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#B8C7E6] mt-1 leading-relaxed">
                            {def.shortDescFa}
                          </p>
                          <div className="text-[11px] font-semibold text-[#FFD866] mt-1.5">
                            {def.effectFa}
                          </div>
                        </div>

                        {maxed ? (
                          <div className="h-9 rounded-lg bg-[#20D4E6]/15 text-[#20D4E6] text-xs font-bold flex items-center justify-center gap-1">
                            <Check className="w-4 h-4" />
                            <span>فعال و تکمیل شده</span>
                          </div>
                        ) : levelLocked ? (
                          <div className="h-9 rounded-lg bg-[#08102B]/70 text-[#9FB2D8] text-xs font-semibold flex items-center justify-center gap-1">
                            <Lock className="w-3.5 h-3.5" />
                            <span>نیاز به سطح {formatPersianNumber(def.levelRequired)}</span>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={!canBuy}
                            onClick={() => onPurchaseUpgrade(def)}
                            className="h-9 rounded-lg bg-gradient-to-l from-[#F57B20] to-[#F7B928] text-[#0B1437] text-xs font-extrabold disabled:opacity-35 hover:brightness-110 transition tabular-nums"
                          >
                            ساخت · {formatPersianNumber(cost)} اعتبار
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
              </>
              )}
            </div>
          )}

          {activeTab === 'empire' && (
            <EmpirePanel
              snap={snap}
              onUpgradeStaff={onUpgradeStaff}
              onSetStaffShift={onSetStaffShift}
              onUpgradeTransit={onUpgradeTransit}
              onSelectTheme={onSelectTheme}
              onRenameRunway={onRenameRunway}
              onSetTerminalName={onSetTerminalName}
              onUpdateAirline={onUpdateAirline}
              onBuyFleet={onBuyFleet}
              onUnlockRoute={onUnlockRoute}
              onStartSeasonal={onStartSeasonal}
            />
          )}

          {activeTab === 'economy' && (
            <div className="space-y-4">
              {/* Live Airport Performance Rating */}
              <div className="rounded-xl bg-[#111E55]/90 border border-[#F7B928]/35 p-3">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#F4F7FC]/10">
                  <div>
                    <h3 className="text-xs font-bold text-[#FFD866]">رتبه عملکرد واقعی فرودگاه</h3>
                    <p className="text-[11px] text-[#AFC0E3] mt-0.5">{snap.rating.summaryFa}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Star className="w-5 h-5 text-[#F7B928] fill-current" />
                    <span className="font-display text-2xl font-extrabold text-[#FFD866] tabular-nums">
                      {snap.rating.stars.toFixed(1)}
                    </span>
                    <span className="text-xs text-[#AFC0E3] tabular-nums">({formatPersianNumber(snap.rating.overall)}٪)</span>
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2.5 text-[11px]">
                  {[
                    { label: 'به‌موقع بودن', val: snap.rating.onTimeScore },
                    { label: 'رضایت مسافر', val: snap.rating.passengerScore },
                    { label: 'تکمیل سرویس', val: snap.rating.serviceScore },
                    { label: 'سلامت فنی', val: snap.rating.maintenanceScore },
                    { label: 'بهره‌وری ظرفیت', val: snap.rating.efficiencyScore },
                  ].map((f) => (
                    <div key={f.label} className="text-center">
                      <div className="text-[#9FB2D8]">{f.label}</div>
                      <div className="font-display text-base font-bold text-[#20D4E6] tabular-nums">
                        {formatPersianNumber(f.val)}٪
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Daily Finance Summary */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div className="rounded-xl bg-[#111E55]/85 p-2.5 text-center">
                  <div className="text-[11px] text-[#9FB2D8]">روز {formatPersianNumber(snap.dailyFinance.day)} · درآمد</div>
                  <div className="font-display text-lg font-extrabold text-[#20D4E6] tabular-nums mt-0.5">
                    +{formatPersianNumber(snap.dailyFinance.revenue)}
                  </div>
                </div>
                <div className="rounded-xl bg-[#111E55]/85 p-2.5 text-center">
                  <div className="text-[11px] text-[#9FB2D8]">هزینه روزانه</div>
                  <div className="font-display text-lg font-extrabold text-[#F57B20] tabular-nums mt-0.5">
                    -{formatPersianNumber(snap.dailyFinance.expenses)}
                  </div>
                </div>
                <div className="rounded-xl bg-[#111E55]/85 p-2.5 text-center">
                  <div className="text-[11px] text-[#9FB2D8]">سود امروز</div>
                  <div className="font-display text-lg font-extrabold text-[#FFD866] tabular-nums mt-0.5">
                    {formatPersianNumber(snap.dailyFinance.profit)}
                  </div>
                </div>
                <div className="rounded-xl bg-[#111E55]/85 p-2.5 text-center">
                  <div className="text-[11px] text-[#9FB2D8]">سود کل دفتر</div>
                  <div className="font-display text-lg font-extrabold text-[#34D399] tabular-nums mt-0.5">
                    {formatPersianNumber(totalRev - totalExp)}
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold text-[#AFC0E3] mb-2">تاریخچه آخرین پروازها (بلیت · بار · نگهداری)</h3>
                {snap.ledger.length === 0 ? (
                  <div className="text-xs text-[#9FB2D8] text-center py-6">
                    هنوز پروازی تکمیل نشده است. پس از اولین برخاست، صورت‌حساب اینجا ثبت می‌شود.
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {snap.ledger.map((tx) => (
                      <div
                        key={tx.id}
                        className="rounded-xl bg-[#0F1B4C]/85 border border-[#F4F7FC]/10 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <span className="font-display font-bold text-[#F4F7FC]" dir="ltr">
                            {tx.flightNumber}
                          </span>
                          <span className="text-[#9FB2D8] mx-1.5">·</span>
                          <span className="text-[#CBD6EC]">
                            {tx.destinationFa} · {formatPersianNumber(tx.passengers)} مسافر · بار {tx.cargoTons} تن
                          </span>
                          {tx.delayed && <span className="text-[#F57B20] mr-1.5 text-[10px]">(با تأخیر)</span>}
                          {(tx.safetyFine ?? 0) > 0 && (
                            <span className="text-rose-400 mr-1.5 text-[10px]">(جریمه ایمنی)</span>
                          )}
                        </div>
                        <span
                          className={`font-display text-base font-extrabold tabular-nums whitespace-nowrap ${
                            tx.netProfit < 0 ? 'text-rose-400' : 'text-[#FFD866]'
                          }`}
                        >
                          {tx.netProfit >= 0 ? '+' : ''}
                          {formatPersianNumber(tx.netProfit)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'missions' && (
            <div className="space-y-2.5">
              {MISSION_DEFS.map((m) => {
                const current = Math.min(m.target, getMissionMetric(m.metric));
                const claimed = snap.claimedMissions.includes(m.id);
                const done = current >= m.target;
                const pct = Math.round((current / m.target) * 100);

                return (
                  <div
                    key={m.id}
                    className={`rounded-xl p-3 border flex items-center justify-between gap-3 ${
                      claimed
                        ? 'bg-[#0E1B43]/60 border-[#F4F7FC]/10 opacity-75'
                        : done
                        ? 'bg-[#173068] border-[#20D4E6]/65'
                        : 'bg-[#111E55]/85 border-[#2E52CC]/30'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs sm:text-sm font-bold text-[#F4F7FC]">{m.titleFa}</span>
                        <span className="text-[11px] text-[#FFD866] tabular-nums whitespace-nowrap">
                          +{formatPersianNumber(m.rewardCredits)}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#AFC0E3] mt-0.5">{m.descFa}</p>
                      <div className="mt-2 flex items-center gap-2">
                        <div className="flex-1 h-1.5 bg-[#08102B] rounded-full overflow-hidden">
                          <div className="h-full bg-[#20D4E6]" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="text-[10px] text-[#CBD6EC] tabular-nums whitespace-nowrap">
                          {formatPersianNumber(current)} / {formatPersianNumber(m.target)}
                        </span>
                      </div>
                    </div>

                    {claimed ? (
                      <div className="px-3 h-8 rounded-lg bg-[#20D4E6]/15 text-[#20D4E6] text-xs font-bold flex items-center gap-1 shrink-0">
                        <Check className="w-3.5 h-3.5" />
                        <span>دریافت شد</span>
                      </div>
                    ) : done ? (
                      <button
                        type="button"
                        onClick={() => onClaimMission(m.id)}
                        className="px-3 h-9 rounded-lg bg-gradient-to-l from-[#14A6BE] to-[#20D4E6] text-[#0B1437] text-xs font-extrabold shrink-0 hover:brightness-110 transition"
                      >
                        دریافت جایزه
                      </button>
                    ) : (
                      <div className="text-[11px] text-[#9FB2D8] shrink-0">در جریان</div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === 'account' && profile && (
            <AccountProfilePanel
              profile={profile}
              snap={snap}
              syncStatus={syncStatus}
              lastLocalSaveAtMs={lastLocalSaveAtMs}
              cloudStatusMessageFa={cloudStatusMessageFa}
              cloudProviderNameFa={cloudProviderNameFa}
              isCloudEnabled={isCloudEnabled}
              initialSection={initialAccountSection}
              onSaveProfile={onSaveProfile}
              onChangePassword={onChangePassword}
              onRegenerateRecoveryCode={onRegenerateRecoveryCode}
              onDownloadRecoveryCode={onDownloadRecoveryCode}
              onEvaluatePasswordStrength={onEvaluatePasswordStrength}
              onExportBackup={onExportBackup}
              onVerifyBackup={onVerifyBackup}
              onConfirmRestoreBackup={onConfirmRestoreBackup}
              onLogout={onLogout}
              onDeleteLocalAccount={onDeleteLocalAccount}
              onManualSave={onManualSave}
            />
          )}

          {activeTab === 'settings' && (
            <div className="space-y-4 text-sm">
              {profile && onOpenAccount && (
                <div className="rounded-xl bg-[#111E55]/90 border border-[#F7B928]/35 p-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#FFD866]">حساب، امنیت و رمز عبور</div>
                      <div dir="ltr" className="font-mono text-[11px] text-[#DCE6F5] mt-0.5 truncate text-right">
                        {profile.username}
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-md bg-[#1D2842] border border-[#F7B928]/30 text-[10px] font-bold text-[#FFE082]">
                      {isCloudEnabled ? 'متصل به ابر' : 'حساب محلی'}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => onOpenAccount('profile')}
                      className="h-8 rounded-lg bg-[#223B9E] text-[#F4F7FC] text-[11px] font-bold hover:bg-[#2E52CC] transition"
                    >
                      پروفایل حساب
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenAccount('security')}
                      className="h-8 rounded-lg bg-[#145E78] text-[#67E8F9] text-[11px] font-bold hover:bg-[#197A9C] transition"
                    >
                      تغییر رمز و بازیابی
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenAccount('backup')}
                      className="h-8 rounded-lg bg-[#1B336B] text-[#FFD866] text-[11px] font-bold hover:bg-[#24428A] transition"
                    >
                      پشتیبان‌گیری
                    </button>
                  </div>
                </div>
              )}
              <div className="rounded-xl bg-[#111E55]/80 p-3 flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-[#F4F7FC]">صدای محیط فرودگاه و آب‌وهوا</div>
                  <div className="text-[10px] text-[#AFC0E3]">پخش نرم صدای باران، باد، برف و فضای ترمینال</div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSettings({ ambientEnabled: !(snap.settings.ambientEnabled ?? true) })
                  }
                  className={`h-8 px-3 rounded-lg text-xs font-extrabold transition ${
                    (snap.settings.ambientEnabled ?? true)
                      ? 'bg-[#20D4E6] text-[#0B1437]'
                      : 'bg-[#08102B] text-[#9FB2D8] border border-white/15'
                  }`}
                >
                  {(snap.settings.ambientEnabled ?? true) ? 'روشن' : 'خاموش'}
                </button>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="rounded-xl bg-[#111E55]/80 p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold">افکت‌های صوتی</span>
                    <button
                      type="button"
                      onClick={() => onUpdateSettings({ sfxEnabled: !snap.settings.sfxEnabled })}
                      className={`h-7 px-3 rounded-lg text-xs font-bold transition ${
                        snap.settings.sfxEnabled
                          ? 'bg-[#20D4E6] text-[#0B1437]'
                          : 'bg-[#08102B] text-[#9FB2D8]'
                      }`}
                    >
                      {snap.settings.sfxEnabled ? 'روشن' : 'خاموش'}
                    </button>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={snap.settings.sfxVolume}
                    onChange={(e) => onUpdateSettings({ sfxVolume: Number(e.target.value) })}
                    className="w-full accent-[#20D4E6]"
                  />
                </div>

                <div className="rounded-xl bg-[#111E55]/80 p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold">موسیقی پس‌زمینه</span>
                    <button
                      type="button"
                      onClick={() => onUpdateSettings({ musicEnabled: !snap.settings.musicEnabled })}
                      className={`h-7 px-3 rounded-lg text-xs font-bold transition ${
                        snap.settings.musicEnabled
                          ? 'bg-[#F7B928] text-[#0B1437]'
                          : 'bg-[#08102B] text-[#9FB2D8]'
                      }`}
                    >
                      {snap.settings.musicEnabled ? 'روشن' : 'خاموش'}
                    </button>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={snap.settings.musicVolume}
                    onChange={(e) => onUpdateSettings({ musicVolume: Number(e.target.value) })}
                    className="w-full accent-[#F7B928]"
                  />
                </div>
              </div>

              <div className="rounded-xl bg-[#111E55]/80 p-3">
                <div className="text-xs font-bold mb-2">کیفیت گرافیک (بهینه‌سازی برای موبایل)</div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'high', label: 'بالا' },
                      { id: 'balanced', label: 'متعادل' },
                      { id: 'performance', label: 'عملکرد' },
                    ] as { id: GraphicsQuality; label: string }[]
                  ).map((q) => (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => onUpdateSettings({ quality: q.id })}
                      className={`h-9 rounded-lg text-xs font-bold transition ${
                        snap.settings.quality === q.id
                          ? 'bg-[#F7B928] text-[#0B1437]'
                          : 'bg-[#08102B] text-[#CBD6EC]'
                      }`}
                    >
                      {q.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Phase 8: Airport Operations → 3-Mode Flight Permission Control */}
              <div className="rounded-xl bg-[#111E55]/90 border border-[#20D4E6]/35 p-3 space-y-3">
                <div>
                  <div className="text-xs font-bold text-[#67E8F9]">
                    عملیات فرودگاه ← کنترل مجوز پرواز
                  </div>
                  <div className="text-[11px] text-[#AFC0E3] mt-0.5">
                    {FLIGHT_CONTROL_MODE_META[snap.flightControlMode].descFa}
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['auto', 'semi_auto', 'manual'] as FlightControlMode[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() =>
                        onSetFlightControlMode
                          ? onSetFlightControlMode(m)
                          : onUpdateSettings({ flightControlMode: m })
                      }
                      className={`h-9 rounded-lg text-[11px] font-bold transition ${
                        snap.flightControlMode === m
                          ? 'bg-[#20D4E6] text-[#0B1437]'
                          : 'bg-[#08102B] text-[#CBD6EC] hover:text-white'
                      }`}
                    >
                      {FLIGHT_CONTROL_MODE_META[m].shortFa}
                    </button>
                  ))}
                </div>

                {snap.flightControlMode !== 'auto' && (
                  <div className="grid sm:grid-cols-3 gap-1.5 pt-1 border-t border-white/10">
                    {(
                      [
                        { key: 'requireArrivalApproval', label: 'تأیید ورود' },
                        { key: 'requireRunwayApproval', label: 'تأیید باند' },
                        { key: 'requireDepartureApproval', label: 'تأیید خروج' },
                      ] as { key: keyof ManualClearancePrefs; label: string }[]
                    ).map((item) => {
                      const active = snap.manualClearancePrefs[item.key];
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() =>
                            onUpdateManualClearancePrefs
                              ? onUpdateManualClearancePrefs({ [item.key]: !active })
                              : onUpdateSettings({
                                  manualClearancePrefs: {
                                    ...snap.manualClearancePrefs,
                                    [item.key]: !active,
                                  },
                                })
                          }
                          className={`h-8 rounded-lg text-[10.5px] font-bold border transition ${
                            active
                              ? 'bg-[#1D3382] border-[#F7B928] text-[#FFD866]'
                              : 'bg-[#08102B] border-white/10 text-[#9FB2D8]'
                          }`}
                        >
                          {item.label}: {active ? 'دستی' : 'خودکار'}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={onManualSave}
                  className="flex-1 h-10 rounded-xl bg-[#223B9E] text-[#F4F7FC] text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-[#2B49BD] transition"
                >
                  <Save className="w-4 h-4" />
                  <span>ذخیره دستی</span>
                </button>
                <button
                  type="button"
                  onClick={onResetSave}
                  className="h-10 px-4 rounded-xl bg-[#3D1B2A] border border-[#F57B20]/40 text-[#FFD0B5] text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-[#522437] transition"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>پاک‌سازی ذخیره</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
