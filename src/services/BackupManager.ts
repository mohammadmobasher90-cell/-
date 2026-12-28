/**
 * BackupManager
 * -------------
 * Encrypted export & restore of airport progress using AES-256-GCM with a key
 * derived via PBKDF2-SHA-256 (210,000 iterations, random salt) from either a
 * user-provided backup password or their secret recovery code.
 *
 * ZERO plaintext passwords, recovery codes, authentication tokens, or secrets
 * are ever included inside exported backup files.
 */

import { PlayerProfile, SaveData } from '../game/types';
import { base64ToBytes, bytesToBase64 } from './CredentialManager';
import { normalizeRecoveryCode } from './RecoveryManager';

const BACKUP_FORMAT = 'AIRPORT_EMPIRE_ENCRYPTED_BACKUP';
const BACKUP_VERSION = 1;
const BACKUP_KDF_ITERATIONS = 210_000;

export interface EncryptedBackupEnvelope {
  format: typeof BACKUP_FORMAT;
  version: number;
  cipher: 'AES-256-GCM';
  kdf: 'PBKDF2-SHA-256';
  iterations: number;
  keySource: 'backup_password' | 'recovery_code';
  saltBase64: string;
  ivBase64: string;
  ciphertextBase64: string;
  createdAtMs: number;
}

export interface DecryptedBackupPayload {
  playerId: string;
  profile: Omit<PlayerProfile, 'email' | 'emailVerified'>;
  airportSave: SaveData;
  saveVersion: number;
  exportedAtMs: number;
  integritySha256: string;
}

export interface BackupPreviewInfo {
  playerId: string;
  username: string;
  displayName: string;
  airportName: string;
  airportLevel: number;
  credits: number;
  landCount: number;
  upgradesCount: number;
  exportedAtMs: number;
  payload: DecryptedBackupPayload;
}

async function deriveAesKey(secret: string, salt: Uint8Array, iterations: number): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt: salt.buffer as ArrayBuffer,
      iterations,
    },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

function sanitizeProfileForBackup(profile: PlayerProfile): Omit<PlayerProfile, 'email' | 'emailVerified'> {
  return {
    uid: profile.uid,
    username: profile.username,
    displayName: profile.displayName ?? profile.username,
    avatarKey: profile.avatarKey,
    airportName: profile.airportName,
    airportLevel: profile.airportLevel,
    airportValue: profile.airportValue,
    credits: profile.credits,
    totalPassengers: profile.totalPassengers,
    totalFlights: profile.totalFlights,
    achievements: [...profile.achievements],
    developmentProgress: profile.developmentProgress,
    lastCloudSaveAtMs: profile.lastCloudSaveAtMs ?? null,
    lastLocalSaveAtMs: profile.lastLocalSaveAtMs ?? Date.now(),
    createdAtMs: profile.createdAtMs,
    updatedAtMs: Date.now(),
    passwordChangedAtMs: profile.passwordChangedAtMs ?? null,
    recoveryCodeUpdatedAtMs: profile.recoveryCodeUpdatedAtMs ?? null,
    accountOrigin: profile.accountOrigin ?? 'local_auto',
    cloudRegistered: Boolean(profile.cloudRegistered),
    provider: 'local_auto',
  };
}

export class BackupManager {
  public async createEncryptedBackup(
    profile: PlayerProfile,
    airportSave: SaveData,
    secret: string,
    keySource: 'backup_password' | 'recovery_code'
  ): Promise<{ envelope: EncryptedBackupEnvelope; jsonString: string }> {
    const normalizedSecret =
      keySource === 'recovery_code' ? normalizeRecoveryCode(secret) : secret;

    if (keySource === 'backup_password' && normalizedSecret.length < 8) {
      throw new Error('رمز فایل پشتیبان باید حداقل ۸ کاراکتر باشد.');
    }
    if (keySource === 'recovery_code' && normalizedSecret.length < 16) {
      throw new Error('کد بازیابی معتبر نیست.');
    }

    const exportedAtMs = Date.now();
    const coreObj = {
      playerId: profile.uid,
      profile: sanitizeProfileForBackup(profile),
      airportSave: {
        ...airportSave,
        version: 3,
        pendingSync: false,
      },
      saveVersion: airportSave.version ?? 3,
      exportedAtMs,
    };

    const integritySha256 = await sha256Hex(JSON.stringify(coreObj));
    const fullPayload: DecryptedBackupPayload = {
      ...coreObj,
      integritySha256,
    };

    const salt = new Uint8Array(16);
    const iv = new Uint8Array(12);
    crypto.getRandomValues(salt);
    crypto.getRandomValues(iv);

    const aesKey = await deriveAesKey(normalizedSecret, salt, BACKUP_KDF_ITERATIONS);
    const ciphertextBuf = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      aesKey,
      new TextEncoder().encode(JSON.stringify(fullPayload))
    );

