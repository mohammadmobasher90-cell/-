import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileUp,
  HardDrive,
  KeyRound,
  Lock,
  LogOut,
  Plane,
  RefreshCw,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import { EngineSnapshot } from '../game/GameEngine';
import {
  ACHIEVEMENT_DEFS,
  AVATAR_OPTIONS,
  AvatarKey,
  PlayerProfile,
  SaveSyncStatus,
  formatPersianNumber,
} from '../game/types';
import { BackupPreviewInfo } from '../services/BackupManager';
import { PasswordStrengthResult } from '../services/CredentialManager';

export type AccountSectionTab = 'profile' | 'security' | 'backup';

interface AccountProfilePanelProps {
  profile: PlayerProfile;
  snap: EngineSnapshot;
  syncStatus: SaveSyncStatus;
  lastLocalSaveAtMs: number | null;
  cloudStatusMessageFa: string;
  cloudProviderNameFa: string;
  isCloudEnabled?: boolean;
  initialSection?: AccountSectionTab;
  onSaveProfile: (displayName: string, avatarKey: AvatarKey, airportName: string) => Promise<void>;
  onChangePassword: (
    currentPassword: string,
    newPassword: string,
    confirmPassword: string
  ) => Promise<{ ok: boolean; errorFa?: string }>;
  onRegenerateRecoveryCode: (
    currentPassword: string
  ) => Promise<{ ok: boolean; code?: string; errorFa?: string }>;
  onDownloadRecoveryCode: (code: string) => void;
  onEvaluatePasswordStrength: (pw: string) => PasswordStrengthResult;
  onExportBackup: (
    secret: string,
    keySource: 'backup_password' | 'recovery_code'
  ) => Promise<{ ok: boolean; errorFa?: string }>;
  onVerifyBackup: (rawJson: string, secret: string) => Promise<BackupPreviewInfo>;
  onConfirmRestoreBackup: (preview: BackupPreviewInfo) => Promise<void>;
  onLogout: () => Promise<void>;
  onDeleteLocalAccount: () => Promise<void>;
  onManualSave: () => void;
}

