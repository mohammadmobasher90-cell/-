import React, { useState } from 'react';
import { Award, Plane, Play, RotateCcw, Settings, ShieldCheck, UserCircle } from 'lucide-react';
import {
  AVATAR_OPTIONS,
  GameMode,
  PlayerProfile,
  SaveSyncStatus,
  formatPersianNumber,
} from '../game/types';
import { SaveStatusBadge } from './SaveStatusBadge';
import heroSunsetUrl from '../assets/images/start_hero_sunset_1798449427369.jpg';
import crestEmblemUrl from '../assets/images/empire_crest_emblem_1798449427451.jpg';

interface MainMenuProps {
  hasSave: boolean;
  defaultAirportName: string;
  profile: PlayerProfile | null;
  syncStatus: SaveSyncStatus;
  onNewGame: (mode: GameMode, airportName: string) => void;
  onContinue: () => void;
  onOpenAccount: () => void;
  onOpenSettings: () => void;
  onRetrySync: () => void;
}

const MODE_OPTIONS: { id: GameMode; label: string; desc: string }[] = [
  { id: 'career', label: 'حرفه‌ای', desc: 'مأموریت‌ها و توسعه تدریجی' },
  { id: 'free_play', label: 'آزاد', desc: 'مدیریت بی‌دغدغه با اعتبار بیشتر' },
  { id: 'rush_hour', label: 'ساعت اوج', desc: 'ترافیک سنگین و هیجان بالا' },
];

