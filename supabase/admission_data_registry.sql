-- Admission-data provenance and update workflow.
-- Run after schema.sql. Registry mutations are private to the service role and
-- go through the SECURITY DEFINER RPCs at the end of this migration.

create table if not exists public.admission_source_registry (
  id uuid primary key default gen_random_uuid(),
  programme_id text not null,
  institution_name text not null,
  programme_name text not null,
  target_cycle integer not null check (target_cycle between 2000 and 2200),
  official_source_title text not null,
  official_source_url text not null check (official_source_url ~ '^https://'),
  source_authority text not null check (source_authority in (
    'official_institution', 'government', 'official_registry', 'official_testing_body'
  )),
  check_method text not null default 'manual' check (check_method in ('automatic', 'manual', 'hybrid')),
  workflow_stage text not null default 'official_source' check (workflow_stage in (
    'official_source', 'checking', 'change_detected', 'verification',
    'database_update', 'published', 'check_failed'
  )),
  -- Every key holds AdmissionFieldEvidence:
  -- { value, verification, sourceUrl, lastCheckedAt?, verifiedAt? }.
  fields jsonb not null default '{}'::jsonb check (
    fields ?& array[
      'tuition', 'admission_requirements', 'language_requirements',
      'deadlines', 'scholarships', 'living_costs'
    ]
  ),
  active_season_starts_at timestamptz,
  active_season_ends_at timestamptz,
  last_attempt_at timestamptz,
  last_checked_at timestamptz,
  change_detected_at timestamptz,
  verified_at timestamptz,
  published_at timestamptz,
  failed_at timestamptz,
  changed_fields text[] not null default '{}' check (
    changed_fields <@ array[
      'tuition', 'admission_requirements', 'language_requirements',
      'deadlines', 'scholarships', 'living_costs'
    ]::text[]
  ),
  -- A fingerprint is only a change detector. It never supplies or publishes
  -- admission values. The first baseline is accepted only after human publish.
  source_fingerprint text check (
    source_fingerprint is null or source_fingerprint ~ '^sha256:[0-9a-f]{64}$'
  ),
  source_fingerprint_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (programme_id, target_cycle),
  check (
    active_season_starts_at is null
    or active_season_ends_at is null
    or active_season_starts_at <= active_season_ends_at
  )
);

-- Keep the migration safe to re-run after an earlier draft of this table.
alter table public.admission_source_registry
  add column if not exists source_fingerprint text,
  add column if not exists source_fingerprint_at timestamptz;

alter table public.admission_source_registry
  drop constraint if exists admission_source_registry_source_fingerprint_check;
alter table public.admission_source_registry
  add constraint admission_source_registry_source_fingerprint_check check (
    source_fingerprint is null or source_fingerprint ~ '^sha256:[0-9a-f]{64}$'
  );

create index if not exists admission_source_registry_refresh_idx
  on public.admission_source_registry (workflow_stage, last_checked_at);

create table if not exists public.admission_source_checks (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null default gen_random_uuid(),
  registry_id uuid not null references public.admission_source_registry(id) on delete cascade,
  actor text not null default 'legacy',
  method text not null check (method in ('automatic', 'manual', 'hybrid')),
  outcome text not null,
  changed_fields text[] not null default '{}' check (
    changed_fields <@ array[
      'tuition', 'admission_requirements', 'language_requirements',
      'deadlines', 'scholarships', 'living_costs'
    ]::text[]
  ),
  candidate_snapshot jsonb,
  notes text check (notes is null or char_length(notes) <= 2000),
  checked_at timestamptz not null default now(),
  verified_at timestamptz,
  published_at timestamptz
);

alter table public.admission_source_checks
  add column if not exists run_id uuid,
  add column if not exists actor text default 'legacy';

update public.admission_source_checks set run_id = id where run_id is null;
update public.admission_source_checks set actor = 'legacy' where actor is null;

alter table public.admission_source_checks
  alter column run_id set default gen_random_uuid(),
  alter column run_id set not null,
  alter column actor set default 'legacy',
  alter column actor set not null;

