import React, { useState } from 'react';
import {
  AlertTriangle,
  PlaneLanding,
  PlaneTakeoff,
  Star,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import {
  AIRCRAFT_SPECS,
  Aircraft,
  BaggageStage,
  Gate,
  RoutePreference,
  Runway,
  formatPersianNumber,
} from '../game/types';

interface AircraftInspectorProps {
  aircraft: Aircraft;
  gates: Gate[];
  runways: Runway[];
  credits: number;
  onAssign: (aircraftId: string, runwayId: string, gateId: string, routePref: RoutePreference) => void;
  onBoost: (aircraftId: string) => void;
  onMaintenance: (aircraftId: string) => void;
  onTogglePriority: (aircraftId: string) => void;
  onDepart: (aircraftId: string, runwayId: string) => void;
  onAuthorizeRunway?: (aircraftId: string, runwayId?: string) => void;
  onToggleHold?: (aircraftId: string) => void;
  onDeice?: (aircraftId: string) => void;
  onClose: () => void;
}

const SERVICE_ROWS: { key: keyof Aircraft['services']; label: string; color: string }[] = [
  { key: 'passengers_out', label: 'تخلیه مسافران', color: '#20D4E6' },
  { key: 'baggage', label: 'تخلیه و بارگیری بار', color: '#F57B20' },
  { key: 'refuel', label: 'سوخت‌رسانی', color: '#F7B928' },
  { key: 'cabin', label: 'سرویس کابین و پذیرایی', color: '#60A5FA' },
  { key: 'passengers_in', label: 'سوار کردن مسافران', color: '#34D399' },
];

const BAGGAGE_STAGE_LABEL: Record<BaggageStage, string> = {
  pending: 'در انتظار خودرو',
  unloading: 'در حال تخلیه',
  sorting: 'تفکیک بار',
  loading: 'بارگیری خروجی',
  done: 'تکمیل شد',
};

export const AircraftInspector: React.FC<AircraftInspectorProps> = ({
  aircraft,
  gates,
  runways,
  credits,
  onAssign,
  onBoost,
  onMaintenance,
  onTogglePriority,
  onDepart,
  onAuthorizeRunway,
  onToggleHold,
  onDeice,
  onClose,
}) => {
  const unlockedRunways = runways.filter((r) => r.unlocked);
  const compatibleGates = gates.filter(
    (g) => g.unlocked && !g.occupiedBy && !g.reservedBy && g.allowedCategories.includes(aircraft.category)
  );
  const [pickedRunway, setPickedRunway] = useState(unlockedRunways[0]?.id ?? 'RWY1');
  const [pickedGate, setPickedGate] = useState(compatibleGates[0]?.id ?? '');
  const [routePref, setRoutePref] = useState<RoutePreference>(aircraft.routePreference ?? 'standard');

  const spec = AIRCRAFT_SPECS[aircraft.category];
  const openRunways = unlockedRunways.filter((r) => !r.closedForMaintenance);
  const effectiveRunway = openRunways.some((r) => r.id === pickedRunway)
    ? pickedRunway
    : openRunways[0]?.id ?? unlockedRunways[0]?.id ?? 'RWY1';
  const effectiveGate = compatibleGates.some((g) => g.id === pickedGate)
    ? pickedGate
    : compatibleGates[0]?.id ?? '';
  const needsMaint = aircraft.maintenanceCondition < 65;

  return (
    <div className="fixed bottom-[max(68px,calc(env(safe-area-inset-bottom)+60px))] left-2 z-20 w-[274px] sm:w-[306px] max-h-[calc(100dvh-146px)] overflow-y-auto panel-scroll rounded-2xl bg-[#0B1437]/94 border border-[#20D4E6]/42 backdrop-blur-md shadow-2xl p-3">
      <div className="flex items-start justify-between gap-2 pb-2 border-b border-[#F4F7FC]/10">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-display text-lg font-extrabold text-[#FFD866] leading-none" dir="ltr">
              {aircraft.flightNumber}
            </span>
            <button
              type="button"
              onClick={() => onTogglePriority(aircraft.id)}
              title="اولویت پرواز"
              className={`h-6 px-1.5 rounded-md flex items-center gap-0.5 text-[10px] font-bold transition ${
                aircraft.priority
                  ? 'bg-[#F7B928] text-[#0B1437]'
                  : 'bg-[#17286A] text-[#AFC0E3] hover:text-[#F4F7FC]'
              }`}
            >
              <Star className="w-3 h-3 fill-current" />
              <span>{aircraft.priority ? 'فوری' : 'عادی'}</span>
            </button>
          </div>
          <div className="text-[11px] text-[#DCE6F5] mt-1 flex flex-wrap items-center gap-1.5">
            <span>{aircraft.livery.nameFa} · {spec.model}</span>
            {aircraft.isCargo && (
              <span className="px-1.5 py-0.5 rounded bg-[#F57B20]/25 text-[#FDBA74] text-[9px] font-extrabold">
                کارگو ({aircraft.cargoTons} تن)
              </span>
            )}
            {aircraft.isCustomAirline && (
              <span className="px-1.5 py-0.5 rounded bg-[#F7B928]/25 text-[#FFD866] text-[9px] font-extrabold">
                ناوگان شما
              </span>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="بستن"
          className="w-7 h-7 rounded-lg flex items-center justify-center text-[#AFC0E3] hover:bg-[#1A2D70]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Flight metadata */}
      <div className="grid grid-cols-4 gap-1 py-2 text-center border-b border-[#F4F7FC]/10 text-[10px]">
        <div>
          <div className="text-[#9FB2D8]">مسافر</div>
          <div className="text-[#F4F7FC] font-bold tabular-nums">{formatPersianNumber(aircraft.passengers)}</div>
        </div>
        <div>
          <div className="text-[#9FB2D8]">سوخت</div>
          <div className="text-[#FFD866] font-bold tabular-nums">{formatPersianNumber(aircraft.fuelLevel)}٪</div>
        </div>
        <div>
          <div className="text-[#9FB2D8]">سلامت فنی</div>
          <div className={`font-bold tabular-nums ${needsMaint ? 'text-[#F57B20]' : 'text-[#34D399]'}`}>
            {formatPersianNumber(aircraft.maintenanceCondition)}٪
          </div>
        </div>
        <div>
          <div className="text-[#9FB2D8]">رضایت</div>
          <div className="text-[#20D4E6] font-bold tabular-nums">{formatPersianNumber(aircraft.satisfaction)}٪</div>
        </div>
      </div>

      {aircraft.waitingForClearance && aircraft.blockedReasonFa && (
        <div className="mt-2 rounded-lg bg-[#3A2110]/85 border border-[#F57B20]/50 px-2.5 py-1.5 flex items-center gap-1.5 text-[11px] text-[#FFD0B5]">
          <AlertTriangle className="w-3.5 h-3.5 text-[#F57B20] shrink-0" />
          <span>{aircraft.blockedReasonFa}</span>
        </div>
      )}

      {/* Contextual state controls */}
      {aircraft.state === 'incoming' && (
        <div className="pt-2.5 space-y-2">
          <div>
            <div className="text-[11px] text-[#AFC0E3] mb-1">انتخاب باند فرود</div>
            <div className="flex gap-1">
              {unlockedRunways.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  disabled={r.closedForMaintenance}
                  onClick={() => setPickedRunway(r.id)}
                  className={`flex-1 h-8 rounded-lg text-xs font-bold border transition disabled:opacity-40 ${
                    effectiveRunway === r.id
                      ? 'bg-[#223B9E] border-[#20D4E6] text-[#F4F7FC]'
                      : 'bg-[#08102B]/70 border-[#F4F7FC]/15 text-[#AFC0E3]'
                  }`}
                >
                  {r.label}{r.closedForMaintenance ? ' (بسته)' : ''}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-[11px] text-[#AFC0E3] mb-1">مسیر تاکسی‌وی</div>
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => setRoutePref('standard')}
                className={`h-7 rounded-lg text-[11px] font-bold border transition ${
                  routePref === 'standard'
                    ? 'bg-[#223B9E] border-[#20D4E6] text-[#F4F7FC]'
                    : 'bg-[#08102B]/70 border-[#F4F7FC]/15 text-[#AFC0E3]'
                }`}
              >
                استاندارد (میانی)
              </button>
              <button
                type="button"
                onClick={() => setRoutePref('east_exit')}
                className={`h-7 rounded-lg text-[11px] font-bold border transition ${
                  routePref === 'east_exit'
                    ? 'bg-[#223B9E] border-[#20D4E6] text-[#F4F7FC]'
                    : 'bg-[#08102B]/70 border-[#F4F7FC]/15 text-[#AFC0E3]'
                }`}
              >
                خروجی شرقی
              </button>
            </div>
          </div>

          <div>
            <div className="text-[11px] text-[#AFC0E3] mb-1">انتخاب گیت پارکینگ</div>
            {compatibleGates.length === 0 ? (
              <div className="text-[11px] text-[#F57B20] py-1">همه گیت‌های مناسب اشغال هستند.</div>
            ) : (
              <div className="flex flex-wrap gap-1">
                {compatibleGates.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setPickedGate(g.id)}
                    className={`h-8 px-3 rounded-lg text-xs font-bold font-display border transition ${
                      effectiveGate === g.id
                        ? 'bg-[#223B9E] border-[#F7B928] text-[#FFD866]'
                        : 'bg-[#08102B]/70 border-[#F4F7FC]/15 text-[#AFC0E3]'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={!effectiveGate}
            onClick={() => onAssign(aircraft.id, effectiveRunway, effectiveGate, routePref)}
            className="btn-3d-cyan w-full !h-9 !text-xs !border-b-[3px] !rounded-xl"
          >
            <PlaneLanding className="w-4 h-4" />
            <span>صدور مجوز فرود و گیت</span>
          </button>
        </div>
      )}

      {(aircraft.state === 'servicing' || aircraft.state === 'docking') && (
        <div className="pt-2.5 space-y-1.5">
          {SERVICE_ROWS.map((row) => {
            const pct = Math.round(aircraft.services[row.key] * 100);
            return (
              <div key={row.key}>
                <div className="flex items-center justify-between text-[11px] mb-0.5">
                  <span className="text-[#DCE6F5]">
                    {row.label}
                    {row.key === 'baggage' ? ` (${BAGGAGE_STAGE_LABEL[aircraft.baggageStage]})` : ''}
                  </span>
                  <span className="text-[#AFC0E3] tabular-nums">{formatPersianNumber(pct)}٪</span>
                </div>
                <div className="h-1.5 bg-[#152463] rounded-full overflow-hidden">
                  <div
                    className="h-full transition-all duration-150"
                    style={{ width: `${pct}%`, backgroundColor: row.color }}
                  />
                </div>
              </div>
            );
          })}

          {aircraft.maintenanceInProgress && (
            <div>
              <div className="flex items-center justify-between text-[11px] mb-0.5 text-[#60A5FA]">
                <span>بازرسی و تعمیر فنی</span>
                <span className="tabular-nums">{formatPersianNumber(Math.round(aircraft.maintenanceProgress * 100))}٪</span>
              </div>
              <div className="h-1.5 bg-[#152463] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#60A5FA] transition-all duration-150"
                  style={{ width: `${Math.round(aircraft.maintenanceProgress * 100)}%` }}
                />
              </div>
            </div>
          )}

          {aircraft.serviceBlockedReasonFa && (
            <div className="rounded-lg bg-[#3A2110]/85 border border-[#F57B20]/45 px-2 py-1 text-[10.5px] text-[#FFD0B5]">
              محدودیت عملیات: {aircraft.serviceBlockedReasonFa}
            </div>
          )}

          <div className="grid grid-cols-2 gap-1 text-[10px] text-[#AFC0E3] bg-[#0F1B4C]/70 rounded-lg px-2 py-1 border border-white/10">
            <div>تخلیه بار: <span className="text-[#F4F7FC] font-bold tabular-nums">{formatPersianNumber(aircraft.baggageUnloadedUnits ?? 0)}/{formatPersianNumber(aircraft.baggageCount)}</span></div>
            <div>بارگیری: <span className="text-[#34D399] font-bold tabular-nums">{formatPersianNumber(aircraft.baggageLoadedUnits ?? 0)}/{formatPersianNumber(aircraft.baggageCount)}</span></div>
          </div>

          {aircraft.state === 'servicing' && (
            <div className="grid grid-cols-2 gap-1.5 pt-1">
              <button
                type="button"
                disabled={aircraft.turnaroundBoost || credits < 180}
                onClick={() => onBoost(aircraft.id)}
                className="h-8 rounded-xl bg-[#1D3382] border border-[#20D4E6]/50 text-[#F4F7FC] text-[10px] font-bold flex items-center justify-center gap-1 disabled:opacity-45 hover:bg-[#2540A0] transition"
              >
                <Zap className="w-3.5 h-3.5 text-[#F7B928]" />
                <span>{aircraft.turnaroundBoost ? 'تسریع فعال' : 'تسریع (۱۸۰)'}</span>
              </button>

              <button
                type="button"
                disabled={aircraft.maintenanceInProgress || aircraft.maintenanceCondition >= 98 || credits < 240}
                onClick={() => onMaintenance(aircraft.id)}
                className="h-8 rounded-xl bg-[#182C6E] border border-[#60A5FA]/50 text-[#F4F7FC] text-[10px] font-bold flex items-center justify-center gap-1 disabled:opacity-45 hover:bg-[#213B8C] transition"
              >
                <Wrench className="w-3.5 h-3.5 text-[#60A5FA]" />
                <span>{aircraft.maintenanceInProgress ? 'در حال تعمیر' : 'تعمیرات (۲۴۰)'}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {aircraft.deiceRequired && (
        <div className="mt-2 rounded-xl bg-[#0D2A45]/90 border border-[#38BDF8]/50 p-2.5">
          <div className="flex items-center justify-between text-[11px] mb-1 text-[#67E8F9] font-bold">
            <span>یخ‌زدایی بدنه و بال الزامی است</span>
            <span className="tabular-nums">{formatPersianNumber(Math.round((aircraft.deiceProgress ?? 0) * 100))}٪</span>
          </div>
          <div className="h-1.5 bg-[#152463] rounded-full overflow-hidden mb-2">
            <div
              className="h-full bg-[#38BDF8] transition-all duration-150"
              style={{ width: `${Math.round((aircraft.deiceProgress ?? 0) * 100)}%` }}
            />
          </div>
          {!aircraft.deiceInProgress && onDeice && (
            <button
              type="button"
              onClick={() => onDeice(aircraft.id)}
              className="w-full h-8 rounded-lg bg-[#38BDF8] text-[#0B1437] text-[11px] font-extrabold hover:brightness-110 transition"
            >
              اعزام خودروی یخ‌زدایی
            </button>
          )}
        </div>
      )}

      {aircraft.state === 'ready_departure' && (
        <div className="pt-2.5 space-y-2">
          <div className="text-xs text-[#FFD866] font-semibold">
            {aircraft.deiceRequired
              ? 'قبل از برخاست باید یخ‌زدایی بدنه تکمیل شود.'
              : 'تمامی سرویس‌ها کامل شده و هواپیما آماده برخاست است.'}
          </div>
          <div className="flex gap-1">
            {unlockedRunways.map((r) => (
              <button
                key={r.id}
                type="button"
                disabled={r.closedForMaintenance}
                onClick={() => setPickedRunway(r.id)}
                className={`flex-1 h-8 rounded-lg text-xs font-bold border transition disabled:opacity-40 ${
                  effectiveRunway === r.id
                    ? 'bg-[#223B9E] border-[#F7B928] text-[#FFD866]'
                    : 'bg-[#08102B]/70 border-[#F4F7FC]/15 text-[#AFC0E3]'
                }`}
              >
                {r.label}{r.closedForMaintenance ? ' (بسته)' : ''}
              </button>
            ))}
          </div>
          <button
            type="button"
            disabled={aircraft.maintenanceInProgress || aircraft.deiceRequired}
            onClick={() => onDepart(aircraft.id, effectiveRunway)}
            className="btn-3d-gold btn-3d-shimmer w-full !h-9 !text-xs !border-b-[3px] !rounded-xl"
          >
            <PlaneTakeoff className="w-4 h-4" />
            <span>صدور مجوز برخاست</span>
          </button>
        </div>
      )}

      {(aircraft.state === 'landing' ||
        aircraft.state === 'runway_exit' ||
        aircraft.state === 'taxi_to_gate' ||
        aircraft.state === 'pushback' ||
        aircraft.state === 'taxi_to_runway' ||
        aircraft.state === 'waiting_runway' ||
        aircraft.state === 'taking_off') && (
        <div className="pt-2.5 space-y-2">
          <div className="text-xs text-[#CBD6EC] text-center">
            مسیر: {aircraft.originFa} → {aircraft.destinationFa}
            {aircraft.assignedGateId ? ` · گیت ${aircraft.assignedGateId}` : ''}
            {aircraft.cargoTons > 0 ? ` · بار ${aircraft.cargoTons} تن` : ''}
          </div>
          {aircraft.state === 'waiting_runway' && onAuthorizeRunway && !aircraft.runwayAccessApproved && (
            <button
              type="button"
              onClick={() => onAuthorizeRunway(aircraft.id, aircraft.departureRunwayId ?? pickedRunway)}
              className="btn-3d-emerald w-full !h-9 !text-xs !border-b-[3px] !rounded-xl"
            >
              <PlaneTakeoff className="w-4 h-4" />
              <span>صدور مجوز ورود به باند</span>
            </button>
          )}
        </div>
      )}

      {onToggleHold && (aircraft.state === 'incoming' || aircraft.state === 'ready_departure') && (
        <button
          type="button"
          onClick={() => onToggleHold(aircraft.id)}
          className={
            aircraft.isHeld
              ? 'btn-3d-gold mt-2 w-full !h-8 !text-[11px] !border-b-[3px] !rounded-xl'
              : 'btn-3d-navy mt-2 w-full !h-8 !text-[11px] !text-[#FFD866] !border-b-[3px] !rounded-xl'
          }
        >
          {aircraft.isHeld ? 'لغو انتظار (Resume)' : 'نگهداری موقت پرواز (HOLD)'}
        </button>
      )}
    </div>
  );
};
