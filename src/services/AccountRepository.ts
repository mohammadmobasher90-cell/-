/**
 * AccountRepository
 * -----------------
 * Unified Phase 6 account coordinator combining:
 *   - LocalAccountProvider
 *   - CloudAccountProvider (disabled / local-only until Iranian backend rollout)
 *   - CredentialManager (PBKDF2-SHA-256 verifiers + rate limiting)
 *   - RecoveryManager (one-time recovery codes + verifier-only storage)
 *   - BackupManager (AES-256-GCM encrypted export & verified restore)
 */

import {
  AvatarKey,
  CloudProfilePatch,
  CloudTxKind,
  PlayerProfile,
  SaveData,
} from '../game/types';
import { CredentialVault } from './CredentialVault';
import { CredentialManager } from './CredentialManager';
import { RecoveryManager } from './RecoveryManager';
import { BackupManager, BackupPreviewInfo } from './BackupManager';
import { LocalDatabase } from './LocalDatabase';
import { LocalAccountProvider, META_CRED_ACK_PREFIX } from './LocalAccountProvider';
import {
  CloudAccountProvider,
  DisabledIranianCloudAccountProvider,
} from './CloudAccountProvider';

export interface BootstrapResult {
  profile: PlayerProfile | null;
  airportSave: SaveData | null;
  isNewAccount: boolean;
  requiresLogin: boolean;
  showCredentialWelcome: boolean;
  /** Displayed ONCE on creation or migration; never persisted in plain text. */
  initialPassword?: string;
  /** Displayed ONCE on creation or migration; only PBKDF2 verifier is stored. */
  initialRecoveryCode?: string;
  existingUsernameHint?: string;
}

export interface CloudStatusInfo {
  providerId: string;
  displayNameFa: string;
  isConfigured: boolean;
  isEnabled: boolean;
  statusMessageFa: string;
}

export class AccountRepository {
  public readonly vault = new CredentialVault();
  public readonly credentials = new CredentialManager();
  public readonly recovery: RecoveryManager;
  public readonly backup = new BackupManager();
  public readonly localDb = new LocalDatabase();
  public readonly localProvider: LocalAccountProvider;
  public cloudProvider: CloudAccountProvider;

  constructor(provider?: CloudAccountProvider) {
    this.recovery = new RecoveryManager(this.credentials);
    this.localProvider = new LocalAccountProvider(
      this.localDb,
      this.vault,
      this.credentials,
      this.recovery
    );
    this.cloudProvider = provider ?? new DisabledIranianCloudAccountProvider();
  }

  public setCloudProvider(provider: CloudAccountProvider): void {
    this.cloudProvider = provider;
  }

  public getCloudStatus(): CloudStatusInfo {
    const enabled = this.cloudProvider.isConfigured && this.cloudProvider.isEnabled;
    return {
      providerId: this.cloudProvider.id,
      displayNameFa: this.cloudProvider.displayNameFa,
      isConfigured: this.cloudProvider.isConfigured,
      isEnabled: enabled,
      statusMessageFa: enabled
        ? 'حساب به سرور ابری داخلی متصل است.'
        : 'حساب محلی — هنوز روی هیچ سرور ابری ثبت نشده است. همگام‌سازی ابری پس از اتصال بک‌اند داخلی فعال خواهد شد.',
    };
  }

  public async bootstrapOnLaunch(
    fallbackAirportSave?: (uid: string) => SaveData | null
  ): Promise<BootstrapResult> {
    const loggedOut = await this.localProvider.isSessionLoggedOut();
    const activeUid = await this.localDb.getActivePlayerId();

    // If user explicitly logged out, show the local login/recovery screen.
    if (loggedOut) {
      const profiles = await this.localDb.listProfiles();
      const hint = profiles[0]?.username;
      return {
        profile: null,
        airportSave: null,
        isNewAccount: false,
        requiresLogin: true,
        showCredentialWelcome: false,
        existingUsernameHint: hint,
      };
    }

    if (activeUid) {
      const existingProfile = await this.localDb.getProfile(activeUid);
      if (existingProfile) {
        const migrated = await this.localProvider.migrateLegacyLocalAccountIfNeeded(existingProfile);
        const dbSave = await this.localDb.getAirport(activeUid);
        const mirrorSave = fallbackAirportSave ? fallbackAirportSave(activeUid) : null;
        const chosenSave = this.pickNewerLocalSave(dbSave, mirrorSave);

        const showMigrationNotice = Boolean(migrated.migratedPassword || migrated.migratedRecoveryCode);
        return {
          profile: migrated.profile,
          airportSave: chosenSave,
          isNewAccount: false,
          requiresLogin: false,
          showCredentialWelcome: showMigrationNotice,
          initialPassword: migrated.migratedPassword,
          initialRecoveryCode: migrated.migratedRecoveryCode,
        };
      }
    }

    // No active profile found: check if another profile exists before creating a new one
    const allProfiles = await this.localDb.listProfiles();
    if (allProfiles.length > 0) {
      return {
        profile: null,
        airportSave: null,
        isNewAccount: false,
        requiresLogin: true,
        showCredentialWelcome: false,
        existingUsernameHint: allProfiles[0].username,
      };
    }

    // First launch: automatically generate unique UUID, username, strong password, and recovery code.
    const created = await this.localProvider.createAutomaticAccount();
    return {
      profile: created.profile,
      airportSave: created.airportSave,
      isNewAccount: true,
      requiresLogin: false,
      showCredentialWelcome: true,
      initialPassword: created.generatedPassword,
      initialRecoveryCode: created.generatedRecoveryCode,
    };
  }

