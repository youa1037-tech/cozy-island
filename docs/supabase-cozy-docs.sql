-- 포근한 섬 마을 · 깃허브 페이지판 공유 저장
-- Supabase 대시보드 → SQL Editor → New query 에 전부 붙여 넣고 Run (한 번만)
-- 표는 바로 못 읽고 못 쓰게 막고(RLS, 정책 없음), 아래 함수 4개로만 다룸

create table if not exists public.cozy_docs (
  path         text primary key,
  data         jsonb,
  lease_holder text,
  lease_until  timestamptz,
  updated_at   timestamptz not null default now()
);
alter table public.cozy_docs enable row level security;
revoke all on table public.cozy_docs from anon, authenticated;

-- 허용 경로: 섬 문서(main·seats·live)와 기기별 '내 섬' 표시
create or replace function public.cozy_ok(p text) returns boolean
language sql immutable as $$
  select p ~ '^(islands/[A-Z0-9]{5,6}/parts/(main|seats|live)|members/[A-Za-z0-9_-]{6,48})$'
$$;

create or replace function public.cozy_get(p text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r public.cozy_docs;
begin
  if not public.cozy_ok(p) then return null; end if;
  select * into r from public.cozy_docs where path = p;
  if not found then return null; end if;
  return jsonb_build_object(
    'data', r.data,
    'lease', case when r.lease_until > now()
                  then jsonb_build_object('holder', r.lease_holder, 'until', floor(extract(epoch from r.lease_until) * 1000))
                  else null end);
end $$;

create or replace function public.cozy_set(p text, d jsonb) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if not public.cozy_ok(p) then raise exception 'bad_path'; end if;
  if octet_length(d::text) > 400000 then raise exception 'too_big'; end if;
  insert into public.cozy_docs (path, data, updated_at) values (p, d, now())
  on conflict (path) do update set data = excluded.data, updated_at = now();
  return true;
end $$;

create or replace function public.cozy_del(p text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if not public.cozy_ok(p) then raise exception 'bad_path'; end if;
  delete from public.cozy_docs where path = p;
  return true;
end $$;

-- 짧은 임대: 비었거나 만료됐거나 내 것이면 차지 (d를 주면 내용도 바꿈)
create or replace function public.cozy_acquire(p text, holder text, ttl_ms integer, d jsonb default null) returns boolean
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if not public.cozy_ok(p) then raise exception 'bad_path'; end if;
  if d is not null and octet_length(d::text) > 400000 then raise exception 'too_big'; end if;
  insert into public.cozy_docs (path, data, lease_holder, lease_until, updated_at)
  values (p, d, holder, now() + make_interval(secs => least(greatest(ttl_ms, 500), 120000) / 1000.0), now())
  on conflict (path) do update
    set lease_holder = excluded.lease_holder,
        lease_until  = excluded.lease_until,
        data         = coalesce(d, public.cozy_docs.data),
        updated_at   = now()
    where public.cozy_docs.lease_until is null
       or public.cozy_docs.lease_until < now()
       or public.cozy_docs.lease_holder = holder;
  get diagnostics n = row_count;
  return n > 0;
end $$;

revoke all on function public.cozy_get(text), public.cozy_set(text, jsonb), public.cozy_del(text), public.cozy_acquire(text, text, integer, jsonb) from public;
grant execute on function public.cozy_get(text), public.cozy_set(text, jsonb), public.cozy_del(text), public.cozy_acquire(text, text, integer, jsonb) to anon, authenticated;
