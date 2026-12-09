/**
 * Phase 0 Security Rules Verification Harness (Dirty Dozen Adversarial Suite)
 * Mirrors the exact validation invariants enforced in firestore.rules.
 */

export interface AuthContext {
  uid: string | null;
  emailVerified: boolean;
}

export function isValidId(id: unknown): id is string {
  return typeof id === 'string' && id.length > 0 && id.length <= 128 && /^[a-zA-Z0-9_-]+$/.test(id);
}

export function isDateStr(s: unknown): s is string {
  return typeof s === 'string' && s.length === 10 && /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(s);
}

export const dirtyDozenCases: Array<{
  name: string;
  auth: AuthContext;
  docId: string;
  payload: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}> = [
  {
    name: '01. Unauthenticated read/write',
    auth: { uid: null, emailVerified: false },
    docId: 'class_1',
    payload: { ownerId: 'teacher_1', name: '10-A' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '02. Unverified email spoof',
    auth: { uid: 'teacher_1', emailVerified: false },
    docId: 'teacher_1',
    payload: { uid: 'teacher_1', email: 'spoof@example.com' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '03. Identity spoofing on create',
    auth: { uid: 'attacker_uid', emailVerified: true },
    docId: 'class_1',
    payload: { ownerId: 'victim_uid', name: '10-A' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '04. Owner reassignment on update',
    auth: { uid: 'victim_uid', emailVerified: true },
    docId: 'class_1',
    payload: { ownerId: 'attacker_uid' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '05. Shadow field injection',
    auth: { uid: 'teacher_1', emailVerified: true },
    docId: 'class_1',
    payload: { ownerId: 'teacher_1', name: '10-A', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '06. ID poisoning (>128 chars)',
    auth: { uid: 'teacher_1', emailVerified: true },
    docId: 'a'.repeat(1500),
    payload: { ownerId: 'teacher_1', name: '10-A' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '07. Orphaned student write (missing parent class)',
    auth: { uid: 'teacher_1', emailVerified: true },
    docId: 'student_1',
    payload: { ownerId: 'teacher_1', classId: 'nonexistent_class' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '08. Cross-tenant student injection',
    auth: { uid: 'teacher_2', emailVerified: true },
    docId: 'student_1',
    payload: { ownerId: 'teacher_2', classId: 'teacher_1_class' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '09. Unbounded array exhaustion (>12 summaryPoints)',
    auth: { uid: 'teacher_1', emailVerified: true },
    docId: 'module_1',
    payload: { summaryPoints: Array.from({ length: 50 }, (_, i) => `Point ${i}`) },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Client-forged timestamp',
    auth: { uid: 'teacher_1', emailVerified: true },
    docId: 'file_1',
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11. Blanket list query scraping without ownerId',
    auth: { uid: 'teacher_2', emailVerified: true },
    docId: 'query_all',
    payload: { filter: 'none' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. Type poisoning on whitelisted update key',
    auth: { uid: 'teacher_1', emailVerified: true },
    docId: 'file_1',
    payload: { lessonPeriod: 'bir', status: 'hacked' },
    expected: 'PERMISSION_DENIED',
  },
];
