/**
 * CredentialVault
 * ----------------
 * Generates cryptographically secure unique Player IDs (UUID v4), readable
 * random usernames (e.g. AirportKing-4821), and strong random passwords using
 * Web Crypto CSPRNG (`crypto.getRandomValues` / `crypto.randomUUID`).
 *
 * Passwords are NEVER stored in plain text in ordinary save tables,
 * localStorage, logs, analytics, or backups. Locally retained passwords are
 * encrypted with AES-GCM-256 using a non-extractable CryptoKey stored in a
 * dedicated IndexedDB keystore (`airport_empire_keystore_v1`), analogous to
 * Android Keystore in a web runtime.
 */

const KEYSTORE_DB_NAME = 'airport_empire_keystore_v1';
const KEYSTORE_DB_VERSION = 1;
const STORE_KEYS = 'keys';
const STORE_CREDS = 'credentials';
const MASTER_KEY_ID = 'ae_local_master_aes_gcm_v1';

const USERNAME_PREFIXES = [
  'AirportKing',
  'SkyCaptain',
  'PilotAce',
  'JetMaster',
  'TowerBoss',
  'CloudChief',
  'AeroLegend',
  'RunwayPro',
  'WingCommander',
  'HubDirector',
];

const CHAR_UPPER = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const CHAR_LOWER = 'abcdefghijkmnopqrstuvwxyz';
const CHAR_DIGITS = '23456789';
const CHAR_SYMBOLS = '!@#$%&*?-_+=';
const CHAR_ALL = CHAR_UPPER + CHAR_LOWER + CHAR_DIGITS + CHAR_SYMBOLS;

interface EncryptedCredentialRecord {
  playerId: string;
  ivBase64: string;
  ciphertextBase64: string;
  version: number;
  createdAtMs: number;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

/**
 * Unbiased cryptographically secure random integer in [0, max).
 */
function secureRandomInt(max: number): number {
  if (max <= 0) return 0;
  const limit = Math.floor(0x100000000 / max) * max;
  const buf = new Uint32Array(1);
  while (true) {
    crypto.getRandomValues(buf);
    if (buf[0] < limit) return buf[0] % max;
  }
}

function pickChar(alphabet: string): string {
  return alphabet.charAt(secureRandomInt(alphabet.length));
}

function openKeystoreDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(KEYSTORE_DB_NAME, KEYSTORE_DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_KEYS)) {
        db.createObjectStore(STORE_KEYS);
      }
      if (!db.objectStoreNames.contains(STORE_CREDS)) {
        db.createObjectStore(STORE_CREDS, { keyPath: 'playerId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Keystore open failed'));
  });
}

function idbGet<T>(db: IDBDatabase, storeName: string, key: IDBValidKey): Promise<T | undefined> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.get(key);
    req.onsuccess = () => resolve(req.result as T | undefined);
    req.onerror = () => reject(req.error ?? new Error('IDB get failed'));
  });
}

function idbPut<T>(db: IDBDatabase, storeName: string, value: T, key?: IDBValidKey): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const req = key !== undefined ? store.put(value, key) : store.put(value);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error ?? new Error('IDB put failed'));
  });
}

function idbDelete(db: IDBDatabase, storeName: string, key: IDBValidKey): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const req = store.delete(key);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error ?? new Error('IDB delete failed'));
  });
}

async function getOrCreateMasterKey(db: IDBDatabase): Promise<CryptoKey> {
  const existing = await idbGet<CryptoKey>(db, STORE_KEYS, MASTER_KEY_ID);
  if (existing) return existing;

  const key = await crypto.subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    false, // Non-extractable key material
    ['encrypt', 'decrypt']
  );
  await idbPut(db, STORE_KEYS, key, MASTER_KEY_ID);
  return key;
}

export class CredentialVault {
  public generatePlayerId(): string {
    if (typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }

  public generateUsername(): string {
    const prefix = USERNAME_PREFIXES[secureRandomInt(USERNAME_PREFIXES.length)];
    const digits = 1000 + secureRandomInt(9000);
    return `${prefix}-${digits}`;
  }

  /**
   * Generates a unique 16-character strong password using CSPRNG with at least
   * one uppercase letter, lowercase letter, digit, and symbol.
   */
  public generateStrongPassword(length = 16): string {
    const targetLen = Math.max(12, Math.min(32, length));
    const chars: string[] = [
      pickChar(CHAR_UPPER),
      pickChar(CHAR_LOWER),
      pickChar(CHAR_DIGITS),
      pickChar(CHAR_SYMBOLS),
    ];
    while (chars.length < targetLen) {
      chars.push(pickChar(CHAR_ALL));
    }
    // Fisher-Yates shuffle using CSPRNG
    for (let i = chars.length - 1; i > 0; i--) {
      const j = secureRandomInt(i + 1);
      const tmp = chars[i];
      chars[i] = chars[j];
      chars[j] = tmp;
    }
    return chars.join('');
  }

  public async storeEncryptedPassword(playerId: string, password: string): Promise<boolean> {
    if (!playerId || !password) return false;
    if (typeof indexedDB === 'undefined' || !crypto?.subtle) {
      return false;
    }
    const db = await openKeystoreDb();
    try {
      const key = await getOrCreateMasterKey(db);
      const iv = new Uint8Array(12);
      crypto.getRandomValues(iv);
      const plaintext = new TextEncoder().encode(password);
      const ciphertextBuf = await crypto.subtle.encrypt(
        { name: 'AES-GCM', iv },
        key,
        plaintext
      );
      const record: EncryptedCredentialRecord = {
        playerId,
        ivBase64: bytesToBase64(iv),
        ciphertextBase64: bytesToBase64(new Uint8Array(ciphertextBuf)),
        version: 1,
        createdAtMs: Date.now(),
      };
      await idbPut(db, STORE_CREDS, record);
      return true;
    } finally {
      db.close();
    }
  }

  public async revealPassword(playerId: string): Promise<string | null> {
    if (!playerId || typeof indexedDB === 'undefined' || !crypto?.subtle) {
      return null;
    }
    const db = await openKeystoreDb();
    try {
      const record = await idbGet<EncryptedCredentialRecord>(db, STORE_CREDS, playerId);
      if (!record) return null;
      const key = await idbGet<CryptoKey>(db, STORE_KEYS, MASTER_KEY_ID);
      if (!key) return null;

      const iv = base64ToBytes(record.ivBase64);
      const ciphertext = base64ToBytes(record.ciphertextBase64);
      const plainBuf = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: iv.buffer as ArrayBuffer },
        key,
        ciphertext.buffer as ArrayBuffer
      );
      return new TextDecoder().decode(plainBuf);
    } catch {
      return null;
    } finally {
      db.close();
    }
  }

  public async hasStoredPassword(playerId: string): Promise<boolean> {
    if (!playerId || typeof indexedDB === 'undefined') return false;
    const db = await openKeystoreDb();
    try {
      const record = await idbGet<EncryptedCredentialRecord>(db, STORE_CREDS, playerId);
      return Boolean(record);
    } catch {
      return false;
    } finally {
      db.close();
    }
  }

  public async clearPassword(playerId: string): Promise<void> {
    if (!playerId || typeof indexedDB === 'undefined') return;
    const db = await openKeystoreDb();
    try {
      await idbDelete(db, STORE_CREDS, playerId);
    } catch {
      // ignore cleanup error
    } finally {
      db.close();
    }
  }
}
