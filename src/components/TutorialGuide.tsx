import React, { useEffect, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Hammer,
  MapPin,
  PlaneLanding,
  PlaneTakeoff,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import { formatPersianNumber } from '../game/types';

interface TutorialGuideProps {
  step: number;
  onSkip: () => void;
  onOpenBuild: () => void;
  onOpenFlights?: () => void;
  onOpenEmpire?: () => void;
  onDispatchFirst?: () => void;
}

interface AcademyStep {
  title: string;
  badge: string;
  desc: string;
  tip: string;
  icon: React.FC<{ className?: string; style?: React.CSSProperties }>;
  accent: string;
  actionLabel?: string;
  actionKind?: 'dispatch' | 'build' | 'flights' | 'empire';
}

const STEPS: AcademyStep[] = [
  {
    title: 'قدم ۱ از ۶ · پذیرش اولین پرواز ورودی',
    badge: 'برج مراقبت',
    desc: 'هواپیمای ورودی را از لیست سمت راست یا روی نقشه انتخاب کنید و باند و گیت خالی برایش مشخص نمایید.',
    tip: 'دکمه «اعزام خودکار همه» بالای لیست، پروازهای آماده را سریع و بدون تداخل هدایت می‌کند.',
    icon: PlaneLanding,
    accent: '#20D4E6',
    actionLabel: 'انتخاب و پذیرش پرواز',
    actionKind: 'dispatch',
  },
  {
    title: 'قدم ۲ از ۶ · عملیات زمینی و یخ‌زدایی',
    badge: 'رمپ و سرویس',
    desc: 'بعد از پارک در گیت، خودروهای سوخت‌رسان، باربری، پذیرایی و اتوبوس به‌صورت خودکار وارد عمل می‌شوند.',
    tip: 'در هوای برفی قبل از برخاست حتماً روی هواپیما بزنید و خودروی یخ‌زدایی را اعزام کنید.',
    icon: Wrench,
    accent: '#38BDF8',
    actionLabel: 'مشاهده وضعیت پروازها',
    actionKind: 'flights',
  },
  {
    title: 'قدم ۳ از ۶ · مجوز برخاست و ترافیک ایمن',
    badge: 'خروج پرواز',
    desc: 'پس از اتمام سرویس‌ها، مجوز خروج را صادر کنید تا بکسل هواپیما را از گیت بیرون کشیده و به باند بفرستد.',
    tip: 'حالت کنترل (خودکار / نیمه‌خودکار / دستی) را از نوار بالا تغییر دهید؛ هر پرواز روی باند رزروشده‌اش می‌نشیند.',
    icon: PlaneTakeoff,
    accent: '#34D399',
    actionLabel: 'باز کردن لیست پروازها',
    actionKind: 'flights',
  },
  {
    title: 'قدم ۴ از ۶ · ساخت‌وساز آزاد به سبک کلش',
    badge: 'ساخت آزاد',
    desc: 'از دکمه «ساخت و ارتقا» وارد تب «ساخت آزاد» شوید، هر سازه‌ای را روی شبکه سبز/قرمز بکشید، بچرخانید و با تیک سبز بسازید.',
    tip: 'روی حباب‌های طلایی و آبی بالای ساختمان‌ها بزنید تا درآمد و سوخت ذخیره‌شده را جمع‌آوری کنید.',
    icon: Hammer,
    accent: '#F7B928',
    actionLabel: 'باز کردن کارگاه ساخت',
    actionKind: 'build',
  },
  {
    title: 'قدم ۵ از ۶ · قوانین احداث باند و تاکسی‌وی',
    badge: 'نکته مهم نقشه',
    desc: 'باند جدید را فقط روی زمین‌های خریداری‌شده در شمال یا جنوب بزرگراه شهری بسازید تا با خیابان یا ساختمان‌ها تداخل نکند.',
    tip: 'مسیر اتصال تاکسی‌وی به باندهای شمال/جنوب به‌طور خودکار از پل غربی یا شرقی عبور می‌کند تا هواپیما از روی باند فعال یا وسط خیابان رد نشود.',
    icon: MapPin,
    accent: '#F57B20',
    actionLabel: 'بخش باند و توسعه زمین',
    actionKind: 'build',
  },
  {
    title: 'قدم ۶ از ۶ · امپراتوری، پرسنل و مسیریابی نقشه',
    badge: 'حرفه‌ای شو!',
    desc: 'با کشیدن نقشه و بزرگ‌نمایی (یا دکمه رادار گوشه پایین) بین زون‌های غربی، شرقی، شمالی و جنوبی جابجا شوید.',
    tip: 'در تب «امپراتوری» می‌توانید پرسنل را ارتقا دهید، خطوط پرواز جهانی باز کنید و ظاهر ترمینال را تغییر دهید.',
    icon: Sparkles,
    accent: '#A78BFA',
    actionLabel: 'ورود به مدیریت امپراتوری',
    actionKind: 'empire',
  },
];

export const TutorialGuide: React.FC<TutorialGuideProps> = ({
  step,
  onSkip,
  onOpenBuild,
  onOpenFlights,
  onOpenEmpire,
  onDispatchFirst,
}) => {
  const [viewIdx, setViewIdx] = useState<number>(() => Math.min(Math.max(0, step), STEPS.length - 1));
  const [userBrowsed, setUserBrowsed] = useState(false);

  useEffect(() => {
    if (!userBrowsed) {
      setViewIdx(Math.min(Math.max(0, step), STEPS.length - 1));
    }
  }, [step, userBrowsed]);

  const finished = step >= STEPS.length;
  const current = STEPS[Math.min(viewIdx, STEPS.length - 1)];
  const Icon = current.icon;

  const handleAction = () => {
    if (current.actionKind === 'dispatch' && onDispatchFirst) {
      onDispatchFirst();
    } else if (current.actionKind === 'build') {
      onOpenBuild();
    } else if (current.actionKind === 'flights' && onOpenFlights) {
      onOpenFlights();
    } else if (current.actionKind === 'empire' && onOpenEmpire) {
      onOpenEmpire();
    }
  };

  return (
    <div
      className="fixed bottom-[max(96px,calc(env(safe-area-inset-bottom)+88px))] left-1/2 -translate-x-1/2 z-20 w-[calc(100vw-20px)] max-w-[460px] pointer-events-auto"
      dir="rtl"
    >
      <div
        className="rounded-2xl bg-[#0A1334]/96 border-2 px-3.5 py-3 shadow-[0_18px_50px_rgba(0,0,0,0.65)] backdrop-blur-md space-y-2.5"
        style={{ borderColor: `${finished ? '#34D399' : current.accent}88` }}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2.5 min-w-0">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border"
              style={{
                backgroundColor: `${finished ? '#34D399' : current.accent}22`,
                borderColor: `${finished ? '#34D399' : current.accent}66`,
              }}
            >
              {finished ? (
                <Check className="w-5 h-5 text-[#34D399]" />
              ) : (
                <Icon className="w-5 h-5" style={{ color: current.accent }} />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-black text-[#FFD866]">
                  {finished ? 'آکادمی فرودگاه تکمیل شد!' : current.title}
                </span>
                {!finished && (
                  <span
                    className="px-1.5 py-0.5 rounded text-[9.5px] font-bold"
                    style={{
                      backgroundColor: `${current.accent}22`,
                      color: current.accent,
                    }}
                  >
                    {current.badge}
                  </span>
                )}
              </div>
              <p className="text-[11px] leading-relaxed text-[#E2EBF8] mt-1">
                {finished
                  ? 'همه آموزش‌های اصلی را مرور کردید! هر زمان خواستید می‌توانید از دکمه علامت سؤال (?) کنار دکمه‌های زوم این راهنما را دوباره باز کنید.'
                  : current.desc}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onSkip}
            aria-label="بستن آموزش"
            className="w-7 h-7 rounded-lg flex items-center justify-center text-[#9FB2D8] hover:bg-[#1A2D70] shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Focused tip callout */}
        {!finished && (
          <div className="rounded-xl bg-[#112055]/85 border border-white/10 px-2.5 py-1.5 flex items-start gap-1.5 text-[10.5px] text-[#C6D4F0] leading-snug">
            <Compass className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: current.accent }} />
            <span>{current.tip}</span>
          </div>
        )}

        {/* Navigation + Progress + Contextual Action */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-[#F4F7FC]/10">
          <div className="flex items-center gap-1">
            {STEPS.map((s, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`رفتن به قدم ${idx + 1}`}
                onClick={() => {
                  setUserBrowsed(true);
                  setViewIdx(idx);
                }}
                className={`h-2 rounded-full transition-all ${
                  idx === viewIdx
                    ? 'w-6'
                    : idx < step
                    ? 'w-3.5 opacity-80'
                    : 'w-2.5 opacity-35 hover:opacity-65'
                }`}
                style={{
                  backgroundColor:
                    idx < step ? '#34D399' : idx === viewIdx ? s.accent : '#4F6296',
                }}
              />
            ))}
            <span className="text-[10px] font-bold text-[#9FB2D8] mr-1 tabular-nums">
              {formatPersianNumber(Math.min(viewIdx + 1, STEPS.length))}/{formatPersianNumber(STEPS.length)}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={viewIdx <= 0}
              onClick={() => {
                setUserBrowsed(true);
                setViewIdx((v) => Math.max(0, v - 1));
              }}
              aria-label="قدم قبلی"
              className="btn-3d-navy !h-7 !w-7 !p-0 !border-b-[2px] !rounded-lg"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={viewIdx >= STEPS.length - 1}
              onClick={() => {
                setUserBrowsed(true);
                setViewIdx((v) => Math.min(STEPS.length - 1, v + 1));
              }}
              aria-label="قدم بعدی"
              className="btn-3d-navy !h-7 !w-7 !p-0 !border-b-[2px] !rounded-lg"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {!finished && current.actionLabel && (
              <button
                type="button"
                onClick={handleAction}
                className="btn-3d-gold !h-7 !px-2.5 !text-[10.5px] !border-b-[2px] !rounded-lg"
              >
                {current.actionLabel}
              </button>
            )}

            <button
              type="button"
              onClick={onSkip}
              className="btn-3d-navy !h-7 !px-2.5 !text-[10.5px] !border-b-[2px] !rounded-lg"
            >
              {finished ? 'بستن' : 'رد کردن'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
