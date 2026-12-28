/**
 * CloudSyncProvider
 * -----------------
 * Modular cloud synchronization contract designed for a future Iranian cloud
 * backend. For now, `DisabledLocalOnlyProvider` is active so all accounts and
 * airport saves stay 100% local with ZERO foreign cloud dependencies.
 */

import { PlayerProfile, SaveData } from '../game/types';

export interface CloudRegistrationRequest {
  playerId: string;
  username: string;
  password: string;
}

export interface CloudRegistrationResult {
  ok: boolean;
  registered: boolean;
  finalUsername?: string;
  usernameCollision?: boolean;
  suggestedUsername?: string;
  reasonFa: string;
}

export interface CloudUsernameCheckResult {
  available: boolean;
  checkedRemotely: boolean;
  suggestedUsername?: string;
  reasonFa?: string;
}

export interface CloudOperationResult<T = void> {
  ok: boolean;
  data?: T;
  reasonFa: string;
}

export interface CloudSyncProvider {
  readonly id: string;
  readonly displayNameFa: string;
  readonly isConfigured: boolean;
  readonly isEnabled: boolean;

  checkUsernameAvailability(username: string): Promise<CloudUsernameCheckResult>;
  registerGeneratedAccount(req: CloudRegistrationRequest): Promise<CloudRegistrationResult>;
  authenticate(username: string, password: string): Promise<CloudOperationResult<{ playerId: string }>>;
  recoverAccount(playerId: string, password: string): Promise<CloudOperationResult<PlayerProfile>>;
  uploadAirportSave(
    playerId: string,
    saveData: SaveData,
    profile: PlayerProfile
  ): Promise<CloudOperationResult<{ syncedAtMs: number }>>;
  downloadAirportSave(playerId: string): Promise<CloudOperationResult<SaveData | null>>;
}

/**
 * Default active provider: strictly local & offline-ready.
 * Never claims an account is registered on a remote server.
 */
export class DisabledLocalOnlyProvider implements CloudSyncProvider {
  public readonly id = 'local_only';
  public readonly displayNameFa = 'ذخیره محلی دستگاه (ابری غیرفعال)';
  public readonly isConfigured = false;
  public readonly isEnabled = false;

  public async checkUsernameAvailability(_username: string): Promise<CloudUsernameCheckResult> {
    return {
      available: true,
      checkedRemotely: false,
      reasonFa: 'بررسی سرور انجام نشد؛ همگام‌سازی ابری هنوز فعال نشده است.',
    };
  }

  public async registerGeneratedAccount(
    req: CloudRegistrationRequest
  ): Promise<CloudRegistrationResult> {
    return {
      ok: false,
      registered: false,
      finalUsername: req.username,
      reasonFa: 'حساب فقط به‌صورت محلی ساخته شده و هنوز روی سرور ابری ثبت نشده است.',
    };
  }

  public async authenticate(
    _username: string,
    _password: string
  ): Promise<CloudOperationResult<{ playerId: string }>> {
    return {
      ok: false,
      reasonFa: 'سرویس ابری فعلاً غیرفعال است؛ ورود خودکار با پروفایل محلی فعال است.',
    };
  }

  public async recoverAccount(_playerId: string, _password: string): Promise<CloudOperationResult<PlayerProfile>> {
    return {
      ok: false,
      reasonFa: 'بازیابی ابری پس از اتصال بک‌اند داخلی در نسخه آینده فعال خواهد شد.',
    };
  }

  public async uploadAirportSave(
    _playerId: string,
    _saveData: SaveData,
    _profile: PlayerProfile
  ): Promise<CloudOperationResult<{ syncedAtMs: number }>> {
    return {
      ok: false,
      reasonFa: 'همگام‌سازی ابری غیرفعال است؛ پیشرفت شما به‌صورت محلی ذخیره شده است.',
    };
  }

  public async downloadAirportSave(_playerId: string): Promise<CloudOperationResult<SaveData | null>> {
    return {
      ok: false,
      data: null,
      reasonFa: 'همگام‌سازی ابری غیرفعال است.',
    };
  }
}

/**
 * Placeholder adapter for the future Iranian cloud backend.
 * Will be activated once `baseUrl` is configured in a future update.
 */
export class IranianCloudSyncProvider implements CloudSyncProvider {
  public readonly id = 'iran_cloud';
  public readonly displayNameFa = 'سرور ابری داخلی (آینده)';
  public readonly isConfigured: boolean;
  public readonly isEnabled: boolean;

  private readonly baseUrl: string;

  constructor(baseUrl = '') {
    this.baseUrl = baseUrl.trim().replace(/\/+$/, '');
    this.isConfigured = Boolean(this.baseUrl);
    this.isEnabled = false; // Explicitly disabled until backend rollout
  }

  public async checkUsernameAvailability(_username: string): Promise<CloudUsernameCheckResult> {
    if (!this.isConfigured || !this.isEnabled) {
      return {
        available: true,
        checkedRemotely: false,
        reasonFa: 'بک‌اند ابری داخلی هنوز متصل نشده است.',
      };
    }
    return {
      available: true,
      checkedRemotely: false,
      reasonFa: 'پیکربندی API سرور داخلی در نسخه آینده تکمیل می‌شود.',
    };
  }

  public async registerGeneratedAccount(
    req: CloudRegistrationRequest
  ): Promise<CloudRegistrationResult> {
    return {
      ok: false,
      registered: false,
      finalUsername: req.username,
      reasonFa: 'ثبت حساب در سرور داخلی هنوز فعال نشده است.',
    };
  }

  public async authenticate(
    _username: string,
    _password: string
  ): Promise<CloudOperationResult<{ playerId: string }>> {
    return {
      ok: false,
      reasonFa: 'احراز هویت سرور داخلی در نسخه آینده فعال می‌شود.',
    };
  }

  public async recoverAccount(
    _playerId: string,
    _password: string
  ): Promise<CloudOperationResult<PlayerProfile>> {
    return {
      ok: false,
      reasonFa: 'بازیابی حساب در سرور داخلی در نسخه آینده فعال می‌شود.',
    };
  }

  public async uploadAirportSave(
    _playerId: string,
    _saveData: SaveData,
    _profile: PlayerProfile
  ): Promise<CloudOperationResult<{ syncedAtMs: number }>> {
    return {
      ok: false,
      reasonFa: 'همگام‌سازی ابری داخلی در نسخه آینده فعال می‌شود.',
    };
  }

  public async downloadAirportSave(_playerId: string): Promise<CloudOperationResult<SaveData | null>> {
    return {
      ok: false,
      data: null,
      reasonFa: 'دانلود ابری از سرور داخلی در نسخه آینده فعال می‌شود.',
    };
  }
}
