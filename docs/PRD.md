# PRD: AI 기반 할 일 관리(To‑Do) 웹앱 (Next.js + Supabase + Gemini)
문서 버전: v1.0  
작성일: 2026-01-25 (KST)  
작성자: 제품/개발 공동(초안)  
대상: PO, FE/BE 개발자, 디자이너, QA  
형식: 개발 즉시 착수 가능한 수준(요구사항/화면/데이터/기술 설계 포함)

---

## 0. 문서 범위와 원칙
- 본 PRD는 **MVP(필수 기능)**을 기준으로 작성하며, “이후 확장” 항목은 **차기 릴리스**로 분리합니다.
- 날짜/시간은 기본적으로 **Asia/Seoul (KST)** 를 기준으로 표시·입력하며, DB에는 **UTC 기반 timestamptz** 로 저장합니다.
- AI 기능은 “자동 생성”이 아니라 **제안 → 사용자 확인(Confirm) → 저장** 흐름을 기본 원칙으로 합니다(오작동/환각 대응).

---

## 1. 제품 개요
### 1.1 문제 정의
- 사용자는 일정/업무/학습 할 일을 빠르게 기록하고, 우선순위와 마감일에 따라 관리하고 싶습니다.
- 자연어 입력(예: “내일 오전 10시 팀 회의 준비”)을 구조화하기 어려워 기록 비용이 높습니다.
- 여러 할 일을 한눈에 파악하고(요약), 완료율을 개선하기 위한 피드백(분석)이 부족합니다.

### 1.2 제품 해결책(제안 가치)
- Supabase Auth 기반 로그인으로 개인 데이터를 분리/보호
- 할 일 CRUD + 검색/필터/정렬로 빠른 실행 관리
- AI가 자연어를 **구조화된 To‑Do 데이터**로 변환하여 입력 비용을 낮춤
- AI 요약/분석으로 오늘/이번 주 작업 상태를 간단히 이해

### 1.3 목표(Goal)
- 사용자가 1분 내로 할 일 3개 이상을 등록할 수 있게 한다.
- 사용자가 오늘 해야 할 일(우선순위/마감일 기반)을 빠르게 확인하고, 완료율을 높인다.
- AI 기능 사용 시, 생성/요약 결과에 대한 **사용자 수정/확인 UX**로 신뢰를 확보한다.

### 1.4 비목표(Non‑Goal, MVP 제외)
- 팀/공유/협업(다자) 기능
- 캘린더 동기화(Google/Outlook)
- 알림(푸시/이메일)
- 태그 무제한/복잡한 분류 체계(카테고리 고정 세트 중심)
- 고급 통계/차트(차기 릴리스에서 제공)

---

## 2. 사용자 및 사용 시나리오
### 2.1 핵심 사용자(Persona)
- 개인 사용자(직장인/학생)  
  - 빠른 기록(모바일/PC), 우선순위·마감일 중심 관리, 주간 리듬 점검(요약/분석) 필요

### 2.2 대표 사용자 스토리(User Stories)
1. (Auth) “내 이메일로 회원가입하고 로그인해서 내 할 일을 관리하고 싶다.”  
2. (CRUD) “할 일을 만들고/수정하고/완료 처리하고/삭제하고 싶다.”  
3. (탐색) “제목/설명으로 검색하고, 우선순위·카테고리·상태로 필터하고, 마감일순으로 정렬하고 싶다.”  
4. (AI 생성) “자연어로 입력하면 AI가 할 일로 구조화해 주고, 내가 확인 후 저장하고 싶다.”  
5. (AI 요약) “버튼 하나로 오늘/이번 주 진행 상황을 요약과 수치로 보고 싶다.”

---

## 3. 기능 요구사항(Functional Requirements)
### 3.1 사용자 인증(로그인/회원가입) — Supabase Auth
**요구사항**
- 이메일/비밀번호 회원가입
- 이메일 인증(선택: MVP에서는 옵션, 운영 환경에서는 권장)
- 로그인/로그아웃
- 비밀번호 재설정(Reset)
- 세션 유지(새로고침/재방문 시 로그인 유지)

