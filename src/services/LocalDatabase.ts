/**
 * LocalDatabase
 * -------------
 * Structured local game database backed by IndexedDB (`airport_empire_local_db_v1`),
 * organized like a Room DAO layer with isolated tables/stores:
 *   - profiles:     PlayerProfile keyed by Player ID (uid) — NO passwords ever
 *   - airports:     SaveData keyed by Player ID (uid) — separate airport per player
 *   - transactions: Append-only local audit records indexed by uid
 *   - meta:         Active player ID and onboarding flags
 *
 * Includes safe graceful fallback to localStorage for non-credential game data
 * only if IndexedDB is unavailable in a restricted browser environment.
 */

import { CloudTxKind, PlayerProfile, SaveData } from '../game/types';

const DB_NAME = 'airport_empire_local_db_v1';
const DB_VERSION = 1;

const STORE_PROFILES = 'profiles';
const STORE_AIRPORTS = 'airports';
const STORE_TRANSACTIONS = 'transactions';
const STORE_META = 'meta';

const META_ACTIVE_PLAYER_KEY = 'active_player_id';
const LEGACY_SAVE_KEY = 'airport_empire_save_v1';
const FALLBACK_ACTIVE_KEY = 'airport_empire_local_active_uid_v1';
const FALLBACK_PROFILE_PREFIX = 'airport_empire_local_profile_v1_';

export interface LocalTransactionRecord {
  txId: string;
  uid: string;
  kind: CloudTxKind;
  amount: number;
  balanceAfter: number;
  label: string;
  createdAtMs: number;
}

interface AirportRecord {
  uid: string;
  save: SaveData;
  updatedAtMs: number;
}

interface MetaRecord {
  key: string;
  value: string | boolean | number;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_PROFILES)) {
        db.createObjectStore(STORE_PROFILES, { keyPath: 'uid' });
      }
      if (!db.objectStoreNames.contains(STORE_AIRPORTS)) {
        db.createObjectStore(STORE_AIRPORTS, { keyPath: 'uid' });
      }
      if (!db.objectStoreNames.contains(STORE_TRANSACTIONS)) {
        const txStore = db.createObjectStore(STORE_TRANSACTIONS, { keyPath: 'txId' });
        txStore.createIndex('by_uid', 'uid', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('LocalDatabase open failed'));
  });
}

function reqToPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IDB request failed'));
  });
}

export class LocalDatabase {
  private hasIndexedDb(): boolean {
    return typeof indexedDB !== 'undefined';
  }

  public async getActivePlayerId(): Promise<string | null> {
    if (this.hasIndexedDb()) {
      try {
        const db = await openDb();
        try {
          const tx = db.transaction(STORE_META, 'readonly');
          const rec = (await reqToPromise(tx.objectStore(STORE_META).get(META_ACTIVE_PLAYER_KEY))) as
            | MetaRecord
            | undefined;
          if (rec && typeof rec.value === 'string' && rec.value.length > 0) {
            return rec.value;
          }
        } finally {
          db.close();
        }
      } catch {
        // fall through to localStorage fallback
      }
    }
    try {
      return localStorage.getItem(FALLBACK_ACTIVE_KEY);
    } catch {
      return null;
    }
  }

  public async setActivePlayerId(uid: string): Promise<void> {
    try {
      localStorage.setItem(FALLBACK_ACTIVE_KEY, uid);
    } catch {
      // ignore
    }
    if (!this.hasIndexedDb()) return;
    try {
      const db = await openDb();
      try {
        const tx = db.transaction(STORE_META, 'readwrite');
        await reqToPromise(tx.objectStore(STORE_META).put({ key: META_ACTIVE_PLAYER_KEY, value: uid }));
      } finally {
        db.close();
      }
    } catch {
      // ignore
    }
  }

