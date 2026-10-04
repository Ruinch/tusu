import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import { register } from 'node:module';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import type { AdmissionSourceRegistryRecord } from '../src/types/admissionSourceRegistry.ts';
import type { ScoredRecommendation, UserProfile } from '../src/types/index.ts';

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

const {
  normalizeAdmissionSourceRegistryRow,
  normalizePublishedAdmissionRegistryRows,
  loadPublishedAdmissionRegistry,
  submitAdmissionDataReport,
} = await import('../src/lib/admissionRegistry.ts');
const { STATIC_ADMISSION_SOURCE_REGISTRY } = await import('../src/data/admissionSourceRegistry.ts');
const { UNIVERSITIES } = await import('../src/data/universities.ts');
const { generatePersonalRoadmap } = await import('../src/utils/roadmapGenerator.ts');

const REGISTRY_ID = '79f8df3e-210d-43b5-a83f-a98723d866bd';
const USER_ID = 'e02eb382-b761-4269-b220-35619b59457f';

function validRow() {
  const checkedAt = '2026-10-03T08:15:00+00:00';
  const sourceUrl = 'https://example.edu/admissions';
  const evidence = (value: unknown) => ({
    value,
    verification: 'verified',
    sourceUrl,
    lastCheckedAt: checkedAt,
    verifiedAt: checkedAt,
  });
  return {
    id: REGISTRY_ID,
    programme_id: 'example-programme',
    institution_name: 'Example University',
    programme_name: 'Computer Science',
    target_cycle: 2027,
    official_source_title: 'Official admissions page',
    official_source_url: sourceUrl,
    source_authority: 'official_institution',
    check_method: 'manual',
    workflow_stage: 'published',
    fields: {
      tuition: evidence({ amount: 12_000, currency: 'USD', period: 'year' }),
      admission_requirements: evidence({ minGpa: 3.2, minSat: 1280, minEnt: null }),
      language_requirements: evidence({ minIelts: 6.5 }),
      deadlines: evidence({ applicationDeadline: '2027-12-19', label: '19 December 2027' }),
      scholarships: evidence({ available: true, name: 'Merit award', details: 'Competitive' }),
      living_costs: evidence({ amount: 8_000, currency: 'USD', period: 'year' }),
    },
    active_season_starts_at: null,
    active_season_ends_at: null,
    last_attempt_at: checkedAt,
    last_checked_at: checkedAt,
    change_detected_at: null,
    verified_at: checkedAt,
    published_at: checkedAt,
    failed_at: null,
    changed_fields: [],
  };
}

test('normalizes published PostgREST rows and preserves the database UUID', () => {
  const record = normalizeAdmissionSourceRegistryRow(validRow());
  assert.ok(record);
  assert.equal(record.id, REGISTRY_ID);
  assert.equal(record.programmeId, 'example-programme');
  assert.equal(record.workflow.publishedAt, '2026-10-03T08:15:00.000Z');
  assert.equal(record.fields.deadlines.lastCheckedAt, '2026-10-03T08:15:00.000Z');
  assert.equal(record.fields.deadlines.value && typeof record.fields.deadlines.value === 'object'
    && !Array.isArray(record.fields.deadlines.value)
    ? record.fields.deadlines.value.applicationDeadline
    : null, '2027-12-19');
});

test('rejects a malformed live row instead of merging it with trusted values', () => {
  const invalid = {
    ...validRow(),
    fields: { ...validRow().fields, deadlines: { value: null, verification: 'certified' } },
  };
  assert.equal(normalizeAdmissionSourceRegistryRow(invalid), null);
  const result = normalizePublishedAdmissionRegistryRows([validRow(), invalid]);
  assert.equal(result.records.length, 1);
  assert.equal(result.rejectedCount, 1);
});

