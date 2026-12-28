import React from 'react';
import {
  Bot,
  Clock,
  Cloud,
  CloudFog,
  CloudRain,
  Droplets,
  FastForward,
  Gem,
  Gift,
  Hammer,
  Home,
  Pause,
  Play,
  Plus,
  Snowflake,
  Star,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  FlightControlMode,
  LEVEL_XP_THRESHOLDS,
  SaveSyncStatus,
  WeatherKind,
  formatPersianNumber,
  formatSimClock,
} from '../game/types';
import { SaveStatusBadge } from './SaveStatusBadge';
import crestEmblemUrl from '../assets/images/empire_crest_emblem_1798449427451.jpg';

interface HudTopBarProps {
  airportName: string;
  credits: number;
  fuelReserves: number;
  gems: number;
  buildersBusy: number;
  buildersMax: number;
  level: number;
  xp: number;
  ratingStars: number;
  onTimeStreak: number;
  rushSurgeActive: boolean;
  weather: WeatherKind;
  dayPeriodFa?: string;
  simTime: number;
  speedMultiplier: number;
  paused: boolean;
  sfxEnabled: boolean;
  syncStatus: SaveSyncStatus;
  onRetrySync: () => void;
  onBuyBuilder: () => void;
  onBuyFuel: () => void;
  onSetSpeed: (mult: number) => void;
  onToggleMute: () => void;
  flightControlMode: FlightControlMode;
  dailyRewardReady?: boolean;
  onClaimDailyReward?: () => void;
  onToggleAiAtc: () => void;
  onGoMenu: () => void;
}