    const envelope: EncryptedBackupEnvelope = {
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      cipher: 'AES-256-GCM',
      kdf: 'PBKDF2-SHA-256',
      iterations: BACKUP_KDF_ITERATIONS,
      keySource,
      saltBase64: bytesToBase64(salt),
      ivBase64: bytesToBase64(iv),
      ciphertextBase64: bytesToBase64(new Uint8Array(ciphertextBuf)),
      createdAtMs: exportedAtMs,
    };

    return { envelope, jsonString: JSON.stringify(envelope, null, 2) };
  }

  public downloadBackupFile(username: string, jsonString: string): void {
    const safeName = username.replace(/[^a-zA-Z0-9_-]/g, '') || 'player';
    const stamp = new Date().toISOString().slice(0, 10);
    const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `airport-empire-backup-${safeName}-${stamp}.ae-backup.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  public parseEnvelope(rawJson: string): EncryptedBackupEnvelope {
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawJson);
    } catch {
      throw new Error('فایل انتخاب‌شده JSON معتبر نیست.');
    }
    const env = parsed as Partial<EncryptedBackupEnvelope>;
    if (
      !env ||
      env.format !== BACKUP_FORMAT ||
      env.version !== BACKUP_VERSION ||
      env.cipher !== 'AES-256-GCM' ||
      env.kdf !== 'PBKDF2-SHA-256' ||
      typeof env.saltBase64 !== 'string' ||
      typeof env.ivBase64 !== 'string' ||
      typeof env.ciphertextBase64 !== 'string' ||
      typeof env.iterations !== 'number'
    ) {
      throw new Error('قالب فایل پشتیبان AIRPORT EMPIRE معتبر نیست یا آسیب دیده است.');
    }
    return env as EncryptedBackupEnvelope;
  }

  public async decryptAndVerifyBackup(
    rawJson: string,
    secret: string
  ): Promise<BackupPreviewInfo> {
    const envelope = this.parseEnvelope(rawJson);
    const normalizedSecret =
      envelope.keySource === 'recovery_code' ? normalizeRecoveryCode(secret) : secret;

    if (!normalizedSecret) {
      throw new Error('لطفاً رمز یا کد بازیابی فایل پشتیبان را وارد کنید.');
    }

    const salt = base64ToBytes(envelope.saltBase64);
    const iv = base64ToBytes(envelope.ivBase64);
    const ciphertext = base64ToBytes(envelope.ciphertextBase64);

    let plainBytes: ArrayBuffer;
    try {
      const aesKey = await deriveAesKey(normalizedSecret, salt, envelope.iterations);
      plainBytes = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: iv.buffer as ArrayBuffer },
        aesKey,
        ciphertext.buffer as ArrayBuffer
      );
    } catch {
      throw new Error('رمز عبور/کد بازیابی اشتباه است یا فایل پشتیبان دستکاری شده است.');
    }

    let payload: DecryptedBackupPayload;
    try {
      payload = JSON.parse(new TextDecoder().decode(plainBytes)) as DecryptedBackupPayload;
    } catch {
      throw new Error('محتوای رمزگشایی‌شده فایل پشتیبان نامعتبر است.');
    }

    if (!payload || typeof payload.playerId !== 'string' || !payload.profile || !payload.airportSave) {
      throw new Error('ساختار اطلاعات فرودگاه در فایل پشتیبان ناقص است.');
    }

    const coreObj = {
      playerId: payload.playerId,
      profile: payload.profile,
      airportSave: payload.airportSave,
      saveVersion: payload.saveVersion,
      exportedAtMs: payload.exportedAtMs,
    };
    const expectedHash = await sha256Hex(JSON.stringify(coreObj));
    if (expectedHash !== payload.integritySha256) {
      throw new Error('بررسی صحت (Integrity) فایل پشتیبان ناموفق بود.');
    }

    const upgradesCount = Object.values(payload.airportSave.upgrades ?? {}).reduce(
      (s, v) => s + (typeof v === 'number' ? v : 0),
      0
    );

    return {
      playerId: payload.playerId,
      username: payload.profile.username,
      displayName: payload.profile.displayName ?? payload.profile.username,
      airportName: payload.airportSave.airportName || payload.profile.airportName,
      airportLevel: payload.airportSave.level ?? payload.profile.airportLevel ?? 1,
      credits: payload.airportSave.credits ?? payload.profile.credits ?? 0,
      landCount: (payload.airportSave.unlockedLand ?? []).length,
      upgradesCount,
      exportedAtMs: payload.exportedAtMs,
      payload,
    };
  }
}