**수용 기준(Acceptance Criteria)**
- 사용자가 회원가입 후 로그인하면 `/app`(메인)으로 이동한다.
- 로그아웃 시 세션이 제거되고 `/auth/login`으로 이동한다.
- 비밀번호 재설정 이메일을 발송하고, 링크를 통해 새 비밀번호 설정이 가능하다.

**에러/예외**
- 잘못된 이메일 형식/약한 비밀번호/중복 이메일
- 로그인 실패(비밀번호 오류)
- 이메일 인증 미완료 사용자 처리(UX 안내)

---

### 3.2 할 일 관리(CRUD)
#### 3.2.1 To‑Do 데이터 필드(MVP)
- `title` (필수, 1~120자)
- `description` (선택, 최대 2,000자)
- `created_date` (서버 생성, timestamptz)
- `due_date` (선택, timestamptz; 입력 UI는 날짜+시간)
- `priority` (필수, `high|medium|low`)
- `category` (선택, 기본 세트: `업무|개인|학습` / 다중 선택 가능)
- `completed` (필수, boolean; 기본 false)

#### 3.2.2 동작 정의
- Create: 폼 입력 후 저장 → 목록 상단(또는 정렬 기준) 반영
- Read: 목록 조회(페이지 로드 및 필터/정렬 변경 시)
- Update: 제목/설명/마감/우선순위/카테고리/완료 상태 수정
- Delete: 삭제 확인 모달 후 삭제

**수용 기준**
- To‑Do 생성 시 `created_date`는 서버 기준으로 자동 부여된다.
- `completed=true`로 변경 시 UI에서 완료 표시(예: 체크/취소선)되고 “완료” 필터에 포함된다.
- 삭제는 되돌리기(Undo) 없이 즉시 반영(MVP). (차기: 휴지통/복구)

**검증(Validation)**
- title 비어있으면 저장 불가, 에러 메시지 노출
- due_date는 과거일 수 있으나(과거 회고 입력), “지연” 판정 로직에 반영
- category는 허용된 값만 저장(체크박스 UI로 제한)

---

### 3.3 검색/필터/정렬
#### 3.3.1 검색(Search)
- 검색 대상: `title`, `description`
- 검색 방식(MVP): 부분 문자열 검색(ILIKE) + 간단 하이라이트(선택)
- 성능 개선(권장): Postgres Full‑Text Search(tsvector) 인덱스(아래 7장 참고)

#### 3.3.2 필터(Filter)
- 우선순위: 높음/중간/낮음(다중 선택 가능)
- 카테고리: 업무/개인/학습(다중 선택 가능)
- 진행 상태:  
  - 진행 중: `completed=false` AND (due_date is null OR due_date >= now)  
  - 완료: `completed=true`  
  - 지연: `completed=false` AND due_date < now

#### 3.3.3 정렬(Sort)
- 우선순위순: high → medium → low
- 마감일순: due_date ASC (nulls last)
- 생성일순: created_date DESC(최신 우선)

**수용 기준**
- 검색어 입력 후 Enter 또는 디바운스(300ms)로 목록이 갱신된다.
- 필터/정렬 변경 시 URL querystring에 반영되어(예: `?q=...&p=high,medium&sort=due`) 새로고침해도 동일 상태 유지.
- 필터 결과 0개일 때 빈 상태(empty state) UI를 제공한다.

---

### 3.4 AI 할 일 생성(AI Parse → Structured To‑Do)
#### 3.4.1 목적
- 자연어 입력을 To‑Do 필드로 구조화하여 입력 비용을 최소화한다.

#### 3.4.2 사용자 경험(UX)
1. 사용자는 “AI로 할 일 만들기” 입력창에 자연어 문장을 입력한다.
2. “분석” 버튼 클릭 → 로딩 상태 표시(스피너/진행 문구)
3. AI 결과(JSON)를 사람이 읽기 쉬운 폼으로 **프리뷰**(필드별) 표시
4. 사용자는 필드를 수정할 수 있고, “저장”을 누르면 실제 To‑Do로 생성된다.

> 원칙: AI 결과는 저장 전까지 DB에 기록하지 않는다.

#### 3.4.3 입력/출력 스키마(계약)
**입력**
- 자연어 문자열 `prompt`
- 사용자 로케일: `ko-KR`
- 기준 시간: 서버 now(KST 표시, DB는 UTC)

