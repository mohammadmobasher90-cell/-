import React, { useRef, useState } from 'react';
import crestEmblemUrl from '../assets/images/empire_crest_emblem_1798449427451.jpg';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  FileUp,
  KeyRound,
  LogIn,
  Plane,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { formatPersianNumber } from '../game/types';
import { BackupPreviewInfo } from '../services/BackupManager';
import { PasswordStrengthResult } from '../services/CredentialManager';

type LoginTab = 'login' | 'recovery' | 'backup';

interface LocalLoginScreenProps {
  usernameHint?: string;
  onLogin: (username: string, password: string) => Promise<{ ok: boolean; errorFa?: string }>;
  onResetWithRecovery: (
    username: string,
    recoveryCode: string,
    newPassword: string,
    confirmPassword: string
  ) => Promise<{ ok: boolean; errorFa?: string }>;
  onVerifyBackup: (rawJson: string, secret: string) => Promise<BackupPreviewInfo>;
  onConfirmRestoreBackup: (
    preview: BackupPreviewInfo,
    newPasswordIfMissing?: string
  ) => Promise<void>;
  onEvaluateStrength: (pw: string) => PasswordStrengthResult;
  onStartFreshLocalAccount: () => Promise<void>;
}

export const LocalLoginScreen: React.FC<LocalLoginScreenProps> = ({
  usernameHint = '',
  onLogin,
  onResetWithRecovery,
  onVerifyBackup,
  onConfirmRestoreBackup,
  onEvaluateStrength,
  onStartFreshLocalAccount,
}) => {
  const [tab, setTab] = useState<LoginTab>('login');
  const [logoFailed, setLogoFailed] = useState(false);

  // Login tab state
  const [username, setUsername] = useState(usernameHint);
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorFa, setErrorFa] = useState<string | null>(null);
  const [successFa, setSuccessFa] = useState<string | null>(null);

  // Recovery tab state
  const [recUsername, setRecUsername] = useState(usernameHint);
  const [recoveryCode, setRecoveryCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPw, setShowNewPw] = useState(false);

  // Backup restore tab state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [backupFileName, setBackupFileName] = useState('');
  const [backupRawJson, setBackupRawJson] = useState('');
  const [backupSecret, setBackupSecret] = useState('');
  const [showBackupSecret, setShowBackupSecret] = useState(false);
  const [backupPreview, setBackupPreview] = useState<BackupPreviewInfo | null>(null);
  const [restoreNewPw, setRestoreNewPw] = useState('');

  // Fresh account confirmation
  const [confirmFresh, setConfirmFresh] = useState(false);

  const strength = onEvaluateStrength(newPassword);

  const switchTab = (next: LoginTab) => {
    setTab(next);
    setErrorFa(null);
    setSuccessFa(null);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorFa(null);
    setSuccessFa(null);
    setBusy(true);
    try {
      const res = await onLogin(username.trim(), password);
      if (!res.ok) {
        setErrorFa(res.errorFa ?? 'نام کاربری یا رمز عبور نادرست است.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleRecoverySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorFa(null);
    setSuccessFa(null);
    setBusy(true);
    try {
      const res = await onResetWithRecovery(
        recUsername.trim(),
        recoveryCode.trim(),
        newPassword,
        confirmPassword
      );
      if (!res.ok) {
        setErrorFa(res.errorFa ?? 'بازیابی حساب ناموفق بود.');
      } else {
        setSuccessFa('رمز عبور با موفقیت بازنشانی شد و وارد فرودگاه شدید.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handlePickFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorFa(null);
    setBackupPreview(null);
    const file = e.target.files?.[0];
    if (!file) return;
    setBackupFileName(file.name);
    const text = await file.text();
    setBackupRawJson(text);
  };

  const handleVerifyBackup = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorFa(null);
    setSuccessFa(null);
    if (!backupRawJson) {
      setErrorFa('لطفاً ابتدا فایل پشتیبان رمزنگاری‌شده را انتخاب کنید.');
      return;
    }
    setBusy(true);
    try {
      const preview = await onVerifyBackup(backupRawJson, backupSecret);
      setBackupPreview(preview);
      setSuccessFa('رمزگشایی و بررسی صحت فایل پشتیبان با موفقیت انجام شد.');
    } catch (err) {
      setErrorFa(err instanceof Error ? err.message : 'بررسی فایل پشتیبان ناموفق بود.');
      setBackupPreview(null);
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmRestore = async () => {
    if (!backupPreview) return;
    setErrorFa(null);
    setBusy(true);
    try {
      await onConfirmRestoreBackup(backupPreview, restoreNewPw || undefined);
    } catch (err) {
      setErrorFa(err instanceof Error ? err.message : 'خطا در بازیابی اطلاعات فرودگاه.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateFresh = async () => {
    setBusy(true);
    try {
      await onStartFreshLocalAccount();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-gradient-to-b from-[#070E24]/92 via-[#0D1A4A]/82 to-[#070E24]/95 backdrop-blur-[3px] overflow-y-auto panel-scroll">
      <div className="w-full max-w-[520px] rounded-2xl bg-[#0B1437]/96 border border-[#F7B928]/40 p-5 sm:p-6 shadow-[0_24px_60px_rgba(0,0,0,0.65)] my-auto">
        {/* Header */}
        <div className="flex flex-col items-center text-center mb-4">
          {!logoFailed ? (
            <img
              src={crestEmblemUrl}
              alt="AIRPORT EMPIRE"
              referrerPolicy="no-referrer"
              onError={() => setLogoFailed(true)}
              className="w-18 h-18 rounded-full object-cover border-2 border-[#FFD866]/80 shadow-lg mb-1.5"
            />
          ) : (
            <div className="w-14 h-14 rounded-2xl bg-[#0F1B4C] border border-[#F7B928]/50 flex items-center justify-center mb-1.5">
              <Plane className="w-8 h-8 text-[#F7B928]" />
            </div>
          )}
          <h1 className="text-lg font-extrabold text-[#FFD866]">ورود و بازیابی حساب محلی</h1>
          <p className="text-xs text-[#AFC0E3] mt-0.5">
            بدون نیاز به اینترنت یا سرور خارجی — اطلاعات به‌صورت محلی تأیید می‌شوند.
          </p>
        </div>

        {/* Mode Tabs */}
        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#08102B]/85 mb-4">
          {(
            [
              { id: 'login', label: 'ورود به حساب' },
              { id: 'recovery', label: 'کد بازیابی' },
              { id: 'backup', label: 'فایل پشتیبان' },
            ] as { id: LoginTab; label: string }[]
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => switchTab(item.id)}
              className={`h-9 rounded-lg text-[11px] font-bold transition ${
                tab === item.id
                  ? 'bg-[#223B9E] text-[#FFD866] shadow'
                  : 'text-[#AFC0E3] hover:text-[#F4F7FC]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Feedback banners */}
        {errorFa && (
          <div className="mb-3 rounded-xl bg-[#3B1E12]/90 border border-[#F57B20]/45 p-2.5 text-xs text-[#FFD0B5] flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-[#F57B20] shrink-0 mt-0.5" />
            <span>{errorFa}</span>
          </div>
        )}
        {successFa && (
          <div className="mb-3 rounded-xl bg-[#0E2F35]/90 border border-[#34D399]/45 p-2.5 text-xs text-[#A7F3D0] flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#34D399] shrink-0 mt-0.5" />
            <span>{successFa}</span>
          </div>
        )}

        {/* TAB 1: Login */}
        {tab === 'login' && (
          <form onSubmit={(e) => void handleLoginSubmit(e)} className="space-y-3">
            <div>
              <label className="block text-xs text-[#AFC0E3] mb-1">نام کاربری</label>
              <input
                type="text"
                dir="ltr"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="AirportKing-4821"
                className="w-full h-10 px-3 rounded-xl bg-[#111E55]/90 border border-[#2E52CC]/50 text-sm font-mono text-[#F4F7FC] placeholder-[#7B8FB8] focus:outline-none focus:border-[#20D4E6]"
              />
            </div>

            <div>
              <label className="block text-xs text-[#AFC0E3] mb-1">رمز عبور</label>
              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'}
                  dir="ltr"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-10 pl-10 pr-3 rounded-xl bg-[#111E55]/90 border border-[#2E52CC]/50 text-sm font-mono text-[#F4F7FC] focus:outline-none focus:border-[#20D4E6]"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label={showPw ? 'مخفی کردن رمز' : 'نمایش رمز'}
                  className="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center text-[#AFC0E3] hover:text-[#FFD866]"
                >
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full h-11 rounded-xl bg-gradient-to-l from-[#F57B20] to-[#F7B928] text-[#0B1437] text-sm font-extrabold flex items-center justify-center gap-2 hover:brightness-110 transition disabled:opacity-50"
            >
              <LogIn className="w-4 h-4" />
              <span>{busy ? 'در حال بررسی...' : 'ورود به فرودگاه'}</span>
            </button>
          </form>
        )}

        {/* TAB 2: Recovery Code Password Reset */}
        {tab === 'recovery' && (
          <form onSubmit={(e) => void handleRecoverySubmit(e)} className="space-y-3">
            <div className="text-[11px] text-[#CFFAFE] rounded-xl bg-[#0E2F35]/70 border border-[#20D4E6]/30 p-2.5 flex items-start gap-2 leading-relaxed">
              <ShieldCheck className="w-4 h-4 text-[#20D4E6] shrink-0 mt-0.5" />
              <span>نام کاربری و کد بازیابی (با فرمت AE-XXXX-XXXX-XXXX-XXXX) را وارد کنید تا رمز عبور جدید ثبت شود.</span>
            </div>

            <div>
              <label className="block text-xs text-[#AFC0E3] mb-1">نام کاربری</label>
              <input
                type="text"
                dir="ltr"
                value={recUsername}
                onChange={(e) => setRecUsername(e.target.value)}
                placeholder="AirportKing-4821"
                className="w-full h-10 px-3 rounded-xl bg-[#111E55]/90 border border-[#2E52CC]/50 text-sm font-mono text-[#F4F7FC] focus:outline-none focus:border-[#20D4E6]"
              />
            </div>

            <div>
              <label className="block text-xs text-[#AFC0E3] mb-1">کد بازیابی</label>
              <input
                type="text"
                dir="ltr"
                value={recoveryCode}
                onChange={(e) => setRecoveryCode(e.target.value)}
                placeholder="AE-XXXX-XXXX-XXXX-XXXX"
                className="w-full h-10 px-3 rounded-xl bg-[#111E55]/90 border border-[#20D4E6]/45 text-sm font-mono text-[#67E8F9] focus:outline-none focus:border-[#20D4E6]"
              />
            </div>

            <div>
              <label className="block text-xs text-[#AFC0E3] mb-1">رمز عبور جدید (حداقل ۱۵ کاراکتر)</label>
              <div className="relative">
                <input
                  type={showNewPw ? 'text' : 'password'}
                  dir="ltr"
                  maxLength={64}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full h-10 pl-10 pr-3 rounded-xl bg-[#111E55]/90 border border-[#2E52CC]/50 text-sm font-mono text-[#F4F7FC] focus:outline-none focus:border-[#20D4E6]"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPw((v) => !v)}
                  className="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center text-[#AFC0E3]"
                >
                  {showNewPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {newPassword && (
                <div className="mt-1.5 space-y-1">
                  <div className="h-1.5 bg-[#08102B] rounded-full overflow-hidden">
                    <div
                      className="h-full transition-all"
                      style={{
                        width: `${(strength.score / 4) * 100}%`,
                        backgroundColor: strength.color,
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[10px]">
                    <span style={{ color: strength.color }} className="font-bold">
                      {strength.labelFa}
                    </span>
                    <span className="text-[#9FB2D8]">{strength.hintFa}</span>
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs text-[#AFC0E3] mb-1">تکرار رمز عبور جدید</label>
              <input
                type={showNewPw ? 'text' : 'password'}
                dir="ltr"
                maxLength={64}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[#111E55]/90 border border-[#2E52CC]/50 text-sm font-mono text-[#F4F7FC] focus:outline-none focus:border-[#20D4E6]"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full h-11 rounded-xl bg-gradient-to-l from-[#14A6BE] to-[#20D4E6] text-[#0B1437] text-sm font-extrabold flex items-center justify-center gap-2 hover:brightness-110 transition disabled:opacity-50"
            >
              <KeyRound className="w-4 h-4" />
              <span>{busy ? 'در حال بازنشانی...' : 'بازنشانی رمز و ورود'}</span>
            </button>
          </form>
        )}

        {/* TAB 3: Encrypted Backup Restore */}
        {tab === 'backup' && (
          <div className="space-y-3">
            <form onSubmit={(e) => void handleVerifyBackup(e)} className="space-y-3">
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,.ae-backup.json,application/json"
                  onChange={(e) => void handlePickFile(e)}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full h-12 rounded-xl border border-dashed border-[#20D4E6]/55 bg-[#0F204A]/70 text-xs text-[#DCE6F5] flex items-center justify-center gap-2 hover:bg-[#173068] transition"
                >
                  <FileUp className="w-4 h-4 text-[#20D4E6]" />
                  <span className="truncate max-w-[85%]">
                    {backupFileName || 'انتخاب فایل پشتیبان رمزنگاری‌شده (.ae-backup.json)'}
                  </span>
                </button>
              </div>

              <div>
                <label className="block text-xs text-[#AFC0E3] mb-1">
                  رمز فایل پشتیبان یا کد بازیابی
                </label>
                <div className="relative">
                  <input
                    type={showBackupSecret ? 'text' : 'password'}
                    dir="ltr"
                    value={backupSecret}
                    onChange={(e) => setBackupSecret(e.target.value)}
                    placeholder="رمز عبور یا کد AE-..."
                    className="w-full h-10 pl-10 pr-3 rounded-xl bg-[#111E55]/90 border border-[#2E52CC]/50 text-sm font-mono text-[#F4F7FC] focus:outline-none focus:border-[#20D4E6]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowBackupSecret((v) => !v)}
                    className="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center text-[#AFC0E3]"
                  >
                    {showBackupSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full h-10 rounded-xl bg-[#223B9E] text-[#F4F7FC] text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-[#2E52CC] transition disabled:opacity-50"
              >
                <Upload className="w-4 h-4" />
                <span>{busy ? 'در حال رمزگشایی...' : 'بررسی صحت و پیش‌نمایش پشتیبان'}</span>
              </button>
            </form>

            {backupPreview && (
              <div className="rounded-xl bg-[#0E2F35]/90 border border-[#34D399]/50 p-3 space-y-2.5 text-xs">
                <div className="font-bold text-[#6EE7B7]">پیش‌نمایش تأییدشده پشتیبان:</div>
                <div className="grid grid-cols-2 gap-1.5 text-[11px] text-[#DCE6F5]">
                  <div>فرودگاه: <strong>{backupPreview.airportName}</strong></div>
                  <div>سطح: <strong>{formatPersianNumber(backupPreview.airportLevel)}</strong></div>
                  <div>اعتبار: <strong>{formatPersianNumber(backupPreview.credits)}</strong></div>
                  <div>زمین‌ها: <strong>{formatPersianNumber(backupPreview.landCount)}</strong></div>
                  <div>نام کاربری: <strong dir="ltr" className="font-mono">{backupPreview.username}</strong></div>
                  <div>ارتقاها: <strong>{formatPersianNumber(backupPreview.upgradesCount)}</strong></div>
                </div>
                <div>
                  <label className="block text-[10px] text-[#A7F3D0] mb-1">
                    رمز عبور جدید (اختیاری — اگر حساب روی این دستگاه رمز نداشته باشد ثبت می‌شود)
                  </label>
                  <input
                    type="password"
                    dir="ltr"
                    maxLength={64}
                    value={restoreNewPw}
                    onChange={(e) => setRestoreNewPw(e.target.value)}
                    placeholder="حداقل ۱۵ کاراکتر"
                    className="w-full h-9 px-3 rounded-lg bg-[#08102B]/80 border border-[#34D399]/40 text-xs font-mono text-[#F4F7FC]"
                  />
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleConfirmRestore()}
                  className="w-full h-10 rounded-xl bg-gradient-to-l from-[#14A6BE] to-[#34D399] text-[#0B1437] text-xs font-extrabold hover:brightness-110 transition"
                >
                  تأیید و بازیابی این فرودگاه
                </button>
              </div>
            )}
          </div>
        )}

        {/* Secondary option: create a brand-new local account */}
        <div className="mt-4 pt-3 border-t border-[#F4F7FC]/10 text-center">
          {!confirmFresh ? (
            <button
              type="button"
              onClick={() => setConfirmFresh(true)}
              className="text-[11px] text-[#9FB2D8] hover:text-[#FFD866] transition"
            >
              ساخت یک حساب محلی جدید (بدون حذف حساب قبلی)
            </button>
          ) : (
            <div className="flex items-center justify-center gap-2 text-[11px]">
              <span className="text-[#FFE0C2]">مطمئن هستید؟</span>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleCreateFresh()}
                className="px-2.5 py-1 rounded-lg bg-[#F7B928] text-[#0B1437] font-bold"
              >
                بله، حساب جدید بساز
              </button>
              <button
                type="button"
                onClick={() => setConfirmFresh(false)}
                className="px-2.5 py-1 rounded-lg bg-[#14225C] text-[#DCE6F5]"
              >
                انصراف
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
