/**
 * RecoveryManager
 * ---------------
 * Generates cryptographically secure one-time recovery codes (e.g.
 * `AE-7K4M-9X2P-4D8R-W3N6`), stores ONLY a salted PBKDF2-SHA-256 verifier
 * (never the raw recovery code), supports regeneration (invalidating the
 * previous code immediately), and allows password reset without email or phone.
 */

import {
  CredentialManager,
  STORE_RECOVERY_VERIFIERS,
  StoredVerifierRecord,
  createVerifierRecord,
  openSecurityDb,
  secIdbGet,
  secIdbPut,
  verifySecretAgainstRecord,
} from './CredentialManager';

// Unambiguous Crockford-like alphabet (no 0/O/1/I/L confusion)
const RECOVERY_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

function securePick(alphabet: string): string {
  const max = alphabet.length;
  const limit = Math.floor(0x100000000 / max) * max;
  const buf = new Uint32Array(1);
  while (true) {
    crypto.getRandomValues(buf);
    if (buf[0] < limit) return alphabet.charAt(buf[0] % max);
  }
}

export function normalizeRecoveryCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export class RecoveryManager {
  constructor(private readonly credentials: CredentialManager) {}

  public generateRecoveryCode(): string {
    const groups: string[] = [];
    for (let g = 0; g < 4; g++) {
      let part = '';
      for (let i = 0; i < 4; i++) {
        part += securePick(RECOVERY_ALPHABET);
      }
      groups.push(part);
    }
    return `AE-${groups.join('-')}`;
  }

  public async createAndStoreRecoveryCode(uid: string): Promise<{ code: string; updatedAtMs: number }> {
    const code = this.generateRecoveryCode();
    const normalized = normalizeRecoveryCode(code);
    const db = await openSecurityDb();
    try {
      const rec = await createVerifierRecord(uid, normalized);
      await secIdbPut(db, STORE_RECOVERY_VERIFIERS, rec);
      return { code, updatedAtMs: rec.updatedAtMs };
    } finally {
      db.close();
    }
  }

  public async hasRecoveryVerifier(uid: string): Promise<boolean> {
    if (!uid || typeof indexedDB === 'undefined') return false;
    const db = await openSecurityDb();
    try {
      const rec = await secIdbGet<StoredVerifierRecord>(db, STORE_RECOVERY_VERIFIERS, uid);
      return Boolean(rec);
    } catch {
      return false;
    } finally {
      db.close();
    }
  }

  /**
   * Regenerates recovery code after verifying current password, immediately
   * invalidating the previous recovery code.
   */
  public async regenerateWithPassword(
    uid: string,
    currentPassword: string
  ): Promise<{ ok: boolean; code?: string; updatedAtMs?: number; errorFa?: string }> {
    const check = await this.credentials.verifyPassword(uid, currentPassword);
    if (!check.ok) {
      return {
        ok: false,
        errorFa: check.lockedSeconds ? check.errorFa : 'برای ساخت کد بازیابی جدید، رمز عبور فعلی باید صحیح باشد.',
      };
    }
    const { code, updatedAtMs } = await this.createAndStoreRecoveryCode(uid);
    return { ok: true, code, updatedAtMs };
  }

  public async verifyRecoveryCode(
    uid: string,
    candidateCode: string
  ): Promise<{ ok: boolean; errorFa?: string; lockedSeconds?: number }> {
    const scopeKey = `rec_${uid}`;
    const limit = await this.credentials.checkRateLimit(scopeKey);
    if (!limit.allowed) {
      return {
        ok: false,
        lockedSeconds: limit.waitSeconds,
        errorFa: `تعداد تلاش‌های ناموفق زیاد است. لطفاً ${limit.waitSeconds} ثانیه دیگر امتحان کنید.`,
      };
    }

    const normalized = normalizeRecoveryCode(candidateCode);
    if (normalized.length < 16) {
      return { ok: false, errorFa: 'فرمت کد بازیابی معتبر نیست.' };
    }

    const db = await openSecurityDb();
    let rec: StoredVerifierRecord | undefined;
    try {
      rec = await secIdbGet<StoredVerifierRecord>(db, STORE_RECOVERY_VERIFIERS, uid);
    } finally {
      db.close();
    }

    if (!rec) {
      return { ok: false, errorFa: 'کد بازیابی برای این حساب ثبت نشده است.' };
    }

    const matched = await verifySecretAgainstRecord(normalized, rec);
    if (!matched) {
      const state = await this.credentials.recordFailedAttempt(scopeKey);
      if (state.lockedSeconds > 0) {
        return {
          ok: false,
          lockedSeconds: state.lockedSeconds,
          errorFa: `تلاش‌های ناموفق بیش از حد مجاز شد. بازیابی به مدت ${state.lockedSeconds} ثانیه قفل موقت شد.`,
        };
      }
      return { ok: false, errorFa: 'کد بازیابی نادرست است.' };
    }

    await this.credentials.clearRateLimit(scopeKey);
    return { ok: true };
  }

  public async resetPasswordWithRecoveryCode(
    uid: string,
    recoveryCode: string,
    newPassword: string,
    confirmPassword: string
  ): Promise<{ ok: boolean; updatedAtMs?: number; errorFa?: string }> {
    const verify = await this.verifyRecoveryCode(uid, recoveryCode);
    if (!verify.ok) {
      return { ok: false, errorFa: verify.errorFa };
    }

    const policyErr = this.credentials.validateManualPassword(newPassword);
    if (policyErr) {
      return { ok: false, errorFa: policyErr };
    }

    if (newPassword !== confirmPassword) {
      return { ok: false, errorFa: 'رمز عبور جدید و تکرار آن یکسان نیستند.' };
    }

    const updatedAtMs = await this.credentials.setPasswordVerifier(uid, newPassword);
    await this.credentials.clearRateLimit(`pw_${uid}`);
    return { ok: true, updatedAtMs };
  }

  public downloadRecoveryCodeFile(username: string, playerId: string, recoveryCode: string): void {
    const content = [
      'AIRPORT EMPIRE — کد بازیابی اختصاصی حساب محلی',
      '=============================================',
      `نام کاربری: ${username}`,
      `شناسه بازیکن (UUID): ${playerId}`,
      `کد بازیابی (محرمانه): ${recoveryCode}`,
      `تاریخ صدور: ${new Date().toISOString()}`,
      '',
      'هشدار امنیتی:',
      '- این فایل را در جای امن و خارج از بازی نگهداری کنید.',
      '- در صورت فراموش کردن رمز عبور، از این کد برای بازنشانی رمز استفاده می‌شود.',
      '- اگر رمز عبور و کد بازیابی را هر دو گم کنید، بازیابی حساب محلی ممکن نخواهد بود.',
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `airport-empire-recovery-${username.replace(/[^a-zA-Z0-9_-]/g, '')}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }
}
