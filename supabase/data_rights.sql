-- Apply manually in the intended Supabase project after reviewing the migration.
-- No client or deployment command applies this migration automatically.
-- Requests contain no free text or duplicate contact data. To contact the
-- requester, an authorised operator resolves user_id through Supabase Auth.
create table if not exists public.privacy_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null default 'deletion' check (kind = 'deletion'),
  status text not null default 'pending'
    check (status in ('pending', 'processing', 'completed', 'rejected')),
  requested_at timestamptz not null default now(),
  completed_at timestamptz
);

-- Also makes retried/concurrent submissions idempotent across server instances.
create unique index if not exists privacy_requests_one_open_deletion
  on public.privacy_requests (user_id)
  where kind = 'deletion' and status in ('pending', 'processing');
create index if not exists privacy_requests_owner_created
  on public.privacy_requests (user_id, requested_at desc);

alter table public.privacy_requests enable row level security;
revoke all on public.privacy_requests from public, anon, authenticated;
grant select on public.privacy_requests to authenticated;
grant insert (user_id, kind) on public.privacy_requests to authenticated;
grant all on public.privacy_requests to service_role;

-- Replace all policies on this dedicated queue, including any permissive
-- policies left by an earlier installation. PostgreSQL otherwise ORs them.
do $$
declare existing_policy record;
begin
  for existing_policy in
    select policyname from pg_policies
    where schemaname = 'public' and tablename = 'privacy_requests'
  loop
    execute format('drop policy %I on public.privacy_requests', existing_policy.policyname);
  end loop;
end $$;

create policy "users read own privacy requests" on public.privacy_requests
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "users submit own deletion requests" on public.privacy_requests
  for insert to authenticated
  with check ((select auth.uid()) = user_id and kind = 'deletion' and status = 'pending' and completed_at is null);

comment on table public.privacy_requests is
  'Authenticated deletion requests awaiting an authorised operator. No automatic erasure or service-role key in the client.';

-- FULFILMENT RUNBOOK (an operator action, not browser code):
-- 1. Monitor pending requests and identify the account by its verified UUID.
--    Apply the statutory deadline for the relevant jurisdiction. Do not demand
--    acceptance of a newer privacy policy or extra identity documents by default.
-- 2. A privileged, audited operator marks the request processing. Never grant
--    authenticated clients UPDATE or DELETE access to this table.
-- 3. Resolve justified legal retention, processors, uploaded objects and backup
--    retention. A database request being accepted does not mean data is erased.
-- 4. Erase the account with the supported Supabase Auth administrator workflow.
--    The profiles, admission_routes, portfolios, admission_data_reports and this queue cascade on Auth
--    user deletion; verify this in staging before using it in production.
--    If an account must remain, erase relevant personal records and mark the
--    request completed only after the scoped work and processor work finish.
-- 5. Notify the requester through their existing verified contact before account
--    erasure, and record only the minimal justified audit trail in a restricted
--    operator system. Do not retain request PII indefinitely or claim backups
--    disappear immediately. Do not put service-role credentials in VITE_* vars.
