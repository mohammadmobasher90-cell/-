import React from 'react';
import { Award, Flame, Plane, Star, Trophy } from 'lucide-react';
import {
  Aircraft,
  RivalAirportEntry,
  formatPersianNumber,
} from '../game/types';

interface LiveFlightBoardProps {
  aircraft: Aircraft[];
  onTimeStreak: number;
  streakMultiplier: number;
  onSelectAircraft: (id: string) => void;
  onClose: () => void;
}

const BOARD_STATUS_MAP: Record<string, { label: string; color: string }> = {
  incoming: { label: 'ورودی / انتظار', color: 'text-[#FFD866]' },
  landing: { label: 'در حال فرود', color: 'text-[#67E8F9]' },
  runway_exit: { label: 'خروج از باند', color: 'text-[#67E8F9]' },
  taxi_to_gate: { label: 'تاکسی به گیت', color: 'text-[#7DD3FC]' },
  docking: { label: 'اتصال پل', color: 'text-[#38BDF8]' },
  servicing: { label: 'در حال سرویس', color: 'text-[#34D399]' },
  ready_departure: { label: 'آماده پرواز', color: 'text-[#FDBA74]' },
  pushback: { label: 'پوش‌بک', color: 'text-[#FDBA74]' },
  taxi_to_runway: { label: 'تاکسی به باند', color: 'text-[#F59E0B]' },
  waiting_runway: { label: 'صف باند', color: 'text-[#FB923C]' },
  takeoff: { label: 'در حال پرواز', color: 'text-[#6EE7B7]' },
  departed: { label: 'انجام شده', color: 'text-[#94A3B8]' },
};

