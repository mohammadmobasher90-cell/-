import React, { useState } from 'react';
import { AlertTriangle, Crown, Flame, ShieldCheck } from 'lucide-react';
import { LiveEvent, formatPersianNumber } from '../game/types';
import runwayEventArtUrl from '../assets/images/runway_event_art_1797840875275.jpg';

interface LiveEventModalProps {
  event: LiveEvent;
  credits: number;
  onRespond: (accept: boolean) => void;
}

export const LiveEventModal: React.FC<LiveEventModalProps> = ({
  event,
  credits,
  onRespond,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const canAfford = event.cost <= 0 || credits >= event.cost;

  const renderIcon = () => {
    switch (event.kind) {
      case 'emergency_landing':
        return <AlertTriangle className="w-5 h-5 text-[#FF6B6B]" />;
      case 'vip_charter':
        return <Crown className="w-5 h-5 text-[#FFD866]" />;
      case 'rush_surge':
        return <Flame className="w-5 h-5 text-[#F57B20]" />;
      case 'safety_audit':
        return <ShieldCheck className="w-5 h-5 text-[#34D399]" />;
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#050B21]/72 backdrop-blur-[3px]">
      <div className="w-full max-w-[440px] rounded-2xl bg-[#0B1437] border border-[#F7B928]/45 shadow-[0_24px_60px_rgba(0,0,0,0.6)] overflow-hidden">
        {/* Dramatic twilight approach banner */}
        <div className="relative h-36 bg-gradient-to-br from-[#0F1B4C] via-[#1B348E] to-[#0B1437] overflow-hidden">
          {!imgFailed && (
            <img
              src={runwayEventArtUrl}
              alt={event.titleFa}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B1437] via-[#0B1437]/45 to-transparent" />
          <div className="absolute bottom-3 right-4 left-4 flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#0B1437]/90 border border-[#F7B928]/45 flex items-center justify-center shrink-0">
              {renderIcon()}
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-[#20D4E6]">
                رویداد زنده برج مراقبت
              </div>
              <h3 className="text-base font-extrabold text-[#F4F7FC] truncate">
                {event.titleFa}
              </h3>
            </div>
          </div>
        </div>

        <div className="p-4 space-y-3.5">
          <p className="text-xs sm:text-sm leading-relaxed text-[#DCE6F5]">
            {event.descFa}
          </p>

          <div className="rounded-xl bg-[#111E55]/90 border border-[#2E52CC]/40 px-3 py-2.5 flex items-center justify-between gap-2 text-xs">
            <span className="font-bold text-[#FFD866]">{event.rewardTextFa}</span>
            {event.cost > 0 && (
              <span className="text-[#F57B20] font-bold tabular-nums whitespace-nowrap">
                هزینه: {formatPersianNumber(event.cost)}
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={!canAfford}
              onClick={() => onRespond(true)}
              className="btn-3d-gold btn-3d-shimmer !h-10 !text-xs !border-b-[3px] !rounded-xl"
            >
              {event.acceptLabelFa}
            </button>
            <button
              type="button"
              onClick={() => onRespond(false)}
              className="btn-3d-navy !h-10 !text-xs !border-b-[3px] !rounded-xl"
            >
              {event.declineLabelFa}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
