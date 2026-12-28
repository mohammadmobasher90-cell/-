import React from 'react';
import {
  AlertTriangle,
  CloudFog,
  Droplets,
  Plane,
  ShieldAlert,
  Users,
  Wind,
  Wrench,
} from 'lucide-react';
import { AirportCrisis, formatPersianNumber, formatTimerShort } from '../game/types';

interface CrisisBannerProps {
  crisis: AirportCrisis;
  credits: number;
  onResolve: () => void;
}

export const CrisisBanner: React.FC<CrisisBannerProps> = ({ crisis, credits, onResolve }) => {
  const pct = Math.max(0, Math.min(100, (crisis.remainingSec / Math.max(1, crisis.totalSec)) * 100));
  const canAfford = credits >= crisis.resolveCost;

  const Icon =
    crisis.kind === 'fod_birdstrike'
      ? ShieldAlert
      : crisis.kind === 'crosswind'
      ? Wind
      : crisis.kind === 'fog_storm'
      ? CloudFog
      : crisis.kind === 'staff_shortage'
      ? Users
      : crisis.kind === 'fuel_disruption'
      ? Droplets
      : Plane;

  return (
    <div className="fixed top-[max(92px,calc(env(safe-area-inset-top)+86px))] sm:top-14 left-1/2 -translate-x-1/2 z-30 w-[min(94vw,430px)] pointer-events-auto">
      <div className="rounded-2xl bg-[#1A0E1B]/95 border border-rose-500/65 shadow-2xl backdrop-blur-md p-3 text-[#F4F7FC]">
        <div className="flex items-start gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-rose-500/20 border border-rose-400/45 flex items-center justify-center shrink-0 text-rose-300">
            <Icon className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-extrabold text-rose-200 flex items-center gap-1.5 truncate">
                <AlertTriangle className="w-3.5 h-3.5 text-[#F7B928] shrink-0" />
                <span className="truncate">{crisis.titleFa}</span>
              </div>
              <span className="font-display text-xs font-extrabold text-[#FFD866] tabular-nums shrink-0">
                {formatTimerShort(crisis.remainingSec)}
              </span>
            </div>
            <p className="text-[11px] text-[#E2E8F0]/85 mt-0.5 leading-snug">{crisis.descFa}</p>
            <div className="mt-1.5 text-[10px] font-bold text-[#FDBA74]">{crisis.effectFa}</div>
            <div className="w-full h-1.5 bg-[#0B1437] rounded-full overflow-hidden mt-1.5">
              <div
                className="h-full bg-gradient-to-l from-[#F7B928] to-rose-500 transition-all duration-150"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onResolve}
          disabled={!canAfford}
          className="btn-3d-gold mt-2.5 w-full !h-9 !text-[11px] !border-b-[3px] !rounded-xl"
        >
          <Wrench className="w-3.5 h-3.5" />
          <span>{crisis.resolveLabelFa}</span>
          <span className="font-display tabular-nums">({formatPersianNumber(crisis.resolveCost)})</span>
        </button>
      </div>
    </div>
  );
};
