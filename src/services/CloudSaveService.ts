import { User } from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import {
  AvatarKey,
  CloudTxKind,
  INITIAL_CREDITS,
  PlayerProfile,
  SaveData,
  SaveSyncStatus,
} from '../game/types';
import { ensureUserDocuments } from './AuthService';

export interface CloudProfilePatch {
  username?: string;
  avatarKey?: AvatarKey;
  airportName: string;
  airportLevel: number;
  airportValue: number;
  credits: number;
  totalPassengers: number;
  totalFlights: number;
  achievements: string[];
  developmentProgress: number;
}

export interface SyncState {
  status: SaveSyncStatus;
  lastCloudSaveAtMs: number | null;
  errorFa: string | null;
  pending: boolean;
}

const VALID_AVATARS: AvatarKey[] = ['pilot', 'captain', 'tower', 'gold', 'cyan', 'orange'];
const VALID_MODES = ['career', 'free_play', 'rush_hour'];
const VALID_WEATHER = ['clear', 'cloudy', 'rain'];

function clampNum(v: unknown, min: number, max: number, fallback = 0): number {
  const n = typeof v === 'number' && Number.isFinite(v) ? v : fallback;
  return Math.max(min, Math.min(max, n));
}

function clampStr(v: unknown, minLen: number, maxLen: number, fallback: string): string {
  const s = typeof v === 'string' ? v.trim() : fallback;
  const cleaned = s.length >= minLen ? s : fallback;
  return cleaned.slice(0, maxLen);
}

/**
 * Recursively strips undefined values and non-JSON-safe objects so Firestore never rejects a write.
 */
function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v === undefined) continue;
      if (typeof v === 'number' && !Number.isFinite(v)) {
        out[k] = 0;
        continue;
      }
      out[k] = stripUndefined(v);
    }
    return out as T;
  }
  return value;
}

export class CloudSaveService {
  private uid: string | null = null;
  private status: SaveSyncStatus = 'idle';
  private lastCloudSaveAtMs: number | null = null;
  private errorFa: string | null = null;
  private pending = false;
  private lastUploadedDigest = '';
  private debounceTimer: number | null = null;
  private pendingPayload: { save: SaveData; patch: CloudProfilePatch } | null = null;
  private inFlight = false;
  private airportDocExists = false;
  private listeners = new Set<(state: SyncState) => void>();
  private onOnlineBound: () => void;
  private onOfflineBound: () => void;

  constructor() {
    this.onOnlineBound = () => {
      if (this.pendingPayload) {
        void this.flushNow();
      } else if (this.status === 'offline') {
        this.setSyncState('saved', null, false);
      }
    };
    this.onOfflineBound = () => {
      this.setSyncState('offline', 'آفلاین — تغییرات روی دستگاه ذخیره می‌شوند.', Boolean(this.pendingPayload));
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('online', this.onOnlineBound);
      window.addEventListener('offline', this.onOfflineBound);
    }
  }

  public dispose(): void {
    if (this.debounceTimer) {
      window.clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('online', this.onOnlineBound);
      window.removeEventListener('offline', this.onOfflineBound);
    }
  }

  public setActiveUid(uid: string | null): void {
    if (this.uid !== uid) {
      this.uid = uid;
      this.lastUploadedDigest = '';
      this.pendingPayload = null;
      this.airportDocExists = false;
      this.pending = false;
      if (this.debounceTimer) {
        window.clearTimeout(this.debounceTimer);
        this.debounceTimer = null;
      }
      this.setSyncState(navigator.onLine ? 'idle' : 'offline', null, false);
    }
  }

  public subscribe(cb: (state: SyncState) => void): () => void {
    this.listeners.add(cb);
    cb(this.getState());
    return () => this.listeners.delete(cb);
  }

  public getState(): SyncState {
    return {
      status: this.status,
      lastCloudSaveAtMs: this.lastCloudSaveAtMs,
      errorFa: this.errorFa,
      pending: this.pending,
    };
  }