  public async acknowledgeCredentialWelcome(uid: string): Promise<void> {
    await this.vault.clearPassword(uid);
    await this.localDb.setMetaFlag(`${META_CRED_ACK_PREFIX}${uid}`, true);
  }

  public async loginLocal(username: string, password: string) {
    return this.localProvider.loginWithCredentials(username, password);
  }

  public async logoutLocal(): Promise<void> {
    await this.localProvider.setSessionLoggedOut(true);
  }

  public async changePassword(
    uid: string,
    currentPassword: string,
    newPassword: string,
    confirmPassword: string
  ): Promise<{ ok: boolean; profile?: PlayerProfile; errorFa?: string }> {
    const res = await this.credentials.changePassword(
      uid,
      currentPassword,
      newPassword,
      confirmPassword
    );
    if (!res.ok) return { ok: false, errorFa: res.errorFa };

    // Remove any reversible legacy password copy immediately.
    await this.vault.clearPassword(uid);

    const existing = await this.localDb.getProfile(uid);
    if (existing) {
      const updated: PlayerProfile = {
        ...existing,
        passwordChangedAtMs: res.updatedAtMs ?? Date.now(),
        updatedAtMs: Date.now(),
      };
      await this.localDb.saveProfile(updated);
      return { ok: true, profile: updated };
    }
    return { ok: true };
  }

  public async regenerateRecoveryCode(
    uid: string,
    currentPassword: string
  ): Promise<{ ok: boolean; code?: string; profile?: PlayerProfile; errorFa?: string }> {
    const res = await this.recovery.regenerateWithPassword(uid, currentPassword);
    if (!res.ok || !res.code) return { ok: false, errorFa: res.errorFa };

    const existing = await this.localDb.getProfile(uid);
    if (existing) {
      const updated: PlayerProfile = {
        ...existing,
        recoveryCodeUpdatedAtMs: res.updatedAtMs ?? Date.now(),
        updatedAtMs: Date.now(),
      };
      await this.localDb.saveProfile(updated);
      return { ok: true, code: res.code, profile: updated };
    }
    return { ok: true, code: res.code };
  }

  public async resetPasswordByUsernameAndRecoveryCode(
    username: string,
    recoveryCode: string,
    newPassword: string,
    confirmPassword: string
  ): Promise<{ ok: boolean; profile?: PlayerProfile; errorFa?: string }> {
    const profile = await this.dbFindByUsernameSafe(username);
    if (!profile) {
      return { ok: false, errorFa: 'نام کاربری یا کد بازیابی نادرست است.' };
    }
    const res = await this.recovery.resetPasswordWithRecoveryCode(
      profile.uid,
      recoveryCode,
      newPassword,
      confirmPassword
    );
    if (!res.ok) return { ok: false, errorFa: res.errorFa };

    await this.vault.clearPassword(profile.uid);
    const updated: PlayerProfile = {
      ...profile,
      passwordChangedAtMs: res.updatedAtMs ?? Date.now(),
      updatedAtMs: Date.now(),
    };
    await this.localDb.saveProfile(updated);
    await this.localDb.setActivePlayerId(updated.uid);
    await this.localProvider.setSessionLoggedOut(false);
    return { ok: true, profile: updated };
  }

