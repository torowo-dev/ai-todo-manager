# Gemini API 설정 가이드 🚀

AI 기반 자연어 할 일 생성 기능을 사용하기 위한 Gemini API 설정 가이드입니다.

---

## 📋 준비물

- Google 계정
- 5분의 시간

---

## 🔑 API 키 발급 (무료)

### 1️⃣ Google AI Studio 접속

**URL**: https://makersuite.google.com/app/apikey

또는

**URL**: https://aistudio.google.com/apikey

![Google AI Studio](https://ai.google.dev/static/site-assets/images/marketing/homepage-gemini-pro.png)

### 2️⃣ Google 계정으로 로그인

- Gmail 계정으로 로그인
- 처음 접속하면 약관 동의 필요

### 3️⃣ API 키 생성

#### 방법 A: 새 프로젝트에 키 생성

```
1. "Get API key" 버튼 클릭
2. "Create API key" 선택
3. "Create API key in new project" 클릭
4. API 키 자동 생성됨
```

#### 방법 B: 기존 Google Cloud 프로젝트 사용

```
1. "Get API key" 버튼 클릭
2. "Create API key" 선택  
3. "Create API key in existing project" 클릭
4. 프로젝트 선택
5. API 키 생성됨
```

### 4️⃣ API 키 복사

```
생성된 API 키:
AIzaSyABC123...xyz789

[Copy] 버튼 클릭하여 복사
```

⚠️ **중요**: API 키는 다시 확인할 수 없으므로 안전한 곳에 보관하세요!

---

## 💻 프로젝트 설정

### 1️⃣ .env.local 파일 생성

프로젝트 루트 디렉토리에 `.env.local` 파일 생성:

```bash
# Windows (PowerShell)
New-Item -ItemType File -Path .env.local

# Mac/Linux
touch .env.local
```

### 2️⃣ API 키 추가

`.env.local` 파일 내용:

```env
# Supabase (기존)
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_anon_key

# Gemini API (새로 추가)
GOOGLE_GENERATIVE_AI_API_KEY=AIzaSyABC123...xyz789
```

⚠️ **주의사항**:
- `AIzaSy`로 시작하는 전체 키를 복사
- 따옴표 없이 바로 입력
- 공백이나 줄바꿈 없이 한 줄로

### 3️⃣ 개발 서버 재시작

```bash
# 1. 현재 서버 중지 (Ctrl + C)

# 2. 서버 재시작
npm run dev
```

환경 변수는 **서버 재시작 후에만** 적용됩니다!

---

## ✅ 설정 확인

### 1️⃣ 브라우저에서 확인

```
1. http://localhost:3000 접속
2. 로그인
3. "새 할 일" 버튼 클릭
4. "AI로 입력" 탭이 보이는지 확인
5. 자연어 입력: "내일 오후 3시 회의"
6. "AI로 변환하기" 버튼 클릭
7. 자동으로 필드가 채워지는지 확인
```

### 2️⃣ 성공 예시

```
입력: "내일 오후 3시까지 중요한 팀 회의 준비하기"

↓ AI 변환 (2-3초)

자동 채워짐:
✅ 제목: "팀 회의 준비"
✅ 마감일: 2026-01-16 15:00
✅ 우선순위: 높음
✅ 카테고리: 업무
```

### 3️⃣ 실패 시 확인 사항

#### 에러: "AI 서비스가 설정되지 않았습니다"

**원인**: API 키가 `.env.local`에 없음

**해결**:
```bash
# .env.local 파일 확인
cat .env.local  # Mac/Linux
type .env.local  # Windows

# GOOGLE_GENERATIVE_AI_API_KEY 줄이 있는지 확인
# 없으면 추가 후 서버 재시작
```

#### 에러: "AI API 키가 올바르지 않습니다"

**원인**: API 키가 잘못됨

**해결**:
1. Google AI Studio에서 API 키 재확인
2. 키가 `AIzaSy`로 시작하는지 확인
3. 복사/붙여넣기 시 공백 확인
4. 새로운 API 키 발급 후 재시도

#### 에러: "AI 서비스 사용량을 초과했습니다"

**원인**: 무료 할당량 초과

**해결**:
1. 1분 후 재시도 (분당 60회 제한)
2. Google AI Studio에서 할당량 확인
3. 필요시 유료 플랜 고려

---

## 📊 무료 할당량

### Gemini 2.0 Flash (2024년 기준)

| 항목 | 무료 할당량 |
|------|------------|
| **분당 요청** | 60회 |
| **일일 요청** | 1,500회 |
| **월간 요청** | 무제한* |

*공정 사용 정책 적용

### 일반적인 사용량

```
예상 사용량:
- 하루 10개 할 일 생성 = 10회 요청
- 한 달 = 약 300회 요청

무료 할당량으로 충분합니다! ✅
```

---

## 🔒 보안 주의사항

### ⚠️ 하지 말아야 할 것

```bash
# ❌ GitHub에 커밋
git add .env.local

# ❌ 공개 저장소에 업로드
git push origin main

# ❌ 스크린샷 공유
# API 키가 보이는 화면 캡처

# ❌ 코드에 직접 작성
const apiKey = "AIzaSyABC123...";
```

### ✅ 해야 할 것

```bash
# ✅ .gitignore 확인
cat .gitignore
# .env.local이 포함되어 있는지 확인

# ✅ 환경 변수로만 사용
process.env.GOOGLE_GENERATIVE_AI_API_KEY

# ✅ 키가 노출되면 즉시 재발급
Google AI Studio → 키 삭제 → 새 키 생성
```

### 🛡️ .gitignore 확인

`.gitignore` 파일에 다음 내용이 있는지 확인:

```gitignore
# 환경 변수
.env
.env.local
.env*.local
```

---

## 🎯 사용 예시

### 예시 1: 업무 할 일

```
입력: "내일 오후 3시까지 중요한 프로젝트 발표 자료 준비"

AI 파싱 결과:
- 제목: "프로젝트 발표 자료 준비"
- 마감일: 2026-01-16
- 마감시간: 15:00
- 우선순위: 높음
- 카테고리: 업무
```

### 예시 2: 운동 계획

```
입력: "이번 주말 아침에 헬스장 가기"

AI 파싱 결과:
- 제목: "헬스장 가기"
- 마감일: 2026-01-18
- 마감시간: 09:00
- 우선순위: 보통
- 카테고리: 운동
```

### 예시 3: 학습 목표

```
입력: "다음주까지 천천히 Next.js 공부하기"

AI 파싱 결과:
- 제목: "Next.js 공부"
- 마감일: 2026-01-20
- 마감시간: 09:00
- 우선순위: 낮음
- 카테고리: 학습
```

---

## 🔧 트러블슈팅

### Q1: API 키를 어디서 확인하나요?

**A**: Google AI Studio (https://makersuite.google.com/app/apikey)
- 기존 키는 다시 볼 수 없습니다
- 새 키를 발급받아야 합니다

### Q2: 서버를 재시작했는데도 안 됩니다

**A**: 다음을 확인하세요:
```bash
# 1. .env.local 파일 위치 확인
# 프로젝트 루트 디렉토리에 있어야 함
ls -la | grep .env

# 2. 파일 내용 확인
cat .env.local

# 3. 키 형식 확인
# GOOGLE_GENERATIVE_AI_API_KEY=AIzaSy...
# (따옴표 없음, 공백 없음)

# 4. 터미널 완전히 종료 후 재시작
```

### Q3: "quota exceeded" 에러가 나요

**A**: 무료 할당량을 초과했습니다
```
해결 방법:
1. 1분 기다린 후 재시도 (분당 60회 제한)
2. 하루 1,500회를 초과했다면 내일 재시도
3. Google Cloud Console에서 할당량 확인
```

### Q4: 한국어가 잘 안 됩니다

**A**: Gemini 2.0 Flash는 한국어를 잘 지원합니다
```
개선 방법:
1. 더 구체적으로 입력
   ❌ "회의"
   ✅ "내일 오후 3시 팀 회의"

2. 날짜/시간 명시
   ❌ "운동하기"
   ✅ "주말 아침에 운동하기"

3. 우선순위 키워드 사용
   ❌ "보고서 작성"
   ✅ "긴급하게 보고서 작성"
```

---

## 📚 추가 리소스

### 공식 문서

- **Gemini API 문서**: https://ai.google.dev/docs
- **AI SDK 문서**: https://sdk.vercel.ai/docs
- **Google AI Studio**: https://makersuite.google.com

### 가격 정보

- **무료 티어**: https://ai.google.dev/pricing
- **유료 플랜**: https://cloud.google.com/vertex-ai/pricing

### 지원

- **Google AI Discord**: https://discord.gg/google-ai
- **Stack Overflow**: `[google-gemini]` 태그

---

## 🎉 완료!

**Gemini API 설정이 완료되었습니다!**

이제 자연어로 할 일을 입력하면 AI가 자동으로 파싱해줍니다.

```
"내일 오후 3시까지 중요한 팀 회의 준비하기"
↓
✨ AI 변환
↓
모든 필드 자동 완성! 🚀
```

---

## ❓ 추가 질문

설정 중 문제가 있으면 다음을 확인하세요:

1. ✅ API 키가 `AIzaSy`로 시작하는지
2. ✅ `.env.local` 파일이 프로젝트 루트에 있는지
3. ✅ 서버를 완전히 재시작했는지
4. ✅ 브라우저 캐시를 지웠는지

그래도 안 되면 `AI_TODO_GENERATION.md` 파일의 트러블슈팅 섹션을 참고하세요!
