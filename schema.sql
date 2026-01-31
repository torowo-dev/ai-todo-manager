-- ============================================
-- AI 할 일 관리 웹앱 - Supabase Schema
-- 작성일: 2026-01-30
-- ============================================

-- ============================================
-- 1. public.users 테이블
-- auth.users와 1:1로 연결되는 사용자 프로필 테이블
-- ============================================
create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- users 테이블에 RLS 활성화
alter table public.users enable row level security;

-- users 정책: 자신의 프로필만 조회 가능
create policy "users_select_own"
on public.users for select
using (auth.uid() = id);

-- users 정책: 자신의 프로필만 수정 가능
create policy "users_update_own"
on public.users for update
using (auth.uid() = id);

-- users 정책: 회원가입 시 프로필 생성 가능
create policy "users_insert_own"
on public.users for insert
with check (auth.uid() = id);

-- ============================================
-- 2. public.todos 테이블
-- 각 사용자별 할 일 관리 테이블
-- ============================================
create table if not exists public.todos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  description text,
  created_date timestamptz not null default now(),
  due_date timestamptz,
  priority text not null check (priority in ('high', 'medium', 'low')),
  category text[],
  completed boolean not null default false,
  completed_at timestamptz,
  updated_at timestamptz not null default now()
);

-- category 허용값 제한 (업무/개인/학습)
-- 배열이 허용 세트의 부분집합인지 확인
alter table public.todos
  add constraint category_allowed
  check (category is null or category <@ array['업무', '개인', '학습']::text[]);

-- todos 테이블에 RLS 활성화
alter table public.todos enable row level security;

-- todos 정책: 자신의 할 일만 조회 가능
create policy "todos_select_own"
on public.todos for select
using (auth.uid() = user_id);

-- todos 정책: 자신의 할 일만 생성 가능
create policy "todos_insert_own"
on public.todos for insert
with check (auth.uid() = user_id);

-- todos 정책: 자신의 할 일만 수정 가능
create policy "todos_update_own"
on public.todos for update
using (auth.uid() = user_id);

-- todos 정책: 자신의 할 일만 삭제 가능
create policy "todos_delete_own"
on public.todos for delete
using (auth.uid() = user_id);

-- ============================================
-- 3. 인덱스 (성능 최적화)
-- ============================================

-- user_id와 created_date로 정렬된 조회 최적화
create index if not exists idx_todos_user_created 
on public.todos (user_id, created_date desc);

-- user_id와 due_date로 정렬된 조회 최적화
create index if not exists idx_todos_user_due 
on public.todos (user_id, due_date asc nulls last);

-- user_id와 completed 상태로 필터링 최적화
create index if not exists idx_todos_user_completed 
on public.todos (user_id, completed);

-- user_id와 priority로 필터링 최적화
create index if not exists idx_todos_user_priority 
on public.todos (user_id, priority);

-- ============================================
-- 4. 트리거 (자동 업데이트)
-- ============================================

-- updated_at 자동 갱신 함수
create or replace function public.update_updated_at_column()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- todos 테이블의 updated_at 자동 갱신 트리거
drop trigger if exists update_todos_updated_at on public.todos;
create trigger update_todos_updated_at
  before update on public.todos
  for each row
  execute function public.update_updated_at_column();

-- users 테이블의 updated_at 자동 갱신 트리거
drop trigger if exists update_users_updated_at on public.users;
create trigger update_users_updated_at
  before update on public.users
  for each row
  execute function public.update_updated_at_column();

-- completed_at 자동 설정 트리거
create or replace function public.set_completed_at()
returns trigger as $$
begin
  -- completed가 false → true로 변경되면 completed_at 설정
  if new.completed = true and (old.completed = false or old.completed is null) then
    new.completed_at = now();
  end if;
  
  -- completed가 true → false로 변경되면 completed_at 초기화
  if new.completed = false and old.completed = true then
    new.completed_at = null;
  end if;
  
  return new;