export const LiveFlightBoard: React.FC<LiveFlightBoardProps> = ({
  aircraft,
  onTimeStreak,
  streakMultiplier,
  onSelectAircraft,
  onClose,
}) => {
  const rows = aircraft.slice(0, 14);

  return (
    <div className="space-y-3">
      {/* Live Operations Streak Summary Strip */}
      <div className="rounded-2xl bg-[#070E28]/95 border border-[#FFD866]/35 px-3.5 py-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-b from-[#FFE48A] to-[#F57B20] flex items-center justify-center shrink-0 shadow-md">
            <Flame className="w-4 h-4 text-[#1A1002]" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-extrabold text-[#F4F7FC] truncate">
              ضریب درآمد زنجیره به‌موقع
            </div>
            <div className="text-[11px] text-[#AFC0E3] tabular-nums">
              {onTimeStreak >= 2
                ? `${formatPersianNumber(onTimeStreak)} پرواز به‌موقع پیاپی`
                : '۲ پرواز به‌موقع انجام دهید تا پاداش فعال شود'}
            </div>
          </div>
        </div>
        <div
          className={`font-display text-xl font-extrabold tabular-nums px-2.5 py-1 rounded-xl border whitespace-nowrap ${
            streakMultiplier > 1
              ? 'bg-[#F7B928]/20 border-[#FFD866]/65 text-[#FFE48A]'
              : 'bg-white/5 border-white/10 text-[#9FB2D8]'
          }`}
          dir="ltr"
        >
          ×{streakMultiplier.toFixed(2)}
        </div>
      </div>

      {/* Mechanical Split-Flap FIDS Frame */}
      <div className="rounded-2xl bg-[#050915] border-2 border-[#2A3A6E] shadow-[inset_0_2px_12px_rgba(0,0,0,0.85)] overflow-hidden">
        <div className="px-3.5 py-2 bg-[#0C1532] border-b border-white/10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-black text-[#FFD866]">
            <Plane className="w-3.5 h-3.5" />
            <span>تابلوی لحظه‌ای پروازها</span>
          </div>
          <span className="font-display text-[11px] font-bold tracking-[0.14em] text-[#67E8F9]" dir="ltr">
            DEPARTURES · ARRIVALS
          </span>
        </div>

        {/* Column Header */}
        <div className="grid grid-cols-[1.2fr_1fr_0.75fr_1.35fr] gap-2 px-3 py-1.5 text-[10px] font-bold text-[#8FA2CA] bg-[#080F24] border-b border-white/10">
          <span>شماره پرواز</span>
          <span>مقصد / مبدأ</span>
          <span className="text-center">گیت</span>
          <span className="text-left">وضعیت</span>
        </div>

        {rows.length === 0 ? (
          <div className="py-8 text-center text-xs text-[#9FB2D8]">
            در حال حاضر پروازی روی تابلو ثبت نشده است.
          </div>
        ) : (
          <div className="divide-y divide-white/5">
            {rows.map((ac, idx) => {
              const st = BOARD_STATUS_MAP[ac.state] ?? { label: ac.state, color: 'text-[#DCE6F5]' };
              return (
                <button
                  key={ac.id}
                  type="button"
                  onClick={() => {
                    onSelectAircraft(ac.id);
                    onClose();
                  }}
                  style={{ animationDelay: `${Math.min(idx * 35, 280)}ms` }}
                  className="ae-flap-row w-full grid grid-cols-[1.2fr_1fr_0.75fr_1.35fr] items-center gap-2 px-3 py-2 text-right hover:bg-[#142352]/75 active:bg-[#1D3275]/80 transition"
                >
                  {/* Split-flap flight code cell */}
                  <div className="relative inline-flex items-center px-2 py-1 rounded-md bg-[#111936] border border-white/10 overflow-hidden">
                    <span className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-black/55" />
                    <span className="font-display text-sm font-extrabold tracking-wider text-[#FFE48A] tabular-nums relative" dir="ltr">
                      {ac.flightNumber}
                    </span>
                  </div>

                  {/* Destination / origin */}
                  <span className="text-[11px] font-bold text-[#E5ECF9] truncate">
                    {ac.destinationFa || ac.originFa || 'بین‌المللی'}
                  </span>

                  {/* Gate split-flap chip */}
                  <div className="flex justify-center">
                    <span
                      className="relative px-2 py-0.5 rounded bg-[#0E1838] border border-[#3B5FE0]/35 font-display text-xs font-extrabold text-[#67E8F9] tabular-nums overflow-hidden"
                      dir="ltr"
                    >
                      <span className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-black/50" />
                      {ac.assignedGateId ?? '—'}
                    </span>
                  </div>

                  {/* Status */}
                  <span className={`text-[11px] font-extrabold text-left truncate ${st.color}`}>
                    {st.label}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <p className="text-[11px] text-[#9FB2D8] text-center">
        روی هر ردیف بزنید تا مستقیماً هواپیما روی نقشه انتخاب و کنترل شود.
      </p>
    </div>
  );
};

interface RivalLeagueBoardProps {
  entries: RivalAirportEntry[];
  tierNameFa: string;
  nextTierScore: number | null;
}

export const RivalLeagueBoard: React.FC<RivalLeagueBoardProps> = ({
  entries,
  tierNameFa,
  nextTierScore,
}) => {
  const playerIdx = entries.findIndex((e) => e.isPlayer);
  const playerRank = playerIdx >= 0 ? playerIdx + 1 : entries.length;
  const above = playerIdx > 0 ? entries[playerIdx - 1] : null;
  const player = playerIdx >= 0 ? entries[playerIdx] : null;
  const gap = above && player ? Math.max(1, above.score - player.score) : 0;
  const tierProgress =
    nextTierScore && player
      ? Math.max(4, Math.min(100, Math.round((player.score / nextTierScore) * 100)))
      : 100;

  return (
    <div className="space-y-3">
      {/* Rank Hero Banner */}
      <div className="rounded-2xl bg-gradient-to-l from-[#18296B] via-[#111E55] to-[#0B1437] border border-[#FFD866]/45 p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-b from-[#FFE48A] via-[#F7B928] to-[#E58A10] flex items-center justify-center shrink-0 shadow-lg border border-white/40">
              <Trophy className="w-6 h-6 text-[#1A1002]" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-black text-[#F4F7FC]">
                رتبه #{formatPersianNumber(playerRank)} در {tierNameFa}
              </div>
              <div className="text-[11px] text-[#CBD6EC] mt-0.5 tabular-nums">
                {above
                  ? `${formatPersianNumber(gap)} امتیاز تا سبقت از «${above.nameFa}»`
                  : nextTierScore
                  ? 'صدرنشین! با رسیدن به حد نصاب، لیگ بالاتر باز می‌شود.'
                  : 'قهرمان بلامنازع سوپرلیگ جهانی!'}
              </div>
            </div>
          </div>
          {player && (
            <div className="text-left shrink-0">
              <div className="font-display text-2xl font-extrabold text-[#FFE48A] tabular-nums leading-none">
                {formatPersianNumber(player.score)}
              </div>
              <div className="text-[10px] text-[#9FB2D8] mt-0.5">امتیاز کل</div>
            </div>
          )}
        </div>
        {nextTierScore && player && (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10px] text-[#AFC0E3] tabular-nums">
              <span>پیشرفت تا صعود به لیگ بعدی</span>
              <span>{formatPersianNumber(player.score)} / {formatPersianNumber(nextTierScore)}</span>
            </div>
            <div className="h-2 rounded-full bg-[#060C22] overflow-hidden border border-white/10">
              <div
                className="h-full bg-gradient-to-l from-[#FFE48A] via-[#F7B928] to-[#20D4E6] transition-[width] duration-300"
                style={{ width: `${tierProgress}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Rankings Table */}
      <div className="rounded-2xl bg-[#070E28]/92 border border-white/10 overflow-hidden divide-y divide-white/5">
        {entries.map((entry, idx) => {
          const rank = idx + 1;
          const medalColor =
            rank === 1
              ? 'bg-gradient-to-b from-[#FFE48A] to-[#F59E0B] text-[#1A1002]'
              : rank === 2
              ? 'bg-gradient-to-b from-[#E2E8F0] to-[#94A3B8] text-[#0F172A]'
              : rank === 3
              ? 'bg-gradient-to-b from-[#FDBA74] to-[#C2410C] text-[#1A0D02]'
              : 'bg-white/10 text-[#DCE6F5]';
          return (
            <div
              key={entry.id}
              className={`px-3 py-2.5 flex items-center justify-between gap-2.5 ${
                entry.isPlayer
                  ? 'bg-[#1A2F7C]/75 ring-1 ring-inset ring-[#FFD866]/55'
                  : 'hover:bg-white/5'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`w-7 h-7 rounded-lg font-display text-sm font-extrabold flex items-center justify-center shrink-0 tabular-nums shadow ${medalColor}`}
                >
                  {formatPersianNumber(rank)}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-[#F4F7FC] truncate flex items-center gap-1.5">
                    <span>{entry.nameFa}</span>
                    {entry.isPlayer && (
                      <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-[#F7B928] text-[#1A1002]">
                        شما
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] text-[#9FB2D8] flex items-center gap-1.5 tabular-nums">
                    <span>{entry.cityFa}</span>
                    <span aria-hidden="true">·</span>
                    <span>سطح {formatPersianNumber(entry.level)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-0.5 text-[#FFD866]">
                      <Star className="w-2.5 h-2.5 fill-current" />
                      {entry.stars.toFixed(1)}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <Award className="w-3.5 h-3.5 hidden sm:block" style={{ color: entry.accent }} />
                <span className="font-display text-base font-extrabold text-[#F4F7FC] tabular-nums">
                  {formatPersianNumber(entry.score)}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <p className="text-[11px] text-[#9FB2D8] text-center">
        با توسعه ساختمان‌ها، پروازهای به‌موقع و ارتقای امتیاز ستاره فرودگاه، سریع‌تر از رقیبان عبور کنید.
      </p>
    </div>
  );
};