function formatDateTimeFa(ms: number | null | undefined): string {
  if (!ms) return 'ثبت نشده';
  try {
    return new Date(ms).toLocaleString('fa-IR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'ثبت نشده';
  }
}

export const AccountProfilePanel: React.FC<AccountProfilePanelProps> = ({
  profile,
  snap,
  lastLocalSaveAtMs,
  cloudStatusMessageFa,
  cloudProviderNameFa,
  isCloudEnabled = false,
  initialSection = 'profile',
  onSaveProfile,
  onChangePassword,
  onRegenerateRecoveryCode,
  onDownloadRecoveryCode,
  onEvaluatePasswordStrength,
  onExportBackup,
  onVerifyBackup,
  onConfirmRestoreBackup,
  onLogout,
  onDeleteLocalAccount,
  onManualSave,
}) => {
  const [section, setSection] = useState<AccountSectionTab>(initialSection);

  useEffect(() => {
    setSection(initialSection);
  }, [initialSection]);

  // Profile customization state (separate displayName from permanent username/uid)
  const [displayName, setDisplayName] = useState(profile.displayName || profile.username);
  const [airportName, setAirportName] = useState(snap.airportName || profile.airportName);
  const [avatarKey, setAvatarKey] = useState<AvatarKey>(profile.avatarKey);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<'uid' | 'username' | 'recovery' | null>(null);

  // Change Password state
  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [showCurPw, setShowCurPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [pwBusy, setPwBusy] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSuccess, setPwSuccess] = useState<string | null>(null);

  // Recovery Code Regeneration state
  const [regenPassword, setRegenPassword] = useState('');
  const [showRegenPw, setShowRegenPw] = useState(false);
  const [regenBusy, setRegenBusy] = useState(false);
  const [regenError, setRegenError] = useState<string | null>(null);
  const [newRecoveryCode, setNewRecoveryCode] = useState<string | null>(null);
  const [showNewRecovery, setShowNewRecovery] = useState(true);

  // Delete Local Account confirmation state
  const [showDeleteBox, setShowDeleteBox] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleteBusy, setDeleteBusy] = useState(false);

  // Export Backup state
  const [exportKeySource, setExportKeySource] = useState<'backup_password' | 'recovery_code'>('backup_password');
  const [exportSecret, setExportSecret] = useState('');
  const [showExportSecret, setShowExportSecret] = useState(false);
  const [exportBusy, setExportBusy] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [exportSuccess, setExportSuccess] = useState<string | null>(null);

  // Restore Backup state
  const restoreInputRef = useRef<HTMLInputElement | null>(null);
  const [restoreFileName, setRestoreFileName] = useState('');
  const [restoreRawJson, setRestoreRawJson] = useState('');
  const [restoreSecret, setRestoreSecret] = useState('');
  const [showRestoreSecret, setShowRestoreSecret] = useState(false);
  const [restoreBusy, setRestoreBusy] = useState(false);
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const [restorePreview, setRestorePreview] = useState<BackupPreviewInfo | null>(null);

  const activeAvatar = AVATAR_OPTIONS.find((a) => a.key === avatarKey) ?? AVATAR_OPTIONS[0];
  const unlockedSet = new Set(snap.achievements);
  const strength = onEvaluatePasswordStrength(newPw);

  const handleCopy = (field: 'uid' | 'username' | 'recovery', value: string) => {
    navigator.clipboard?.writeText(value).catch(() => undefined);
    setCopiedField(field);
    window.setTimeout(() => setCopiedField(null), 1800);
  };

  const handleSaveProfile = async () => {
    setSavingProfile(true);
    setProfileFeedback(null);
    try {
      await onSaveProfile(
        displayName.trim() || profile.username,
        avatarKey,
        airportName.trim() || snap.airportName
      );
      setProfileFeedback('نام نمایشی، نشان و نام فرودگاه روی دستگاه ذخیره شد.');
    } catch {
      setProfileFeedback('خطا در ذخیره تغییرات پروفایل رخ داد.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError(null);
    setPwSuccess(null);
    setPwBusy(true);
    try {
      const res = await onChangePassword(curPw, newPw, confirmPw);
      if (!res.ok) {
        setPwError(res.errorFa ?? 'تغییر رمز عبور ناموفق بود.');
      } else {
        setPwSuccess('رمز عبور با موفقیت تغییر کرد و تأییدگر امن به‌روزرسانی شد.');
        setCurPw('');
        setNewPw('');
        setConfirmPw('');
      }
    } finally {
      setPwBusy(false);
    }
  };

  const handleRegenerateRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegenError(null);
    setRegenBusy(true);
    try {
      const res = await onRegenerateRecoveryCode(regenPassword);
      if (!res.ok || !res.code) {
        setRegenError(res.errorFa ?? 'ساخت کد بازیابی جدید ناموفق بود.');
      } else {
        setNewRecoveryCode(res.code);
        setShowNewRecovery(true);
        setRegenPassword('');
      }
    } finally {
      setRegenBusy(false);
    }
  };

  const handleExportBackupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setExportError(null);
    setExportSuccess(null);
    setExportBusy(true);
    try {
      const res = await onExportBackup(exportSecret, exportKeySource);
      if (!res.ok) {
        setExportError(res.errorFa ?? 'ساخت فایل پشتیبان ناموفق بود.');
      } else {
        setExportSuccess('فایل پشتیبان رمزنگاری‌شده (AES-256-GCM) دانلود شد. هیچ رمز یا توکنی داخل فایل نیست.');
        setExportSecret('');
      }
    } finally {
      setExportBusy(false);
    }
  };

  const handlePickRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setRestoreError(null);
    setRestorePreview(null);
    const file = e.target.files?.[0];
    if (!file) return;
    setRestoreFileName(file.name);
    const text = await file.text();
    setRestoreRawJson(text);
  };

  const handleVerifyRestore = async (e: React.FormEvent) => {
    e.preventDefault();
    setRestoreError(null);
    if (!restoreRawJson) {
      setRestoreError('ابتدا فایل پشتیبان (.ae-backup.json) را انتخاب کنید.');
      return;
    }
    setRestoreBusy(true);
    try {
      const preview = await onVerifyBackup(restoreRawJson, restoreSecret);
      setRestorePreview(preview);
    } catch (err) {
      setRestoreError(err instanceof Error ? err.message : 'رمزگشایی فایل پشتیبان ناموفق بود.');
      setRestorePreview(null);
    } finally {
      setRestoreBusy(false);
    }
  };

  const handleConfirmRestore = async () => {
    if (!restorePreview) return;
    setRestoreBusy(true);
    setRestoreError(null);
    try {
      await onConfirmRestoreBackup(restorePreview);
      setRestorePreview(null);
      setRestoreSecret('');
      setRestoreRawJson('');
      setRestoreFileName('');
    } catch (err) {
      setRestoreError(err instanceof Error ? err.message : 'خطا در بازیابی فرودگاه.');
    } finally {
      setRestoreBusy(false);
    }
  };

  const handleConfirmDeleteAccount = async () => {
    if (deleteConfirmText.trim().toLowerCase() !== profile.username.toLowerCase()) return;
    setDeleteBusy(true);
    try {
      await onDeleteLocalAccount();
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Sub-navigation Tabs */}
      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#08102B]/90 border border-[#F4F7FC]/10">
        {(
          [
            { id: 'profile', label: 'پروفایل و آمار', icon: User },
            { id: 'security', label: 'امنیت و رمز عبور', icon: ShieldCheck },
            { id: 'backup', label: 'پشتیبان‌گیری', icon: Download },
          ] as { id: AccountSectionTab; label: string; icon: React.ElementType }[]
        ).map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={`h-9 rounded-lg text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                active
                  ? 'bg-[#223B9E] text-[#FFD866] shadow'
                  : 'text-[#AFC0E3] hover:text-[#F4F7FC]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* SECTION 1: PROFILE & STATS */}
      {section === 'profile' && (
        <div className="space-y-4">
          {/* Player Identity Hero */}
          <div className="rounded-xl bg-[#111E55]/90 border border-[#F7B928]/35 p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${activeAvatar.bg} flex items-center justify-center shadow-lg border border-white/25 shrink-0`}
              >
                <Plane className="w-7 h-7 text-[#0B1437]" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-base font-extrabold text-[#F4F7FC] truncate">
                    {profile.displayName || profile.username}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-[#F7B928]/20 text-[#FFD866] text-[10px] font-bold">
                    سطح {formatPersianNumber(snap.level)}
                  </span>
                </div>
                <div className="text-xs text-[#20D4E6] font-semibold mt-0.5 truncate">
                  {snap.airportName}
                </div>
                <div className="flex items-center gap-2 mt-1 text-[10px] text-[#9FB2D8] flex-wrap">
                  <span>ایجاد حساب: {formatDateTimeFa(profile.createdAtMs)}</span>
                </div>
              </div>
            </div>

            <span
              className={`h-8 px-3 rounded-lg text-[11px] font-bold flex items-center gap-1.5 border ${
                isCloudEnabled
                  ? 'bg-[#0E2F35]/90 border-[#20D4E6]/45 text-[#67E8F9]'
                  : 'bg-[#1D2842]/90 border-[#F7B928]/35 text-[#FFE082]'
              }`}
            >
              <HardDrive className="w-3.5 h-3.5" />
              <span>{isCloudEnabled ? 'متصل به ابر' : 'حساب محلی'}</span>
            </span>
          </div>

          {/* Permanent Identifiers vs Editable Display Name */}
          <div className="grid sm:grid-cols-2 gap-2.5">
            <div className="rounded-xl bg-[#08102B]/85 border border-[#2E52CC]/35 p-3 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[10px] text-[#9FB2D8]">نام کاربری ثابت (ورود و ابر)</div>
                <div dir="ltr" className="font-mono text-xs font-extrabold text-[#F4F7FC] truncate mt-0.5">
                  {profile.username}
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleCopy('username', profile.username)}
                className="h-8 px-2.5 rounded-lg bg-[#223B9E] text-[#F4F7FC] text-[10px] font-bold flex items-center gap-1 hover:bg-[#2E52CC] transition shrink-0"
              >
                {copiedField === 'username' ? <Check className="w-3 h-3 text-[#34D399]" /> : <Copy className="w-3 h-3" />}
                <span>{copiedField === 'username' ? 'کپی شد' : 'کپی'}</span>
              </button>
            </div>

            <div className="rounded-xl bg-[#08102B]/85 border border-[#20D4E6]/30 p-3 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[10px] text-[#9FB2D8]">شناسه یکتای بازیکن (UUID ثابت)</div>
                <div dir="ltr" className="font-mono text-[11px] font-bold text-[#20D4E6] truncate mt-0.5">
                  {profile.uid}
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleCopy('uid', profile.uid)}
                className="h-8 px-2.5 rounded-lg bg-[#145E78] text-[#F4F7FC] text-[10px] font-bold flex items-center gap-1 hover:bg-[#197A9C] transition shrink-0"
              >
                {copiedField === 'uid' ? <Check className="w-3 h-3 text-[#34D399]" /> : <Copy className="w-3 h-3" />}
                <span>{copiedField === 'uid' ? 'کپی شد' : 'کپی'}</span>
              </button>
            </div>
          </div>

          {/* Key Airport Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div className="rounded-xl bg-[#111E55]/85 p-2.5 text-center border border-[#2E52CC]/25">
              <div className="text-[10px] text-[#9FB2D8]">ارزش کل فرودگاه</div>
              <div className="font-display text-lg font-extrabold text-[#FFD866] tabular-nums mt-0.5">
                {formatPersianNumber(snap.airportValue)}
              </div>
            </div>
            <div className="rounded-xl bg-[#111E55]/85 p-2.5 text-center border border-[#2E52CC]/25">
              <div className="text-[10px] text-[#9FB2D8]">اعتبار فعلی</div>
              <div className="font-display text-lg font-extrabold text-[#20D4E6] tabular-nums mt-0.5">
                {formatPersianNumber(snap.credits)}
              </div>
            </div>
            <div className="rounded-xl bg-[#111E55]/85 p-2.5 text-center border border-[#2E52CC]/25">
              <div className="text-[10px] text-[#9FB2D8]">کل مسافران</div>
              <div className="font-display text-lg font-extrabold text-[#F4F7FC] tabular-nums mt-0.5">
                {formatPersianNumber(snap.stats.passengersHandled)}
              </div>
            </div>
            <div className="rounded-xl bg-[#111E55]/85 p-2.5 text-center border border-[#2E52CC]/25">
              <div className="text-[10px] text-[#9FB2D8]">پروازهای تکمیل‌شده</div>
              <div className="font-display text-lg font-extrabold text-[#34D399] tabular-nums mt-0.5">
                {formatPersianNumber(snap.stats.departuresCompleted)}
              </div>
            </div>
          </div>

          {/* Edit Display Name & Airport Name */}
          <div className="rounded-xl bg-[#111E55]/80 p-3.5 border border-[#2E52CC]/25 space-y-3">
            <div className="text-xs font-bold text-[#FFD866] flex items-center gap-1.5">
              <User className="w-3.5 h-3.5" />
              <span>شخصی‌سازی نام نمایشی و فرودگاه</span>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-[#AFC0E3] mb-1">
                  نام نمایشی (قابل تغییر — جدا از نام کاربری و UUID)
                </label>
                <input
                  type="text"
                  maxLength={30}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-[#08102B]/80 border border-[#2E52CC]/45 text-xs text-[#F4F7FC] focus:outline-none focus:border-[#20D4E6]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#AFC0E3] mb-1">نام فرودگاه</label>
                <input
                  type="text"
                  maxLength={36}
                  value={airportName}
                  onChange={(e) => setAirportName(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-[#08102B]/80 border border-[#2E52CC]/45 text-xs text-[#F4F7FC] focus:outline-none focus:border-[#20D4E6]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] text-[#AFC0E3] mb-1.5">نشان پروفایل</label>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                {AVATAR_OPTIONS.map((opt) => {
                  const selected = opt.key === avatarKey;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setAvatarKey(opt.key)}
                      className={`p-1.5 rounded-xl border text-[10px] font-semibold flex flex-col items-center gap-1 transition ${
                        selected
                          ? 'border-[#FFD866] bg-[#1D3382]/90 text-[#FFD866]'
                          : 'border-[#F4F7FC]/10 bg-[#08102B]/60 text-[#AFC0E3] hover:bg-[#162763]'
                      }`}
                    >
                      <div className={`w-7 h-7 rounded-lg bg-gradient-to-br ${opt.bg} flex items-center justify-center`}>
                        <Plane className="w-3.5 h-3.5 text-[#0B1437]" />
                      </div>
                      <span className="truncate max-w-full">{opt.labelFa}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={savingProfile}
                onClick={() => void handleSaveProfile()}
                className="h-9 px-4 rounded-xl bg-gradient-to-l from-[#F57B20] to-[#F7B928] text-[#0B1437] text-xs font-extrabold hover:brightness-110 transition disabled:opacity-50"
              >
                {savingProfile ? 'در حال ذخیره...' : 'ذخیره تغییرات پروفایل'}
              </button>
              <button
                type="button"
                onClick={onManualSave}
                className="h-9 px-3 rounded-xl bg-[#223B9E] text-[#F4F7FC] text-xs font-bold flex items-center gap-1.5 hover:bg-[#2E52CC] transition"
              >
                <HardDrive className="w-3.5 h-3.5" />
                <span>ذخیره فوری</span>
              </button>
            </div>
            {profileFeedback && (
              <div className="text-[11px] text-[#20D4E6] font-semibold">{profileFeedback}</div>
            )}
          </div>

          {/* Development Progress */}
          <div className="rounded-xl bg-[#111E55]/80 p-3 border border-[#2E52CC]/25">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-bold text-[#F4F7FC] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#FFD866]" />
                <span>پیشرفت کلی توسعه فرودگاه</span>
              </span>
              <span className="font-display font-extrabold text-[#20D4E6] tabular-nums">
                {formatPersianNumber(snap.developmentProgress)}٪
              </span>
            </div>
            <div className="h-2 bg-[#08102B] rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-l from-[#F7B928] to-[#20D4E6] transition-all duration-300"
                style={{ width: `${snap.developmentProgress}%` }}
              />
            </div>
            <div className="mt-1.5 text-[10px] text-[#AFC0E3] flex items-center justify-between flex-wrap gap-1">
              <span>زمین‌های تملک‌شده: {formatPersianNumber(snap.unlockedLand.length)} از ۳</span>
              <span>آخرین ذخیره محلی: {formatDateTimeFa(lastLocalSaveAtMs ?? profile.lastLocalSaveAtMs)}</span>
            </div>
          </div>

          {/* Achievements */}
          <div className="rounded-xl bg-[#111E55]/80 p-3.5 border border-[#2E52CC]/25">
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs font-bold text-[#FFD866] flex items-center gap-1.5">
                <Award className="w-4 h-4" />
                <span>دستاوردها</span>
              </div>
              <span className="text-[11px] text-[#20D4E6] tabular-nums">
                {formatPersianNumber(snap.achievements.length)} از {formatPersianNumber(ACHIEVEMENT_DEFS.length)}
              </span>
            </div>
            <div className="grid sm:grid-cols-2 gap-2">
              {ACHIEVEMENT_DEFS.map((ach) => {
                const unlocked = unlockedSet.has(ach.id);
                return (
                  <div
                    key={ach.id}
                    className={`rounded-xl p-2.5 border text-xs flex items-start gap-2 ${
                      unlocked
                        ? 'bg-[#173068]/90 border-[#F7B928]/45 text-[#F4F7FC]'
                        : 'bg-[#08102B]/55 border-[#F4F7FC]/10 text-[#8FA2C9] opacity-70'
                    }`}
                  >
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                        unlocked ? 'bg-[#F7B928] text-[#0B1437]' : 'bg-[#14225C] text-[#6B7FAF]'
                      }`}
                    >
                      <Award className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-[11px]">{ach.titleFa}</div>
                      <div className="text-[10px] mt-0.5 leading-relaxed">{ach.descFa}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Honest Cloud Readiness Info */}
          <div className="rounded-xl bg-[#111E55]/80 p-3.5 border border-[#2E52CC]/25 space-y-1.5">
            <div className="text-xs font-bold text-[#F4F7FC] flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-[#20D4E6]" />
              <span>وضعیت همگام‌سازی ابری</span>
            </div>
            <div className="text-[11px] text-[#CBD6EC]">
              ارائه‌دهنده: <span className="font-bold text-[#FFE082]">{cloudProviderNameFa}</span>
            </div>
            <p className="text-[11px] text-[#AFC0E3] leading-relaxed">{cloudStatusMessageFa}</p>
            <div className="pt-1 text-[10px] text-[#9FB2D8]">
              نشست فعال فعلی: همین دستگاه (مدیریت و لغو نشست‌های چنددستگاهی پس از اتصال به سرور ابری داخلی فعال می‌شود).
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: SECURITY & PASSWORD */}
      {section === 'security' && (
        <div className="space-y-4">
          {/* Change Password */}
          <form
            onSubmit={(e) => void handleChangePasswordSubmit(e)}
            className="rounded-xl bg-[#111E55]/90 border border-[#F7B928]/35 p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="text-xs font-extrabold text-[#FFD866] flex items-center gap-1.5">
                <KeyRound className="w-4 h-4" />
                <span>تغییر رمز عبور</span>
              </div>
              <span className="text-[10px] text-[#9FB2D8]">
                آخرین تغییر: {formatDateTimeFa(profile.passwordChangedAtMs)}
              </span>
            </div>
            <p className="text-[11px] text-[#AFC0E3] leading-relaxed">
              رمز انتخابی باید بین <strong>۱۵ تا ۶۴ کاراکتر</strong> باشد. نیازی به ترکیب اجباری حروف بزرگ، عدد یا علائم نیست و رمز هرگز منقضی نمی‌شود. اصل رمز در دستگاه ذخیره نمی‌شود و فقط تأییدگر امن (PBKDF2-SHA-256) نگه‌داری می‌شود.
            </p>

            {pwError && (
              <div className="rounded-lg bg-[#3B1E12]/90 border border-[#F57B20]/45 p-2.5 text-xs text-[#FFD0B5] flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-[#F57B20] shrink-0 mt-0.5" />
                <span>{pwError}</span>
              </div>
            )}
            {pwSuccess && (
              <div className="rounded-lg bg-[#0E2F35]/90 border border-[#34D399]/45 p-2.5 text-xs text-[#A7F3D0] flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#34D399] shrink-0 mt-0.5" />
                <span>{pwSuccess}</span>
              </div>
            )}

            <div>
              <label className="block text-[11px] text-[#AFC0E3] mb-1">رمز عبور فعلی</label>
              <div className="relative">
                <input
                  type={showCurPw ? 'text' : 'password'}
                  dir="ltr"
                  autoComplete="current-password"
                  value={curPw}
                  onChange={(e) => setCurPw(e.target.value)}
                  className="w-full h-10 pl-10 pr-3 rounded-lg bg-[#08102B]/85 border border-[#2E52CC]/45 text-xs font-mono text-[#F4F7FC] focus:outline-none focus:border-[#20D4E6]"
                />
                <button
                  type="button"
                  onClick={() => setShowCurPw((v) => !v)}
                  className="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center text-[#AFC0E3]"
                >
                  {showCurPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[11px] text-[#AFC0E3] mb-1">
                رمز عبور جدید (۱۵ تا ۶۴ کاراکتر)
              </label>
              <div className="relative">
                <input
                  type={showNewPw ? 'text' : 'password'}
                  dir="ltr"
                  autoComplete="new-password"
                  maxLength={64}
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  className="w-full h-10 pl-10 pr-3 rounded-lg bg-[#08102B]/85 border border-[#2E52CC]/45 text-xs font-mono text-[#F4F7FC] focus:outline-none focus:border-[#20D4E6]"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPw((v) => !v)}
                  className="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center text-[#AFC0E3]"
                >
                  {showNewPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {/* Password strength meter */}
              <div className="mt-1.5 space-y-1">
                <div className="h-1.5 bg-[#08102B] rounded-full overflow-hidden">
                  <div
                    className="h-full transition-all duration-200"
                    style={{
                      width: `${(strength.score / 4) * 100}%`,
                      backgroundColor: strength.color,
                    }}
                  />
                </div>
                <div className="flex items-center justify-between gap-2 text-[10px]">
                  <span style={{ color: strength.color }} className="font-bold">
                    قدرت رمز: {strength.labelFa}
                  </span>
                  <span className="text-[#9FB2D8] truncate">{strength.hintFa}</span>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-[11px] text-[#AFC0E3] mb-1">تکرار رمز عبور جدید</label>
              <div className="relative">
                <input
                  type={showConfirmPw ? 'text' : 'password'}
                  dir="ltr"
                  autoComplete="new-password"
                  maxLength={64}
                  value={confirmPw}
                  onChange={(e) => setConfirmPw(e.target.value)}
                  className="w-full h-10 pl-10 pr-3 rounded-lg bg-[#08102B]/85 border border-[#2E52CC]/45 text-xs font-mono text-[#F4F7FC] focus:outline-none focus:border-[#20D4E6]"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPw((v) => !v)}
                  className="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center text-[#AFC0E3]"
                >
                  {showConfirmPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={pwBusy}
              className="h-10 px-4 rounded-xl bg-gradient-to-l from-[#F57B20] to-[#F7B928] text-[#0B1437] text-xs font-extrabold flex items-center gap-1.5 hover:brightness-110 transition disabled:opacity-50"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>{pwBusy ? 'در حال به‌روزرسانی...' : 'تأیید و تغییر رمز عبور'}</span>
            </button>
          </form>

          {/* Recovery Code Management */}
          <div className="rounded-xl bg-[#0F2638]/90 border border-[#20D4E6]/40 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="text-xs font-extrabold text-[#20D4E6] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" />
                <span>مدیریت کد بازیابی حساب</span>
              </div>
              <span className="text-[10px] text-[#9FB2D8]">
                آخرین صدور: {formatDateTimeFa(profile.recoveryCodeUpdatedAtMs)}
              </span>
            </div>
            <p className="text-[11px] text-[#CFFAFE]/90 leading-relaxed">
              اصل کد بازیابی ذخیره نمی‌شود. با وارد کردن رمز عبور فعلی می‌توانید یک کد بازیابی جدید تولید کنید؛ <strong>کد قبلی بلافاصله باطل خواهد شد</strong>.
            </p>

            {regenError && (
              <div className="rounded-lg bg-[#3B1E12]/90 border border-[#F57B20]/45 p-2.5 text-xs text-[#FFD0B5]">
                {regenError}
              </div>
            )}

            {newRecoveryCode ? (
              <div className="rounded-xl bg-[#08102B]/90 border border-[#20D4E6]/60 p-3 space-y-2.5">
                <div className="text-[11px] font-bold text-[#FFD866]">
                  کد بازیابی جدید شما (فقط همین یک بار نمایش داده می‌شود):
                </div>
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span
                    dir="ltr"
                    className="font-mono text-sm sm:text-base font-extrabold text-[#67E8F9] tracking-wider"
                  >
                    {showNewRecovery ? newRecoveryCode : 'AE-••••-••••-••••-••••'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setShowNewRecovery((v) => !v)}
                      className="h-8 w-8 rounded-lg bg-[#14225C] text-[#DCE6F5] flex items-center justify-center"
                    >
                      {showNewRecovery ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy('recovery', newRecoveryCode)}
                      className="h-8 px-2.5 rounded-lg bg-[#145E78] text-[#F4F7FC] text-[11px] font-bold flex items-center gap-1"
                    >
                      {copiedField === 'recovery' ? <Check className="w-3 h-3 text-[#34D399]" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedField === 'recovery' ? 'کپی شد' : 'کپی'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDownloadRecoveryCode(newRecoveryCode)}
                      className="h-8 px-2.5 rounded-lg bg-[#20D4E6] text-[#0B1437] text-[11px] font-extrabold flex items-center gap-1"
                    >
                      <Download className="w-3 h-3" />
                      <span>دانلود فایل</span>
                    </button>
                  </div>
                </div>
                <div className="text-[10px] text-[#FFE0C2]">
                  حتماً این کد را خارج از بازی ذخیره کنید. پس از بستن این صفحه دیگر قابل نمایش نیست.
                </div>
                <button
                  type="button"
                  onClick={() => setNewRecoveryCode(null)}
                  className="text-[11px] text-[#9FB2D8] hover:text-[#F4F7FC]"
                >
                  یادداشت کردم، پنهان کن
                </button>
              </div>
            ) : (
              <form onSubmit={(e) => void handleRegenerateRecovery(e)} className="flex flex-wrap gap-2">
                <div className="relative flex-1 min-w-[180px]">
                  <input
                    type={showRegenPw ? 'text' : 'password'}
                    dir="ltr"
                    value={regenPassword}
                    onChange={(e) => setRegenPassword(e.target.value)}
                    placeholder="رمز عبور فعلی برای تأیید"
                    className="w-full h-10 pl-10 pr-3 rounded-lg bg-[#08102B]/85 border border-[#20D4E6]/35 text-xs font-mono text-[#F4F7FC]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegenPw((v) => !v)}
                    className="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center text-[#AFC0E3]"
                  >
                    {showRegenPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <button
                  type="submit"
                  disabled={regenBusy || !regenPassword}
                  className="h-10 px-4 rounded-lg bg-[#20D4E6] text-[#0B1437] text-xs font-extrabold flex items-center gap-1.5 hover:brightness-110 transition disabled:opacity-45"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{regenBusy ? 'در حال صدور...' : 'تولید کد بازیابی جدید'}</span>
                </button>
              </form>
            )}
          </div>

          {/* Logout & Delete Account */}
          <div className="rounded-xl bg-[#111E55]/85 border border-[#F4F7FC]/12 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-[#F4F7FC]">خروج از حساب محلی</div>
                <div className="text-[11px] text-[#9FB2D8] mt-0.5">
                  پیشرفت فرودگاه حفظ می‌شود و برای ورود مجدد به نام کاربری و رمز عبور یا کد بازیابی نیاز خواهید داشت.
                </div>
              </div>
              <button
                type="button"
                onClick={() => void onLogout()}
                className="h-9 px-3.5 rounded-lg bg-[#223B9E] text-[#F4F7FC] text-xs font-bold flex items-center gap-1.5 hover:bg-[#2E52CC] transition shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>خروج از حساب</span>
              </button>
            </div>

            <div className="pt-3 border-t border-[#F4F7FC]/10 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-[#FFA382] flex items-center gap-1">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>حذف کامل حساب محلی</span>
                  </div>
                  <div className="text-[10px] text-[#C5A5A5] mt-0.5">
                    تمامی داده‌های فرودگاه، پروفایل و تأییدگرهای امنیتی این حساب از این دستگاه پاک می‌شوند.
                  </div>
                </div>
                {!showDeleteBox && (
                  <button
                    type="button"
                    onClick={() => setShowDeleteBox(true)}
                    className="h-9 px-3 rounded-lg bg-[#3D1B2A] border border-[#F57B20]/40 text-[#FFD0B5] text-xs font-bold flex items-center gap-1 hover:bg-[#522437] transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>حذف حساب</span>
                  </button>
                )}
              </div>

              {showDeleteBox && (
                <div className="rounded-xl bg-[#2E131F]/90 border border-[#F57B20]/50 p-3 space-y-2 text-xs">
                  <div className="text-[#FFD0B5]">
                    برای تأیید حذف دائمی، نام کاربری <strong dir="ltr" className="font-mono text-white">{profile.username}</strong> را وارد کنید:
                  </div>
                  <input
                    type="text"
                    dir="ltr"
                    value={deleteConfirmText}
                    onChange={(e) => setDeleteConfirmText(e.target.value)}
                    placeholder={profile.username}
                    className="w-full h-9 px-3 rounded-lg bg-[#08102B]/85 border border-[#F57B20]/45 text-xs font-mono text-[#F4F7FC]"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={
                        deleteBusy ||
                        deleteConfirmText.trim().toLowerCase() !== profile.username.toLowerCase()
                      }
                      onClick={() => void handleConfirmDeleteAccount()}
                      className="h-9 px-3.5 rounded-lg bg-[#DC2626] text-white text-xs font-extrabold disabled:opacity-40"
                    >
                      {deleteBusy ? 'در حال حذف...' : 'تأیید حذف دائمی'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowDeleteBox(false);
                        setDeleteConfirmText('');
                      }}
                      className="h-9 px-3 rounded-lg bg-[#14225C] text-[#DCE6F5] text-xs font-bold"
                    >
                      انصراف
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SECTION 3: ENCRYPTED BACKUP & RESTORE */}
      {section === 'backup' && (
        <div className="space-y-4">
          {/* Export Backup */}
          <form
            onSubmit={(e) => void handleExportBackupSubmit(e)}
            className="rounded-xl bg-[#111E55]/90 border border-[#F7B928]/35 p-4 space-y-3"
          >
            <div className="text-xs font-extrabold text-[#FFD866] flex items-center gap-1.5">
              <Download className="w-4 h-4" />
              <span>خروجی پشتیبان رمزنگاری‌شده (Export)</span>
            </div>
            <p className="text-[11px] text-[#AFC0E3] leading-relaxed">
              کل پیشرفت فرودگاه (زمین‌ها، ارتقاها، اعتبار، هواپیماها، مأموریت‌ها و دستاوردها) با الگوریتم <strong>AES-256-GCM</strong> و کلید مشتق‌شده با PBKDF2-SHA-256 رمزنگاری می‌شود. هیچ رمز عبور، کد بازیابی یا توکنی درون فایل خروجی قرار نمی‌گیرد.
            </p>

            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-[#08102B]/80">
              <button
                type="button"
                onClick={() => {
                  setExportKeySource('backup_password');
                  setExportSecret('');
                }}
                className={`h-8 rounded-md text-[11px] font-bold transition ${
                  exportKeySource === 'backup_password'
                    ? 'bg-[#223B9E] text-[#FFD866]'
                    : 'text-[#AFC0E3]'
                }`}
              >
                با رمز دلخواه پشتیبان
              </button>
              <button
                type="button"
                onClick={() => {
                  setExportKeySource('recovery_code');
                  setExportSecret('');
                }}
                className={`h-8 rounded-md text-[11px] font-bold transition ${
                  exportKeySource === 'recovery_code'
                    ? 'bg-[#145E78] text-[#67E8F9]'
                    : 'text-[#AFC0E3]'
                }`}
              >
                با کد بازیابی حساب
              </button>
            </div>

            {exportError && (
              <div className="rounded-lg bg-[#3B1E12]/90 border border-[#F57B20]/45 p-2.5 text-xs text-[#FFD0B5]">
                {exportError}
              </div>
            )}
            {exportSuccess && (
              <div className="rounded-lg bg-[#0E2F35]/90 border border-[#34D399]/45 p-2.5 text-xs text-[#A7F3D0]">
                {exportSuccess}
              </div>
            )}

            <div className="relative">
              <input
                type={showExportSecret ? 'text' : 'password'}
                dir="ltr"
                value={exportSecret}
                onChange={(e) => setExportSecret(e.target.value)}
                placeholder={
                  exportKeySource === 'backup_password'
                    ? 'رمز پشتیبان (حداقل ۸ کاراکتر)'
                    : 'AE-XXXX-XXXX-XXXX-XXXX'
                }
                className="w-full h-10 pl-10 pr-3 rounded-lg bg-[#08102B]/85 border border-[#2E52CC]/45 text-xs font-mono text-[#F4F7FC]"
              />
              <button
                type="button"
                onClick={() => setShowExportSecret((v) => !v)}
                className="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center text-[#AFC0E3]"
              >
                {showExportSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            <button
              type="submit"
              disabled={exportBusy || !exportSecret}
              className="h-10 px-4 rounded-xl bg-gradient-to-l from-[#F57B20] to-[#F7B928] text-[#0B1437] text-xs font-extrabold flex items-center gap-1.5 hover:brightness-110 transition disabled:opacity-45"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{exportBusy ? 'در حال رمزنگاری...' : 'دانلود فایل پشتیبان رمزنگاری‌شده'}</span>
            </button>
          </form>

          {/* Restore Backup */}
          <div className="rounded-xl bg-[#0F2638]/90 border border-[#20D4E6]/35 p-4 space-y-3">
            <div className="text-xs font-extrabold text-[#20D4E6] flex items-center gap-1.5">
              <Upload className="w-4 h-4" />
              <span>بازیابی از فایل پشتیبان (Restore)</span>
            </div>
            <p className="text-[11px] text-[#CFFAFE]/90 leading-relaxed">
              پیش از جایگزینی پیشرفت فرودگاه، فایل رمزگشایی و صحت آن (SHA-256) بررسی می‌شود و پیش‌نمایش آن برای تأیید شما نمایش داده خواهد شد.
            </p>

            {restoreError && (
              <div className="rounded-lg bg-[#3B1E12]/90 border border-[#F57B20]/45 p-2.5 text-xs text-[#FFD0B5]">
                {restoreError}
              </div>
            )}

            <form onSubmit={(e) => void handleVerifyRestore(e)} className="space-y-2.5">
              <input
                ref={restoreInputRef}
                type="file"
                accept=".json,.ae-backup.json,application/json"
                onChange={(e) => void handlePickRestoreFile(e)}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => restoreInputRef.current?.click()}
                className="w-full h-11 rounded-xl border border-dashed border-[#20D4E6]/55 bg-[#08102B]/65 text-xs text-[#DCE6F5] flex items-center justify-center gap-2 hover:bg-[#142B55] transition"
              >
                <FileUp className="w-4 h-4 text-[#20D4E6]" />
                <span className="truncate max-w-[85%]">
                  {restoreFileName || 'انتخاب فایل پشتیبان (.ae-backup.json)'}
                </span>
              </button>

              <div className="relative">
                <input
                  type={showRestoreSecret ? 'text' : 'password'}
                  dir="ltr"
                  value={restoreSecret}
                  onChange={(e) => setRestoreSecret(e.target.value)}
                  placeholder="رمز فایل پشتیبان یا کد بازیابی"
                  className="w-full h-10 pl-10 pr-3 rounded-lg bg-[#08102B]/85 border border-[#20D4E6]/35 text-xs font-mono text-[#F4F7FC]"
                />
                <button
                  type="button"
                  onClick={() => setShowRestoreSecret((v) => !v)}
                  className="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center text-[#AFC0E3]"
                >
                  {showRestoreSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              <button
                type="submit"
                disabled={restoreBusy}
                className="h-10 px-4 rounded-xl bg-[#223B9E] text-[#F4F7FC] text-xs font-bold flex items-center gap-1.5 hover:bg-[#2E52CC] transition disabled:opacity-50"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{restoreBusy ? 'در حال بررسی...' : 'بررسی صحت و پیش‌نمایش'}</span>
              </button>
            </form>

            {restorePreview && (
              <div className="rounded-xl bg-[#0E2F35]/95 border border-[#34D399]/55 p-3 space-y-2 text-xs">
                <div className="font-bold text-[#6EE7B7]">
                  فایل معتبر است — اطلاعات قابل بازیابی:
                </div>
                <div className="grid sm:grid-cols-2 gap-1.5 text-[11px] text-[#DCE6F5]">
                  <div>فرودگاه: <strong>{restorePreview.airportName}</strong></div>
                  <div>سطح: <strong>{formatPersianNumber(restorePreview.airportLevel)}</strong></div>
                  <div>اعتبار: <strong>{formatPersianNumber(restorePreview.credits)}</strong></div>
                  <div>زمین‌های بازشده: <strong>{formatPersianNumber(restorePreview.landCount)}</strong></div>
                  <div>تعداد ارتقاها: <strong>{formatPersianNumber(restorePreview.upgradesCount)}</strong></div>
                  <div>تاریخ پشتیبان: <strong>{formatDateTimeFa(restorePreview.exportedAtMs)}</strong></div>
                  <div className="sm:col-span-2">
                    شناسه بازیکن: <strong dir="ltr" className="font-mono text-[#20D4E6]">{restorePreview.playerId}</strong>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={restoreBusy}
                  onClick={() => void handleConfirmRestore()}
                  className="w-full h-10 rounded-xl bg-gradient-to-l from-[#14A6BE] to-[#34D399] text-[#0B1437] text-xs font-extrabold hover:brightness-110 transition"
                >
                  تأیید نهایی و بازیابی فرودگاه
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
