import React from 'react';
import { EconomyTransaction, formatPersianNumber } from '../game/types';

interface FlightSummaryToastProps {
  tx: EconomyTransaction | null;
}

export const FlightSummaryToast: React.FC<FlightSummaryToastProps> = ({ tx }) => {
  if (!tx) return null;
  const isLoss = tx.netProfit < 0;
  const totalIncome =
    tx.ticketRevenue + tx.passengerServiceRevenue + tx.cargoRevenue + tx.landingFee + tx.bonusRevenue;
  const totalExpense = totalIncome - tx.netProfit;

  return (
    <div className="fixed top-[max(96px,calc(env(safe-area-inset-top)+90px))] sm:top-16 left-1/2 -translate-x-1/2 z-20 pointer-events-none max-w-[92vw]">
      <div
        className={`rounded-xl bg-[#0B1437]/94 border px-4 py-2 shadow-xl backdrop-blur-md flex items-center gap-3 ${
          isLoss ? 'border-rose-500/70' : 'border-[#F7B928]/60'
        }`}
      >
        <div>
          <div className="text-[11px] text-[#AFC0E3]">
            {isLoss ? 'زیان پرواز ' : 'تسویه پرواز '}
            <span className="font-display font-bold text-[#F4F7FC]" dir="ltr">{tx.flightNumber}</span> · مقصد {tx.destinationFa}
          </div>
          <div className="text-[10px] text-[#9FB2D8] tabular-nums">
            درآمد +{formatPersianNumber(totalIncome)} · هزینه و جریمه -{formatPersianNumber(totalExpense)}
          </div>
        </div>
        <div
          className={`font-display text-xl font-extrabold tabular-nums whitespace-nowrap ${
            isLoss ? 'text-rose-400' : 'text-[#FFD866]'
          }`}
        >
          {isLoss ? '' : '+'}
          {formatPersianNumber(tx.netProfit)}
        </div>
      </div>
    </div>
  );
};
