/**
 * CredentialManager
 * -----------------
 * Secure local password management & verification using Web Crypto API:
 *   - Salted PBKDF2-SHA-256 verifiers (210,000 iterations, 16-byte CSPRNG salt)
 *   - Constant-time verifier comparison
 *   - Persistent rate limiting for repeated failed attempts
 *   - Manual password policy: 15–64 chars, NO forced character-class combos,
 *     NO forced periodic expiry, basic common-password screening.
 *
 * Raw passwords are NEVER stored in ordinary databases, localStorage, logs,
 * analytics, or backups.
 */

const SEC_DB_NAME = 'airport_empire_security_v1';
const SEC_DB_VERSION = 1;

const STORE_PASSWORD_VERIFIERS = 'password_verifiers';
const STORE_RECOVERY_VERIFIERS = 'recovery_verifiers';
const STORE_RATE_LIMITS = 'rate_limits';

const PBKDF2_ITERATIONS = 210_000;
const MIN_MANUAL_PASSWORD_LEN = 15;
const MAX_PASSWORD_LEN = 64;
const MAX_FAILED_ATTEMPTS = 5;

const COMMON_PASSWORDS = new Set([
  '123456789012345',
  '1234567890123456',
  'password1234567',
  'passwordpassword',
  'qwertyuiopasdfg',
  'qwerty123456789',
  'letmein12345678',
  'administrator12',
  'airportempire12',
  'airportempire123',
  'aaaaaaaaaaaaaaa',
  '000000000000000',
  '111111111111111',
  'iloveyou1234567',
  'welcome12345678',
  'passphrase12345',
]);

export interface StoredVerifierRecord {
  uid: string;
  algorithm: 'PBKDF2-SHA-256';
  iterations: number;
  saltBase64: string;
  hashBase64: string;
  updatedAtMs: number;
}

export interface RateLimitRecord {
  key: string;
  failedCount: number;
  lockedUntilMs: number;
  lastAttemptMs: number;
}

export interface PasswordStrengthResult {
  score: 0 | 1 | 2 | 3 | 4;
  labelFa: string;
  color: string;
  hintFa: string;
  validForManual: boolean;
}

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

export function timingSafeEqualBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

export function openSecurityDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(SEC_DB_NAME, SEC_DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_PASSWORD_VERIFIERS)) {
        db.createObjectStore(STORE_PASSWORD_VERIFIERS, { keyPath: 'uid' });
      }
      if (!db.objectStoreNames.contains(STORE_RECOVERY_VERIFIERS)) {
        db.createObjectStore(STORE_RECOVERY_VERIFIERS, { keyPath: 'uid' });
      }
      if (!db.objectStoreNames.contains(STORE_RATE_LIMITS)) {
        db.createObjectStore(STORE_RATE_LIMITS, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Security DB open failed'));
  });
}

export function secIdbGet<T>(db: IDBDatabase, storeName: string, key: IDBValidKey): Promise<T | undefined> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const req = tx.objectStore(storeName).get(key);
    req.onsuccess = () => resolve(req.result as T | undefined);
    req.onerror = () => reject(req.error ?? new Error('Security DB read failed'));
  });
}

export function secIdbPut<T>(db: IDBDatabase, storeName: string, value: T): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const req = tx.objectStore(storeName).put(value);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error ?? new Error('Security DB write failed'));
  });
}

export function secIdbDelete(db: IDBDatabase, storeName: string, key: IDBValidKey): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const req = tx.objectStore(storeName).delete(key);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error ?? new Error('Security DB delete failed'));
  });
}

export async function deriveVerifierHash(
  secret: string,
  salt: Uint8Array,
  iterations = PBKDF2_ITERATIONS
): Promise<Uint8Array> {
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt: salt.buffer as ArrayBuffer,
      iterations,
    },
    keyMaterial,
    256
  );
  return new Uint8Array(bits);
}

