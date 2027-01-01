-- Read-only personal tokens for Protheon calendar access (#52).
-- Only SHA-256 hashes are stored; raw tokens are shown once at creation.

create table public.calendar_read_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  token_hash text not null unique,
  label text not null default 'Protheon',
  created_at timestamptz not null default now(),
  last_used_at timestamptz,
  constraint calendar_read_tokens_hash_valid
    check (token_hash ~ '^[0-9a-f]{64}$'),
  constraint calendar_read_tokens_label_valid
    check (char_length(btrim(label)) between 1 and 80)
);

create index calendar_read_tokens_owner_idx
  on public.calendar_read_tokens (user_id, created_at desc);

alter table public.calendar_read_tokens enable row level security;

revoke all on table public.calendar_read_tokens from anon, authenticated;
grant select, insert, delete on table public.calendar_read_tokens to authenticated;

create policy "calendar_read_tokens_select_own"
on public.calendar_read_tokens
for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "calendar_read_tokens_insert_own"
on public.calendar_read_tokens
for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "calendar_read_tokens_delete_own"
on public.calendar_read_tokens
for delete
to authenticated
using ((select auth.uid()) = user_id);

-- Read-only RPC callable with a bearer token (no service role key required).
-- Returns at most 21 rows (title, due_date, due_time, event_type, completed) so the caller can detect truncation at 20.
create or replace function public.read_calendar_by_token(
  p_token text,
  p_start date,
  p_end date
)
returns table (
  due_date date,
  due_time time without time zone,
  title text,
  event_type text,
  completed boolean
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_hash text;
  v_token_id uuid;
  v_user_id uuid;
begin
  if p_token is null or char_length(p_token) < 16 or char_length(p_token) > 256 then
    raise exception 'invalid_token' using errcode = 'P0001';
  end if;
  if p_start is null or p_end is null or p_end < p_start or (p_end - p_start) > 30 then
    raise exception 'invalid_range' using errcode = 'P0002';
  end if;

  v_hash := encode(pg_catalog.sha256(pg_catalog.convert_to(p_token, 'UTF8')), 'hex');

  select t.id, t.user_id
    into v_token_id, v_user_id
  from public.calendar_read_tokens as t
  where t.token_hash = v_hash
  limit 1;

  if v_user_id is null then
    raise exception 'invalid_token' using errcode = 'P0001';
  end if;

  update public.calendar_read_tokens
    set last_used_at = now()
  where id = v_token_id;

  return query
  select
    tasks.due_date,
    tasks.due_time,
    left(tasks.title, 200) as title,
    tasks.event_type,
    tasks.completed
  from public.tasks as tasks
  where tasks.user_id = v_user_id
    and tasks.due_date >= p_start
    and tasks.due_date <= p_end
  order by tasks.due_date asc, tasks.due_time asc nulls first, tasks.created_at asc
  limit 21;
end;
$$;

revoke all on function public.read_calendar_by_token(text, date, date) from public;
grant execute on function public.read_calendar_by_token(text, date, date) to anon, authenticated;