export const HudTopBar: React.FC<HudTopBarProps> = ({
  airportName,
  credits,
  fuelReserves,
  gems,
  buildersBusy,
  buildersMax,
  level,
  xp,
  ratingStars,
  onTimeStreak,
  rushSurgeActive,
  weather,
  dayPeriodFa,
  simTime,
  speedMultiplier,
  paused,
  sfxEnabled,
  syncStatus,
  onRetrySync,
  onBuyBuilder,
  onBuyFuel,
  onSetSpeed,
  onToggleMute,
  flightControlMode,
  dailyRewardReady = false,
  onClaimDailyReward,
  onToggleAiAtc,
  onGoMenu,
}) => {
  const prevThresh = LEVEL_XP_THRESHOLDS[Math.min(level - 1, LEVEL_XP_THRESHOLDS.length - 1)] ?? 0;
  const nextThresh = LEVEL_XP_THRESHOLDS[Math.min(level, LEVEL_XP_THRESHOLDS.length - 1)] ?? prevThresh + 1000;
  const progress =
    nextThresh > prevThresh
      ? Math.max(0, Math.min(1, (xp - prevThresh) / (nextThresh - prevThresh)))
      : 1;

  return (
    <header className="fixed top-[max(8px,env(safe-area-inset-top))] right-2 left-2 z-20 flex flex-col gap-1 pointer-events-none">
      <div className="flex items-center justify-between gap-2">
      {/* Right cluster: Airport Identity, Credits & Live Rating */}
      <div className="flex items-center gap-2 pointer-events-auto bg-[#0B1437]/88 border border-[#F7B928]/30 rounded-xl px-2.5 py-1.5 backdrop-blur-md shadow-lg min-w-0">
        <img
          src={crestEmblemUrl}
          alt="AIRPORT EMPIRE"
          referrerPolicy="no-referrer"
          className="w-8 h-8 rounded-full object-cover border border-[#FFD866]/70 shrink-0 shadow"
        />
        <div className="min-w-0 hidden sm:block">
          <div className="text-xs font-bold text-[#F4F7FC] truncate max-w-[160px]">
            {airportName}
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-[#AFC0E3]">
            <span className="whitespace-nowrap">سطح {formatPersianNumber(level)}</span>
            <div className="w-12 h-1.5 bg-[#1B2B68] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#20D4E6]"
                style={{ width: `${Math.round(progress * 100)}%` }}
              />
            </div>
          </div>
        </div>

        <div className="h-7 w-px bg-[#F4F7FC]/15 mx-0.5 hidden sm:block" />

        <div className="flex items-center gap-1.5 px-1">
          <span
            className={`font-display text-lg font-extrabold tabular-nums leading-none whitespace-nowrap ${
              credits < 0 ? 'text-rose-400' : credits < 1200 ? 'text-[#F57B20]' : 'text-[#FFD866]'
            }`}
          >
            {formatPersianNumber(credits)}
          </span>
        </div>

        <div className="h-6 w-px bg-[#F4F7FC]/15 hidden sm:block" />

        <button
          type="button"
          onClick={onBuyFuel}
          className={`hidden sm:flex items-center gap-1 px-1.5 py-0.5 rounded-lg hover:bg-[#1A2D70] transition ${
            fuelReserves <= 0 ? 'text-rose-400 bg-rose-500/15' : fuelReserves < 45 ? 'text-[#F57B20]' : 'text-[#38BDF8]'
          }`}
          title="خرید سریع سوخت (+۱۲۰ با ۲۸۰ اعتبار)"
        >
          <Droplets className="w-3.5 h-3.5" />
          <span className="font-display text-sm font-bold tabular-nums leading-none whitespace-nowrap">
            {formatPersianNumber(fuelReserves)}
          </span>
          <Plus className="w-3 h-3 opacity-80" />
        </button>

        <div className="hidden sm:flex items-center gap-1 text-[#67E8F9]" title="الماس آسمان">
          <Gem className="w-3.5 h-3.5" />
          <span className="font-display text-sm font-bold tabular-nums leading-none whitespace-nowrap">
            {formatPersianNumber(gems)}
          </span>
        </div>

        <button
          type="button"
          onClick={onBuyBuilder}
          title={buildersMax < 5 ? 'استخدام تیم ساخت جدید' : 'حداکثر تیم ساخت'}
          className="hidden md:flex items-center gap-1 px-1.5 py-0.5 rounded-lg bg-[#14225C] hover:bg-[#1E337F] border border-[#F7B928]/35 text-[11px] font-bold text-[#FFD866] transition whitespace-nowrap tabular-nums"
        >
          <Hammer className="w-3 h-3" />
          <span>
            {formatPersianNumber(buildersMax - buildersBusy)}/{formatPersianNumber(buildersMax)}
          </span>
          {buildersMax < 5 && <Plus className="w-3 h-3 text-[#20D4E6]" />}
        </button>

        {level >= 2 && (
          <div className="hidden lg:flex items-center gap-1 pr-2 border-r border-[#F4F7FC]/15 text-xs font-bold text-[#FFD866]">
            <Star className="w-3.5 h-3.5 fill-current" />
            <span className="tabular-nums font-display">{ratingStars.toFixed(1)}</span>
          </div>
        )}

        {level >= 2 && onTimeStreak >= 2 && (
          <div className="hidden md:flex items-center gap-1 pr-2 border-r border-[#F4F7FC]/15 text-[11px] font-extrabold text-[#20D4E6] whitespace-nowrap tabular-nums">
            <span>کمبو ×{Math.min(2, 1 + (onTimeStreak - 1) * 0.15).toFixed(2)}</span>
          </div>
        )}

        {level >= 2 && rushSurgeActive && (
          <div className="hidden sm:flex items-center gap-1 pr-2 border-r border-[#F4F7FC]/15 text-[11px] font-extrabold text-[#F57B20] whitespace-nowrap">
            <span>موج تقاضا</span>
          </div>
        )}
      </div>

      {/* Left cluster: Sync Status, Weather, Sim Clock, Speed & Quick Controls */}
      <div className="flex items-center gap-1.5 pointer-events-auto bg-[#0B1437]/88 border border-[#2E52CC]/40 rounded-xl px-2 py-1.5 backdrop-blur-md shadow-lg">
        <SaveStatusBadge status={syncStatus} onRetry={onRetrySync} compact />

        <div
          className="hidden sm:flex items-center justify-center w-6 h-6 text-[#20D4E6]"
          title={
            weather === 'rain'
              ? 'بارانی'
              : weather === 'fog'
              ? 'مه‌آلود'
              : weather === 'snow'
              ? 'برفی'
              : weather === 'cloudy'
              ? 'ابری'
              : 'آفتابی'
          }
        >
          {weather === 'rain' ? (
            <CloudRain className="w-4 h-4 text-[#60A5FA]" />
          ) : weather === 'fog' ? (
            <CloudFog className="w-4 h-4 text-[#CBD5E1]" />
          ) : weather === 'snow' ? (
            <Snowflake className="w-4 h-4 text-[#E0F2FE]" />
          ) : weather === 'cloudy' ? (
            <Cloud className="w-4 h-4 text-[#CBD6EC]" />
          ) : (
            <Sun className="w-4 h-4 text-[#F7B928]" />
          )}
        </div>

        <div className="hidden xs:flex items-center gap-1 px-1 text-[#F4F7FC]">
          <Clock className="w-3.5 h-3.5 text-[#20D4E6]" />
          <span className="font-display text-sm font-bold tabular-nums tracking-wide" dir="ltr">
            {formatSimClock(simTime)}
          </span>
          {dayPeriodFa && (
            <span className="hidden xl:inline text-[10px] text-[#AFC0E3] whitespace-nowrap">
              {dayPeriodFa}
            </span>
          )}
        </div>

        <div className="flex items-center gap-0.5 bg-[#08102B]/80 rounded-lg p-0.5">
          {[
            { mult: 0, label: 'توقف', icon: Pause },
            { mult: 1, label: '۱×', icon: Play },
            { mult: 2, label: '۲×', icon: FastForward },
            ...(level >= 2 ? [{ mult: 4, label: '۴×', icon: null }] : []),
          ].map((btn) => {
            const active = paused ? btn.mult === 0 : speedMultiplier === btn.mult;
            return (
              <button
                key={btn.mult}
                type="button"
                aria-label={btn.label}
                onClick={() => onSetSpeed(btn.mult)}
                className={`h-7 px-2 rounded-lg text-[11px] font-extrabold flex items-center justify-center whitespace-nowrap transition ${
                  active
                    ? 'btn-3d-gold !h-7 !px-2 !text-[11px] !border-b-[2px] !rounded-lg'
                    : 'text-[#DCE6F5] hover:bg-[#1A2D70] active:translate-y-0.5'
                }`}
              >
                {btn.mult === 0 ? (
                  <Pause className="w-3 h-3" />
                ) : btn.mult === 1 ? (
                  <Play className="w-3 h-3" />
                ) : (
                  <span className="tabular-nums">{btn.label}</span>
                )}
              </button>
            );
          })}
        </div>

        {level >= 2 && (
          <button
            type="button"
            onClick={onToggleAiAtc}
            title={
              flightControlMode === 'auto'
                ? 'حالت کنترل پرواز: تمام‌خودکار (برای تغییر کلیک کنید)'
                : flightControlMode === 'semi_auto'
                ? 'حالت کنترل پرواز: نیمه‌خودکار (برای تغییر کلیک کنید)'
                : 'حالت کنترل پرواز: تمام‌دستی (برای تغییر کلیک کنید)'
            }
            className={`h-8 px-2 rounded-lg text-[10px] font-extrabold flex items-center gap-1 whitespace-nowrap transition border ${
              flightControlMode === 'auto'
                ? 'bg-[#0FA0B8]/25 border-[#20D4E6]/55 text-[#67E8F9]'
                : flightControlMode === 'semi_auto'
                ? 'bg-[#F7B928]/20 border-[#F7B928]/55 text-[#FFD866]'
                : 'bg-[#F57B20]/20 border-[#F57B20]/60 text-[#FDBA74]'
            }`}
          >
            <Bot className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden lg:inline">
              {flightControlMode === 'auto'
                ? 'خودکار'
                : flightControlMode === 'semi_auto'
                ? 'نیمه‌خودکار'
                : 'دستی'}
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={onToggleMute}
          aria-label="صدا"
          className="h-8 w-8 rounded-lg flex items-center justify-center text-[#DCE6F5] hover:bg-[#1A2D70] transition"
        >
          {sfxEnabled ? <Volume2 className="w-4 h-4 text-[#20D4E6]" /> : <VolumeX className="w-4 h-4 text-[#F57B20]" />}
        </button>

        {dailyRewardReady && onClaimDailyReward && (
          <button
            type="button"
            onClick={onClaimDailyReward}
            title="دریافت هدیه روزانه شیفت"
            className="btn-3d-gold btn-3d-shimmer !h-8 !px-2.5 !text-[10px] !border-b-[3px] !rounded-lg"
          >
            <Gift className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden md:inline">هدیه روزانه</span>
          </button>
        )}

        <button
          type="button"
          onClick={onGoMenu}
          aria-label="منوی اصلی"
          className="h-8 w-8 rounded-lg flex items-center justify-center text-[#DCE6F5] hover:bg-[#1A2D70] transition"
        >
          <Home className="w-4 h-4" />
        </button>
      </div>
      </div>

      {/* Compact mobile-only secondary status strip so fuel, weather, and gems are always visible */}
      <div className="flex sm:hidden items-center justify-between gap-1.5 pointer-events-none">
        <div className="flex items-center gap-1.5 pointer-events-auto bg-[#0B1437]/84 border border-[#2E52CC]/35 rounded-xl px-2 py-1 backdrop-blur-md shadow-md">
          <button
            type="button"
            onClick={onBuyFuel}
            className={`flex items-center gap-1 text-[11px] font-bold tabular-nums ${
              fuelReserves <= 0 ? 'text-rose-400' : fuelReserves < 45 ? 'text-[#F57B20]' : 'text-[#38BDF8]'
            }`}
          >
            <Droplets className="w-3 h-3" />
            <span>{formatPersianNumber(fuelReserves)}</span>
            <Plus className="w-2.5 h-2.5" />
          </button>
          <span className="h-3 w-px bg-white/15" />
          <div className="flex items-center gap-0.5 text-[11px] font-bold text-[#67E8F9] tabular-nums">
            <Gem className="w-3 h-3" />
            <span>{formatPersianNumber(gems)}</span>
          </div>
          <span className="h-3 w-px bg-white/15" />
          <div className="flex items-center gap-1 text-[10px] text-[#DCE6F5]">
            {weather === 'rain' ? (
              <CloudRain className="w-3.5 h-3.5 text-[#60A5FA]" />
            ) : weather === 'fog' ? (
              <CloudFog className="w-3.5 h-3.5 text-[#CBD5E1]" />
            ) : weather === 'snow' ? (
              <Snowflake className="w-3.5 h-3.5 text-[#E0F2FE]" />
            ) : weather === 'cloudy' ? (
              <Cloud className="w-3.5 h-3.5 text-[#CBD6EC]" />
            ) : (
              <Sun className="w-3.5 h-3.5 text-[#F7B928]" />
            )}
            {dayPeriodFa && <span className="text-[#AFC0E3]">{dayPeriodFa}</span>}
          </div>
          {level >= 2 && onTimeStreak >= 2 && (
            <>
              <span className="h-3 w-px bg-white/15" />
              <span className="text-[10.5px] font-extrabold text-[#FFD866] tabular-nums whitespace-nowrap">
                ×{Math.min(2, 1 + (onTimeStreak - 1) * 0.15).toFixed(2)}
              </span>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
