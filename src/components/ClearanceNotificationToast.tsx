import React from 'react';
import { Check, Clock, Pause, PlaneLanding, PlaneTakeoff, ShieldAlert, X } from 'lucide-react';
import { ClearanceRequest, formatPersianNumber } from '../game/types';

interface ClearanceNotificationToastProps {
  pendingClearances: ClearanceRequest[];
  onApprove: (requestId: string) => void;
  onReject: (requestId: string) => void;
  onHold: (requestId: string) => void;
  onInspect: (aircraftId: string) => void;
}

export const ClearanceNotificationToast: React.FC<ClearanceNotificationToastProps> = ({
  pendingClearances,
  onApprove,
  onReject,
  onHold,
  onInspect,
}) => {
  if (pendingClearances.length === 0) return null;

  const visible = pendingClearances.slice(0, 2);

  return (
    <div
      className="pointer-events-none fixed top-[max(92px,calc(env(safe-area-inset-top)+86px))] sm:top-14 left-2 z-20 flex flex-col gap-2 w-[min(64vw,256px)] sm:w-[278px]"
      dir="rtl"
    >
      {visible.map((req) => {
        const isArrival = req.kind === 'arrival_request';
        const isRunway = req.kind === 'runway_access';
        const isHeld = req.status === 'on_hold';

        const accentBorder = isHeld
          ? 'border-[#F57B20]/65'
          : isArrival
          ? 'border-[#20D4E6]/65'
          : isRunway
          ? 'border-[#60A5FA]/65'
          : 'border-[#F7B928]/70';

        const headerColor = isHeld
          ? 'text-[#FDBA74]'
          : isArrival
          ? 'text-[#67E8F9]'
          : isRunway
          ? 'text-[#93C5FD]'
          : 'text-[#FFD866]';

        return (
          <div
            key={req.id}
            className={`pointer-events-auto rounded-2xl border ${accentBorder} bg-[#081336]/92 p-2.5 shadow-2xl backdrop-blur-md transition`}
          >
            <div className="flex items-center justify-between gap-2 mb-1">
              <div className={`flex items-center gap-1.5 text-[11px] font-extrabold ${headerColor}`}>
                {isArrival ? (
                  <PlaneLanding className="h-3.5 w-3.5" />
                ) : isRunway ? (
                  <ShieldAlert className="h-3.5 w-3.5" />
                ) : (
                  <PlaneTakeoff className="h-3.5 w-3.5" />
                )}
                <span>
                  {isArrival
                    ? 'درخواست فرود جدید'
                    : isRunway
                    ? 'مجوز ورود به باند'
                    : 'درخواست مجوز خروج'}
                </span>
              </div>
              <span
                dir="ltr"
                className="font-display text-sm font-black text-white leading-none"
              >
                {req.flightNumber}
              </span>
            </div>

            <div className="flex items-center justify-between text-[10.5px] text-[#DCE6F5] mb-1.5">
              <span className="truncate">{req.airlineNameFa}</span>
              <span className="tabular-nums text-white/70 shrink-0">
                {formatPersianNumber(req.passengers)} مسافر
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1 text-[10px] mb-2 rounded-lg bg-[#0F1E54]/75 px-2 py-1 border border-white/10">
              <div>
                <span className="text-white/50">باند: </span>
                <span className="font-bold text-[#FFD866]" dir="ltr">
                  {req.suggestedRunwayId ?? '—'}
                </span>
              </div>
              <div>
                <span className="text-white/50">گیت: </span>
                <span className="font-bold text-[#67E8F9]" dir="ltr">
                  {req.suggestedGateId ?? '—'}
                </span>
              </div>
              {!isArrival && (
                <div className="col-span-2 flex items-center gap-2 pt-0.5 text-[9.5px] border-t border-white/10 mt-0.5">
                  <span className={req.servicesCompleted ? 'text-[#34D399]' : 'text-[#F57B20]'}>
                    سرویس {req.servicesCompleted ? '✓' : '…'}
                  </span>
                  <span className={req.boardingCompleted ? 'text-[#34D399]' : 'text-[#F57B20]'}>
                    مسافر {req.boardingCompleted ? '✓' : '…'}
                  </span>
                  <span className={req.baggageCompleted ? 'text-[#34D399]' : 'text-[#F57B20]'}>
                    بار {req.baggageCompleted ? '✓' : '…'}
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onApprove(req.id)}
                className="btn-3d-emerald flex-1 !h-8 !px-2 !text-[10.5px] !border-b-[3px] !rounded-lg"
              >
                <Check className="h-3.5 w-3.5" />
                <span>{isArrival ? 'تأیید فرود' : isRunway ? 'ورود به باند' : 'صدور خروج'}</span>
              </button>
              <button
                type="button"
                onClick={() => onHold(req.id)}
                title="نگهداری موقت"
                className={
                  isHeld
                    ? 'btn-3d-gold !h-8 !px-2 !border-b-[3px] !rounded-lg'
                    : 'btn-3d-navy !h-8 !px-2 !border-b-[3px] !rounded-lg !text-[#FFD866]'
                }
              >
                {isHeld ? <Clock className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => onReject(req.id)}
                title="رد درخواست"
                className="btn-3d-danger !h-8 !px-2 !border-b-[3px] !rounded-lg"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => onInspect(req.aircraftId)}
              className="mt-1 w-full text-center text-[9.5px] font-semibold text-white/55 hover:text-[#67E8F9] transition"
            >
              مشاهده جزئیات پرواز
            </button>
          </div>
        );
      })}
      {pendingClearances.length > 2 && (
        <div className="pointer-events-auto self-start rounded-lg bg-[#081336]/85 border border-[#F7B928]/35 px-2 py-0.5 text-[10px] font-bold text-[#FFD866]">
          +{formatPersianNumber(pendingClearances.length - 2)} درخواست مجوز دیگر در انتظار
        </div>
      )}
    </div>
  );
};