end;
$$ language plpgsql;

drop trigger if exists set_todos_completed_at on public.todos;
create trigger set_todos_completed_at
  before update on public.todos
  for each row
  execute function public.set_completed_at();

-- ============================================
-- 5. 뷰 (상태 판정 로직)
-- ============================================

-- 할 일 상태를 계산하는 뷰
create or replace view public.todos_with_status as
select
  t.*,
  case
    when t.completed = true then 'completed'
    when t.completed = false and t.due_date < now() then 'overdue'
    when t.completed = false and (t.due_date is null or t.due_date >= now()) then 'in_progress'
    else 'in_progress'
  end as status
from public.todos t;

-- ============================================
-- 6. 전체 텍스트 검색 최적화 (선택사항)
-- ============================================

-- 검색용 tsvector 컬럼 추가
alter table public.todos 
  add column if not exists search_vector tsvector
  generated always as (
    to_tsvector('simple', coalesce(title, '') || ' ' || coalesce(description, ''))
  ) stored;

-- 전체 텍스트 검색 인덱스
create index if not exists idx_todos_search 
on public.todos using gin(search_vector);

-- ============================================
-- 7. 회원가입 시 자동으로 users 테이블에 프로필 생성
-- ============================================

create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.users (id, email)
  values (new.id, new.email);
  return new;
end;
$$ language plpgsql security definer;

-- auth.users에 새 사용자가 생성되면 자동으로 public.users에도 생성
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- ============================================
-- 8. 환영 메시지 시스템 (선택사항)
-- ============================================

-- 사용자 환영 이벤트 로그 테이블
create table if not exists public.user_welcome_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  email text not null,
  welcome_email_sent boolean default false,
  welcome_email_sent_at timestamptz,
  created_at timestamptz not null default now()
);

-- user_welcome_events 인덱스
create index if not exists idx_welcome_events_user 
on public.user_welcome_events (user_id);

-- 환영 이벤트 생성 함수
create or replace function public.create_welcome_event()
returns trigger as $$
begin
  insert into public.user_welcome_events (user_id, email, welcome_email_sent)
  values (new.id, new.email, false);
  return new;
end;
$$ language plpgsql security definer;

-- 신규 사용자 생성 시 환영 이벤트 자동 생성
drop trigger if exists on_user_created_welcome_event on auth.users;
create trigger on_user_created_welcome_event
  after insert on auth.users
  for each row
  execute function public.create_welcome_event();

-- 환영 이메일 발송 기록 업데이트 함수 (API에서 호출용)
create or replace function public.mark_welcome_email_sent(user_email text)
returns void as $$
begin
  update public.user_welcome_events
  set 
    welcome_email_sent = true,
    welcome_email_sent_at = now()
  where email = user_email
    and welcome_email_sent = false;
end;
$$ language plpgsql security definer;

-- ============================================
-- 이메일 중복 확인 함수
-- ============================================

/**
 * 이메일이 이미 등록되어 있는지 확인하는 함수
 * @param check_email - 확인할 이메일 주소
 * @returns boolean - true면 이미 존재, false면 사용 가능
 */
create or replace function public.check_email_exists(check_email text)
returns boolean as $$
declare
  email_count integer;
begin
  -- auth.users 테이블에서 해당 이메일이 존재하는지 확인
  select count(*) into email_count
  from auth.users
  where email = check_email;
  
  return email_count > 0;
end;
$$ language plpgsql security definer;

-- 이 함수는 인증되지 않은 사용자도 호출 가능해야 함 (회원가입 전)
grant execute on function public.check_email_exists(text) to anon, authenticated;

-- ============================================
-- 스키마 생성 완료
-- ============================================

-- 확인 쿼리 (선택사항)
-- select * from public.users;
-- select * from public.todos;
-- select * from public.todos_with_status;
-- select * from public.user_welcome_events;
-- select public.check_email_exists('test@example.com');
