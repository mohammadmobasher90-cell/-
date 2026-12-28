import React, { useState } from 'react';
import crestEmblemUrl from '../assets/images/empire_crest_emblem_1798449427451.jpg';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  LogIn,
  Mail,
  Plane,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { AuthService, mapAuthErrorFa } from '../services/AuthService';

type AuthMode = 'login' | 'register' | 'reset';

interface AuthScreenProps {
  onAuthenticated: () => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onAuthenticated }) => {
  const [mode, setMode] = useState<AuthMode>('login');
  const [username, setUsername] = useState('');
  const [airportName, setAirportName] = useState('فرودگاه بین‌المللی امپایر');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorFa, setErrorFa] = useState<string | null>(null);
  const [successFa, setSuccessFa] = useState<string | null>(null);
  const [logoFailed, setLogoFailed] = useState(false);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setErrorFa(null);
    setSuccessFa(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorFa(null);
    setSuccessFa(null);
    setLoading(true);

    try {
      if (mode === 'login') {
        await AuthService.loginWithEmail(email, password);
        onAuthenticated();
      } else if (mode === 'register') {
        await AuthService.registerWithEmail({
          username,
          email,
          password,
          confirmPassword,
          airportName,
        });
        onAuthenticated();
      } else {
        await AuthService.resetPassword(email);
        setSuccessFa('ایمیل بازیابی رمز عبور ارسال شد. صندوق ورودی و هرزنامه (Spam) را بررسی کنید.');
      }
    } catch (err) {
      const msg =
        err instanceof Error && !('code' in (err as object))
          ? err.message
          : mapAuthErrorFa(err);
      setErrorFa(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorFa(null);
    setSuccessFa(null);
    setLoading(true);
    try {
      await AuthService.loginWithGoogle();
      onAuthenticated();
    } catch (err) {
      setErrorFa(mapAuthErrorFa(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-gradient-to-b from-[#070E24]/86 via-[#0D1A4A]/72 to-[#070E24]/92 backdrop-blur-[3px] overflow-y-auto panel-scroll">
      <div className="w-full max-w-[880px] grid md:grid-cols-[1fr_390px] gap-6 items-center my-auto">
        {/* Brand showcase */}
        <div className="flex flex-col items-center text-center">
          <div className="relative w-40 h-40 sm:w-56 sm:h-56 flex items-center justify-center mb-2">
            {!logoFailed ? (
              <img
                src={crestEmblemUrl}
                alt="AIRPORT EMPIRE"
                referrerPolicy="no-referrer"
                onError={() => setLogoFailed(true)}
                className="w-40 h-40 sm:w-48 sm:h-48 rounded-full object-cover border-[3px] border-[#FFD866]/85 shadow-[0_16px_42px_rgba(0,0,0,0.72)]"
              />
            ) : (
              <div className="w-40 h-40 rounded-3xl bg-[#0F1B4C] border border-[#F7B928]/60 flex flex-col items-center justify-center gap-2">
                <Plane className="w-12 h-12 text-[#F7B928]" />
                <span className="font-display text-2xl font-extrabold text-[#F7B928]">
                  AIRPORT EMPIRE
                </span>
              </div>
            )}
          </div>
          <p
            dir="ltr"
            className="font-display text-xs sm:text-sm font-bold tracking-[0.18em] text-[#FFD866] uppercase"
          >
            BUILD YOUR AIRPORT. RULE THE SKIES.
          </p>
          <p className="mt-2.5 text-sm text-[#DCE6F5]/90 max-w-sm leading-relaxed">
            فرودگاه شخصی خود را بسازید، با حساب اختصاصی ذخیره ابری کنید و روی هر دستگاهی ادامه دهید.
          </p>
          <div className="mt-4 hidden md:flex items-center gap-2 text-xs text-[#20D4E6]">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>احراز هویت امن · بدون ذخیره رمز عبور · همگام‌سازی خودکار</span>
          </div>
        </div>

        {/* Auth Card */}
        <div className="rounded-2xl bg-[#0B1437]/95 border border-[#F7B928]/35 p-5 shadow-[0_24px_60px_rgba(0,0,0,0.55)]">
          {/* Tabs */}
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#070E24]/90 mb-4">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`h-9 rounded-lg text-xs font-bold transition whitespace-nowrap ${
                mode === 'login'
                  ? 'bg-[#223B9E] text-[#FFD866]'
                  : 'text-[#AFC0E3] hover:text-[#F4F7FC]'
              }`}
            >
              ورود
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`h-9 rounded-lg text-xs font-bold transition whitespace-nowrap ${
                mode === 'register'
                  ? 'bg-[#223B9E] text-[#FFD866]'
                  : 'text-[#AFC0E3] hover:text-[#F4F7FC]'
              }`}
            >
              ساخت حساب
            </button>
            <button
              type="button"
              onClick={() => switchMode('reset')}
              className={`h-9 rounded-lg text-xs font-bold transition whitespace-nowrap ${
                mode === 'reset'
                  ? 'bg-[#223B9E] text-[#FFD866]'
                  : 'text-[#AFC0E3] hover:text-[#F4F7FC]'
              }`}
            >
              بازیابی رمز
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-[11px] font-semibold text-[#AFC0E3] mb-1">
                    نام کاربری
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={30}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="مثلاً کاپیتان آریا"
                    className="w-full h-10 px-3 rounded-lg bg-[#14225C] border border-[#2E52CC]/50 text-sm text-[#F4F7FC] placeholder-[#8CA1CC] focus:outline-none focus:border-[#20D4E6]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#AFC0E3] mb-1">
                    نام اولیه فرودگاه
                  </label>
                  <input
                    type="text"
                    maxLength={36}
                    value={airportName}
                    onChange={(e) => setAirportName(e.target.value)}
                    placeholder="فرودگاه بین‌المللی امپایر"
                    className="w-full h-10 px-3 rounded-lg bg-[#14225C] border border-[#2E52CC]/50 text-sm text-[#F4F7FC] placeholder-[#8CA1CC] focus:outline-none focus:border-[#20D4E6]"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-[11px] font-semibold text-[#AFC0E3] mb-1">
                ایمیل
              </label>
              <div className="relative">
                <input
                  type="email"
                  required
                  dir="ltr"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="pilot@example.com"
                  className="w-full h-10 pl-3 pr-9 rounded-lg bg-[#14225C] border border-[#2E52CC]/50 text-sm text-[#F4F7FC] placeholder-[#8CA1CC] focus:outline-none focus:border-[#20D4E6] text-left"
                />
                <Mail className="w-4 h-4 text-[#8CA1CC] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {mode !== 'reset' && (
              <div>
                <label className="block text-[11px] font-semibold text-[#AFC0E3] mb-1">
                  رمز عبور
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    dir="ltr"
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full h-10 pl-9 pr-3 rounded-lg bg-[#14225C] border border-[#2E52CC]/50 text-sm text-[#F4F7FC] placeholder-[#8CA1CC] focus:outline-none focus:border-[#20D4E6] text-left"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label="نمایش رمز عبور"
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#9FB2D8] hover:text-[#F4F7FC]"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            {mode === 'register' && (
              <div>
                <label className="block text-[11px] font-semibold text-[#AFC0E3] mb-1">
                  تکرار رمز عبور
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  dir="ltr"
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-10 px-3 rounded-lg bg-[#14225C] border border-[#2E52CC]/50 text-sm text-[#F4F7FC] placeholder-[#8CA1CC] focus:outline-none focus:border-[#20D4E6] text-left"
                />
              </div>
            )}

            {errorFa && (
              <div className="flex items-start gap-2 rounded-xl bg-[#3D1B2A]/90 border border-[#F57B20]/45 p-2.5 text-xs text-[#FFD0B5] leading-relaxed">
                <AlertCircle className="w-4 h-4 text-[#F57B20] shrink-0 mt-0.5" />
                <span>{errorFa}</span>
              </div>
            )}

            {successFa && (
              <div className="flex items-start gap-2 rounded-xl bg-[#0E3A3D]/90 border border-[#20D4E6]/45 p-2.5 text-xs text-[#CFFAFE] leading-relaxed">
                <CheckCircle2 className="w-4 h-4 text-[#20D4E6] shrink-0 mt-0.5" />
                <span>{successFa}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-xl bg-gradient-to-l from-[#F57B20] to-[#F7B928] text-[#0B1437] font-extrabold text-sm flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.99] transition disabled:opacity-60"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : mode === 'login' ? (
                <LogIn className="w-4 h-4" />
              ) : mode === 'register' ? (
                <UserPlus className="w-4 h-4" />
              ) : (
                <KeyRound className="w-4 h-4" />
              )}
              <span>
                {mode === 'login'
                  ? 'ورود به فرودگاه'
                  : mode === 'register'
                  ? 'ایجاد حساب و شروع'
                  : 'ارسال لینک بازیابی'}
              </span>
            </button>
          </form>

          {mode !== 'reset' && (
            <>
              <div className="flex items-center gap-2 my-3">
                <div className="flex-1 h-px bg-[#F4F7FC]/12" />
                <span className="text-[10px] text-[#9FB2D8]">یا</span>
                <div className="flex-1 h-px bg-[#F4F7FC]/12" />
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={handleGoogleSignIn}
                className="w-full h-10 rounded-xl bg-[#F4F7FC] text-[#0B1437] font-bold text-xs flex items-center justify-center gap-2 hover:bg-white transition disabled:opacity-60"
              >
                <span className="font-display text-sm font-black text-[#1A73E8]">G</span>
                <span>ورود سریع با حساب گوگل</span>
              </button>
            </>
          )}

          {mode === 'login' && (
            <button
              type="button"
              onClick={() => switchMode('reset')}
              className="w-full mt-2.5 text-[11px] text-[#20D4E6] hover:underline"
            >
              رمز عبور خود را فراموش کرده‌اید؟
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
