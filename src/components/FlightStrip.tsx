import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, PlaneLanding, PlaneTakeoff, Wrench } from 'lucide-react';
import { Aircraft, GameAlert, formatPersianNumber } from '../game/types';

interface FlightStripProps {
  aircraft: Aircraft[];
  alerts: GameAlert[];
  selectedAircraftId: string | null;
  onSelectAircraft: (id: string) => void;
  onQuickAssign: (id: string) => void;
  onQuickDepart: (id: string) => void;
  onAuthorizeRunway?: (id: string) => void;
  onDeice?: (id: string) => void;
  onDispatchAll: () => void;
  highlightUrgent?: boolean;
}

const STATE_LABEL: Record<Aircraft['state'], string> = {
  incoming: 'در انتظار مجوز فرود',
  landing: 'در حال فرود',
  runway_exit: 'خروج از باند',
  taxi_to_gate: 'تاکسی به گیت',
  docking: 'پهلوگیری',
  servicing: 'سرویس‌دهی',
  ready_departure: 'آماده خروج',
  pushback: 'پوش‌بک',
  taxi_to_runway: 'حرکت به باند',
  waiting_runway: 'صف باند',
  taking_off: 'در حال برخاست',
  departed: 'انجام شد',
};

export const FlightStrip: React.FC<FlightStripProps> = ({
  aircraft,
  alerts,
  selectedAircraftId,
  onSelectAircraft,
  onQuickAssign,
  onQuickDepart,
  onAuthorizeRunway,
  onDeice,
  onDispatchAll,
  highlightUrgent = false,
}) => {
  const [collapsed, setCollapsed] = useState(true);

  const incoming = aircraft.filter((a) => a.state === 'incoming');
  const ready = aircraft.filter((a) => a.state === 'ready_departure');
  const waitingRunway = aircraft.filter(
    (a) => a.state === 'waiting_runway' && !a.runwayAccessApproved
  );
  const active = aircraft.filter(
    (a) =>
      a.state !== 'incoming' &&
      a.state !== 'ready_departure' &&
      !(a.state === 'waiting_runway' && !a.runwayAccessApproved) &&
      a.state !== 'departed'
  );
  const urgentCount = incoming.length + ready.length + waitingRunway.length;

  if (collapsed) {
    const spotlight = highlightUrgent && urgentCount > 0;
    return (
      <button
        type="button"
        onClick={() => setCollapsed(false)}
        className={`fixed top-[max(90px,calc(env(safe-area-inset-top)+84px))] sm:top-14 right-2 z-20 flex items-center gap-1.5 h-10 px-3.5 text-xs font-extrabold transition ${
          spotlight
            ? 'btn-3d-cyan btn-3d-shimmer !h-10 !px-3.5 !text-xs !border-b-[3px] !rounded-xl ring-2 ring-[#FFE48A]/70'
            : 'btn-3d-navy !h-10 !px-3.5 !text-xs !border-b-[3px] !rounded-xl'
        }`}
      >
        <ChevronLeft className="w-3.5 h-3.5 text-[#F7B928]" />
        <span>پروازها</span>
        <span className="font-display text-[#FFD866] tabular-nums">
          {formatPersianNumber(aircraft.length)}
        </span>
        {urgentCount > 0 && (
          <span className="w-4 h-4 rounded-full bg-[#F57B20] text-[#0B1437] text-[10px] font-extrabold flex items-center justify-center tabular-nums">
            {formatPersianNumber(urgentCount)}
          </span>
        )}
      </button>
    );
  }

  return (
    <aside className="fixed top-[max(90px,calc(env(safe-area-inset-top)+84px))] sm:top-14 right-2 z-20 w-[212px] sm:w-[236px] max-h-[calc(100dvh-176px)] sm:max-h-[calc(100dvh-146px)] flex flex-col rounded-2xl bg-[#0B1437]/86 border border-[#2E52CC]/38 backdrop-blur-md shadow-xl overflow-hidden">
      <div className="flex items-center justify-between px-3 py-2 border-b border-[#F4F7FC]/10">
        <div className="flex items-center gap-1.5 text-xs font-bold text-[#F4F7FC]">
          <span>برج مراقبت</span>
          <span className="text-[11px] font-normal text-[#20D4E6] tabular-nums">
            · {formatPersianNumber(urgentCount)} نیازمند اقدام
          </span>
        </div>
        <button
          type="button"
          onClick={() => setCollapsed(true)}
          aria-label="بستن لیست"
          className="w-6 h-6 rounded-md flex items-center justify-center text-[#AFC0E3] hover:bg-[#1A2D70]"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto panel-scroll p-2 space-y-1.5">
        {urgentCount > 0 && (
          <button
            type="button"
            onClick={onDispatchAll}
            className="btn-3d-cyan w-full !h-9 !text-[11px] !border-b-[3px] !rounded-xl"
          >
            اعزام همه پروازهای منتظر ({formatPersianNumber(urgentCount)})
          </button>
        )}
        {aircraft.length === 0 ? (
          <div className="text-[11px] text-[#9FB2D8] text-center py-4">
            در انتظار ورود پرواز جدید...
          </div>
        ) : (
          [...incoming, ...ready, ...waitingRunway, ...active].map((ac) => {
            const isSelected = selectedAircraftId === ac.id;
            const isIncoming = ac.state === 'incoming';
            const isReady = ac.state === 'ready_departure';
            const needsRunwayAccess = ac.state === 'waiting_runway' && !ac.runwayAccessApproved;
            return (
              <div
                key={ac.id}
                onClick={() => onSelectAircraft(ac.id)}
                className={`rounded-xl p-2 cursor-pointer transition border ${
                  isSelected
                    ? 'bg-[#1A2E75]/90 border-[#20D4E6]'
                    : isIncoming
                    ? 'bg-[#102057]/85 border-[#20D4E6]/35 hover:border-[#20D4E6]'
                    : isReady
                    ? 'bg-[#2A2210]/70 border-[#F7B928]/45 hover:border-[#F7B928]'
                    : 'bg-[#0F1B4C]/70 border-[#F4F7FC]/10 hover:border-[#F4F7FC]/25'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    {isIncoming ? (
                      <PlaneLanding className="w-3.5 h-3.5 text-[#20D4E6] shrink-0" />
                    ) : isReady ? (
                      <PlaneTakeoff className="w-3.5 h-3.5 text-[#F7B928] shrink-0" />
                    ) : (
                      <Wrench className="w-3.5 h-3.5 text-[#AFC0E3] shrink-0" />
                    )}
                    <span className="font-display text-sm font-bold text-[#F4F7FC] tabular-nums" dir="ltr">
                      {ac.flightNumber}
                    </span>
                    {ac.specialTag === 'emergency' && (
                      <span className="text-[10px] font-extrabold text-[#FF6B6B]">اضطراری</span>
                    )}
                    {ac.specialTag === 'vip' && (
                      <span className="text-[10px] font-extrabold text-[#FFD866]">VIP</span>
                    )}
                  </div>
                  <span className="text-[10px] text-[#AFC0E3] whitespace-nowrap">
                    {ac.assignedGateId ?? '—'}
                  </span>
                </div>

                <div className="flex items-center justify-between text-[11px] text-[#CBD6EC] mt-0.5">
                  <span className="truncate">{STATE_LABEL[ac.state]}</span>
                  <span className="tabular-nums shrink-0">{formatPersianNumber(ac.passengers)} نفر</span>
                </div>

                {isIncoming && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onQuickAssign(ac.id);
                    }}
                    className="mt-1.5 w-full h-7 rounded-lg bg-[#20D4E6] text-[#0B1437] text-[11px] font-extrabold hover:brightness-110 transition whitespace-nowrap"
                  >
                    تخصیص باند و گیت
                  </button>
                )}

                {ac.deiceRequired && !ac.deiceInProgress && onDeice && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeice(ac.id);
                    }}
                    className="mt-1.5 w-full h-7 rounded-lg bg-[#38BDF8] text-[#0B1437] text-[11px] font-extrabold hover:brightness-110 transition whitespace-nowrap"
                  >
                    اعزام یخ‌زدایی
                  </button>
                )}

                {ac.deiceRequired && ac.deiceInProgress && (
                  <div className="mt-1 text-[10px] text-[#67E8F9] font-bold text-center tabular-nums">
                    در حال یخ‌زدایی ({formatPersianNumber(Math.round((ac.deiceProgress ?? 0) * 100))}٪)
                  </div>
                )}

                {isReady && !ac.deiceRequired && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onQuickDepart(ac.id);
                    }}
                    className="mt-1.5 w-full h-7 rounded-lg bg-[#F7B928] text-[#0B1437] text-[11px] font-extrabold hover:brightness-110 transition whitespace-nowrap"
                  >
                    صدور مجوز برخاست
                  </button>
                )}

                {needsRunwayAccess && onAuthorizeRunway && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onAuthorizeRunway(ac.id);
                    }}
                    className="mt-1.5 w-full h-7 rounded-lg bg-[#F57B20] text-[#0B1437] text-[11px] font-extrabold hover:brightness-110 transition whitespace-nowrap"
                  >
                    مجوز ورود به باند
                  </button>
                )}
              </div>
            );
          })
        )}

        {alerts.length > 0 && (
          <div className="pt-1.5 mt-1.5 border-t border-[#F4F7FC]/10">
            <div className="text-[10px] text-[#9FB2D8] mb-1 px-0.5">آخرین پیام برج</div>
            {alerts[0].aircraftId ? (
              <button
                type="button"
                onClick={() => onSelectAircraft(alerts[0].aircraftId!)}
                className="w-full text-right text-[11px] leading-snug text-[#DCE6F5] hover:text-[#67E8F9] px-1 py-0.5 rounded-md hover:bg-[#14225C]/70 transition"
                title="کلیک برای انتخاب هواپیما"
              >
                {alerts[0].textFa}
              </button>
            ) : (
              <div className="text-[11px] leading-snug text-[#DCE6F5] px-0.5">
                {alerts[0].textFa}
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
};
