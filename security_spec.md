# Security Specification — CBR Shop Management

## 1. Data Invariants
1. Default-deny catch-all at `/databases/{database}/documents/{document=**}`.
2. Only verified, Administrator-approved accounts (`email_verified == true` and `approved == true`) may access workshop data. Bootstrapped Administrator email is `ta.cwm.myss@gmail.com`.
3. Self-signup users in `/users/{uid}` are locked to `role: 'Staff'`, `approved: false`. Role elevation and approval are Administrator-only.
4. Personal contact details (`phone`) in `/staff/{staffId}` are readable only by Supervisor, SSE, Administrator, or the linked owner (`resource.data.userId == request.auth.uid`).
5. Staff cannot list `/users`, `/staff`, `/indents`, `/documents`, `/modifications`, `/programmes`, `/attendance`, or `/auditLogs`. Staff can read only their assigned `/works` (`request.auth.uid in resource.data.assignedUids`), own `/leaves` (`resource.data.userId == request.auth.uid`), and own `/certificates` (`resource.data.userId == request.auth.uid`).
6. Every document write validates `isValidId()`, strict `hasAll`/`hasOnly` keys on create, `affectedKeys().hasOnly(...)` on update, immutable `createdBy`/`createdAt`, bounded strings/arrays, and server timestamp (`request.time`).
7. Audit logs (`/auditLogs`) are append-only (`update: false`, `delete: false`).
8. Uniqueness locks (`/openCoachLocks`, `/indentLocks`) prevent duplicate open coach visits and duplicate indent numbers via transactions.

## 2. The Dirty Dozen Adversarial Payloads
1. Unapproved user tries to read `/coaches` -> `PERMISSION_DENIED`.
2. Unverified email matching admin (`email_verified: false`) tries to write `/masters/settings` -> `PERMISSION_DENIED`.
3. New user registers `/users/{uid}` with `role: 'Administrator'`, `approved: true` -> `PERMISSION_DENIED`.
4. Staff user updates own `/users/{uid}` to set `role: 'SSE'` -> `PERMISSION_DENIED`.
5. Staff user lists `/staff` to scrape colleague phone numbers -> `PERMISSION_DENIED`.
6. Staff user reads another user's `/leaves/{otherLeaveId}` -> `PERMISSION_DENIED`.
7. Staff user updates `priority` or `coachNumber` on assigned `/works/{workId}` (shadow update outside `status`, `percentComplete`, `remarks`, `updatedAt`) -> `PERMISSION_DENIED`.
8. Supervisor injects extra ghost field `isVerified: true` when creating `/coaches/{id}` -> `PERMISSION_DENIED`.
9. Supervisor injects a 1.5KB junk string as document ID -> `PERMISSION_DENIED` (`isValidId`).
10. Supervisor passes client-forged `updatedAt` timestamp instead of `request.time` -> `PERMISSION_DENIED`.
11. Supervisor modifies or deletes an existing `/auditLogs/{id}` entry -> `PERMISSION_DENIED`.
12. Supervisor creates `/coaches/{id}` with `percentComplete: 150` or invalid `stage` enum -> `PERMISSION_DENIED`.
