import { GameSettings, SaveData } from './types';

const LEGACY_STORAGE_KEY = 'airport_empire_save_v1';
const USER_STORAGE_PREFIX = 'airport_empire_save_v3_';
const PROFILE_CACHE_PREFIX = 'airport_empire_profile_v1_';

export const DEFAULT_SETTINGS: GameSettings = {
  sfxEnabled: true,
  musicEnabled: true,
  sfxVolume: 0.65,
  musicVolume: 0.35,
  quality: 'high',
  autoAssign: true,
  flightControlMode: 'semi_auto',
  manualClearancePrefs: {
    requireArrivalApproval: true,
    requireRunwayApproval: false,
    requireDepartureApproval: true,
  },
};

export class SaveManager {
  private activeUid: string | null = null;

  public setActiveUid(uid: string | null): void {
    this.activeUid = uid;
  }

  public getActiveUid(): string | null {
    return this.activeUid;
  }

  private getKey(uid?: string | null): string | null {
    const resolved = uid ?? this.activeUid;
    if (!resolved) return null;
    return `${USER_STORAGE_PREFIX}${resolved}`;
  }

  public hasSave(uid?: string | null): boolean {
    const key = this.getKey(uid);
    if (!key) return false;
    try {
      return Boolean(localStorage.getItem(key));
    } catch {
      return false;
    }
  }

  public hasLegacySave(): boolean {
    try {
      return Boolean(localStorage.getItem(LEGACY_STORAGE_KEY));
    } catch {
      return false;
    }
  }

  public save(data: SaveData, uid?: string | null): boolean {
    const key = this.getKey(uid);
    if (!key) return false;
    try {
      localStorage.setItem(key, JSON.stringify(data));
      return true;
    } catch {
      return false;
    }
  }

  public load(uid?: string | null): SaveData | null {
    const key = this.getKey(uid);
    if (!key) return null;
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as SaveData;
      if (!parsed || typeof parsed.credits !== 'number') return null;
      return {
        ...parsed,
        version: 3,
        saveRevision: typeof parsed.saveRevision === 'number' ? parsed.saveRevision : 1,
        unlockedLand: Array.isArray(parsed.unlockedLand) ? parsed.unlockedLand : [],
        achievements: Array.isArray(parsed.achievements) ? parsed.achievements : [],
        processedTxIds: Array.isArray(parsed.processedTxIds) ? parsed.processedTxIds : [],
        settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
      };
    } catch {
      return null;
    }
  }

  public saveProfileCache<T>(uid: string, profile: T): void {
    try {
      localStorage.setItem(`${PROFILE_CACHE_PREFIX}${uid}`, JSON.stringify(profile));
    } catch {
      // ignore storage errors
    }
  }

  public loadProfileCache<T>(uid: string): T | null {
    try {
      const raw = localStorage.getItem(`${PROFILE_CACHE_PREFIX}${uid}`);
      if (!raw) return null;
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }

  public clear(uid?: string | null): void {
    const key = this.getKey(uid);
    if (!key) return;
    try {
      localStorage.removeItem(key);
    } catch {
      // ignore storage errors
    }
  }
}