export async function createVerifierRecord(uid: string, secret: string): Promise<StoredVerifierRecord> {
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  const hash = await deriveVerifierHash(secret, salt, PBKDF2_ITERATIONS);
  return {
    uid,
    algorithm: 'PBKDF2-SHA-256',
    iterations: PBKDF2_ITERATIONS,
    saltBase64: bytesToBase64(salt),
    hashBase64: bytesToBase64(hash),
    updatedAtMs: Date.now(),
  };
}

export async function verifySecretAgainstRecord(
  secret: string,
  record: StoredVerifierRecord
): Promise<boolean> {
  const salt = base64ToBytes(record.saltBase64);
  const expected = base64ToBytes(record.hashBase64);
  const actual = await deriveVerifierHash(secret, salt, record.iterations);
  return timingSafeEqualBytes(actual, expected);
}

export { STORE_PASSWORD_VERIFIERS, STORE_RECOVERY_VERIFIERS, STORE_RATE_LIMITS };

export class CredentialManager {
  public readonly minManualLength = MIN_MANUAL_PASSWORD_LEN;
  public readonly maxLength = MAX_PASSWORD_LEN;

  public isCommonOrWeakPattern(password: string): boolean {
    const normalized = password.trim().toLowerCase().replace(/\s+/g, '');
    if (COMMON_PASSWORDS.has(normalized)) return true;
    // Reject single repeated character (e.g. "aaaaaaaaaaaaaaa")
    if (/^(.)\1+$/.test(normalized)) return true;
    // Reject simple ascending/descending digit runs >= 15 chars
    if ('01234567890123456789'.includes(normalized) && normalized.length >= 12) return true;
    if ('98765432109876543210'.includes(normalized) && normalized.length >= 12) return true;
    return false;
  }

  public validateManualPassword(password: string): string | null {
    if (!password) return 'لطفاً رمز عبور جدید را وارد کنید.';
    if (password.length < MIN_MANUAL_PASSWORD_LEN) {
      return `رمز عبور انتخابی باید حداقل ${MIN_MANUAL_PASSWORD_LEN} کاراکتر باشد.`;
    }
    if (password.length > MAX_PASSWORD_LEN) {
      return `رمز عبور حداکثر می‌تواند ${MAX_PASSWORD_LEN} کاراکتر باشد.`;
    }
    if (this.isCommonOrWeakPattern(password)) {
      return 'این رمز عبور بسیار ساده یا تکراری است. لطفاً یک عبارت عبور منحصربه‌فرد انتخاب کنید.';
    }
    return null;
  }

  /**
   * Length- and entropy-focused feedback (no forced uppercase/symbol rules).
   */
  public evaluatePasswordStrength(password: string): PasswordStrengthResult {
    if (!password) {
      return {
        score: 0,
        labelFa: 'خالی',
        color: '#64748B',
        hintFa: `حداقل ${MIN_MANUAL_PASSWORD_LEN} کاراکتر وارد کنید (عبارت چندکلمه‌ای هم عالی است).`,
        validForManual: false,
      };
    }

    if (this.isCommonOrWeakPattern(password)) {
      return {
        score: 1,
        labelFa: 'بسیار ضعیف',
        color: '#F57B20',
        hintFa: 'این رمز تکراری یا رایج است. عبارت دیگری انتخاب کنید.',
        validForManual: false,
      };
    }

    const uniqueChars = new Set(password).size;
    if (password.length < 10) {
      return {
        score: 1,
        labelFa: 'ضعیف',
        color: '#F57B20',
        hintFa: `حداقل ${MIN_MANUAL_PASSWORD_LEN} کاراکتر لازم است (${MIN_MANUAL_PASSWORD_LEN - password.length} کاراکتر دیگر).`,
        validForManual: false,
      };
    }

    if (password.length < MIN_MANUAL_PASSWORD_LEN) {
      return {
        score: 2,
        labelFa: 'متوسط',
        color: '#F7B928',
        hintFa: `تقریباً آماده! ${MIN_MANUAL_PASSWORD_LEN - password.length} کاراکتر دیگر اضافه کنید.`,
        validForManual: false,
      };
    }

    if (password.length > MAX_PASSWORD_LEN) {
      return {
        score: 0,
        labelFa: 'بیش از حد طولانی',
        color: '#F57B20',
        hintFa: `حداکثر طول مجاز ${MAX_PASSWORD_LEN} کاراکتر است.`,
        validForManual: false,
      };
    }

    if (password.length >= 22 && uniqueChars >= 10) {
      return {
        score: 4,
        labelFa: 'بسیار قوی',
        color: '#34D399',
        hintFa: 'عالی! این عبارت عبور بسیار مقاوم است.',
        validForManual: true,
      };
    }

    if (password.length >= 18 || uniqueChars >= 11) {
      return {
        score: 3,
        labelFa: 'قوی',
        color: '#20D4E6',
        hintFa: 'امنیت مناسب — نیازی به ترکیب اجباری علائم نیست.',
        validForManual: true,
      };
    }

    return {
      score: 3,
      labelFa: 'قابل قبول و امن',
      color: '#20D4E6',
      hintFa: 'حداقل طول رعایت شده است؛ افزودن چند کاراکتر دیگر آن را قوی‌تر می‌کند.',
      validForManual: true,
    };
  }