**출력(예시)**
```json
{
  "title": "팀 회의 준비",
  "description": "내일 오전 10시에 있을 팀 회의를 위해 자료 작성하기",
  "created_date": "YYYY-MM-DDTHH:MM:SS+09:00",
  "due_date": "YYYY-MM-DDT10:00:00+09:00",
  "priority": "high",
  "category": ["업무"],
  "completed": false
}
```

**출력 규칙**
- `title`은 짧고 행동 중심(명사구/동사구)
- `description`은 1~3문장, 구체적 작업 포함
- `created_date`는 서버 now를 그대로 사용(또는 서버에서 override)
- `due_date`는 자연어에 포함된 날짜/시간을 해석하되, 불명확하면 null
- `priority`는 문장 뉘앙스(긴급/중요/마감)로 추정하되, 불명확하면 `medium`
- `category`는 허용 세트 내에서 0~N개, 불명확하면 빈 배열
- JSON은 **엄격한 스키마**로 검증(zod) 후 통과 시만 프리뷰

#### 3.4.4 실패/예외 처리
- AI 응답이 스키마 불일치 → “다시 시도” + 원문 유지
- 날짜 해석 불가 → due_date=null로 반환, 사용자에게 직접 선택 유도
- 긴 문장/복수 작업 포함 → 1개의 To‑Do만 생성(MVP), 차기: 다중 분해

**수용 기준**
- 사용자가 자연어 입력 후 AI 제안을 확인/수정하여 저장할 수 있다.
- AI 결과가 부정확해도 사용자 수정으로 정상 저장 가능하다.

---

### 3.5 AI 요약 및 분석(일일/주간)
#### 3.5.1 목적
- 사용자의 작업 현황을 압축해 보여주고 실행을 유도한다.

#### 3.5.2 트리거
- 메인 화면에서 “AI 요약” 버튼 클릭
- 선택 옵션: “오늘 요약”, “이번 주 요약” 탭/토글

#### 3.5.3 요약 콘텐츠 요구사항
**일일 요약**
- 오늘 완료한 항목 리스트(최대 10개, 나머지는 “외 N개”)
- 남은 작업(미완료) 중 due_date가 오늘인 항목 강조
- “지연” 항목 개수 및 대표 3개
- 간단 권장(예: “우선순위 high 중 마감 임박 2건 먼저 처리”)

**주간 요약**
- 이번 주 전체 할 일 수, 완료 수, 완료율(%)
- 카테고리별 분포(텍스트로, 차기 릴리스에서 차트)
- 우선순위별 미완료 개수
- 지연 항목 추이(이번 주 신규 지연 vs 해소 지연; 가능하면)

#### 3.5.4 데이터 산출(권장: 서버 집계 + AI 서술)
- **정량 값(카운트/완료율/분포)**은 서버에서 계산하여 AI에 전달(환각 방지)
- AI는 숫자를 바꾸지 않고, 해석/서술/권고만 생성

**수용 기준**
- 버튼 클릭 시 3~8초 내 결과를 표시(네트워크 환경에 따라 변동 가능)
- 요약에는 최소 1개의 “권장 행동” 문장이 포함된다.
- 민감 정보(이메일 등)는 요약 결과에 포함하지 않는다.

---

## 4. 화면 구성(IA) 및 상세 요구사항
> 기술 스택: Next.js(App Router) + Tailwind + shadcn/ui + Supabase + AI SDK(Gemini)

### 4.1 화면 1) 로그인/회원가입(`/auth/*`)
#### 4.1.1 로그인(`/auth/login`)
- 입력: 이메일, 비밀번호
- 버튼: 로그인, 회원가입 이동, 비밀번호 찾기
- 에러: 인증 실패 시 인라인 메시지

#### 4.1.2 회원가입(`/auth/signup`)
- 입력: 이메일, 비밀번호, 비밀번호 확인
- 버튼: 가입
- 안내: 이메일 인증(옵션) 문구

#### 4.1.3 비밀번호 재설정(`/auth/reset`)
- 이메일 입력 후 전송
- 확인 메시지 및 재전송

**UI 컴포넌트(shadcn)**
- `Card`, `Input`, `Button`, `Label`, `Alert`, `Separator`

---

