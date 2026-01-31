# Supabase 환경 변수 설정 가이드

## 문제 해결

현재 오류가 발생하는 이유는 환경 변수가 올바르게 설정되지 않았기 때문입니다.

**오류 메시지**: `Invalid supabaseUrl: Must be a valid HTTP or HTTPS URL.`

## 해결 방법

### 1단계: Supabase 프로젝트 정보 확인

1. [Supabase Dashboard](https://supabase.com/dashboard) 접속
2. 프로젝트 선택
3. 좌측 메뉴에서 **Settings (톱니바퀴 아이콘)** 클릭
4. **API** 메뉴 클릭
5. 다음 정보를 복사:
   - **Project URL** (예: `https://xxxxxxxxxxxxx.supabase.co`)
   - **anon public** key (긴 문자열)

### 2단계: .env.local 파일 수정

프로젝트 루트 디렉토리에 있는 `.env.local` 파일을 열고 다음과 같이 수정하세요:

```env
# ❌ 잘못된 예 (플레이스홀더)
NEXT_PUBLIC_SUPABASE_URL=Project_URL
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=API_Key

# ✅ 올바른 예 (실제 값 사용)
NEXT_PUBLIC_SUPABASE_URL=https://abcdefghijklmnop.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFiY2RlZmdoaWprbG1ub3AiLCJyb2xlIjoiYW5vbiIsImlhdCI6MTYyMzk1MjcxNywiZXhwIjoxOTM5NTI4NzE3fQ.xxxxxxxxxxxxxxxxxxxxxxxxx
```

### 3단계: 개발 서버 재시작

환경 변수를 변경한 후에는 반드시 개발 서버를 재시작해야 합니다:

```bash
# 터미널에서 Ctrl+C로 서버 중지 후
npm run dev
```

## 주의사항

⚠️ **중요**: 
- `NEXT_PUBLIC_SUPABASE_URL`은 반드시 `https://`로 시작하는 완전한 URL이어야 합니다
- "Project_URL"이나 "API_Key" 같은 플레이스홀더를 그대로 두면 오류가 발생합니다
- `.env.local` 파일은 절대 Git에 커밋하지 마세요 (이미 `.gitignore`에 포함되어 있음)

## 환경 변수 확인 방법

환경 변수가 제대로 로드되었는지 확인하려면 브라우저 콘솔에서:

```javascript
console.log('URL:', process.env.NEXT_PUBLIC_SUPABASE_URL);
console.log('Key exists:', !!process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
```

URL이 유효한 https 주소로 표시되고, Key exists가 `true`로 나와야 합니다.

## 문제가 계속되면

1. `.env.local` 파일이 프로젝트 루트에 있는지 확인
2. 파일명이 정확히 `.env.local`인지 확인 (`.env.local.txt` 같은 이름은 안 됨)
3. 환경 변수명에 오타가 없는지 확인
4. 개발 서버를 완전히 재시작했는지 확인
5. 브라우저 캐시를 지우고 새로고침