  public async setPasswordVerifier(uid: string, password: string): Promise<number> {
    const db = await openSecurityDb();
    try {
      const rec = await createVerifierRecord(uid, password);
      await secIdbPut(db, STORE_PASSWORD_VERIFIERS, rec);
      return rec.updatedAtMs;
    } finally {
      db.close();
    }
  }

  public async hasPasswordVerifier(uid: string): Promise<boolean> {
    if (!uid || typeof indexedDB === 'undefined') return false;
    const db = await openSecurityDb();
    try {
      const rec = await secIdbGet<StoredVerifierRecord>(db, STORE_PASSWORD_VERIFIERS, uid);
      return Boolean(rec);
    } catch {
      return false;
    } finally {
      db.close();
    }
  }

  public async checkRateLimit(scopeKey: string): Promise<{ allowed: boolean; waitSeconds: number }> {
    if (typeof indexedDB === 'undefined') return { allowed: true, waitSeconds: 0 };
    const db = await openSecurityDb();
    try {
      const rec = await secIdbGet<RateLimitRecord>(db, STORE_RATE_LIMITS, scopeKey);
      if (!rec) return { allowed: true, waitSeconds: 0 };
      const now = Date.now();
      if (rec.lockedUntilMs > now) {
        return { allowed: false, waitSeconds: Math.ceil((rec.lockedUntilMs - now) / 1000) };
      }
      return { allowed: true, waitSeconds: 0 };
    } catch {
      return { allowed: true, waitSeconds: 0 };
    } finally {
      db.close();
    }
  }

  public async recordFailedAttempt(scopeKey: string): Promise<{ lockedSeconds: number; remaining: number }> {
    if (typeof indexedDB === 'undefined') return { lockedSeconds: 0, remaining: MAX_FAILED_ATTEMPTS };
    const db = await openSecurityDb();
    try {
      const now = Date.now();
      const prev = await secIdbGet<RateLimitRecord>(db, STORE_RATE_LIMITS, scopeKey);
      const nextCount = (prev?.failedCount ?? 0) + 1;
      let lockedUntilMs = 0;
      let lockedSeconds = 0;

      if (nextCount >= MAX_FAILED_ATTEMPTS) {
        const tier = nextCount - MAX_FAILED_ATTEMPTS;
        lockedSeconds = tier === 0 ? 30 : tier === 1 ? 60 : 180;
        lockedUntilMs = now + lockedSeconds * 1000;
      }

      await secIdbPut(db, STORE_RATE_LIMITS, {
        key: scopeKey,
        failedCount: nextCount,
        lockedUntilMs,
        lastAttemptMs: now,
      });

      return {
        lockedSeconds,
        remaining: Math.max(0, MAX_FAILED_ATTEMPTS - nextCount),
      };
    } finally {
      db.close();
    }
  }