  public async getMetaFlag(key: string): Promise<boolean> {
    if (this.hasIndexedDb()) {
      try {
        const db = await openDb();
        try {
          const tx = db.transaction(STORE_META, 'readonly');
          const rec = (await reqToPromise(tx.objectStore(STORE_META).get(key))) as MetaRecord | undefined;
          if (rec) return Boolean(rec.value);
        } finally {
          db.close();
        }
      } catch {
        // fall through
      }
    }
    try {
      return localStorage.getItem(`ae_meta_${key}`) === '1';
    } catch {
      return false;
    }
  }

  public async setMetaFlag(key: string, value: boolean): Promise<void> {
    try {
      localStorage.setItem(`ae_meta_${key}`, value ? '1' : '0');
    } catch {
      // ignore
    }
    if (!this.hasIndexedDb()) return;
    try {
      const db = await openDb();
      try {
        const tx = db.transaction(STORE_META, 'readwrite');
        await reqToPromise(tx.objectStore(STORE_META).put({ key, value }));
      } finally {
        db.close();
      }
    } catch {
      // ignore
    }
  }

  public async saveProfile(profile: PlayerProfile): Promise<void> {
    // Strip any accidental sensitive fields before writing to ordinary tables.
    const cleanProfile: PlayerProfile = {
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
      updatedAtMs: profile.updatedAtMs,
      passwordChangedAtMs: profile.passwordChangedAtMs ?? null,
      recoveryCodeUpdatedAtMs: profile.recoveryCodeUpdatedAtMs ?? null,
      accountOrigin: profile.accountOrigin ?? 'local_auto',
      cloudRegistered: Boolean(profile.cloudRegistered),
      provider: profile.provider ?? 'local_auto',
    };

    try {
      localStorage.setItem(`${FALLBACK_PROFILE_PREFIX}${cleanProfile.uid}`, JSON.stringify(cleanProfile));
    } catch {
      // ignore
    }

    if (!this.hasIndexedDb()) return;
    try {
      const db = await openDb();
      try {
        const tx = db.transaction(STORE_PROFILES, 'readwrite');
        await reqToPromise(tx.objectStore(STORE_PROFILES).put(cleanProfile));
      } finally {
        db.close();
      }
    } catch {
      // ignore
    }
  }

  public async getProfile(uid: string): Promise<PlayerProfile | null> {
    if (this.hasIndexedDb()) {
      try {
        const db = await openDb();
        try {
          const tx = db.transaction(STORE_PROFILES, 'readonly');
          const rec = (await reqToPromise(tx.objectStore(STORE_PROFILES).get(uid))) as
            | PlayerProfile
            | undefined;
          if (rec) return rec;
        } finally {
          db.close();
        }
      } catch {
        // fall through
      }
    }
    try {
      const raw = localStorage.getItem(`${FALLBACK_PROFILE_PREFIX}${uid}`);
      return raw ? (JSON.parse(raw) as PlayerProfile) : null;
    } catch {
      return null;
    }
  }

  public async saveAirport(uid: string, save: SaveData): Promise<void> {
    const cleanSave: SaveData = {
      ...save,
      version: 3,
      pendingSync: false,
    };
    if (!this.hasIndexedDb()) return;
    try {
      const db = await openDb();
      try {
        const tx = db.transaction(STORE_AIRPORTS, 'readwrite');
        const record: AirportRecord = {
          uid,
          save: cleanSave,
          updatedAtMs: Date.now(),
        };
        await reqToPromise(tx.objectStore(STORE_AIRPORTS).put(record));
      } finally {
        db.close();
      }
    } catch {
      // ignore
    }
  }

  public async getAirport(uid: string): Promise<SaveData | null> {
    if (!this.hasIndexedDb()) return null;
    try {
      const db = await openDb();
      try {
        const tx = db.transaction(STORE_AIRPORTS, 'readonly');
        const rec = (await reqToPromise(tx.objectStore(STORE_AIRPORTS).get(uid))) as
          | AirportRecord
          | undefined;
        return rec?.save ?? null;
      } finally {
        db.close();
      }
    } catch {
      return null;
    }
  }

