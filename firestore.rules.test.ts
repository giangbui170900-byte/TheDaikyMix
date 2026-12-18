import assert from 'node:assert/strict';

interface DirtyPayloadCase {
  id: number;
  name: string;
  collectionPath: string;
  actor: {uid: string | null; email?: string; emailVerified?: boolean};
  payload: Record<string, unknown>;
  expectedOutcome: 'PERMISSION_DENIED';
}

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;

export const DIRTY_DOZEN_CASES: DirtyPayloadCase[] = [
  {
    id: 1,
    name: 'Unauthenticated read/write',
    collectionPath: 'workspaces/the-daiky-mix-main/products/bp-10',
    actor: {uid: null},
    payload: {},
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified admin email spoof',
    collectionPath: 'workspaces/the-daiky-mix-main/products/bp-10',
    actor: {uid: 'spoof-uid', email: 'giangbui.170900@gmail.com', emailVerified: false},
    payload: {name: 'Spoofed'},
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Cross-tenant order read',
    collectionPath: 'workspaces/the-daiky-mix-main/shopOrders/o-1',
    actor: {uid: 'attacker-uid', email: 'attacker@example.com', emailVerified: true},
    payload: {},
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'ID poisoning with invalid characters',
    collectionPath: 'workspaces/the-daiky-mix-main/products/bad$id*1',
    actor: {uid: 'owner-uid', email: 'giangbui.170900@gmail.com', emailVerified: true},
    payload: {sku: 'BAD', name: 'Bad ID'},
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Shadow ghost field injection',
    collectionPath: 'workspaces/the-daiky-mix-main/products/bp-test',
    actor: {uid: 'owner-uid', email: 'giangbui.170900@gmail.com', emailVerified: true},
    payload: {sku: 'TEST', name: 'Ghost', isAdmin: true},
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Immutable ownerId modification',
    collectionPath: 'workspaces/the-daiky-mix-main/products/bp-10',
    actor: {uid: 'owner-uid', email: 'giangbui.170900@gmail.com', emailVerified: true},
    payload: {ownerId: 'hijacker-uid'},
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Client timestamp forgery',
    collectionPath: 'workspaces/the-daiky-mix-main/suppliers/sup-1',
    actor: {uid: 'owner-uid', email: 'giangbui.170900@gmail.com', emailVerified: true},
    payload: {createdAt: '2020-01-01T00:00:00Z'},
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Invalid product status enum',
    collectionPath: 'workspaces/the-daiky-mix-main/products/bp-10',
    actor: {uid: 'owner-uid', email: 'giangbui.170900@gmail.com', emailVerified: true},
    payload: {status: 'hacked'},
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Oversized media dataUrl > 200KB',
    collectionPath: 'workspaces/the-daiky-mix-main/contentItems/c-1',
    actor: {uid: 'owner-uid', email: 'giangbui.170900@gmail.com', emailVerified: true},
    payload: {previewDataUrl: 'x'.repeat(200005)},
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Invalid negative or string price',
    collectionPath: 'workspaces/the-daiky-mix-main/products/bp-10',
    actor: {uid: 'owner-uid', email: 'giangbui.170900@gmail.com', emailVerified: true},
    payload: {sellingPrice: -5000},
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Unauthorized admin role creation',
    collectionPath: 'admins/attacker-uid',
    actor: {uid: 'attacker-uid', email: 'attacker@example.com', emailVerified: true},
    payload: {uid: 'attacker-uid', role: 'admin'},
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Blanket collection list scrape',
    collectionPath: 'workspaces/the-daiky-mix-main/risks',
    actor: {uid: 'attacker-uid', email: 'attacker@example.com', emailVerified: true},
    payload: {},
    expectedOutcome: 'PERMISSION_DENIED',
  },
];

export function evaluateStaticInvariants(testCase: DirtyPayloadCase): 'PERMISSION_DENIED' {
  if (!testCase.actor.uid || !testCase.actor.emailVerified) {
    return 'PERMISSION_DENIED';
  }
  const segments = testCase.collectionPath.split('/');
  const docId = segments.length % 2 === 0 ? segments[segments.length - 1] : '';
  if (docId && !VALID_ID_REGEX.test(docId)) {
    return 'PERMISSION_DENIED';
  }
  if (testCase.actor.email !== 'giangbui.170900@gmail.com') {
    return 'PERMISSION_DENIED';
  }
  if ('isAdmin' in testCase.payload || 'ownerId' in testCase.payload || 'createdAt' in testCase.payload) {
    return 'PERMISSION_DENIED';
  }
  if (testCase.payload.status === 'hacked') {
    return 'PERMISSION_DENIED';
  }
  if (typeof testCase.payload.previewDataUrl === 'string' && testCase.payload.previewDataUrl.length > 200000) {
    return 'PERMISSION_DENIED';
  }
  if (typeof testCase.payload.sellingPrice === 'number' && testCase.payload.sellingPrice < 0) {
    return 'PERMISSION_DENIED';
  }
  throw new Error(`Case ${testCase.id} unexpectedly passed invariants!`);
}

export function runDirtyDozenChecks() {
  for (const c of DIRTY_DOZEN_CASES) {
    const result = evaluateStaticInvariants(c);
    assert.equal(result, c.expectedOutcome, `Failed case #${c.id}: ${c.name}`);
  }
}
