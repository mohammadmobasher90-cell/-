/**
 * LocalAccountProvider
 * --------------------
 * Implements local offline account creation, verification, session management,
 * credential migration from earlier Phase 5 accounts, and permanent deletion.
 */

import { INITIAL_CREDITS, PlayerProfile, SaveData } from '../game/types';
import { CredentialVault } from './CredentialVault';
import { CredentialManager } from './CredentialManager';
import { RecoveryManager } from './RecoveryManager';
import { LocalDatabase } from './LocalDatabase';

export const META_SESSION_LOGGED_OUT = 'session_logged_out';
export const META_CRED_ACK_PREFIX = 'credentials_acknowledged_';

export class LocalAccountProvider {
  constructor(
    public readonly db: LocalDatabase,
    public readonly vault: CredentialVault,
    public readonly credentials: CredentialManager,
    public readonly recovery: RecoveryManager
  ) {}

  public async isSessionLoggedOut(): Promise<boolean> {
    return this.db.getMetaFlag(META_SESSION_LOGGED_OUT);
  }

  public async setSessionLoggedOut(loggedOut: boolean): Promise<void> {
    await this.db.setMetaFlag(META_SESSION_LOGGED_OUT, loggedOut);
  }

  public async createAutomaticAccount(): Promise<{
    profile: PlayerProfile;
    airportSave: SaveData | null;
    generatedPassword: string;
    generatedRecoveryCode: string;
  }> {
    const uid = this.vault.generatePlayerId();
    const username = this.vault.generateUsername();
    const generatedPassword = this.vault.generateStrongPassword(18);
    const nowMs = Date.now();

    // Store ONLY salted PBKDF2 verifiers for password and recovery code.
    const pwUpdated = await this.credentials.setPasswordVerifier(uid, generatedPassword);
    const { code: generatedRecoveryCode, updatedAtMs: recUpdated } =
      await this.recovery.createAndStoreRecoveryCode(uid);

    // Keep legacy save if one exists so player never loses progress.
    const legacySave = this.db.readLegacyAirportSave();
    const airportName = legacySave?.airportName?.trim() || 'فرودگاه بین‌المللی امپایر';

    const profile: PlayerProfile = {
      uid,
      username,
      displayName: username,
      avatarKey: 'pilot',
      airportName,
      airportLevel: legacySave?.level ?? 1,
      airportValue: legacySave ? Math.max(40000, Math.round(legacySave.credits + 25000)) : 40000,
      credits: legacySave?.credits ?? INITIAL_CREDITS,
      totalPassengers: legacySave?.stats?.passengersHandled ?? 0,
      totalFlights: legacySave?.stats?.departuresCompleted ?? 0,
      achievements: legacySave?.achievements ? [...legacySave.achievements] : [],
      developmentProgress: 5,
      lastCloudSaveAtMs: null,
      lastLocalSaveAtMs: legacySave ? legacySave.savedAt : nowMs,
      createdAtMs: nowMs,
      updatedAtMs: nowMs,
      passwordChangedAtMs: pwUpdated,
      recoveryCodeUpdatedAtMs: recUpdated,
      accountOrigin: 'local_auto',
      cloudRegistered: false,
      provider: 'local_auto',
    };

    await this.db.saveProfile(profile);
    await this.db.setActivePlayerId(uid);
    await this.setSessionLoggedOut(false);
    if (legacySave) {
      await this.db.saveAirport(uid, legacySave);
    }

    return {
      profile,
      airportSave: legacySave,
      generatedPassword,
      generatedRecoveryCode,
    };
  }

  /**
   * Seamlessly upgrades an existing Phase 5 account to Phase 6 PBKDF2 verifiers
   * and issues an initial recovery code if one does not exist yet.
   */
  public async migrateLegacyLocalAccountIfNeeded(
    profile: PlayerProfile
  ): Promise<{
    profile: PlayerProfile;
    migratedPassword?: string;
    migratedRecoveryCode?: string;
  }> {
    let updatedProfile = { ...profile };
    let migratedPassword: string | undefined;
    let migratedRecoveryCode: string | undefined;

    const hasPw = await this.credentials.hasPasswordVerifier(profile.uid);
    if (!hasPw) {
      const legacyPw = await this.vault.revealPassword(profile.uid);
      const pwToHash = legacyPw ?? this.vault.generateStrongPassword(18);
      const ts = await this.credentials.setPasswordVerifier(profile.uid, pwToHash);
      updatedProfile.passwordChangedAtMs = ts;
      if (!legacyPw) {
        migratedPassword = pwToHash;
      }
      // Once verifier is created, remove any reversible stored password copy.
      await this.vault.clearPassword(profile.uid);
    }

    const hasRec = await this.recovery.hasRecoveryVerifier(profile.uid);
    if (!hasRec) {
      const { code, updatedAtMs } = await this.recovery.createAndStoreRecoveryCode(profile.uid);
      updatedProfile.recoveryCodeUpdatedAtMs = updatedAtMs;
      migratedRecoveryCode = code;
    }

    if (!updatedProfile.displayName) {
      updatedProfile.displayName = updatedProfile.username;
    }

    if (migratedPassword || migratedRecoveryCode || !profile.displayName) {
      updatedProfile.updatedAtMs = Date.now();
      await this.db.saveProfile(updatedProfile);
    }

    return { profile: updatedProfile, migratedPassword, migratedRecoveryCode };
  }

  public async loginWithCredentials(
    username: string,
    password: string
  ): Promise<{ ok: boolean; profile?: PlayerProfile; airportSave?: SaveData | null; errorFa?: string }> {
    const profile = await this.db.findProfileByUsername(username);
    if (!profile) {
      return { ok: false, errorFa: 'نام کاربری یا رمز عبور نادرست است.' };
    }
    const verify = await this.credentials.verifyPassword(profile.uid, password);
    if (!verify.ok) {
      return { ok: false, errorFa: verify.errorFa };
    }
    await this.db.setActivePlayerId(profile.uid);
    await this.setSessionLoggedOut(false);
    const airportSave = await this.db.getAirport(profile.uid);
    return { ok: true, profile, airportSave };
  }

  public async deleteAccountCompletely(uid: string): Promise<void> {
    await this.credentials.deleteAccountVerifiers(uid);
    await this.vault.clearPassword(uid);
    await this.db.deleteTransactionsForUser(uid);
    await this.db.deleteAirport(uid);
    await this.db.deleteProfile(uid);
    await this.db.setMetaFlag(`${META_CRED_ACK_PREFIX}${uid}`, false);
    await this.db.clearActivePlayerId();
    await this.setSessionLoggedOut(false);
  }
}
