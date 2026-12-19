# Firestore Security Specification (`security_spec.md`)

## 1. Data Invariants
1. An `electricians/{electricianId}` document can only be created by an email-verified authenticated user whose `request.auth.uid == electricianId` and `incoming().ownerUid == request.auth.uid`.
2. An electrician registering or updating their own profile can NEVER set `verificationStatus` to `'verified'` and can NEVER inflate `ratingSum` or `reviewCount`.
3. Only the bootstrapped admin (`mithunmondal73543@gmail.com` with `email_verified == true`, or a record in `/admins/{uid}`) may transition `verificationStatus` to `'verified'` or `'unverified'`.
4. Private PII (`electricians/{electricianId}/private/{docId}`, storing `accountEmail` and internal `verificationNote`) is readable and writable ONLY by the profile owner or an admin.
5. A customer review (`electricians/{electricianId}/reviews/{reviewerId}`) can only be created by an email-verified authenticated user where `reviewerId == request.auth.uid`, `reviewerId != electricianId` (cannot review yourself), `rating` is an integer 1..5, and the parent electrician document's `reviewCount` (+1) and `ratingSum` (+rating) are updated atomically in the same batch (`existsAfter` + `!exists`).
6. All document IDs (`electricianId`, `docId`, `reviewerId`) must pass `isValidId()` (`^[a-zA-Z0-9_\-]+$`, `<= 128` chars), and all strings/lists enforce strict `.size()` bounds.

## 2. Adversarial "Dirty Dozen" Payloads (Must Return PERMISSION_DENIED)
1. **Self-Verification on Create**: Electrician creates `/electricians/{uid}` with `verificationStatus: 'verified'`.
2. **Self-Verification on Update**: Electrician updates `/electricians/{uid}` changing `verificationStatus` from `'pending_review'` to `'verified'`.
3. **Shadow Ghost Field**: Electrician sends `isAdmin: true` or `boosted: true` inside `/electricians/{uid}` create/update.
4. **UID Spoofing**: User A creates `/electricians/{userB}` or sets `ownerUid: userB`.
5. **Fake Initial Rating**: Electrician creates profile with `ratingSum: 50, reviewCount: 10`.
6. **Direct Rating Tampering**: User updates `ratingSum` / `reviewCount` on `/electricians/{id}` without atomically creating `/reviews/{uid}`.
7. **Self-Review**: Electrician attempts to write `/electricians/{uid}/reviews/{uid}`.
8. **Out-of-Bounds Rating**: Customer attempts to create review with `rating: 6` or `rating: 0` or `rating: 4.5`.
9. **PII Leak Read**: Non-owner customer attempts `get` on `/electricians/{otherId}/private/account`.
10. **Oversized String / ID Poisoning**: Attacker writes to `/electricians/{200-char-id}` or injects a 50KB `bio`.
11. **Unverified Email Spoof**: User with `email: 'mithunmondal73543@gmail.com'` and `email_verified: false` attempts admin verification update.
12. **Client Timestamp Forgery**: User submits `createdAt: Timestamp(1999-01-01)` instead of `request.time`.