  public async deleteAirport(uid: string): Promise<void> {
    if (!this.hasIndexedDb()) return;
    try {
      const db = await openDb();
      try {
        const tx = db.transaction(STORE_AIRPORTS, 'readwrite');
        await reqToPromise(tx.objectStore(STORE_AIRPORTS).delete(uid));
      } finally {
        db.close();
      }
    } catch {
      // ignore
    }
  }

  public async addTransaction(record: LocalTransactionRecord): Promise<void> {
    if (!this.hasIndexedDb()) return;
    try {
      const db = await openDb();
      try {
        const tx = db.transaction(STORE_TRANSACTIONS, 'readwrite');
        await reqToPromise(tx.objectStore(STORE_TRANSACTIONS).put(record));
      } finally {
        db.close();
      }
    } catch {
      // ignore
    }
  }

  public async clearActivePlayerId(): Promise<void> {
    try {
      localStorage.removeItem(FALLBACK_ACTIVE_KEY);
    } catch {
      // ignore
    }
    if (!this.hasIndexedDb()) return;
    try {
      const db = await openDb();
      try {
        const tx = db.transaction(STORE_META, 'readwrite');
        await reqToPromise(tx.objectStore(STORE_META).delete(META_ACTIVE_PLAYER_KEY));
      } finally {
        db.close();
      }
    } catch {
      // ignore
    }
  }

  public async listProfiles(): Promise<PlayerProfile[]> {
    if (this.hasIndexedDb()) {
      try {
        const db = await openDb();
        try {
          const tx = db.transaction(STORE_PROFILES, 'readonly');
          const all = (await reqToPromise(tx.objectStore(STORE_PROFILES).getAll())) as PlayerProfile[];
          if (Array.isArray(all) && all.length > 0) return all;
        } finally {
          db.close();
        }
      } catch {
        // fall through
      }
    }
    const results: PlayerProfile[] = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(FALLBACK_PROFILE_PREFIX)) {
          const raw = localStorage.getItem(k);
          if (raw) results.push(JSON.parse(raw) as PlayerProfile);
        }
      }
    } catch {
      // ignore
    }
    return results;
  }

  public async findProfileByUsername(username: string): Promise<PlayerProfile | null> {
    const target = username.trim().toLowerCase();
    if (!target) return null;
    const profiles = await this.listProfiles();
    return profiles.find((p) => p.username.trim().toLowerCase() === target) ?? null;
  }

  public async deleteProfile(uid: string): Promise<void> {
    try {
      localStorage.removeItem(`${FALLBACK_PROFILE_PREFIX}${uid}`);
    } catch {
      // ignore
    }
    if (!this.hasIndexedDb()) return;
    try {
      const db = await openDb();
      try {
        const tx = db.transaction(STORE_PROFILES, 'readwrite');
        await reqToPromise(tx.objectStore(STORE_PROFILES).delete(uid));
      } finally {
        db.close();
      }
    } catch {
      // ignore
    }
  }

  public async deleteTransactionsForUser(uid: string): Promise<void> {
    if (!this.hasIndexedDb()) return;
    try {
      const db = await openDb();
      try {
        const tx = db.transaction(STORE_TRANSACTIONS, 'readwrite');
        const store = tx.objectStore(STORE_TRANSACTIONS);
        const index = store.index('by_uid');
        const keys = await reqToPromise(index.getAllKeys(uid));
        for (const k of keys) {
          await reqToPromise(store.delete(k));
        }
      } finally {
        db.close();
      }
    } catch {
      // ignore
    }
  }

  /**
   * Detects any pre-Phase-5 local airport save so existing player progress is
   * preserved seamlessly without deleting previous work.
   */
  public readLegacyAirportSave(): SaveData | null {
    try {
      const raw = localStorage.getItem(LEGACY_SAVE_KEY);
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
        pendingSync: false,
      };
    } catch {
      return null;
    }
  }
}
