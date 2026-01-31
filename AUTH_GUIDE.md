# 인증 기능 사용 가이드

## 개요

Supabase Auth를 사용한 로그인 및 로그아웃 기능이 구현되었습니다.

## 구현된 기능

### ✅ 로그인 (`/login`)
- 이메일/비밀번호 기반 로그인
- 폼 유효성 검사 (zod 스키마)
- 사용자 친화적 오류 메시지
- 로딩 상태 표시
- 로그인 성공 시 메인 페이지(`/`)로 리다이렉트

### ✅ 로그아웃
- Header 컴포넌트의 사용자 메뉴에서 로그아웃
- 세션 제거 후 로그인 페이지로 이동
- 로그아웃 중 상태 표시

## 사용 방법

### 1. 로그인 페이지

`app/login/page.tsx` 파일이 이미 구현되어 있습니다.

**사용자 흐름:**
1. 사용자가 `/login` 접속
2. 이메일과 비밀번호 입력
3. "로그인" 버튼 클릭
4. 성공 시 메인 페이지(`/`)로 이동
5. 실패 시 오류 메시지 표시

**에러 처리:**
- "이메일 또는 비밀번호가 올바르지 않습니다"
- "이메일 인증이 완료되지 않았습니다"
- "존재하지 않는 계정입니다"
- "너무 많은 요청이 발생했습니다"

### 2. Header 컴포넌트

#### 방법 A: AuthHeader (권장)

사용자 정보를 자동으로 로드하는 컴포넌트:

```tsx
import { AuthHeader } from '@/components/layout';

export default function MainPage() {
  return (
    <>
      <AuthHeader />
      <main>
        {/* 페이지 콘텐츠 */}
      </main>
    </>
  );
}
```

**특징:**
- 자동으로 현재 로그인한 사용자 정보 가져오기
- 인증 상태 변경 시 자동 업데이트
- 로그인하지 않은 경우 헤더 미표시

#### 방법 B: Header (수동)

사용자 정보를 직접 전달:

```tsx
import { Header } from '@/components/layout';

export default function MainPage() {
  return (
    <>
      <Header 
        userName="홍길동"
        userEmail="user@example.com"
      />
      <main>
        {/* 페이지 콘텐츠 */}
      </main>
    </>
  );
}
```

#### 방법 C: 커스텀 로그아웃 핸들러

```tsx
import { Header } from '@/components/layout';

export default function MainPage() {
  const handleLogout = async () => {
    // 커스텀 로그아웃 로직
    console.log('로그아웃 전 추가 작업');
    // ... Supabase signOut 호출
  };

  return (
    <>
      <Header 
        userName="홍길동"
        userEmail="user@example.com"
        onLogout={handleLogout}
      />
      <main>
        {/* 페이지 콘텐츠 */}
      </main>
    </>
  );
}
```

### 3. 서버 컴포넌트에서 사용자 정보 가져오기

```tsx
import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';

export default async function ProtectedPage() {
  const supabase = await createClient();
  
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) {
    redirect('/login');
  }

  return (
    <div>
      <h1>안녕하세요, {user.email}님</h1>
    </div>
  );
}
```

### 4. 클라이언트 컴포넌트에서 사용자 정보 가져오기

```tsx
'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { User } from '@supabase/supabase-js';

export function UserProfile() {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const supabase = createClient();
    
    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setUser(user);
    };

    getUser();

    // 인증 상태 변경 구독
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user ?? null);
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  if (!user) return <div>로그인이 필요합니다</div>;

  return <div>안녕하세요, {user.email}님</div>;
}
```

## 인증 흐름

### 로그인 플로우

```
사용자 → /login 페이지
       ↓
    이메일/비밀번호 입력
       ↓
    supabase.auth.signInWithPassword()
       ↓
    성공 → 세션 생성 → / 페이지로 이동
       ↓
    실패 → 오류 메시지 표시
```

### 로그아웃 플로우

```
사용자 → Header 사용자 메뉴 클릭
       ↓
    "로그아웃" 메뉴 클릭
       ↓
    supabase.auth.signOut()
       ↓
    성공 → 세션 제거 → /login 페이지로 이동
       ↓
    실패 → 오류 메시지 표시
```

## 보안 고려사항

### ✅ 구현된 보안 기능
- 비밀번호는 Supabase에서 암호화 처리
- 세션은 쿠키로 자동 관리 (HttpOnly, Secure)
- RLS(Row Level Security)로 데이터 접근 제어
- 클라이언트/서버 각각의 Supabase 클라이언트 분리

### 🔒 권장 추가 작업
1. **이메일 인증 활성화**: Supabase Dashboard → Authentication → Email
2. **비밀번호 정책 강화**: Supabase Dashboard → Settings → Password
3. **Rate Limiting**: 무차별 대입 공격 방지
4. **2FA(선택)**: 2단계 인증 추가

## 테스트

### 로그인 테스트
1. 올바른 계정으로 로그인 → 성공
2. 잘못된 비밀번호 → "이메일 또는 비밀번호가 올바르지 않습니다"
3. 존재하지 않는 이메일 → "이메일 또는 비밀번호가 올바르지 않습니다"
4. 빈 이메일/비밀번호 → 폼 검증 오류

### 로그아웃 테스트
1. 로그인 후 Header 사용자 메뉴 클릭
2. "로그아웃" 클릭
3. 로그인 페이지로 리다이렉트 확인
4. 보호된 페이지 접근 시 로그인 필요 확인

## 트러블슈팅

### 로그인 후 세션이 유지되지 않음
- 브라우저 쿠키 설정 확인
- `.env.local`의 환경 변수 확인
- 개발 서버 재시작

### "Invalid login credentials" 오류
- 이메일/비밀번호 확인
- 이메일 인증 완료 여부 확인 (Supabase Dashboard)
- Supabase 프로젝트 상태 확인

### 로그아웃 후에도 세션이 남아있음
- 브라우저 캐시 삭제
- `router.refresh()` 호출 확인
- 서버 컴포넌트 재검증

## 다음 단계

1. **비밀번호 재설정**: `/reset-password` 페이지 구현
2. **이메일 인증**: 회원가입 후 이메일 확인 플로우
3. **프로필 관리**: 사용자 정보 수정 페이지
4. **소셜 로그인**: Google, GitHub 등 OAuth 추가