export const MainMenu: React.FC<MainMenuProps> = ({
  hasSave,
  defaultAirportName,
  profile,
  syncStatus,
  onNewGame,
  onContinue,
  onOpenAccount,
  onOpenSettings,
  onRetrySync,
}) => {
  const [selectedMode, setSelectedMode] = useState<GameMode>('career');
  const [airportName, setAirportName] = useState(profile?.airportName || defaultAirportName);
  const [crestFailed, setCrestFailed] = useState(false);
  const [heroFailed, setHeroFailed] = useState(false);

  const avatar = AVATAR_OPTIONS.find((a) => a.key === profile?.avatarKey) ?? AVATAR_OPTIONS[0];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 sm:p-6 bg-[#070E26] overflow-hidden">
      {/* Layer 1: Animated Golden-Hour Airport Key Art */}
      {!heroFailed ? (
        <img
          src={heroSunsetUrl}
          alt="چشم‌انداز سینمایی فرودگاه بین‌المللی امپایر در غروب"
          referrerPolicy="no-referrer"
          onError={() => setHeroFailed(true)}
          className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-80 ae-kenburns will-change-transform"
        />
      ) : (
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#08102B] via-[#172863] to-[#2B1D3B]" />
      )}

      {/* Layer 2: Cinematic Twilight Contrast Scrim */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-l from-[#060C22]/90 via-[#08102B]/55 to-[#060C22]/75" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050A1C]/92 via-transparent to-[#050A1C]/62" />

      {/* Layer 3: Drifting Warm Horizon Cloud Haze */}
      <div
        className="pointer-events-none absolute -bottom-16 -left-24 w-[70vw] h-[42vh] rounded-full blur-3xl ae-cloud-drift"
        style={{ background: 'radial-gradient(circle, rgba(247,185,40,0.34) 0%, transparent 70%)' }}
      />
      <div
        className="pointer-events-none absolute top-10 -right-16 w-[55vw] h-[34vh] rounded-full blur-3xl ae-cloud-drift"
        style={{
          background: 'radial-gradient(circle, rgba(32,212,230,0.22) 0%, transparent 72%)',
          animationDelay: '-8s',
        }}
      />

      {/* Layer 4: Subtle Ambient Crossing Jet Silhouette + Golden Contrail */}
      <div className="pointer-events-none absolute top-[18%] left-0 flex items-center ae-jet-cruise will-change-transform">
        <div className="w-24 sm:w-40 h-[2px] bg-gradient-to-l from-[#FFE48A]/85 via-[#F57B20]/40 to-transparent rounded-full" />
        <Plane className="w-5 h-5 sm:w-6 sm:h-6 text-[#FFF4D1] -mr-1 rotate-12 drop-shadow-[0_0_10px_rgba(255,216,102,0.85)]" />
      </div>

      {/* Main Responsive Stage */}
      <div className="relative z-10 w-full max-w-[960px] grid md:grid-cols-[1.08fr_385px] gap-6 md:gap-10 items-center">
        {/* Hero Brand Showcase */}
        <div className="flex flex-col items-center text-center">
          <div className="relative w-40 h-40 sm:w-56 sm:h-56 flex items-center justify-center mb-3 ae-float-soft will-change-transform">
            {/* Soft rotating radar halo behind the golden crest */}
            <div
              className="pointer-events-none absolute -inset-4 rounded-full opacity-45 ae-radar-sweep"
              style={{
                background:
                  'conic-gradient(from 0deg, transparent 0deg, rgba(247,185,40,0.55) 36deg, transparent 85deg, transparent 360deg)',
              }}
            />
            <div className="pointer-events-none absolute -inset-1 rounded-full bg-gradient-to-b from-[#FFE48A]/65 via-[#F57B20]/25 to-[#20D4E6]/35 blur-md" />
            <div className="relative w-full h-full rounded-full overflow-hidden border-[3px] border-[#FFD866]/85 shadow-[0_22px_54px_rgba(0,0,0,0.72),inset_0_0_24px_rgba(255,216,102,0.28)] bg-[#0B1437]">
              {!crestFailed ? (
                <img
                  src={crestEmblemUrl}
                  alt="نشان طلایی امپایر"
                  referrerPolicy="no-referrer"
                  onError={() => setCrestFailed(true)}
                  className="w-full h-full object-cover scale-[1.06]"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-b from-[#172863] to-[#0B1437]">
                  <Plane className="w-14 h-14 text-[#FFD866]" />
                </div>
              )}
            </div>
          </div>

          <h1
            dir="ltr"
            className="font-display text-4xl sm:text-6xl font-extrabold tracking-[0.06em] leading-none bg-gradient-to-b from-[#FFF4C2] via-[#FFD866] to-[#F57B20] bg-clip-text text-transparent drop-shadow-[0_6px_22px_rgba(0,0,0,0.75)]"
          >
            AIRPORT EMPIRE
          </h1>
          <p
            dir="ltr"
            className="mt-1.5 font-display text-xs sm:text-sm font-bold tracking-[0.22em] text-[#DCE6F5]/95 uppercase drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)]"
          >
            BUILD YOUR AIRPORT · RULE THE SKIES
          </p>

          <div className="mt-3 flex items-center justify-center gap-2.5 flex-wrap text-[11px] text-[#E5ECF9]/90">
            <span className="inline-flex items-center gap-1 drop-shadow">
              <ShieldCheck className="w-3.5 h-3.5 text-[#34D399]" />
              آفلاین و ذخیره محلی امن
            </span>
            <span aria-hidden="true" className="text-white/35">·</span>
            <SaveStatusBadge status={syncStatus} onRetry={onRetrySync} />
          </div>
        </div>

        {/* Sculpted Glass Control Console */}
        <div
          className="rounded-[24px] bg-[#091233]/88 border border-[#FFD866]/35 p-5 sm:p-6 shadow-[0_26px_64px_rgba(0,0,0,0.68),inset_0_1px_0_rgba(255,255,255,0.16)] backdrop-blur-xl space-y-4"
          dir="rtl"
        >
          {profile && (
            <button
              type="button"
              onClick={onOpenAccount}
              className="w-full flex items-center justify-between gap-2.5 p-2.5 rounded-2xl bg-[#111E55]/90 border border-[#4D77FF]/35 hover:border-[#20D4E6]/65 hover:bg-[#17286D] active:translate-y-0.5 transition text-right shadow-inner"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`w-10 h-10 rounded-xl bg-gradient-to-br ${avatar.bg} flex items-center justify-center shrink-0 border border-white/35 shadow-md`}
                >
                  <Plane className="w-5 h-5 text-[#0B1437]" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-[#F4F7FC] truncate">
                    {profile.displayName || profile.username}
                  </div>
                  <div className="text-[11px] font-bold text-[#FFD866] tabular-nums flex items-center gap-1.5">
                    <Award className="w-3 h-3 text-[#20D4E6] shrink-0" />
                    <span>
                      سطح {formatPersianNumber(profile.airportLevel)} · {formatPersianNumber(profile.credits)} اعتبار
                    </span>
                  </div>
                </div>
              </div>
              <span className="text-[11px] text-[#67E8F9] font-extrabold whitespace-nowrap">
                حساب من
              </span>
            </button>
          )}

          <div>
            <label className="block text-[11px] font-bold text-[#CBD6EC] mb-1.5">
              نام فرودگاه شما
            </label>
            <input
              type="text"
              value={airportName}
              onChange={(e) => setAirportName(e.target.value)}
              maxLength={36}
              className="w-full h-11 px-3.5 rounded-xl bg-[#0D1A4B]/95 border border-[#3B5FE0]/55 text-sm font-bold text-[#F4F7FC] placeholder-[#7B92C4] focus:outline-none focus:border-[#FFD866] focus:ring-2 focus:ring-[#FFD866]/25 shadow-inner transition"
              placeholder="فرودگاه بین‌المللی امپایر"
            />
          </div>

          <div>
            <span className="block text-[11px] font-bold text-[#CBD6EC] mb-1.5">
              حالت بازی
            </span>
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-[#060C22]/90 border border-white/10">
              {MODE_OPTIONS.map((opt) => {
                const active = selectedMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSelectedMode(opt.id)}
                    className={`h-9 rounded-xl text-xs font-extrabold whitespace-nowrap transition-all ${
                      active
                        ? 'btn-3d-cyan !h-9 !text-xs !border-b-[3px] !rounded-xl'
                        : 'text-[#AFC0E3] hover:text-white hover:bg-white/5'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            <p className="mt-1.5 text-[11px] text-[#AFC0E3] text-center">
              {MODE_OPTIONS.find((m) => m.id === selectedMode)?.desc}
            </p>
          </div>

          <div className="flex flex-col gap-2.5 pt-1">
            {hasSave && (
              <button
                type="button"
                onClick={onContinue}
                className="btn-3d-gold btn-3d-shimmer w-full h-12 text-base font-black"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>ادامه بازی</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onNewGame(selectedMode, airportName)}
              className={
                hasSave
                  ? 'btn-3d-navy w-full h-11 text-sm font-extrabold'
                  : 'btn-3d-gold btn-3d-shimmer w-full h-12 text-base font-black'
              }
            >
              <RotateCcw className="w-4 h-4" />
              <span>{hasSave ? 'شروع فرودگاه جدید' : 'شروع بازی'}</span>
            </button>

            <div className="grid grid-cols-2 gap-2.5 pt-0.5">
              <button
                type="button"
                onClick={onOpenAccount}
                className="btn-3d-navy h-10 text-xs font-bold !text-[#7CEEF9]"
              >
                <UserCircle className="w-4 h-4 text-[#20D4E6]" />
                <span>پروفایل و حساب</span>
              </button>
              <button
                type="button"
                onClick={onOpenSettings}
                className="btn-3d-navy h-10 text-xs font-bold"
              >
                <Settings className="w-4 h-4 text-[#FFD866]" />
                <span>تنظیمات</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
