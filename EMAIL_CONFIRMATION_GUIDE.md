# 이메일 인증 오류 해결 가이드

## 오류 메시지

```
Email not confirmed
```

이 오류는 회원가입 후 이메일 인증을 완료하지 않아서 발생합니다.

---

## 🔧 해결 방법

### 방법 1: 이메일 인증 비활성화 (개발 환경 권장) ⭐

개발 중에는 이메일 인증을 비활성화하는 것이 편리합니다.

#### Supabase Dashboard 설정

1. [Supabase Dashboard](https://supabase.com/dashboard) 접속
2. 프로젝트 선택
3. 좌측 메뉴에서 **Authentication** 클릭
4. **Providers** 탭 선택
5. **Email** 섹션 찾기
6. **Enable email provider** 토글이 켜져 있는지 확인
7. **Confirm email** 토글을 **OFF**로 변경
8. **Save** 버튼 클릭

✅ 이제 이메일 인증 없이 바로 로그인할 수 있습니다!

---

### 방법 2: 이메일 인증 완료하기 (운영 환경 권장)

#### Option A: 인증 이메일 확인

1. 회원가입 시 입력한 이메일 계정 확인
2. Supabase에서 발송한 "Confirm your email" 이메일 열기
3. 이메일 내의 **"Confirm your email"** 버튼 클릭
4. 인증 완료 후 로그인 페이지로 돌아가기
5. 이메일/비밀번호로 로그인

#### Option B: 로그인 페이지에서 재전송

로그인 시도 후 "이메일 인증이 완료되지 않았습니다" 메시지가 표시되면:

1. 오류 메시지 하단의 **"인증 이메일 재전송"** 버튼 클릭
2. 이메일 확인
3. 인증 링크 클릭
4. 로그인 재시도

#### Option C: Supabase Dashboard에서 수동 인증

인증 이메일이 오지 않는 경우:

1. [Supabase Dashboard](https://supabase.com/dashboard) 접속
2. 프로젝트 선택
3. 좌측 메뉴에서 **Authentication** 클릭
4. **Users** 탭 선택
5. 인증이 필요한 사용자 찾기
   - `Email Confirmed` 열이 비어있거나 `false`인 사용자
6. 사용자 행의 **⋮** (더보기 메뉴) 클릭
7. **Send email confirmation** 또는 수동으로 사용자 편집
8. 이메일 인증 상태를 활성화

---

## 🎯 구현된 기능

### 자동 이메일 재전송

로그인 페이지에서 이메일 미인증 오류 발생 시:

- ✅ 오류 메시지 자동 표시
- ✅ 이메일 재전송 버튼 제공
- ✅ 재전송 성공 메시지 표시
- ✅ 사용자 친화적인 안내

```
[오류 메시지]
이메일 인증이 완료되지 않았습니다. 이메일을 확인해주세요.

📧 인증 이메일을 받지 못하셨나요?
[인증 이메일 재전송 버튼]
```

---

## 📧 인증 이메일이 오지 않는 경우

### 1. 스팸/정크 메일함 확인
- Gmail: "스팸" 폴더
- Outlook: "정크 메일" 폴더
- Naver: "스팸메일함"

### 2. 이메일 주소 확인
- 회원가입 시 입력한 이메일이 정확한지 확인
- 오타가 있으면 새 계정으로 재가입

### 3. Supabase 이메일 설정 확인

#### Supabase Dashboard → Authentication → Email Templates

- **Confirm signup** 템플릿이 활성화되어 있는지 확인
- 이메일 발신자 주소가 올바른지 확인

#### Supabase Dashboard → Project Settings → API

- **Email rate limits**: 이메일 발송 제한 확인
- 제한에 도달했으면 잠시 기다리기

---

## 🔐 보안 고려사항

### 개발 vs 운영 환경

#### 개발 환경
- ✅ **이메일 인증 비활성화** 권장
- 빠른 테스트와 개발 가능
- 실제 이메일 발송 불필요

#### 운영 환경
- ✅ **이메일 인증 활성화** 필수
- 가짜 계정 생성 방지
- 실제 사용자 확인
- 비밀번호 재설정 기능 보안

---

## 🧪 테스트 시나리오

### 이메일 인증 비활성화 상태
1. 회원가입
2. 즉시 로그인 가능
3. 이메일 확인 불필요

### 이메일 인증 활성화 상태
1. 회원가입
2. 이메일 인증 없이 로그인 시도 → "Email not confirmed" 오류
3. "인증 이메일 재전송" 버튼 클릭
4. 이메일 확인 및 인증 링크 클릭
5. 로그인 성공

---

## 📝 추가 팁

### Gmail 사용자
- Supabase 이메일이 프로모션 탭으로 갈 수 있음
- 받은편지함 검색: `from:noreply@mail.supabase.io`

### 개발 환경 설정
```env
# .env.local
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=xxxxx

# 이메일 인증 비활성화는 Supabase Dashboard에서 설정
```

### 사용자 정리
불필요한 테스트 계정은 Supabase Dashboard → Authentication → Users에서 삭제 가능

---

## 🆘 여전히 문제가 있나요?

1. **Supabase 상태 확인**: https://status.supabase.com
2. **Supabase 문서**: https://supabase.com/docs/guides/auth
3. **로그 확인**: 브라우저 콘솔 (F12) 및 Supabase Dashboard → Logs

---

## 요약

### 빠른 해결 (개발용)
```
Supabase Dashboard 
→ Authentication 
→ Providers 
→ Email 
→ Confirm email OFF
```

### 정석 해결 (운영용)
```
이메일 확인 
→ 인증 링크 클릭 
→ 로그인
```

문제가 계속되면 로그인 페이지의 "인증 이메일 재전송" 버튼을 사용하세요! 🚀