  private setSyncState(status: SaveSyncStatus, errorFa: string | null, pending: boolean): void {
    this.status = status;
    this.errorFa = errorFa;
    this.pending = pending;
    const snap = this.getState();
    for (const cb of this.listeners) cb(snap);
  }

  public async loadAccountBundle(
    user: User,
    fallbackProfile?: PlayerProfile | null
  ): Promise<{ profile: PlayerProfile; cloudSave: SaveData | null; offlineFallback: boolean }> {
    this.setActiveUid(user.uid);
    const provider: 'password' | 'google' = user.providerData.some((p) => p.providerId === 'google.com')
      ? 'google'
      : 'password';

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      this.setSyncState('offline', 'آفلاین — نسخه محلی حساب بارگذاری شد.', false);
      const localProfile: PlayerProfile = fallbackProfile ?? {
        uid: user.uid,
        username: user.displayName || user.email?.split('@')[0] || 'خلبان',
        avatarKey: 'pilot',
        airportName: 'فرودگاه بین‌المللی امپایر',
        airportLevel: 1,
        airportValue: 40000,
        credits: INITIAL_CREDITS,
        totalPassengers: 0,
        totalFlights: 0,
        achievements: [],
        developmentProgress: 5,
        lastCloudSaveAtMs: null,
        createdAtMs: Date.now(),
        updatedAtMs: Date.now(),
        email: user.email ?? undefined,
        emailVerified: user.emailVerified,
        provider,
      };
      return { profile: localProfile, cloudSave: null, offlineFallback: true };
    }