### 4.2 화면 2) 할 일 관리 메인(`/app`)
#### 4.2.1 레이아웃
- 상단 헤더: 앱명, 사용자 메뉴(로그아웃)
- 좌측(또는 상단) 컨트롤 영역:
  - 검색 입력
  - 필터(우선순위/카테고리/상태) — `Popover` + `Checkbox`
  - 정렬 드롭다운 — `Select`
- 본문:
  - To‑Do 리스트(카드/테이블 형태)
  - 빈 상태 UI
- 우측(또는 상단) 액션:
  - “+ 새 할 일” 버튼
  - “AI로 할 일 만들기” 버튼/영역
  - “AI 요약” 버튼

#### 4.2.2 To‑Do 리스트 아이템 구성
- 좌측 체크박스: 완료 토글
- 제목(굵게), 우선순위 뱃지, 카테고리 뱃지
- due_date 표시(없으면 “마감 없음”)
- 지연이면 빨간 텍스트/아이콘(스타일은 디자인에서 결정)
- 메뉴: 수정, 삭제

#### 4.2.3 To‑Do 생성/수정 UI
- Modal(권장) 또는 별도 페이지
- 입력: title, description, due_date(date+time), priority, category(다중)
- 저장/취소

#### 4.2.4 AI 할 일 생성 UI
- Textarea + “분석” 버튼
- 결과 프리뷰(필드별)
- “저장” 버튼(실제 To‑Do로 생성)
- 실패 시 에러 메시지 + 재시도

#### 4.2.5 AI 요약 UI
- Modal 또는 우측 패널(Sheet)로 결과 표시
- 탭: 오늘/이번 주
- 결과: 요약 텍스트 + 정량 지표 카드(완료율 등)

---

### 4.3 (차기) 통계/분석(`/app/analytics`)
- 주간 활동량, 완료율, 카테고리별 통계 시각화(차트)
- 데이터 집계는 서버에서 수행
- MVP에서는 네비게이션만 숨김 처리(Feature flag)

---

## 5. 권한/정책(보안) 요구사항
### 5.1 데이터 접근
- 사용자는 **본인 To‑Do만** 조회/수정/삭제 가능해야 한다.
- Supabase Row Level Security(RLS) 필수 적용

### 5.2 AI 관련 보안
- 프롬프트에 사용자 식별정보(이메일 등) 포함 금지
- 요청당 최소 데이터만 전달(요약은 todo 필드만, user metadata 제외)
- 입력 검증 및 출력 스키마 검증(zod)로 안전성 확보
- 남용 방지: 사용자별 요청 rate limit(권장: IP + user_id 기준)

---

## 6. 기술 스택 및 아키텍처
### 6.1 프론트엔드
- Next.js (App Router)
- Tailwind CSS
- shadcn/ui
- 상태 관리: React state + URL query state(필터/정렬). 필요 시 Zustand(선택)
- 폼: React Hook Form + zod(권장)

### 6.2 백엔드/DB
- Supabase (PostgreSQL + Auth + Storage(향후) + Edge Functions(선택))
- RLS 정책으로 사용자 데이터 분리
- 데이터 접근: `@supabase/supabase-js` (Server Components/Route Handlers에서 사용)

### 6.3 AI
- Vercel AI SDK(또는 동등한 AI SDK) + Google Gemini API
- AI 호출은 서버(Route Handler)에서 수행(키 보호)
- 출력 JSON은 zod로 파싱 및 validate 후 응답

### 6.4 배포(권장)
- Vercel(Next.js) + Supabase(Managed Postgres)
- 환경변수:
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
  - `SUPABASE_SERVICE_ROLE_KEY` (서버 전용, 절대 public 노출 금지)
  - `GEMINI_API_KEY` (서버 전용)

---

## 7. 데이터 구조( Supabase / Postgres )
### 7.1 테이블: `users`
- Supabase Auth의 `auth.users` 사용
- 별도 `public.profiles` 테이블을 둘 수 있으나 MVP에서는 불필요(확장 시 추가)

