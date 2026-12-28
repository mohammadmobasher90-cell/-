/**
 * CloudAccountProvider
 * --------------------
 * Modular future Iranian cloud backend contract supporting:
 *   - Linking existing locally generated accounts (preserving Player ID & username)
 *   - Checking username availability & handling collisions safely
 *   - Server-side Argon2id password verifiers with unique salts (HTTPS only)
 *   - Server-side login rate limiting
 *   - Active multi-device session listing & revocation
 *   - Duplicate-free airport save synchronization
 *
 * Currently disabled / not configured — local accounts work 100% offline with
 * zero dependency on Firebase or any foreign cloud service.
 */

import { PlayerProfile, SaveData } from '../game/types';

export interface ActiveDeviceSession {
  sessionId: string;
  deviceLabel: string;
  lastActiveAtMs: number;
  current: boolean;
}

export interface CloudLinkAccountResult {
  ok: boolean;
  linked: boolean;
  usernameCollision?: boolean;
  suggestedUsername?: string;
  reasonFa: string;
}

export interface CloudAccountProvider {
  readonly id: string;
  readonly displayNameFa: string;
  readonly isConfigured: boolean;
  readonly isEnabled: boolean;

  checkUsernameAvailability(username: string): Promise<{ available: boolean; suggestedUsername?: string; checkedRemotely: boolean }>;
  linkLocalAccount(playerId: string, username: string, password: string): Promise<CloudLinkAccountResult>;
  listActiveSessions(playerId: string): Promise<ActiveDeviceSession[]>;
  revokeSession(playerId: string, sessionId: string): Promise<{ ok: boolean; reasonFa: string }>;
  syncAirportSave(playerId: string, saveData: SaveData, profile: PlayerProfile): Promise<{ ok: boolean; syncedAtMs?: number; reasonFa: string }>;
}

export class DisabledIranianCloudAccountProvider implements CloudAccountProvider {
  public readonly id = 'local_only';
  public readonly displayNameFa = 'حساب محلی (بدون سرور ابری)';
  public readonly isConfigured = false;
  public readonly isEnabled = false;

  public async checkUsernameAvailability(_username: string) {
    return { available: true, checkedRemotely: false };
  }

  public async linkLocalAccount(_playerId: string, _username: string, _password: string): Promise<CloudLinkAccountResult> {
    return {
      ok: false,
      linked: false,
      reasonFa: 'سرور ابری داخلی هنوز پیکربندی نشده است؛ حساب شما فعلاً به‌صورت کاملاً محلی روی دستگاه ذخیره می‌شود.',
    };
  }

  public async listActiveSessions(_playerId: string): Promise<ActiveDeviceSession[]> {
    return [
      {
        sessionId: 'local-current-device',
        deviceLabel: 'این دستگاه (نشست محلی)',
        lastActiveAtMs: Date.now(),
        current: true,
      },
    ];
  }

  public async revokeSession(_playerId: string, _sessionId: string) {
    return {
      ok: false,
      reasonFa: 'لغو نشست سایر دستگاه‌ها پس از اتصال به بک‌اند ابری داخلی در نسخه آینده فعال می‌شود.',
    };
  }

  public async syncAirportSave(_playerId: string, _saveData: SaveData, _profile: PlayerProfile) {
    return {
      ok: false,
      reasonFa: 'همگام‌سازی ابری غیرفعال است؛ پیشرفت شما به‌صورت محلی ذخیره شده است.',
    };
  }
}