    try {
      const profile = await ensureUserDocuments(user, provider);
      const airportRef = doc(db, 'users', user.uid, 'airports', 'main');
      const airportSnap = await getDoc(airportRef);

      let cloudSave: SaveData | null = null;
      if (airportSnap.exists()) {
        this.airportDocExists = true;
        const d = airportSnap.data();
        cloudSave = {
          version: 3,
          saveRevision: Number(d.saveRevision ?? 1),
          airportName: String(d.airportName ?? profile.airportName),
          mode: (VALID_MODES.includes(d.mode) ? d.mode : 'career') as SaveData['mode'],
          credits: Number(d.credits ?? INITIAL_CREDITS),
          xp: Number(d.xp ?? 0),
          level: Number(d.level ?? 1),
          simTime: Number(d.simTime ?? 3600),
          upgrades: (d.upgrades && typeof d.upgrades === 'object' ? d.upgrades : {}) as Record<string, number>,
          unlockedLand: Array.isArray(d.unlockedLand) ? d.unlockedLand.map(String) : [],
          claimedMissions: Array.isArray(d.claimedMissions) ? d.claimedMissions.map(String) : [],
          achievements: Array.isArray(d.achievements) ? d.achievements.map(String) : [],
          processedTxIds: Array.isArray(d.processedTxIds) ? d.processedTxIds.map(String) : [],
          stats: d.stats as SaveData['stats'],
          ledger: Array.isArray(d.ledger) ? (d.ledger as SaveData['ledger']) : [],
          dailyFinance: d.dailyFinance as SaveData['dailyFinance'],
          schedule: Array.isArray(d.schedule) ? (d.schedule as SaveData['schedule']) : [],
          activeAircraft: Array.isArray(d.activeAircraft) ? (d.activeAircraft as SaveData['activeAircraft']) : [],
          terminalQueues: d.terminalQueues as SaveData['terminalQueues'],
          weather: (VALID_WEATHER.includes(d.weather) ? d.weather : 'clear') as SaveData['weather'],
          tutorialCompleted: Boolean(d.tutorialCompleted),
          settings: d.settings as SaveData['settings'],
          savedAt: Number(d.savedAtMs ?? Date.now()),
          pendingSync: false,
        };
      } else {
        this.airportDocExists = false;
      }

      this.lastCloudSaveAtMs = profile.lastCloudSaveAtMs;
      this.setSyncState('saved', null, false);
      return { profile, cloudSave, offlineFallback: false };
    } catch (err) {
      console.warn('Cloud bundle load failed, using local fallback if available:', err);
      this.setSyncState('offline', 'دسترسی موقت به ابر برقرار نشد؛ ذخیره محلی فعال است.', false);
      const localProfile: PlayerProfile = fallbackProfile ?? {
        uid: user.uid,
        username: user.displayName || user.email?.split('@')[0] || 'خلبان',
        avatarKey: 'pilot',
        airportName: 'فرودگاه بین‌المللی امپایر',
        airportLevel: 1,
        airportValue: 40000,
        credits: INITIAL_CREDITS,
        totalPassengers: 0,
        totalFlights: 0,
        achievements: [],
        developmentProgress: 5,
        lastCloudSaveAtMs: null,
        createdAtMs: Date.now(),
        updatedAtMs: Date.now(),
        email: user.email ?? undefined,
        emailVerified: user.emailVerified,
        provider,
      };
      return { profile: localProfile, cloudSave: null, offlineFallback: true };
    }
  }

  /**
   * Picks the newer non-stale save without overwriting cloud progress with an older local copy.
   */
  public resolveConflict(
    localSave: SaveData | null,
    cloudSave: SaveData | null
  ): { chosen: SaveData | null; shouldPushLocal: boolean; source: 'cloud' | 'local' | 'none' } {
    if (cloudSave && !localSave) {
      return { chosen: cloudSave, shouldPushLocal: false, source: 'cloud' };
    }
    if (localSave && !cloudSave) {
      return { chosen: localSave, shouldPushLocal: true, source: 'local' };
    }
    if (!localSave && !cloudSave) {
      return { chosen: null, shouldPushLocal: false, source: 'none' };
    }
    const localRev = localSave!.saveRevision ?? 0;
    const cloudRev = cloudSave!.saveRevision ?? 0;

    if (cloudRev > localRev) {
      return { chosen: cloudSave, shouldPushLocal: false, source: 'cloud' };
    }
    if (localSave!.pendingSync && localRev >= cloudRev) {
      return { chosen: localSave, shouldPushLocal: true, source: 'local' };
    }
    if ((localSave!.savedAt ?? 0) > (cloudSave!.savedAt ?? 0) + 1500 && localRev === cloudRev) {
      return { chosen: localSave, shouldPushLocal: true, source: 'local' };
    }
    return { chosen: cloudSave, shouldPushLocal: false, source: 'cloud' };
  }

  public scheduleSave(
    save: SaveData,
    patch: CloudProfilePatch,
    immediate = false
  ): void {
    if (!this.uid) return;
    this.pendingPayload = { save, patch };

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      this.setSyncState('offline', 'آفلاین — ذخیره محلی انجام شد.', true);
      return;
    }

    if (this.debounceTimer) {
      window.clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }

    const delay = immediate ? 350 : 1800;
    this.setSyncState('saving', null, true);
    this.debounceTimer = window.setTimeout(() => {
      this.debounceTimer = null;
      void this.flushNow();
    }, delay);
  }

  public async flushNow(): Promise<boolean> {
    if (!this.uid || !this.pendingPayload) return false;
    if (this.inFlight) return false;
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      this.setSyncState('offline', 'آفلاین — پس از اتصال همگام‌سازی می‌شود.', true);
      return false;
    }

    const uid = this.uid;
    const { save, patch } = this.pendingPayload;

    // Compact digest to skip no-op cloud writes and preserve Firestore quota.
    const digest = JSON.stringify({
      r: save.saveRevision ?? 1,
      c: Math.round(save.credits),
      x: Math.round(save.xp),
      u: save.upgrades,
      l: save.unlockedLand ?? [],
      m: save.claimedMissions,
      a: save.achievements ?? [],
      n: patch.airportName,
      un: patch.username,
      av: patch.avatarKey,
      d: save.stats.departuresCompleted,
      p: save.stats.passengersHandled,
    });
    if (digest === this.lastUploadedDigest && this.airportDocExists) {
      this.pendingPayload = null;
      this.setSyncState('saved', null, false);
      return true;
    }

    this.inFlight = true;
    this.setSyncState('saving', null, true);

    try {
      const sanitizedSave = this.sanitizeAirportDoc(uid, save);
      const airportRef = doc(db, 'users', uid, 'airports', 'main');

      if (!this.airportDocExists) {
        await setDoc(airportRef, {
          ...sanitizedSave,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        this.airportDocExists = true;
      } else {
        await updateDoc(airportRef, {
          ...this.extractUpdatableAirportFields(sanitizedSave),
          updatedAt: serverTimestamp(),
        });
      }

      // Sync compact profile summary fields
      const profileRef = doc(db, 'users', uid);
      const profileUpdate: Record<string, unknown> = {
        airportName: clampStr(patch.airportName, 2, 40, 'فرودگاه بین‌المللی امپایر'),
        airportLevel: Math.round(clampNum(patch.airportLevel, 1, 100, 1)),
        airportValue: Math.round(clampNum(patch.airportValue, 0, 1000000000, 40000)),
        credits: Math.round(clampNum(patch.credits, 0, 1000000000, 0)),
        totalPassengers: Math.round(clampNum(patch.totalPassengers, 0, 100000000, 0)),
        totalFlights: Math.round(clampNum(patch.totalFlights, 0, 10000000, 0)),
        achievements: Array.from(new Set(patch.achievements)).slice(0, 20),
        developmentProgress: Math.round(clampNum(patch.developmentProgress, 0, 100, 0)),
        lastCloudSaveAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (patch.username) {
        profileUpdate.username = clampStr(patch.username, 2, 30, 'خلبان');
      }
      if (patch.avatarKey && VALID_AVATARS.includes(patch.avatarKey)) {
        profileUpdate.avatarKey = patch.avatarKey;
      }
      await updateDoc(profileRef, profileUpdate);

      this.lastUploadedDigest = digest;
      this.lastCloudSaveAtMs = Date.now();
      this.pendingPayload = null;
      this.setSyncState('saved', null, false);
      return true;
    } catch (err) {
      console.warn('Cloud save failed, keeping local backup:', err);
      const offline =
        (typeof navigator !== 'undefined' && !navigator.onLine) ||
        (err instanceof Error && err.message.toLowerCase().includes('offline'));
      this.setSyncState(
        offline ? 'offline' : 'error',
        offline
          ? 'آفلاین — تغییرات روی دستگاه ذخیره شدند.'
          : 'ذخیره ابری ناموفق بود؛ نسخه محلی محفوظ است.',
        true
      );
      return false;
    } finally {
      this.inFlight = false;
    }
  }

  public async updateProfileCustomization(
    uid: string,
    username: string,
    avatarKey: AvatarKey,
    airportName: string
  ): Promise<void> {
    const profileRef = doc(db, 'users', uid);
    await updateDoc(profileRef, {
      username: clampStr(username, 2, 30, 'خلبان'),
      avatarKey: VALID_AVATARS.includes(avatarKey) ? avatarKey : 'pilot',
      airportName: clampStr(airportName, 2, 40, 'فرودگاه بین‌المللی امپایر'),
      lastCloudSaveAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    this.lastCloudSaveAtMs = Date.now();
    this.setSyncState('saved', null, this.pending);
  }

  public async recordTransaction(
    uid: string,
    txId: string,
    kind: CloudTxKind,
    amount: number,
    balanceAfter: number,
    label: string
  ): Promise<void> {
    if (!uid || (typeof navigator !== 'undefined' && !navigator.onLine)) return;
    const safeTxId = txId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80);
    if (!safeTxId) return;
    try {
      const ref = doc(db, 'users', uid, 'transactions', safeTxId);
      await setDoc(ref, {
        uid,
        txId: safeTxId,
        kind,
        amount: Math.round(clampNum(amount, -100000000, 100000000, 0)),
        balanceAfter: Math.round(clampNum(balanceAfter, 0, 1000000000, 0)),
        label: clampStr(label, 1, 100, 'تراکنش فرودگاه'),
        createdAt: serverTimestamp(),
      });
    } catch {
      // Non-fatal: airport save already persists ledger & processedTxIds
    }
  }

  private sanitizeAirportDoc(uid: string, save: SaveData): Record<string, unknown> {
    const safeSchedule = (save.schedule ?? []).slice(-25).map((f) => stripUndefined({ ...f }));
    const safeAircraft = (save.activeAircraft ?? [])
      .filter((a) => a.state !== 'departed')
      .slice(0, 16)
      .map((a) =>
        stripUndefined({
          ...a,
          path: (a.path ?? []).slice(0, 12),
          pathNodeIds: (a.pathNodeIds ?? []).slice(0, 12),
          reservedEdgeKeys: [],
        })
      );
    const safeLedger = (save.ledger ?? []).slice(0, 30).map((t) => stripUndefined({ ...t }));
    const safeProcessed = Array.from(new Set(save.processedTxIds ?? [])).slice(-60);
    const safeLand = Array.from(new Set(save.unlockedLand ?? [])).slice(0, 10);
    const safeMissions = Array.from(new Set(save.claimedMissions ?? [])).slice(0, 30);
    const safeAchievements = Array.from(new Set(save.achievements ?? [])).slice(0, 20);

    const safeUpgrades: Record<string, number> = {};
    for (const [k, v] of Object.entries(save.upgrades ?? {}).slice(0, 30)) {
      safeUpgrades[k] = Math.round(clampNum(v, 0, 10, 0));
    }

    return {
      uid,
      version: 3,
      saveRevision: Math.round(clampNum(save.saveRevision ?? 1, 1, 100000000, 1)),
      airportName: clampStr(save.airportName, 2, 40, 'فرودگاه بین‌المللی امپایر'),
      mode: VALID_MODES.includes(save.mode) ? save.mode : 'career',
      credits: Math.round(clampNum(save.credits, 0, 1000000000, INITIAL_CREDITS)),
      xp: Math.round(clampNum(save.xp, 0, 100000000, 0)),
      level: Math.round(clampNum(save.level, 1, 100, 1)),
      simTime: clampNum(save.simTime, 0, 1000000000, 3600),
      weather: VALID_WEATHER.includes(save.weather ?? 'clear') ? (save.weather ?? 'clear') : 'clear',
      tutorialCompleted: Boolean(save.tutorialCompleted),
      upgrades: safeUpgrades,
      unlockedLand: safeLand,
      claimedMissions: safeMissions,
      achievements: safeAchievements,
      stats: stripUndefined({ ...save.stats }),
      dailyFinance: stripUndefined(
        save.dailyFinance ?? {
          day: 1,
          revenue: 0,
          expenses: 0,
          profit: 0,
          flightsCompleted: 0,
          onTimeFlights: 0,
        }
      ),
      terminalQueues: stripUndefined(
        save.terminalQueues ?? {
          checkIn: 0,
          security: 0,
          lounge: 0,
          baggageClaim: 0,
          capacity: 220,
          avgWaitSeconds: 18,
          throughputPerMin: 20,
        }
      ),
      settings: stripUndefined({ ...save.settings }),
      schedule: safeSchedule,
      activeAircraft: safeAircraft,
      ledger: safeLedger,
      processedTxIds: safeProcessed,
      savedAtMs: Math.round(clampNum(save.savedAt, 1000000000000, 9999999999999, Date.now())),
    };
  }

  private extractUpdatableAirportFields(sanitized: Record<string, unknown>): Record<string, unknown> {
    const out = { ...sanitized };
    delete out.uid;
    return out;
  }
}