### 7.2 테이블: `todos`
#### 7.2.1 스키마(권장)
| 컬럼 | 타입 | 제약/기본값 | 설명 |
|---|---|---|---|
| id | uuid | PK, default gen_random_uuid() | To‑Do ID |
| user_id | uuid | NOT NULL, FK → auth.users.id | 소유자 |
| title | text | NOT NULL, length 1~120 | 제목 |
| description | text | NULL | 설명 |
| created_date | timestamptz | NOT NULL, default now() | 생성일(서버) |
| due_date | timestamptz | NULL | 마감일 |
| priority | text | NOT NULL, check in ('high','medium','low') | 우선순위 |
| category | text[] | NULL, check subset of allowed | 카테고리(다중) |
| completed | boolean | NOT NULL, default false | 완료 여부 |
| updated_at | timestamptz | NOT NULL, default now() | 수정일 |
| completed_at | timestamptz | NULL | 완료 처리 시각(선택) |

#### 7.2.2 인덱스(권장)
- `(user_id, created_date desc)`
- `(user_id, due_date asc)`
- `(user_id, completed)`
- 검색 최적화(선택):
  - `tsv` 생성 컬럼 + GIN index  
  - 예: `to_tsvector('simple', coalesce(title,'') || ' ' || coalesce(description,''))`

#### 7.2.3 상태 판정 로직(쿼리/뷰)
- `status`는 저장 컬럼이 아니라 계산 값(권장)
  - 완료: completed=true
  - 지연: completed=false AND due_date < now()
  - 진행 중: completed=false AND (due_date is null OR due_date >= now())

필요 시 뷰 생성:
- `public.todo_view` : todos + computed status

#### 7.2.4 RLS 정책(필수)
- Enable RLS on `public.todos`
- 정책 예시
  - SELECT: `auth.uid() = user_id`
  - INSERT: `auth.uid() = user_id`
  - UPDATE: `auth.uid() = user_id`
  - DELETE: `auth.uid() = user_id`

---

## 8. API/라우트 설계(Next.js App Router 기준)
> 실제 구현은 Route Handlers(`/app/api/*`) 또는 Server Actions를 사용합니다. 아래는 권장 계약입니다.

### 8.1 To‑Do CRUD
#### GET `/api/todos`
- Query
  - `q`: string (optional)
  - `priority`: comma list (optional) ex) `high,medium`
  - `category`: comma list (optional) ex) `업무,학습`
  - `status`: one of `in_progress|completed|overdue` (optional)
  - `sort`: one of `priority|due|created` (default `created`)
  - `order`: `asc|desc` (optional, sort에 따라 기본값 적용)
- Response: `{ items: Todo[], total: number }`

#### POST `/api/todos`
- Body: `title, description?, due_date?, priority, category?, completed?`
- Response: created Todo

#### PATCH `/api/todos/:id`
- Body: 수정 필드 partial
- Response: updated Todo

#### DELETE `/api/todos/:id`
- Response: `{ ok: true }`

### 8.2 AI Parse
#### POST `/api/ai/parse-todo`
- Body: `{ prompt: string }`
- Response: `{ suggestion: TodoSuggestion }`
- 서버에서 `created_date`는 now로 override 권장

### 8.3 AI Summary
#### POST `/api/ai/summary`
- Body: `{ range: 'daily' | 'weekly' }`
- 서버에서 집계 데이터(숫자) 계산 후 AI에 전달
- Response:  
  ```json
  {
    "metrics": { "total": 12, "completed": 7, "completion_rate": 0.58, "overdue": 2, "by_category": {"업무": 5, "개인": 4, "학습": 3} },
    "summary": "…자연어 요약…",
    "highlights": ["…", "…"]
  }
  ```

---

## 9. AI 프롬프트/스키마 설계(권장)
### 9.1 Parse 프롬프트(요지)
- 시스템: “당신은 한국어 일정 문장을 구조화된 To‑Do JSON으로 변환한다. 스키마를 반드시 준수한다.”
- 입력: 사용자의 자연어 + 기준 시각(now, KST) + 허용 카테고리/우선순위
- 출력: JSON만(추가 텍스트 금지)

### 9.2 Summary 프롬프트(요지)
- 입력: 숫자 metrics(서버 계산) + 대표 항목(title/due/priority/status) 일부
- 출력: 요약 문단 + 권장 행동 1~3개

### 9.3 스키마 검증
- zod로 `TodoSuggestion` / `SummaryResponse` 검증
- 검증 실패 시: 안전한 에러 메시지 + 재시도 버튼

