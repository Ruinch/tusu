import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import { register } from 'node:module';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import type { AdmissionSourceRegistryRecord } from '../src/types/admissionSourceRegistry.ts';

const sourceResolver = `
import { access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith('.') && specifier.endsWith('.js') && context.parentURL?.startsWith('file:')) {
    const candidate = new URL(specifier.slice(0, -3) + '.ts', context.parentURL);
    try {
      await access(fileURLToPath(candidate));
      return { url: candidate.href, shortCircuit: true };
    } catch {}
  }
  return nextResolve(specifier, context);
}`;
register(`data:text/javascript,${encodeURIComponent(sourceResolver)}`, import.meta.url);
void access;
void fileURLToPath;

const [
  { ADMISSION_SOURCE_REGISTRY },
  { UNIVERSITIES },
  {
    ADMISSION_DATA_FIELDS,
    admissionRefreshIntervalDays,
    applyVerifiedAdmissionUpdate,
    buildAdmissionRefreshQueue,
    detectAdmissionDataChanges,
    evaluateAdmissionDataTrust,
    getAdmissionRefreshPlan,
    moveAdmissionUpdateStage,
    publishAdmissionSourceRecord,
    rejectAdmissionSourceChange,
  },
] = await Promise.all([
  import('../src/data/admissionSourceRegistry.ts'),
  import('../src/data/universities.ts'),
  import('../src/utils/admissionDataRegistry.ts'),
]);

function verifiedRecord(): AdmissionSourceRegistryRecord {
  const sourceUrl = 'https://example.edu/admissions';
  const lastCheckedAt = '2026-06-25T00:00:00.000Z';
  const field = (value: string) => ({
    value,
    verification: 'verified' as const,
    sourceUrl,
    lastCheckedAt,
    verifiedAt: lastCheckedAt,
  });
  return {
    id: 'example-programme:2026',
    programmeId: 'example-programme',
    institutionName: 'Example University',
    programmeName: 'Example Programme',
    targetCycle: 2026,
    source: {
      title: 'Official admissions page',
      url: sourceUrl,
      authority: 'official_institution',
    },
    checkMethod: 'hybrid',
    workflow: { stage: 'published', publishedAt: lastCheckedAt },
    activeSeason: {
      startsAt: '2026-06-01T00:00:00.000Z',
      endsAt: '2026-08-31T23:59:59.000Z',
    },
    lastCheckedAt,
    fields: {
      tuition: field('USD 4,000 per year'),
      admission_requirements: field('Published requirements'),
      language_requirements: field('IELTS 6.0'),
      deadlines: field('20 July 2026'),
      scholarships: field('Competitive grant'),
      living_costs: field('Published housing estimate'),
    },
  };
}

test('creates one source-registry record for every programme without upgrading planning data', () => {
  assert.equal(ADMISSION_SOURCE_REGISTRY.length, UNIVERSITIES.length);
  assert.equal(new Set(ADMISSION_SOURCE_REGISTRY.map(record => record.programmeId)).size, UNIVERSITIES.length);
  for (const record of ADMISSION_SOURCE_REGISTRY) {
    assert.equal(new URL(record.source.url).protocol, 'https:');
    assert.ok(record.institutionName.length > 0);
    assert.ok(record.programmeName.length > 0);
    assert.deepEqual(Object.keys(record.fields).sort(), [...ADMISSION_DATA_FIELDS].sort());
    if (!record.lastCheckedAt) {
      assert.equal(
        evaluateAdmissionDataTrust(record, record.targetCycle, new Date('2026-10-03T00:00:00Z')).canPresentAsConfirmed,
        false,
      );
    }
  }
});

test('checks critical fields every 7 days during admission season and every 30 days outside it', () => {
  assert.equal(admissionRefreshIntervalDays('deadlines', true), 7);
  assert.equal(admissionRefreshIntervalDays('tuition', true), 14);
  assert.equal(admissionRefreshIntervalDays('admission_requirements', false), 30);
  assert.equal(admissionRefreshIntervalDays('scholarships', false), 60);

  const activePlan = getAdmissionRefreshPlan(verifiedRecord(), new Date('2026-07-01T00:00:00Z'));
  assert.equal(activePlan.find(item => item.field === 'deadlines')?.dueAt, '2026-07-02T00:00:00.000Z');
  assert.equal(activePlan.find(item => item.field === 'tuition')?.dueAt, '2026-07-09T00:00:00.000Z');
});

test('only current, complete and timely published evidence can be shown as confirmed', () => {
  const current = evaluateAdmissionDataTrust(
    verifiedRecord(),
    2026,
    new Date('2026-07-01T00:00:00Z'),
  );
  assert.equal(current.status, 'confirmed');
  assert.equal(current.canPresentAsConfirmed, true);
  assert.equal(current.isActiveSeason, true);

  const stale = evaluateAdmissionDataTrust(
    verifiedRecord(),
    2026,
    new Date('2026-07-10T00:00:00Z'),
  );
  assert.equal(stale.status, 'stale');
  assert.equal(stale.canPresentAsConfirmed, false);
  assert.ok(stale.warnings.some(warning => warning.code === 'source_check_overdue'));

  const wrongCycle = evaluateAdmissionDataTrust(
    verifiedRecord(),
    2027,
    new Date('2026-07-01T00:00:00Z'),
  );
  assert.equal(wrongCycle.status, 'unverified');
  assert.ok(wrongCycle.warnings.some(warning => warning.code === 'target_cycle_mismatch'));
});