  public async applyRestoredBackup(
    preview: BackupPreviewInfo,
    newPasswordForRestoredAccount?: string
  ): Promise<{ profile: PlayerProfile; airportSave: SaveData }> {
    const restoredProfile: PlayerProfile = {
      ...preview.payload.profile,
      uid: preview.playerId,
      updatedAtMs: Date.now(),
      lastLocalSaveAtMs: Date.now(),
      cloudRegistered: false,
      provider: 'local_auto',
    };

    const restoredSave: SaveData = {
      ...preview.payload.airportSave,
      version: 3,
      saveRevision: (preview.payload.airportSave.saveRevision ?? 1) + 1,
      savedAt: Date.now(),
      pendingSync: false,
    };

    await this.localDb.saveProfile(restoredProfile);
    await this.localDb.saveAirport(restoredProfile.uid, restoredSave);
    await this.localDb.setActivePlayerId(restoredProfile.uid);
    await this.localProvider.setSessionLoggedOut(false);

    if (newPasswordForRestoredAccount) {
      const hasVerifier = await this.credentials.hasPasswordVerifier(restoredProfile.uid);
      if (!hasVerifier) {
        const policyErr = this.credentials.validateManualPassword(newPasswordForRestoredAccount);
        if (!policyErr) {
          await this.credentials.setPasswordVerifier(restoredProfile.uid, newPasswordForRestoredAccount);
        }
      }
    }

    return { profile: restoredProfile, airportSave: restoredSave };
  }

  public async deleteLocalAccount(uid: string): Promise<void> {
    await this.localProvider.deleteAccountCompletely(uid);
  }

  public async saveAirportProgress(
    uid: string,
    save: SaveData,
    patch: CloudProfilePatch
  ): Promise<{ savedAtMs: number; cloudSynced: boolean }> {
    const savedAtMs = Date.now();
    await this.localDb.saveAirport(uid, { ...save, savedAt: savedAtMs, pendingSync: false });

    const existing = await this.localDb.getProfile(uid);
    if (existing) {
      const updated: PlayerProfile = {
        ...existing,
        username: existing.username, // Keep permanent generated username immutable here
        displayName: patch.username ? patch.username.trim().slice(0, 30) : (existing.displayName ?? existing.username),
        avatarKey: patch.avatarKey ?? existing.avatarKey,
        airportName: patch.airportName.trim().slice(0, 36) || existing.airportName,
        airportLevel: patch.airportLevel,
        airportValue: patch.airportValue,
        credits: patch.credits,
        totalPassengers: patch.totalPassengers,
        totalFlights: patch.totalFlights,
        achievements: [...patch.achievements],
        developmentProgress: patch.developmentProgress,
        lastLocalSaveAtMs: savedAtMs,
        updatedAtMs: savedAtMs,
      };
      await this.localDb.saveProfile(updated);

      if (this.cloudProvider.isConfigured && this.cloudProvider.isEnabled) {
        const res = await this.cloudProvider.syncAirportSave(uid, save, updated);
        if (res.ok && res.syncedAtMs) {
          updated.lastCloudSaveAtMs = res.syncedAtMs;
          await this.localDb.saveProfile(updated);
          return { savedAtMs, cloudSynced: true };
        }
      }
    }

    return { savedAtMs, cloudSynced: false };
  }

  public async updateProfileCustomization(
    uid: string,
    displayName: string,
    avatarKey: AvatarKey,
    airportName: string
  ): Promise<PlayerProfile | null> {
    const existing = await this.localDb.getProfile(uid);
    if (!existing) return null;
    const nowMs = Date.now();
    const updated: PlayerProfile = {
      ...existing,
      displayName: displayName.trim().slice(0, 30) || existing.displayName || existing.username,
      avatarKey,
      airportName: airportName.trim().slice(0, 36) || existing.airportName,
      updatedAtMs: nowMs,
      lastLocalSaveAtMs: nowMs,
    };
    await this.localDb.saveProfile(updated);
    return updated;
  }

  public async recordTransaction(
    uid: string,
    txId: string,
    kind: CloudTxKind,
    amount: number,
    balanceAfter: number,
    label: string
  ): Promise<void> {
    await this.localDb.addTransaction({
      txId,
      uid,
      kind,
      amount,
      balanceAfter,
      label,
      createdAtMs: Date.now(),
    });
  }

  private async dbFindByUsernameSafe(username: string): Promise<PlayerProfile | null> {
    return this.localDb.findProfileByUsername(username);
  }

  private pickNewerLocalSave(a: SaveData | null, b: SaveData | null): SaveData | null {
    if (a && !b) return a;
    if (b && !a) return b;
    if (!a && !b) return null;
    const revA = a!.saveRevision ?? 0;
    const revB = b!.saveRevision ?? 0;
    if (revA > revB) return a;
    if (revB > revA) return b;
    return (a!.savedAt ?? 0) >= (b!.savedAt ?? 0) ? a : b;
  }
}
