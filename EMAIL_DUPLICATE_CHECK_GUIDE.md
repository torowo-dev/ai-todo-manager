# 이메일 중복 검증 기능 구현 완료 ✅

## 📋 개요

이제 회원가입 시 **데이터베이스에서 이메일 중복을 먼저 검증**합니다.

기존에 가입된 이메일로 재가입을 시도하면:

```
❌ 이미 가입된 이메일입니다. 다른 계정으로 가입을 부탁드립니다.

────────────────────────────────
→ 로그인 페이지로 이동
```

---

## 🔧 구현 내용

### 1. 데이터베이스 함수 추가 (`schema.sql`)

```sql
/**
 * 이메일이 이미 등록되어 있는지 확인하는 함수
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

-- 인증되지 않은 사용자도 호출 가능
grant execute on function public.check_email_exists(text) to anon, authenticated;
```

### 2. 회원가입 프로세스 개선

```typescript
// ✅ 1단계: 데이터베이스에서 이메일 중복 검증
const { data: emailExists } = await supabase.rpc(
  'check_email_exists',
  { check_email: values.email }
);

if (emailExists === true) {
  throw new Error('이미 가입된 이메일입니다. 다른 계정으로 가입을 부탁드립니다.');
}

// ✅ 2단계: Supabase Auth 회원가입
const { data, error } = await supabase.auth.signUp({
  email: values.email,
  password: values.password,
});

// ✅ 3단계: 결과 검증
if (!data.user) {
  throw new Error('이미 가입된 이메일입니다. 다른 계정으로 가입을 부탁드립니다.');
}
```

---

## 🚀 설정 방법

### ⚠️ 중요: 데이터베이스 함수 실행 필수

이 기능이 작동하려면 **Supabase 데이터베이스에 함수를 추가**해야 합니다.

### 단계별 설정

#### 1️⃣ Supabase 대시보드 접속

1. https://supabase.com 로그인
2. 프로젝트 선택
3. 왼쪽 메뉴에서 **"SQL Editor"** 클릭

#### 2️⃣ SQL 함수 실행

1. **"New query"** 버튼 클릭
2. 아래 SQL 코드 복사 & 붙여넣기:

```sql
-- 이메일 중복 확인 함수 생성
create or replace function public.check_email_exists(check_email text)
returns boolean as $$
declare
  email_count integer;
begin
  select count(*) into email_count
  from auth.users
  where email = check_email;
  
  return email_count > 0;
end;
$$ language plpgsql security definer;

-- 권한 부여 (회원가입 전 사용자도 호출 가능)
grant execute on function public.check_email_exists(text) to anon, authenticated;
```

3. **"Run"** 버튼 클릭 (또는 `Ctrl + Enter`)
4. ✅ `Success. No rows returned` 메시지 확인

#### 3️⃣ 함수 테스트 (선택사항)

테스트 쿼리 실행:

```sql
-- 테스트 1: 존재하지 않는 이메일 (결과: false)
select public.check_email_exists('notexist@example.com');

-- 테스트 2: 이미 가입한 이메일 (결과: true)
select public.check_email_exists('your-email@example.com');
```

---

## 🧪 동작 흐름

```
사용자가 회원가입 폼 작성
    ↓
이메일: test@example.com
비밀번호: ******
    ↓
"회원가입" 버튼 클릭
    ↓
┌─────────────────────────────────┐
│ 1️⃣ 데이터베이스 중복 검증       │
│ check_email_exists 함수 호출     │
└─────────────────────────────────┘
    ↓
    ├─ true (이미 존재) → ❌ 에러 표시
    │   "이미 가입된 이메일입니다. 다른 계정으로 가입을 부탁드립니다."
    │
    └─ false (사용 가능) → 계속 진행
           ↓
    ┌─────────────────────────────────┐
    │ 2️⃣ Supabase Auth 회원가입       │
    │ supabase.auth.signUp 호출        │
    └─────────────────────────────────┘
           ↓
    ┌─────────────────────────────────┐
    │ 3️⃣ 결과 검증                    │
    │ user 생성 확인                   │
    └─────────────────────────────────┘
           ↓
       ✅ 회원가입 성공
```

---

## 📊 테스트 시나리오

### Scenario 1: 새로운 이메일로 가입

