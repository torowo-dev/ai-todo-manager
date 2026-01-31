# 데이터베이스 설정 가이드

## 📋 개요

Supabase 데이터베이스에 필요한 테이블, 함수, 트리거를 설정하는 방법입니다.

---

## ⚠️ 현재 상태 확인

터미널에 다음과 같은 메시지가 표시되나요?

```
💡 환영 이메일 발송 기록 기능이 비활성화되어 있습니다.
   데이터베이스 기록을 원하시면 schema.sql을 Supabase에서 실행해주세요.
   (이 메시지는 기능에 영향을 주지 않습니다.)
```

이것은 **오류가 아니라 안내 메시지**입니다! 현재 상태:
- ✅ 회원가입 정상 작동
- ✅ 로그인 정상 작동
- ✅ 환영 이메일 발송 정상 작동 (콘솔 출력)
- ⚪ 데이터베이스 발송 기록만 비활성화 (선택사항)

**데이터베이스 기록이 필요 없다면 아무것도 하지 않아도 됩니다!**

---

## 🎯 데이터베이스 설정하기 (선택사항)

환영 이메일 발송 기록, 사용자 프로필, 할 일 관리 등 모든 기능을 사용하려면 데이터베이스를 설정해야 합니다.

### Step 1: schema.sql 파일 복사

프로젝트 루트의 `schema.sql` 파일 내용을 모두 복사하세요.

### Step 2: Supabase SQL Editor 열기