test('builds an urgent active-season queue and does not duplicate in-flight checks', () => {
  const dueRecord = verifiedRecord();
  const neverChecked = {
    ...verifiedRecord(),
    id: 'new-programme:2026',
    programmeId: 'new-programme',
    lastCheckedAt: undefined,
    fields: Object.fromEntries(
      Object.entries(verifiedRecord().fields).map(([key, value]) => [
        key,
        { ...value, lastCheckedAt: undefined },
      ]),
    ) as AdmissionSourceRegistryRecord['fields'],
    workflow: { stage: 'official_source' as const },
  };
  const inFlight = {
    ...verifiedRecord(),
    id: 'checking-programme:2026',
    programmeId: 'checking-programme',
    workflow: { stage: 'checking' as const, publishedAt: '2026-06-25T00:00:00.000Z' },
  };
  const queue = buildAdmissionRefreshQueue(
    [dueRecord, neverChecked, inFlight],
    new Date('2026-07-10T00:00:00Z'),
  );

  assert.deepEqual(queue.map(item => item.programmeId), ['new-programme', 'example-programme']);
  assert.equal(queue[0].priority, 'urgent');
  assert.equal(queue[0].reason, 'never_checked');
  assert.ok(queue[1].fields.includes('deadlines'));
  assert.equal(queue.some(item => item.programmeId === 'checking-programme'), false);
});

test('keeps detected changes unconfirmed until verification and database publication complete', () => {
  let record = moveAdmissionUpdateStage(
    verifiedRecord(),
    'checking',
    '2026-07-01T00:00:00Z',
  );
  const candidate = {
    deadlines: '25 July 2026',
    tuition: 'USD 4,000 per year',
  } as const;
  const changedFields = detectAdmissionDataChanges(record, candidate);
  assert.deepEqual(changedFields, ['deadlines']);

  record = moveAdmissionUpdateStage(
    record,
    'change_detected',
    '2026-07-01T00:02:00Z',
    changedFields,
  );
  let trust = evaluateAdmissionDataTrust(record, 2026, new Date('2026-07-01T00:03:00Z'));
  assert.equal(trust.status, 'pending_verification');
  assert.equal(trust.canPresentAsConfirmed, false);

  record = moveAdmissionUpdateStage(record, 'verification', '2026-07-01T00:04:00Z');
  record = applyVerifiedAdmissionUpdate(
    record,
    { deadlines: candidate.deadlines },
    '2026-07-01T00:05:00Z',
  );
  assert.equal(record.workflow.stage, 'database_update');
  assert.equal(record.fields.deadlines.value, candidate.deadlines);

  record = publishAdmissionSourceRecord(record, '2026-07-01T00:06:00Z');
  trust = evaluateAdmissionDataTrust(record, 2026, new Date('2026-07-01T00:07:00Z'));
  assert.equal(record.workflow.stage, 'published');
  assert.equal(trust.status, 'confirmed');
  assert.equal(trust.canPresentAsConfirmed, true);
  assert.equal(record.lastCheckedAt, '2026-07-01T00:06:00.000Z');
});

test('rejects unsafe workflow jumps and incomplete verification payloads', () => {
  assert.throws(
    () => moveAdmissionUpdateStage(verifiedRecord(), 'database_update', '2026-07-01T00:00:00Z'),
    /Invalid admission-data transition/u,
  );

  let record = moveAdmissionUpdateStage(verifiedRecord(), 'checking', '2026-07-01T00:00:00Z');
  record = moveAdmissionUpdateStage(
    record,
    'change_detected',
    '2026-07-01T00:01:00Z',
    ['tuition', 'deadlines'],
  );
  record = moveAdmissionUpdateStage(record, 'verification', '2026-07-01T00:02:00Z');
  assert.throws(
    () => applyVerifiedAdmissionUpdate(record, { tuition: 'New tuition' }, '2026-07-01T00:03:00Z'),
    /Every detected admission-data field/u,
  );
});

test('keeps the prior published snapshot after a false-positive change is rejected', () => {
  let record = moveAdmissionUpdateStage(verifiedRecord(), 'checking', '2026-07-01T00:00:00Z');
  record = moveAdmissionUpdateStage(
    record,
    'change_detected',
    '2026-07-01T00:01:00Z',
    ['deadlines'],
  );
  record = moveAdmissionUpdateStage(record, 'verification', '2026-07-01T00:02:00Z');
  record = rejectAdmissionSourceChange(record, '2026-07-01T00:03:00Z');

  assert.equal(record.workflow.stage, 'published');
  assert.equal(record.fields.deadlines.value, '20 July 2026');
  assert.equal(record.lastCheckedAt, '2026-07-01T00:03:00.000Z');
  assert.equal(
    evaluateAdmissionDataTrust(record, 2026, new Date('2026-07-01T00:04:00Z')).canPresentAsConfirmed,
    true,
  );
});
