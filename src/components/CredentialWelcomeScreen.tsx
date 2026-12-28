import React, { useState } from 'react';
import crestEmblemUrl from '../assets/images/empire_crest_emblem_1798449427451.jpg';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  HardDrive,
  KeyRound,
  Plane,
  ShieldCheck,
} from 'lucide-react';
import { PlayerProfile } from '../game/types';

interface CredentialWelcomeScreenProps {
  profile: PlayerProfile;
  generatedPassword?: string | null;
  generatedRecoveryCode?: string | null;
  isMigration?: boolean;
  onDownloadRecoveryCode: (code: string) => void;
  onContinue: () => void;
}

export const CredentialWelcomeScreen: React.FC<CredentialWelcomeScreenProps> = ({
  profile,
  generatedPassword,
  generatedRecoveryCode,
  isMigration = false,
  onDownloadRecoveryCode,
  onContinue,
}) => {
  const [showPassword, setShowPassword] = useState(false);
  const [showRecovery, setShowRecovery] = useState(true);
  const [copiedField, setCopiedField] = useState<'username' | 'password' | 'recovery' | 'uid' | null>(null);
  const [downloaded, setDownloaded] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);

  const handleCopy = (field: 'username' | 'password' | 'recovery' | 'uid', value: string) => {
    navigator.clipboard?.writeText(value).catch(() => undefined);
    setCopiedField(field);
    window.setTimeout(() => setCopiedField(null), 1800);
  };

  const handleDownload = () => {
    if (!generatedRecoveryCode) return;
    onDownloadRecoveryCode(generatedRecoveryCode);
    setDownloaded(true);
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-gradient-to-b from-[#070E24]/90 via-[#0D1A4A]/80 to-[#070E24]/94 backdrop-blur-[3px] overflow-y-auto panel-scroll">
      <div className="w-full max-w-[560px] rounded-2xl bg-[#0B1437]/96 border border-[#F7B928]/40 p-5 sm:p-6 shadow-[0_24px_60px_rgba(0,0,0,0.65)] my-auto">
        <div className="flex flex-col items-center text-center mb-4">
          {!logoFailed ? (
            <img
              src={crestEmblemUrl}
              alt="AIRPORT EMPIRE"
              referrerPolicy="no-referrer"
              onError={() => setLogoFailed(true)}
              className="w-20 h-20 rounded-full object-cover border-2 border-[#FFD866]/80 drop-shadow-[0_10px_20px_rgba(0,0,0,0.6)] mb-2"
            />
          ) : (
            <div className="w-16 h-16 rounded-2xl bg-[#0F1B4C] border border-[#F7B928]/50 flex items-center justify-center mb-2">
              <Plane className="w-9 h-9 text-[#F7B928]" />
            </div>
          )}
          <h1 className="text-lg sm:text-xl font-extrabold text-[#FFD866]">
            {isMigration
              ? 'ارتقای امنیتی حساب محلی انجام شد!'
              : 'حساب محلی شما با موفقیت ساخته شد!'}
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[#DCE6F5]/90 leading-relaxed">
            {isMigration
              ? 'رمز عبور فعلی شما با تأییدگر امن محافظت شد و یک کد بازیابی یک‌بارنمایشی برای حفاظت از حساب شما صادر گردید.'
              : 'بدون نیاز به ایمیل یا شماره تلفن، یک پروفایل یکتا با رمز عبور و کد بازیابی امن برای فرودگاه شما ایجاد شد.'}
          </p>
        </div>

        {/* One-time Credentials */}
        <div className="space-y-2.5 mb-4">
          {/* Username */}
          <div className="rounded-xl bg-[#111E55]/90 border border-[#2E52CC]/45 p-3">
            <div className="text-[11px] font-semibold text-[#AFC0E3] mb-1">
              نام کاربری ثابت (مخصوص ورود و انتقال ابری آینده)
            </div>
            <div className="flex items-center justify-between gap-2">
              <span
                dir="ltr"
                className="font-mono text-base font-extrabold text-[#F4F7FC] tracking-wide truncate"
              >
                {profile.username}
              </span>
              <button
                type="button"
                onClick={() => handleCopy('username', profile.username)}
                className="h-9 px-3 rounded-lg bg-[#223B9E] text-[#F4F7FC] text-xs font-bold flex items-center gap-1.5 hover:bg-[#2E52CC] transition shrink-0"
              >
                {copiedField === 'username' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#34D399]" />
                    <span>کپی شد</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>کپی</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Password (shown only once on creation or when reset) */}
          {generatedPassword && (
            <div className="rounded-xl bg-[#111E55]/90 border border-[#F7B928]/45 p-3">
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-[11px] font-semibold text-[#FFD866] flex items-center gap-1">
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>رمز عبور اولیه (فقط همین یک بار نمایش داده می‌شود)</span>
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span
                  dir="ltr"
                  className="font-mono text-sm sm:text-base font-extrabold text-[#FFD866] tracking-wider truncate"
                >
                  {showPassword ? generatedPassword : '••••••••••••••••••'}
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'مخفی کردن رمز عبور' : 'نمایش رمز عبور'}
                    className="h-9 w-9 rounded-lg bg-[#08102B]/80 border border-[#F4F7FC]/15 text-[#DCE6F5] flex items-center justify-center hover:bg-[#192D7A] transition"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopy('password', generatedPassword)}
                    className="h-9 px-3 rounded-lg bg-[#223B9E] text-[#F4F7FC] text-xs font-bold flex items-center gap-1.5 hover:bg-[#2E52CC] transition"
                  >
                    {copiedField === 'password' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#34D399]" />
                        <span>کپی شد</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>کپی</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Recovery Code (shown only once) */}
          {generatedRecoveryCode && (
            <div className="rounded-xl bg-[#0F2638]/95 border border-[#20D4E6]/55 p-3">
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-[11px] font-bold text-[#20D4E6] flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>کد بازیابی حساب (فقط همین یک بار نمایش داده می‌شود)</span>
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 flex-wrap sm:flex-nowrap">
                <span
                  dir="ltr"
                  className="font-mono text-sm sm:text-base font-extrabold text-[#67E8F9] tracking-wider break-all"
                >
                  {showRecovery ? generatedRecoveryCode : 'AE-••••-••••-••••-••••'}
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowRecovery((v) => !v)}
                    aria-label={showRecovery ? 'مخفی کردن کد بازیابی' : 'نمایش کد بازیابی'}
                    className="h-9 w-9 rounded-lg bg-[#08102B]/80 border border-[#20D4E6]/30 text-[#DCE6F5] flex items-center justify-center hover:bg-[#192D7A] transition"
                  >
                    {showRecovery ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopy('recovery', generatedRecoveryCode)}
                    className="h-9 px-2.5 rounded-lg bg-[#145E78] text-[#F4F7FC] text-xs font-bold flex items-center gap-1 hover:bg-[#197A9C] transition"
                  >
                    {copiedField === 'recovery' ? (
                      <Check className="w-3.5 h-3.5 text-[#34D399]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedField === 'recovery' ? 'کپی شد' : 'کپی'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownload}
                    className="h-9 px-2.5 rounded-lg bg-[#20D4E6] text-[#0B1437] text-xs font-extrabold flex items-center gap-1 hover:brightness-110 transition"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{downloaded ? 'ذخیره شد' : 'دانلود فایل'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Player UUID */}
          <div className="rounded-xl bg-[#08102B]/80 border border-[#F4F7FC]/10 px-3 py-2 flex items-center justify-between gap-2 text-[11px] text-[#9FB2D8]">
            <span>شناسه بازیکن (UUID):</span>
            <button
              type="button"
              onClick={() => handleCopy('uid', profile.uid)}
              className="flex items-center gap-1 hover:text-[#FFD866] transition truncate"
              title="کپی شناسه بازیکن"
            >
              <span dir="ltr" className="font-mono text-[#20D4E6] truncate">
                {profile.uid}
              </span>
              {copiedField === 'uid' ? (
                <Check className="w-3 h-3 text-[#34D399] shrink-0" />
              ) : (
                <Copy className="w-3 h-3 shrink-0" />
              )}
            </button>
          </div>
        </div>

        {/* Critical outside-game warning */}
        <div className="space-y-2 mb-5">
          <div className="flex items-start gap-2 rounded-xl bg-[#3B1E12]/85 border border-[#F57B20]/45 p-3 text-xs text-[#FFE0C2] leading-relaxed">
            <AlertTriangle className="w-4 h-4 text-[#F57B20] shrink-0 mt-0.5" />
            <span>
              <strong>هشدار مهم:</strong> اصل رمز عبور و کد بازیابی در بازی ذخیره نمی‌شود (فقط تأییدگر رمزنگاری‌شده نگه‌داری می‌شود). حتماً این اطلاعات را <strong>خارج از بازی</strong> ذخیره کنید؛ در صورت از دست دادن هر دو و پاک شدن داده‌های دستگاه، بازیابی حساب محلی ممکن نخواهد بود.
            </span>
          </div>
          <div className="flex items-start gap-2 rounded-xl bg-[#0E2F35]/80 border border-[#20D4E6]/35 p-2.5 text-[11px] text-[#CFFAFE] leading-relaxed">
            <HardDrive className="w-4 h-4 text-[#20D4E6] shrink-0 mt-0.5" />
            <span>
              وضعیت حساب: <strong>حساب محلی</strong> — روی این دستگاه ساخته شده و هنوز روی هیچ سرور ابری ثبت نشده است. بعداً می‌توانید از «تنظیمات ← حساب و امنیت» رمز را تغییر دهید، کد بازیابی جدید بسازید یا فایل پشتیبان رمزنگاری‌شده بگیرید.
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onContinue}
          className="w-full h-12 rounded-xl bg-gradient-to-l from-[#F57B20] to-[#F7B928] text-[#0B1437] font-extrabold text-sm flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.99] transition shadow-lg"
        >
          <span>یادداشت کردم — ادامه به فرودگاه</span>
          <ArrowLeft className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