1. [Supabase Dashboard](https://supabase.com/dashboard) 접속
2. 프로젝트 선택
3. 좌측 메뉴에서 **🔧 SQL Editor** 클릭
4. **+ New query** 버튼 클릭

### Step 3: SQL 실행

1. 복사한 `schema.sql` 내용을 붙여넣기
2. 우측 하단의 **▶ Run** 버튼 클릭
3. 실행 완료 대기 (10-20초)

### Step 4: 성공 확인

실행이 완료되면 다음 메시지가 표시됩니다:

```
Success. No rows returned
```

---

## ✅ 생성되는 것들

### 테이블
- ✅ `public.users` - 사용자 프로필
- ✅ `public.todos` - 할 일 관리
- ✅ `public.user_welcome_events` - 환영 이메일 기록

### 함수 및 트리거
- ✅ 사용자 생성 시 자동 프로필 생성
- ✅ 환영 이벤트 자동 기록
- ✅ `updated_at` 자동 갱신
- ✅ `completed_at` 자동 설정

### 보안 (RLS)
- ✅ 모든 테이블에 Row Level Security 활성화
- ✅ 사용자는 자신의 데이터만 접근 가능

### 인덱스
- ✅ 성능 최적화를 위한 인덱스
- ✅ 전체 텍스트 검색 인덱스

### 뷰
- ✅ `todos_with_status` - 할 일 상태 자동 계산

---

## 🧪 테스트

### 1. 테이블 확인

Supabase Dashboard → **Table Editor**에서 다음 테이블들이 보이는지 확인:
- `users`
- `todos`
- `user_welcome_events`

### 2. 회원가입 테스트

1. 회원가입 진행
2. 터미널 확인
3. 이제 다음 메시지가 표시됩니다:

```
✅ 환영 이메일 발송 기록이 데이터베이스에 저장되었습니다.
```

### 3. 데이터베이스 확인

Supabase Dashboard → **Table Editor** → `user_welcome_events` 테이블:

```sql
select * from public.user_welcome_events
order by created_at desc;
```

회원가입한 사용자의 환영 이메일 기록이 저장되어 있어야 합니다.

---

## 🔧 오류 해결

### 오류 1: "permission denied"

**원인**: Supabase 프로젝트 권한 부족

**해결**:
1. 프로젝트 소유자 또는 관리자 계정으로 로그인
2. SQL Editor에서 다시 실행

### 오류 2: "already exists"

**원인**: 테이블이나 함수가 이미 존재

**해결**:
1. 정상입니다! 이미 설정되어 있습니다.
2. 특정 부분만 다시 실행하려면 해당 부분만 복사해서 실행

### 오류 3: "syntax error"

**원인**: SQL 일부만 복사했거나 잘못된 부분이 있음

**해결**:
1. `schema.sql` 파일 **전체**를 복사
2. 복사할 때 첫 줄부터 마지막 줄까지 모두 포함
3. 다시 붙여넣기 및 실행

---

## 📊 데이터베이스 구조

### ERD (Entity Relationship Diagram)

```
auth.users (Supabase 기본)
    ↓ (1:1)
public.users (프로필)
    ↓ (1:N)
public.todos (할 일)

auth.users
    ↓ (1:1)
public.user_welcome_events (환영 이메일 기록)
```

### 주요 관계

```sql
-- users 테이블
users.id → auth.users.id (1:1)

-- todos 테이블
todos.user_id → auth.users.id (N:1)

-- user_welcome_events 테이블
user_welcome_events.user_id → auth.users.id (1:1)
```

---

## 🔐 보안 설정 확인

### RLS 정책 확인

Supabase Dashboard → **Authentication** → **Policies**

각 테이블마다 다음 정책들이 있어야 합니다:

#### users 테이블
- ✅ `users_select_own` - 자신의 프로필 조회
- ✅ `users_update_own` - 자신의 프로필 수정
- ✅ `users_insert_own` - 프로필 생성

#### todos 테이블
- ✅ `todos_select_own` - 자신의 할 일 조회
- ✅ `todos_insert_own` - 할 일 생성
- ✅ `todos_update_own` - 할 일 수정
- ✅ `todos_delete_own` - 할 일 삭제

---

## 💡 선택사항

### 데이터베이스 백업

설정 후 백업을 만들어두는 것을 권장합니다:

1. Supabase Dashboard → **Database** → **Backups**
2. **Create backup** 클릭
3. 이름: "Initial setup"

### 샘플 데이터 추가

테스트용 할 일 데이터를 추가하려면:

```sql
-- 현재 로그인한 사용자의 ID 확인
select auth.uid();

-- 샘플 할 일 추가
insert into public.todos (user_id, title, priority, category)
values
  (auth.uid(), '프로젝트 기획서 작성', 'high', array['업무']),
  (auth.uid(), '운동하기', 'medium', array['개인']),
  (auth.uid(), 'Next.js 공부', 'high', array['학습']);
```

---

## 🎯 요약

### 필수 단계
1. ✅ `schema.sql` 내용 복사
2. ✅ Supabase SQL Editor에서 실행
3. ✅ 성공 확인

### 결과
- ✅ 모든 테이블 생성
- ✅ RLS 정책 설정
- ✅ 자동 트리거 설정
- ✅ 환영 이메일 기록 기능 활성화

### 확인 방법
```
회원가입 → 터미널 확인
"✅ 환영 이메일 발송 기록이 데이터베이스에 저장되었습니다."
```

---

## 🆘 도움이 필요하신가요?

### 일반적인 질문

**Q: 데이터베이스 설정을 안 해도 되나요?**  
A: 네! 회원가입과 로그인은 정상 작동합니다. 환영 이메일도 콘솔에 출력됩니다. 다만 할 일 관리 기능을 사용하려면 설정이 필요합니다.

**Q: 설정 후 기존 데이터는 어떻게 되나요?**  
A: 기존 회원가입 사용자는 그대로 유지됩니다. 설정 후 새로 가입하는 사용자부터 자동으로 프로필이 생성됩니다.

**Q: 실수로 잘못 실행했어요!**  
A: 대부분의 SQL은 `create table if not exists`를 사용하므로 여러 번 실행해도 안전합니다. 테이블을 삭제하고 싶다면:

```sql
-- 주의: 모든 데이터가 삭제됩니다!
drop table if exists public.user_welcome_events cascade;
drop table if exists public.todos cascade;
drop table if exists public.users cascade;
```

---

**데이터베이스 설정 없이도 앱은 정상 작동합니다!**  
필요할 때 언제든 설정할 수 있습니다. 🚀