```
1. 회원가입 페이지 접속
2. 이메일: newuser@example.com (새로운 이메일)
3. 비밀번호 입력
4. "회원가입" 버튼 클릭
   ↓
✅ check_email_exists → false
✅ signUp 진행
✅ "회원가입이 완료되었습니다!" 메시지
```

### Scenario 2: 이미 가입된 이메일로 재가입 시도

```
1. 회원가입 페이지 접속
2. 이메일: existing@example.com (이미 가입된 이메일)
3. 비밀번호 입력
4. "회원가입" 버튼 클릭
   ↓
❌ check_email_exists → true
❌ "이미 가입된 이메일입니다. 다른 계정으로 가입을 부탁드립니다."
❌ "→ 로그인 페이지로 이동" 링크 표시
❌ signUp 호출 안 됨 (데이터베이스 검증에서 차단)
```

### Scenario 3: 함수가 없는 경우 (폴백)

```
1. 회원가입 시도
   ↓
⚠️ check_email_exists 함수 없음
⚠️ 경고 로그: "이메일 중복 확인 실패"
✅ 계속 진행 (기존 방식)
✅ signUp 호출
✅ Supabase의 기본 중복 체크에 의존
```

---

## 🔍 에러 메시지

### 중복 이메일 감지 시

```
❌ 이미 가입된 이메일입니다. 다른 계정으로 가입을 부탁드립니다.

────────────────────────────────
→ 로그인 페이지로 이동
```

### 함수가 없는 경우 (콘솔)

```
⚠️ 이메일 중복 확인 실패: Could not find the function public.check_email_exists
```

이 경우에도 회원가입은 계속 진행되며, Supabase의 기본 중복 체크가 작동합니다.

---

## 📋 수정된 파일

### 1. `schema.sql`
- ✅ `check_email_exists` 함수 추가
- ✅ `anon`, `authenticated` 역할에 권한 부여

### 2. `app/signup/page.tsx`
- ✅ 회원가입 전 `check_email_exists` RPC 호출
- ✅ 중복 감지 시 명확한 에러 메시지
- ✅ 에러 메시지 변환 함수 업데이트
- ✅ 로그인 링크 조건 업데이트

---

## 🎯 장점

### 1. **확실한 중복 검증**
- Supabase의 모호한 응답에 의존하지 않음
- 데이터베이스에서 직접 확인

### 2. **명확한 에러 메시지**
- "이미 가입된 이메일입니다. 다른 계정으로 가입을 부탁드립니다."
- 사용자가 무엇을 해야 하는지 명확함

### 3. **불필요한 API 호출 방지**
- 중복 이메일은 `signUp` 호출 전에 차단
- 서버 부하 감소

### 4. **안전한 폴백**
- 함수가 없어도 기존 방식으로 작동
- 점진적 업그레이드 가능

---

## 💡 트러블슈팅

### 문제 1: "Could not find the function" 에러

**원인**: `check_email_exists` 함수가 데이터베이스에 없음

**해결**:
1. Supabase SQL Editor 접속
2. 위의 SQL 함수 실행
3. `Success` 메시지 확인

### 문제 2: 여전히 중복 가입이 됨

**원인**: 함수 권한 문제

**해결**:
```sql
-- 권한 재부여
grant execute on function public.check_email_exists(text) to anon, authenticated;
```

### 문제 3: 함수는 있는데 항상 false 반환

**원인**: auth.users 테이블 접근 권한 문제

**해결**:
함수를 `security definer`로 생성했는지 확인:
```sql
create or replace function public.check_email_exists(check_email text)
returns boolean as $$
...
$$ language plpgsql security definer;  -- 👈 이 부분 확인
```

---

## 🎉 완료!

**이제 회원가입 시 데이터베이스에서 이메일 중복을 확실하게 검증합니다!**

1. ✅ 데이터베이스 함수 생성 (`check_email_exists`)
2. ✅ 회원가입 전 중복 검증
3. ✅ 명확한 에러 메시지
4. ✅ 로그인 페이지 링크 제공

---

## 📝 다음 단계

### 필수
- [ ] Supabase SQL Editor에서 함수 실행
- [ ] 기존 이메일로 재가입 테스트
- [ ] 새 이메일로 정상 가입 테스트

### 선택사항
- [ ] 함수 성능 모니터링
- [ ] 에러 로그 분석
- [ ] 사용자 피드백 수집

---

**설정 완료 후 바로 테스트해보세요!** 🚀