alter table public.admission_source_checks
  drop constraint if exists admission_source_checks_actor_check;
alter table public.admission_source_checks
  add constraint admission_source_checks_actor_check check (
    actor in ('reviewer', 'cron', 'legacy')
  );

alter table public.admission_source_checks
  drop constraint if exists admission_source_checks_outcome_check;
alter table public.admission_source_checks
  add constraint admission_source_checks_outcome_check check (outcome in (
    'started', 'unchanged', 'change_detected', 'verification_approved',
    'verification_rejected', 'published', 'fingerprint_baselined',
    'source_changed', 'manual_required', 'failed'
  ));

create index if not exists admission_source_checks_registry_idx
  on public.admission_source_checks (registry_id, checked_at desc);
create index if not exists admission_source_checks_run_idx
  on public.admission_source_checks (run_id, checked_at asc);

create table if not exists public.admission_data_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  registry_id uuid references public.admission_source_registry(id) on delete set null,
  programme_id text not null,
  field_name text check (field_name is null or field_name in (
    'tuition', 'admission_requirements', 'language_requirements',
    'deadlines', 'scholarships', 'living_costs'
  )),
  message text not null check (char_length(message) between 10 and 2000),
  source_url text check (source_url is null or source_url ~ '^https://'),
  status text not null default 'new' check (status in ('new', 'reviewing', 'resolved', 'rejected')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

alter table public.admission_source_registry enable row level security;
alter table public.admission_source_checks enable row level security;
alter table public.admission_data_reports enable row level security;

drop policy if exists "published admission sources are readable" on public.admission_source_registry;
create policy "published admission sources are readable"
  on public.admission_source_registry for select
  using (published_at is not null);

drop policy if exists "users submit own admission data reports" on public.admission_data_reports;
create policy "users submit own admission data reports"
  on public.admission_data_reports for insert to authenticated
  with check (auth.uid() = user_id and status = 'new' and resolved_at is null);

drop policy if exists "users read own admission data reports" on public.admission_data_reports;
create policy "users read own admission data reports"
  on public.admission_data_reports for select to authenticated
  using (auth.uid() = user_id);

-- Public clients can read published snapshots, but cannot mutate the registry
-- or read its private audit log. Reports remain user-scoped by RLS.
revoke all on table public.admission_source_registry from anon, authenticated;
grant select on table public.admission_source_registry to anon, authenticated;
revoke all on table public.admission_source_checks from anon, authenticated;
revoke all on table public.admission_data_reports from public, anon, authenticated;
grant select on table public.admission_data_reports to authenticated;
-- The browser may submit a report, never manufacture review state, timestamps
-- or an ID. PostgreSQL supplies defaults; moderation remains privileged.
grant insert (user_id, registry_id, programme_id, field_name, message, source_url)
  on table public.admission_data_reports to authenticated;

grant select, insert, update on table public.admission_source_registry to service_role;
grant select, insert, update on table public.admission_source_checks to service_role;

create or replace function public.admission_registry_transition(
  p_action text,
  p_registry_id uuid,
  p_workflow_id uuid default null,
  p_candidate_snapshot jsonb default null,
  p_notes text default null,
  p_actor text default 'reviewer'
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_registry public.admission_source_registry%rowtype;
  v_workflow_id uuid;
  v_changed_fields text[] := '{}'::text[];
  v_candidate jsonb;
  v_fields jsonb;
  v_field text;
  v_now timestamptz := clock_timestamp();
  v_allowed_fields constant text[] := array[
    'tuition', 'admission_requirements', 'language_requirements',
    'deadlines', 'scholarships', 'living_costs'
  ]::text[];
begin
  if p_action not in ('begin', 'candidate', 'approve', 'reject', 'publish') then
    raise exception 'invalid_action' using errcode = '22023';
  end if;
  if p_actor <> 'reviewer' then
    raise exception 'invalid_actor' using errcode = '22023';
  end if;
  if p_notes is not null and char_length(p_notes) > 2000 then
    raise exception 'invalid_notes' using errcode = '22023';
  end if;

  select * into v_registry
  from public.admission_source_registry
  where id = p_registry_id
  for update;
  if not found then
    raise exception 'registry_not_found' using errcode = 'P0002';
  end if;

  if p_action = 'begin' then
    if v_registry.workflow_stage not in ('official_source', 'published', 'check_failed') then
      raise exception 'invalid_transition' using errcode = 'P0001';
    end if;
    v_workflow_id := gen_random_uuid();
    update public.admission_source_registry
    set workflow_stage = 'checking', last_attempt_at = v_now, failed_at = null, updated_at = v_now
    where id = p_registry_id;
    insert into public.admission_source_checks (
      run_id, registry_id, actor, method, outcome, notes, checked_at
    ) values (
      v_workflow_id, p_registry_id, p_actor, 'manual', 'started', p_notes, v_now
    );
    return jsonb_build_object(
      'registryId', p_registry_id, 'workflowId', v_workflow_id, 'stage', 'checking'
    );
  end if;

  if p_workflow_id is null or not exists (
    select 1 from public.admission_source_checks
    where registry_id = p_registry_id and run_id = p_workflow_id
  ) then
    raise exception 'workflow_not_found' using errcode = 'P0002';
  end if;
  v_workflow_id := p_workflow_id;

  if p_action = 'candidate' then
    if v_registry.workflow_stage not in ('checking', 'change_detected') then
      raise exception 'invalid_transition' using errcode = 'P0001';
    end if;
    if p_candidate_snapshot is null
      or jsonb_typeof(p_candidate_snapshot) <> 'object'
      or (select count(*) from jsonb_object_keys(p_candidate_snapshot)) <> 6
      or exists (
        select 1 from jsonb_object_keys(p_candidate_snapshot) as keys(candidate_key)
        where candidate_key <> all(v_allowed_fields)
      )
    then
      raise exception 'candidate_requires_all_fields' using errcode = '22023';
    end if;

    select coalesce(array_agg(field_name order by field_name), '{}'::text[])
    into v_changed_fields
    from unnest(v_allowed_fields) as field_name
    where (v_registry.fields -> field_name -> 'value') is distinct from (p_candidate_snapshot -> field_name);

    -- The first publication verifies all values, even when an imported planning
    -- snapshot happens to equal the reviewed candidate.
    if v_registry.published_at is null then
      v_changed_fields := v_allowed_fields;
    end if;

    if cardinality(v_changed_fields) = 0 then
      v_fields := v_registry.fields;
      foreach v_field in array v_allowed_fields loop
        if v_fields -> v_field ->> 'verification' = 'verified' then
          v_fields := jsonb_set(
            v_fields, array[v_field],
            (v_fields -> v_field) || jsonb_build_object('lastCheckedAt', v_now), true
          );
        end if;
      end loop;
      update public.admission_source_registry
      set workflow_stage = 'published', fields = v_fields, last_checked_at = v_now,
          published_at = coalesce(published_at, v_now), changed_fields = '{}'::text[],
          change_detected_at = null, failed_at = null, updated_at = v_now
      where id = p_registry_id;
      insert into public.admission_source_checks (
        run_id, registry_id, actor, method, outcome, changed_fields,
        candidate_snapshot, notes, checked_at, published_at
      ) values (
        v_workflow_id, p_registry_id, p_actor, 'manual', 'unchanged', '{}'::text[],
        p_candidate_snapshot, p_notes, v_now, v_now
      );
      return jsonb_build_object(
        'registryId', p_registry_id, 'workflowId', v_workflow_id,
        'stage', 'published', 'outcome', 'unchanged'
      );
    end if;

    update public.admission_source_registry
    set workflow_stage = 'verification', changed_fields = v_changed_fields,
        change_detected_at = v_now, updated_at = v_now
    where id = p_registry_id;
    insert into public.admission_source_checks (
      run_id, registry_id, actor, method, outcome, changed_fields,
      candidate_snapshot, notes, checked_at
    ) values (
      v_workflow_id, p_registry_id, p_actor, 'manual', 'change_detected',
      v_changed_fields, p_candidate_snapshot, p_notes, v_now
    );
    return jsonb_build_object(
      'registryId', p_registry_id, 'workflowId', v_workflow_id,
      'stage', 'verification', 'changedFields', to_jsonb(v_changed_fields)
    );
  end if;

  select candidate_snapshot, changed_fields
  into v_candidate, v_changed_fields
  from public.admission_source_checks
  where registry_id = p_registry_id and run_id = v_workflow_id and candidate_snapshot is not null
  order by checked_at desc, id desc
  limit 1;

  if p_action = 'approve' then
    if v_registry.workflow_stage <> 'verification'
      or v_candidate is null or cardinality(v_changed_fields) = 0
    then
      raise exception 'invalid_transition' using errcode = 'P0001';
    end if;
    v_fields := v_registry.fields;
    foreach v_field in array v_changed_fields loop
      v_fields := jsonb_set(
        v_fields, array[v_field],
        coalesce(v_fields -> v_field, '{}'::jsonb) || jsonb_build_object(
          'value', v_candidate -> v_field,
          'verification', 'verified',
          'sourceUrl', v_registry.official_source_url,
          'verifiedAt', v_now
        ), true
      );
    end loop;
    update public.admission_source_registry
    set workflow_stage = 'database_update', fields = v_fields,
        verified_at = v_now, updated_at = v_now
    where id = p_registry_id;
    insert into public.admission_source_checks (
      run_id, registry_id, actor, method, outcome, changed_fields,
      candidate_snapshot, notes, checked_at, verified_at
    ) values (
      v_workflow_id, p_registry_id, p_actor, 'manual', 'verification_approved',
      v_changed_fields, v_candidate, p_notes, v_now, v_now
    );
    return jsonb_build_object(
      'registryId', p_registry_id, 'workflowId', v_workflow_id,
      'stage', 'database_update', 'changedFields', to_jsonb(v_changed_fields)
    );
  end if;

  if p_action = 'reject' then
    if v_registry.workflow_stage <> 'verification' then
      raise exception 'invalid_transition' using errcode = 'P0001';
    end if;
    if v_registry.published_at is not null then
      v_fields := v_registry.fields;
      foreach v_field in array v_allowed_fields loop
        if v_fields -> v_field ->> 'verification' = 'verified' then
          v_fields := jsonb_set(
            v_fields, array[v_field],
            (v_fields -> v_field) || jsonb_build_object('lastCheckedAt', v_now), true
          );
        end if;
      end loop;
      update public.admission_source_registry
      set workflow_stage = 'published', fields = v_fields, last_checked_at = v_now,
          changed_fields = '{}'::text[], change_detected_at = null,
          verified_at = v_now, failed_at = null, updated_at = v_now
      where id = p_registry_id;
    else
      update public.admission_source_registry
      set workflow_stage = 'official_source', changed_fields = '{}'::text[],
          change_detected_at = null, verified_at = v_now, failed_at = null, updated_at = v_now
      where id = p_registry_id;
    end if;
    insert into public.admission_source_checks (
      run_id, registry_id, actor, method, outcome, changed_fields,
      candidate_snapshot, notes, checked_at, verified_at
    ) values (
      v_workflow_id, p_registry_id, p_actor, 'manual', 'verification_rejected',
      coalesce(v_changed_fields, '{}'::text[]), v_candidate, p_notes, v_now, v_now
    );
    return jsonb_build_object(
      'registryId', p_registry_id, 'workflowId', v_workflow_id,
      'stage', case when v_registry.published_at is null then 'official_source' else 'published' end,
      'outcome', 'rejected'
    );
  end if;

  if p_action = 'publish' then
    if v_registry.workflow_stage <> 'database_update'
      or v_candidate is null or cardinality(v_changed_fields) = 0
    then
      raise exception 'invalid_transition' using errcode = 'P0001';
    end if;
    v_fields := v_registry.fields;
    foreach v_field in array v_allowed_fields loop
      if v_fields -> v_field ->> 'verification' = 'verified' then
        v_fields := jsonb_set(
          v_fields, array[v_field],
          (v_fields -> v_field) || jsonb_build_object('lastCheckedAt', v_now), true
        );
      end if;
    end loop;
    update public.admission_source_registry
    set workflow_stage = 'published', fields = v_fields, last_checked_at = v_now,
        published_at = v_now, changed_fields = '{}'::text[],
        change_detected_at = null, failed_at = null, updated_at = v_now
    where id = p_registry_id;
    insert into public.admission_source_checks (
      run_id, registry_id, actor, method, outcome, changed_fields,
      candidate_snapshot, notes, checked_at, verified_at, published_at
    ) values (
      v_workflow_id, p_registry_id, p_actor, 'manual', 'published',
      v_changed_fields, v_candidate, p_notes, v_now, v_registry.verified_at, v_now
    );
    return jsonb_build_object(
      'registryId', p_registry_id, 'workflowId', v_workflow_id,
      'stage', 'published', 'outcome', 'published'
    );
  end if;

  raise exception 'invalid_action' using errcode = '22023';
end;
$$;

create or replace function public.admission_registry_record_fingerprint(
  p_registry_id uuid,
  p_fingerprint text,
  p_notes text default null,
  p_actor text default 'cron'
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_registry public.admission_source_registry%rowtype;
  v_workflow_id uuid := gen_random_uuid();
  v_fields jsonb;
  v_field text;
  v_now timestamptz := clock_timestamp();
  v_allowed_fields constant text[] := array[
    'tuition', 'admission_requirements', 'language_requirements',
    'deadlines', 'scholarships', 'living_costs'
  ]::text[];
begin
  if p_actor <> 'cron' or p_fingerprint !~ '^sha256:[0-9a-f]{64}$' then
    raise exception 'invalid_fingerprint_request' using errcode = '22023';
  end if;
  if p_notes is not null and char_length(p_notes) > 2000 then
    raise exception 'invalid_notes' using errcode = '22023';
  end if;
  select * into v_registry
  from public.admission_source_registry
  where id = p_registry_id
  for update;
  if not found then
    raise exception 'registry_not_found' using errcode = 'P0002';
  end if;
  if v_registry.check_method not in ('automatic', 'hybrid')
    or v_registry.workflow_stage not in ('official_source', 'published', 'check_failed')
  then
    raise exception 'automatic_check_not_allowed' using errcode = 'P0001';
  end if;

  if v_registry.source_fingerprint is null then
    if v_registry.published_at is null then
      insert into public.admission_source_checks (
        run_id, registry_id, actor, method, outcome, candidate_snapshot, notes, checked_at
      ) values (
        v_workflow_id, p_registry_id, p_actor, 'automatic', 'manual_required',
        jsonb_build_object('sourceFingerprint', p_fingerprint), p_notes, v_now
      );
      return jsonb_build_object(
        'registryId', p_registry_id, 'workflowId', v_workflow_id, 'status', 'manual_required'
      );
    end if;
    update public.admission_source_registry
    set source_fingerprint = p_fingerprint, source_fingerprint_at = v_now,
        last_attempt_at = v_now, updated_at = v_now
    where id = p_registry_id;
    insert into public.admission_source_checks (
      run_id, registry_id, actor, method, outcome, candidate_snapshot, notes, checked_at
    ) values (
      v_workflow_id, p_registry_id, p_actor, 'automatic', 'fingerprint_baselined',
      jsonb_build_object('sourceFingerprint', p_fingerprint), p_notes, v_now
    );
    return jsonb_build_object(
      'registryId', p_registry_id, 'workflowId', v_workflow_id, 'status', 'fingerprint_baselined'
    );
  end if;

  if v_registry.source_fingerprint = p_fingerprint then
    v_fields := v_registry.fields;
    foreach v_field in array v_allowed_fields loop
      if v_fields -> v_field ->> 'verification' = 'verified' then
        v_fields := jsonb_set(
          v_fields, array[v_field],
          (v_fields -> v_field) || jsonb_build_object('lastCheckedAt', v_now), true
        );
      end if;
    end loop;
    update public.admission_source_registry
    set workflow_stage = 'published', fields = v_fields, last_attempt_at = v_now,
        last_checked_at = v_now, source_fingerprint_at = v_now,
        failed_at = null, updated_at = v_now
    where id = p_registry_id;
    insert into public.admission_source_checks (
      run_id, registry_id, actor, method, outcome, candidate_snapshot,
      notes, checked_at, published_at
    ) values (
      v_workflow_id, p_registry_id, p_actor, 'automatic', 'unchanged',
      jsonb_build_object('sourceFingerprint', p_fingerprint), p_notes, v_now, v_registry.published_at
    );
    return jsonb_build_object(
      'registryId', p_registry_id, 'workflowId', v_workflow_id, 'status', 'unchanged'
    );
  end if;

  update public.admission_source_registry
  set workflow_stage = 'change_detected', last_attempt_at = v_now,
      change_detected_at = v_now, changed_fields = v_allowed_fields,
      source_fingerprint_at = v_now, updated_at = v_now
  where id = p_registry_id;
  insert into public.admission_source_checks (
    run_id, registry_id, actor, method, outcome, changed_fields,
    candidate_snapshot, notes, checked_at
  ) values (
    v_workflow_id, p_registry_id, p_actor, 'automatic', 'source_changed',
    v_allowed_fields, jsonb_build_object(
      'previousSourceFingerprint', v_registry.source_fingerprint,
      'sourceFingerprint', p_fingerprint
    ), p_notes, v_now
  );
  return jsonb_build_object(
    'registryId', p_registry_id, 'workflowId', v_workflow_id, 'status', 'change_detected'
  );
end;
$$;

create or replace function public.admission_registry_record_failure(
  p_registry_id uuid,
  p_notes text default null,
  p_actor text default 'cron'
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_registry public.admission_source_registry%rowtype;
  v_workflow_id uuid := gen_random_uuid();
  v_now timestamptz := clock_timestamp();
begin
  if p_actor <> 'cron' then
    raise exception 'invalid_actor' using errcode = '22023';
  end if;
  if p_notes is not null and char_length(p_notes) > 2000 then
    raise exception 'invalid_notes' using errcode = '22023';
  end if;
  select * into v_registry
  from public.admission_source_registry
  where id = p_registry_id
  for update;
  if not found then
    raise exception 'registry_not_found' using errcode = 'P0002';
  end if;
  if v_registry.check_method not in ('automatic', 'hybrid')
    or v_registry.workflow_stage not in ('official_source', 'published', 'check_failed')
  then
    raise exception 'automatic_check_not_allowed' using errcode = 'P0001';
  end if;
  update public.admission_source_registry
  set workflow_stage = 'check_failed', last_attempt_at = v_now,
      failed_at = v_now, updated_at = v_now
  where id = p_registry_id;
  insert into public.admission_source_checks (
    run_id, registry_id, actor, method, outcome, notes, checked_at
  ) values (
    v_workflow_id, p_registry_id, p_actor, 'automatic', 'failed', p_notes, v_now
  );
  return jsonb_build_object(
    'registryId', p_registry_id, 'workflowId', v_workflow_id, 'status', 'check_failed'
  );
end;
$$;

revoke all on function public.admission_registry_transition(text, uuid, uuid, jsonb, text, text)
  from public, anon, authenticated;
revoke all on function public.admission_registry_record_fingerprint(uuid, text, text, text)
  from public, anon, authenticated;
revoke all on function public.admission_registry_record_failure(uuid, text, text)
  from public, anon, authenticated;

grant execute on function public.admission_registry_transition(text, uuid, uuid, jsonb, text, text)
  to service_role;
grant execute on function public.admission_registry_record_fingerprint(uuid, text, text, text)
  to service_role;
grant execute on function public.admission_registry_record_failure(uuid, text, text)
  to service_role;