---

## 10. 비기능 요구사항(Non‑Functional Requirements)
### 10.1 성능
- To‑Do 목록 로드: 평균 1초 내(캐시/페이지네이션으로 개선 가능)
- AI 요청: 평균 3~8초 내 응답(모델/네트워크 영향)

### 10.2 가용성/신뢰성
- Supabase/배포 장애 시 사용자에게 명확한 오류/재시도 UX 제공
- DB 작업 실패 시 optimistic update 롤백

### 10.3 접근성(A11y)
- 폼 라벨/에러 메시지 연결
- 키보드 네비게이션(모달 포커스 트랩)

### 10.4 국제화(i18n)
- MVP: 한국어 UI 고정
- 확장: 다국어 리소스 분리 가능 구조(선택)

---

## 11. 에러 케이스 및 UX 규칙
- 네트워크 오류: “연결이 불안정합니다. 다시 시도해 주세요.” + 재시도 버튼
- DB 권한 오류(RLS): “권한이 없습니다.” (개발 중 콘솔 로그)
- 빈 목록: “할 일이 없습니다. 새 할 일을 추가해 보세요.”
- 검색 결과 없음: “조건에 맞는 할 일이 없습니다.” + 필터 초기화 버튼
- 삭제: Confirm 모달(“삭제하면 복구할 수 없습니다.”)

---

## 12. 테스트 계획(권장)
### 12.1 단위 테스트(Unit)
- To‑Do 필드 validation
- status 판정 로직(지연/진행/완료)
- 정렬 우선순위 매핑(high>medium>low)

### 12.2 통합 테스트(Integration)
- Supabase CRUD + RLS 정책 검증(다른 user_id로 접근 불가)
- 검색/필터/정렬 조합 시 API 응답 정확성

### 12.3 E2E(Playwright 권장)
- 회원가입 → 로그인 → To‑Do 생성 → 필터/정렬 → 완료 처리 → 삭제
- AI Parse: 프롬프트 입력 → 프리뷰 수정 → 저장
- AI Summary: 오늘/주간 요약 표시

---

## 13. 개발 마일스톤(예시, 2~4주 MVP)
1) 주 1: 프로젝트 셋업(Next.js/shadcn/Tailwind), Supabase 연결, Auth 플로우  
2) 주 2: To‑Do CRUD + RLS + 리스트 UI  
3) 주 3: 검색/필터/정렬 + URL 상태 동기화 + 에러/빈 상태  
4) 주 4: AI Parse + AI Summary + 테스트/E2E + 배포

---

## 14. 오픈 이슈(결정 필요)
- 이메일 인증을 MVP에 포함할지 여부(보안 vs UX)
- To‑Do 다중 생성(한 문장에서 여러 작업 분해) 지원 시점
- 통계 화면(차기 릴리스)의 지표 정의(주간/월간, streak 등)
- due_date 입력 UX(시간 선택 기본값: 09:00? 23:59?)

---

## 부록 A. 데이터 제약(카테고리) SQL 예시(참고)
> 운영/마이그레이션 시 Supabase SQL editor에서 적용

```sql
-- todos 테이블 예시(핵심만)
create table if not exists public.todos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  description text,
  created_date timestamptz not null default now(),
  due_date timestamptz,
  priority text not null check (priority in ('high','medium','low')),
  category text[],
  completed boolean not null default false,
  completed_at timestamptz,
  updated_at timestamptz not null default now()
);

-- category 허용값 제한(업무/개인/학습) - 배열이 허용셋의 부분집합인지 확인
alter table public.todos
  add constraint category_allowed
  check (category is null or category <@ array['업무','개인','학습']::text[]);

-- updated_at 자동 갱신(트리거는 선택)
```

## 부록 B. RLS 정책 SQL 예시(필수)
```sql
alter table public.todos enable row level security;

create policy "todos_select_own"
on public.todos for select
using (auth.uid() = user_id);

create policy "todos_insert_own"
on public.todos for insert
with check (auth.uid() = user_id);

create policy "todos_update_own"
on public.todos for update
using (auth.uid() = user_id);

create policy "todos_delete_own"
on public.todos for delete
using (auth.uid() = user_id);
```