  public async clearRateLimit(scopeKey: string): Promise<void> {
    if (typeof indexedDB === 'undefined') return;
    const db = await openSecurityDb();
    try {
      await secIdbDelete(db, STORE_RATE_LIMITS, scopeKey);
    } catch {
      // ignore
    } finally {
      db.close();
    }
  }

  public async verifyPassword(
    uid: string,
    candidatePassword: string
  ): Promise<{ ok: boolean; errorFa?: string; lockedSeconds?: number }> {
    const scopeKey = `pw_${uid}`;
    const limit = await this.checkRateLimit(scopeKey);
    if (!limit.allowed) {
      return {
        ok: false,
        lockedSeconds: limit.waitSeconds,
        errorFa: `تعداد تلاش‌های ناموفق زیاد است. لطفاً ${limit.waitSeconds} ثانیه دیگر دوباره تلاش کنید.`,
      };
    }

    if (!candidatePassword) {
      return { ok: false, errorFa: 'رمز عبور را وارد کنید.' };
    }

    const db = await openSecurityDb();
    let rec: StoredVerifierRecord | undefined;
    try {
      rec = await secIdbGet<StoredVerifierRecord>(db, STORE_PASSWORD_VERIFIERS, uid);
    } finally {
      db.close();
    }

    if (!rec) {
      return { ok: false, errorFa: 'اطلاعات ورود حساب یافت نشد.' };
    }

    const matched = await verifySecretAgainstRecord(candidatePassword, rec);
    if (!matched) {
      const state = await this.recordFailedAttempt(scopeKey);
      if (state.lockedSeconds > 0) {
        return {
          ok: false,
          lockedSeconds: state.lockedSeconds,
          errorFa: `تلاش‌های ناموفق بیش از حد مجاز شد. حساب به مدت ${state.lockedSeconds} ثانیه قفل موقت شد.`,
        };
      }
      return {
        ok: false,
        errorFa: 'نام کاربری یا رمز عبور نادرست است.',
      };
    }

    await this.clearRateLimit(scopeKey);
    return { ok: true };
  }

  public async changePassword(
    uid: string,
    currentPassword: string,
    newPassword: string,
    confirmPassword: string
  ): Promise<{ ok: boolean; updatedAtMs?: number; errorFa?: string }> {
    const currentCheck = await this.verifyPassword(uid, currentPassword);
    if (!currentCheck.ok) {
      return {
        ok: false,
        errorFa: currentCheck.lockedSeconds
          ? currentCheck.errorFa
          : 'رمز عبور فعلی نادرست است.',
      };
    }

    const policyErr = this.validateManualPassword(newPassword);
    if (policyErr) {
      return { ok: false, errorFa: policyErr };
    }

    if (newPassword !== confirmPassword) {
      return { ok: false, errorFa: 'رمز عبور جدید و تکرار آن یکسان نیستند.' };
    }

    if (newPassword === currentPassword) {
      return { ok: false, errorFa: 'رمز عبور جدید نباید با رمز عبور فعلی یکسان باشد.' };
    }

    const updatedAtMs = await this.setPasswordVerifier(uid, newPassword);
    return { ok: true, updatedAtMs };
  }

  public async deleteAccountVerifiers(uid: string): Promise<void> {
    if (typeof indexedDB === 'undefined') return;
    const db = await openSecurityDb();
    try {
      await secIdbDelete(db, STORE_PASSWORD_VERIFIERS, uid);
      await secIdbDelete(db, STORE_RECOVERY_VERIFIERS, uid);
      await secIdbDelete(db, STORE_RATE_LIMITS, `pw_${uid}`);
      await secIdbDelete(db, STORE_RATE_LIMITS, `rec_${uid}`);
    } catch {
      // ignore cleanup errors
    } finally {
      db.close();
    }
  }
}
