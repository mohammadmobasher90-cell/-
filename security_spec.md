# Security Specification — AIRPORT EMPIRE (Phase 4)

## Data Invariants
1. **Strict Account Isolation**: Every document lives under `/users/{userId}` and can ONLY be read or written when `request.auth != null && request.auth.uid == userId`. Cross-user access is denied by default.
2. **No Plaintext Passwords**: Authentication is handled solely by Firebase Authentication. Neither `/users/{userId}` nor `/users/{userId}/private/account` accepts a `password` field or any unallowlisted key.
3. **PII Separation**: Email addresses are stored exclusively inside `/users/{userId}/private/account`.
4. **Immutable Ownership & Timestamps**: `uid` and `createdAt` cannot be modified after creation. `createdAt == request.time` on create; `updatedAt == request.time` on update.
5. **Monotonic Save Revisions**: On `/users/{userId}/airports/main` updates, `saveRevision` must be `>= resource.data.saveRevision` so stale offline clients cannot clobber newer cloud saves.
6. **Append-Only Economic Audit Log**: `/users/{userId}/transactions/{txId}` disallows `update` and `delete`, preventing tampering with recorded transactions or double-writing the same `txId`.
7. **Bounded Payloads**: All strings, arrays (`achievements`, `unlockedLand`, `claimedMissions`, `schedule`, `activeAircraft`, `ledger`, `processedTxIds`), and numeric balances are strictly bounded to prevent DoS/quota abuse.

## Threat Scenarios Considered
- Unauthenticated read/write to any user path -> DENIED
- User A reading or overwriting User B's profile, email, airport save, or transaction log -> DENIED
- Writing a `password` or extra arbitrary key into profile/private/airport docs -> DENIED
- Tampering with `uid` or `createdAt` during update -> DENIED
- Regressing `saveRevision` with an older save snapshot -> DENIED
- Updating or deleting an existing `/transactions/{txId}` record -> DENIED
- Oversized `username`, `airportName`, `schedule`, `activeAircraft`, or negative `credits` -> DENIED
- Spoofing `updatedAt` with a forged past/future timestamp -> DENIED
- Assigning invalid `mode`, `weather`, `avatarKey`, or transaction `kind` enum values -> DENIED
- Accessing non-existent top-level collections (e.g., `/admin`, `/global`) -> DENIED (default deny)
- Exceeding `airportLevel > 100` or `developmentProgress > 100` -> DENIED
- Creating a transaction doc where `txId != documentId` -> DENIED

## Note on Backend Authority
This applet uses Firebase Enterprise Edition on Starter Tier with client-side SDK access (no Cloud Functions/Admin SDK). Full server-side economic computation/anti-cheat verification requires an upgraded/external trusted backend.