test('loads only normalized published records through the public REST endpoint', async () => {
  let requestedUrl = '';
  const fetchImpl = (async (input: string | URL | Request) => {
    requestedUrl = String(input);
    return new Response(JSON.stringify([validRow()]), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }) as typeof fetch;
  const result = await loadPublishedAdmissionRegistry({
    url: 'https://project.supabase.co/',
    anonKey: 'public-anon-key',
    fetchImpl,
  });
  assert.equal(result.records[0]?.id, REGISTRY_ID);
  assert.match(requestedUrl, /admission_source_registry/u);
  assert.match(requestedUrl, /published_at=not\.is\.null/u);
});

test('submits an authenticated correction report with the persisted registry UUID', async () => {
  let requestBody: Record<string, unknown> | null = null;
  let authorization = '';
  const fetchImpl = (async (_input: string | URL | Request, init?: RequestInit) => {
    requestBody = JSON.parse(String(init?.body)) as Record<string, unknown>;
    authorization = new Headers(init?.headers).get('Authorization') ?? '';
    return new Response(null, { status: 201 });
  }) as typeof fetch;
  await submitAdmissionDataReport({
    registryId: REGISTRY_ID,
    programmeId: 'example-programme',
    field: 'deadlines',
    message: 'The official page now shows a different application deadline.',
    sourceUrl: 'https://example.edu/admissions',
  }, {
    access_token: 'authenticated-access-token',
    user: { id: USER_ID },
  }, {
    url: 'https://project.supabase.co',
    anonKey: 'public-anon-key',
    fetchImpl,
  });
  assert.equal(authorization, 'Bearer authenticated-access-token');
  const submittedBody = requestBody as Record<string, unknown> | null;
  assert.equal(submittedBody?.registry_id, REGISTRY_ID);
  assert.equal(submittedBody?.user_id, USER_ID);
  assert.equal(submittedBody?.field_name, 'deadlines');
});

test('keeps every static catalogue field explicitly unverified', () => {
  assert.ok(STATIC_ADMISSION_SOURCE_REGISTRY.length > 0);
  for (const record of STATIC_ADMISSION_SOURCE_REGISTRY) {
    assert.equal(record.workflow.stage, 'official_source');
    assert.equal(record.lastCheckedAt, undefined);
    for (const evidence of Object.values(record.fields)) {
      assert.equal(evidence.verification, 'unverified');
      assert.equal(evidence.lastCheckedAt, undefined);
      assert.equal(evidence.verifiedAt, undefined);
    }
  }
});

test('uses a current live deadline when regenerating the roadmap', () => {
  const university = UNIVERSITIES[0];
  const targetCycle = new Date().getUTCFullYear() + 1;
  const checkedAt = new Date().toISOString();
  const sourceDeadline = `${targetCycle}-12-19`;
  const row = validRow();
  row.programme_id = university.id;
  row.institution_name = university.name;
  row.programme_name = university.programName;
  row.target_cycle = targetCycle;
  row.last_attempt_at = checkedAt;
  row.last_checked_at = checkedAt;
  row.verified_at = checkedAt;
  row.published_at = checkedAt;
  for (const evidence of Object.values(row.fields)) {
    evidence.lastCheckedAt = checkedAt;
    evidence.verifiedAt = checkedAt;
  }
  row.fields.deadlines.value = { applicationDeadline: sourceDeadline, label: 'Live deadline' };
  const record = normalizeAdmissionSourceRegistryRow(row) as AdmissionSourceRegistryRecord;

  const profile: UserProfile = {
    name: 'Applicant', level: 'grade_11', educationGoal: 'university', targetYear: targetCycle,
    fields: [university.field], gpa: 4, gpaScale: '5.0', targetCountries: [university.country],
    budget: 'high_30k_plus', ielts: 9, sat: 1600, ent: 140, toefl: null, duolingo: null,
    olympiadLevel: 'none', hasVolunteeringOrProjects: false, notes: '',
  };
  const recommendation: ScoredRecommendation = {
    university,
    tier: 'target',
    matchScore: 75,
    chanceCategory: 'competition_uncertain',
    whyItFits: { title: 'Fit', points: [], academicFit: '', financialFit: '', careerFit: '' },
    risksAndBottlenecks: [],
    scholarshipOpportunities: [],
  };
  const tasks = generatePersonalRoadmap(
    profile,
    [recommendation],
    [university.id],
    'en',
    [],
    [record],
  );
  assert.equal(tasks.find(task => task.id === `apply-${university.id}`)?.dueDate, sourceDeadline);
  assert.equal(tasks.some(task => task.id === `verify-cycle-${university.id}`), false);
});
