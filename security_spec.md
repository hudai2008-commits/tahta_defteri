# Security Specification — TahtaDefteri (Firestore Rules TDD)

## 1. Data Invariants
1. **Teacher Ownership & PII Isolation**: A teacher profile at `/teachers/{teacherId}` contains PII (`email`, `displayName`) and is readable/writable strictly by the authenticated owner (`request.auth.uid == teacherId`) with verified email (`request.auth.token.email_verified == true`).
2. **Classroom Ownership**: Every `/classes/{classId}` document must have `ownerId == request.auth.uid` on creation, and `ownerId` is immutable. Only the owner may read, list (`resource.data.ownerId == request.auth.uid`), update, or delete.
3. **Subcollection Master Gate (Students)**: `/classes/{classId}/students/{studentId}` documents cannot exist without a valid parent `/classes/{classId}` owned by `request.auth.uid`, enforced via `get()` on the parent document (and `getAfter()`/`existsAfter()` support for atomic creation if needed, or `exists()`/`get()`).
4. **Attendance File Integrity**: `/attendanceFiles/{fileId}` must reference an existing `/classes/{classId}` owned by `request.auth.uid`, enforce valid `YYYY-MM-DD` date format, `lessonPeriod` within `1..12`, non-negative counts, and bounded `absentSummary` array (`size() <= 60`).
5. **Attendance Entry Master Gate**: `/attendanceFiles/{fileId}/entries/{entryId}` must validate against the parent `/attendanceFiles/{fileId}` (using `existsAfter` / `getAfter` to support atomic batch creation of a file + its entries in the same batch, or `get()` when reading/updating!).
6. **Lesson Module & Pre-Assessment Questions**: `/lessonModules/{moduleId}` must reference an existing `/classes/{classId}` owned by `request.auth.uid`, enforce bounded `summaryPoints` (`size() <= 12`) and `keyTerms` (`size() <= 12`). Subcollection `/lessonModules/{moduleId}/questions/{questionId}` enforces parent ownership via `getAfter()`/`get()` and bounded `options` (`size() <= 5`).
7. **Temporal & Structural Integrity**: All `createdAt`/`updatedAt` timestamps must equal `request.time`. All document IDs (`{teacherId}`, `{classId}`, `{studentId}`, `{fileId}`, `{entryId}`, `{moduleId}`, `{questionId}`) must match `^[a-zA-Z0-9_-]+$` and `size() <= 128`. Every string field has explicit `.size()` bounds.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Read/Write**: Any unauthenticated client attempts `get /classes/c1` or `create /attendanceFiles/f1` -> `PERMISSION_DENIED`.
2. **Unverified Email Spoof**: User with `email_verified: false` attempts to create `/teachers/{uid}` -> `PERMISSION_DENIED`.
3. **Identity Spoofing on Create**: Authenticated user `uidA` tries to create `/classes/c1` with `ownerId: "uidB"` -> `PERMISSION_DENIED`.
4. **Owner Reassignment (Immutability Bypass)**: Authenticated user `uidA` tries to update `/classes/c1` changing `ownerId` to `"uidB"` -> `PERMISSION_DENIED`.
5. **Shadow Field Injection**: Authenticated user sends `{ ..., isAdmin: true }` or `{ ..., extraField: "hack" }` on create or update -> `PERMISSION_DENIED` (`hasOnly` / `affectedKeys().hasOnly`).
6. **ID Poisoning (1.5KB Document ID)**: User attempts to create `/classes/` + `'a'.repeat(1500)` or invalid characters `../admin` -> `PERMISSION_DENIED` (`isValidId`).
7. **Orphaned Student Write**: User attempts to create `/classes/nonexistent_class/students/s1` -> `PERMISSION_DENIED` (Master Gate parent check fails).
8. **Cross-Tenant Student Injection**: User `uidB` attempts to add a student to `uidA`'s classroom `/classes/classA/students/s1` -> `PERMISSION_DENIED`.
9. **Unbounded Array Exhaustion (Denial of Wallet)**: User submits `summaryPoints` with 50 items (`> 12`) or `absentSummary` with 100 items (`> 60`) -> `PERMISSION_DENIED`.
10. **Client-Forged Timestamp**: User submits `createdAt: Timestamp.fromDate(new Date('2020-01-01'))` instead of `serverTimestamp()` (`request.time`) -> `PERMISSION_DENIED`.
11. **Blanket List Query Scraping**: User `uidB` executes `list /attendanceFiles` without `where('ownerId', '==', 'uidB')` -> `PERMISSION_DENIED` (`resource.data.ownerId == request.auth.uid`).
12. **Type Poisoning on Whitelisted Update Key**: User updates `lessonPeriod: "bir"` (string instead of int) or `status: "hacked"` (not in enum) -> `PERMISSION_DENIED` (`isValidAttendanceFile`).
