# 실제 이메일 발송 설정 가이드

## 📧 현재 상태

- ✅ 회원가입 시 환영 이메일 **콘솔 출력** (개발 모드)
- ❌ 실제 이메일 발송 안 됨

## 🎯 해결 방법

실제 이메일을 발송하는 **두 가지 방법**이 있습니다.

---

## 방법 1: Supabase 기본 이메일에 환영 메시지 추가 (권장 ⭐)

### 장점
- ✅ 추가 비용 없음
- ✅ 추가 설정 최소
- ✅ 이미 작동 중인 시스템 활용

### 단계

#### Step 1: Supabase Dashboard 접속

1. [Supabase Dashboard](https://supabase.com/dashboard) 접속
2. 프로젝트 선택
3. **Authentication** → **Email Templates** 클릭

#### Step 2: Confirm signup 템플릿 수정

1. **Confirm signup** 템플릿 선택
2. 기존 내용을 아래 내용으로 **교체**:

```html
<h2>🎉 AI 할 일 관리에 오신 것을 환영합니다!</h2>

<p>안녕하세요, {{ .Email }}님!</p>

<p>
  <strong>AI 할 일 관리</strong> 서비스에 가입해 주셔서 진심으로 감사드립니다! 
  🎊
</p>

<div style="background-color: #f0f9ff; padding: 20px; border-radius: 8px; margin: 20px 0;">
  <h3 style="margin-top: 0;">✨ 주요 기능을 소개합니다</h3>
  <ul style="line-height: 1.8;">
    <li>🤖 <strong>AI 기반 자연어 할 일 생성</strong><br>
        "내일 오전 10시 팀 회의 준비"처럼 말하면 자동으로 할 일을 생성합니다.</li>
    <li>📊 <strong>스마트한 일일/주간 요약</strong><br>
        AI가 진행 상황을 분석하고 인사이트를 제공합니다.</li>
    <li>🎯 <strong>우선순위 기반 관리</strong><br>
        중요한 일을 놓치지 않도록 우선순위를 자동으로 제안합니다.</li>
    <li>📱 <strong>어디서나 접근</strong><br>
        모바일과 데스크톱에서 모두 사용 가능합니다.</li>
  </ul>
</div>

<div style="background-color: #fffbeb; padding: 15px; border-radius: 8px; margin: 20px 0;">
  <strong>💡 빠른 시작 팁</strong>
  <ol style="line-height: 1.8; margin-bottom: 0;">
    <li>첫 할 일을 추가해보세요</li>
    <li>AI 자연어 입력 기능을 체험해보세요</li>
    <li>우선순위를 설정하여 중요한 일부터 처리하세요</li>
    <li>주간 요약으로 생산성을 점검하세요</li>
  </ol>
</div>

<p style="text-align: center; margin: 30px 0;">
  <strong>먼저 이메일 인증을 완료해주세요:</strong>
</p>

<p style="text-align: center;">
  <a href="{{ .ConfirmationURL }}" 
     style="display: inline-block; padding: 14px 32px; background-color: #4F46E5; color: white; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 16px;">
    ✅ 이메일 인증하기
  </a>
</p>

<p style="color: #6b7280; font-size: 14px;">
  버튼이 작동하지 않으면 아래 링크를 복사하여 브라우저에 붙여넣으세요:<br>
  <a href="{{ .ConfirmationURL }}" style="color: #4F46E5;">{{ .ConfirmationURL }}</a>
</p>

<hr style="margin: 30px 0; border: none; border-top: 1px solid #e5e7eb;">

<p style="text-align: center; color: #6b7280; font-size: 14px;">
  궁금한 점이 있으시면 언제든 문의해주세요.<br>
  생산적인 하루 되세요! 🚀
</p>

<p style="text-align: center; color: #9ca3af; font-size: 12px; margin-top: 20px;">
  본인이 요청하지 않은 이메일이라면 무시하셔도 됩니다.<br>
  이 이메일은 {{ .Email }}로 발송되었습니다.
</p>
```

#### Step 3: 저장

**Save** 버튼 클릭

#### Step 4: 테스트

1. 새로 회원가입
2. 이메일 확인
3. ✅ 환영 메시지가 포함된 이메일 수신!

---

## 방법 2: Resend로 별도 환영 이메일 발송 (고급)

### 장점
- ✅ 전문적인 이메일 디자인
- ✅ 발송 통계 확인
- ✅ 높은 전달률
- ✅ 월 3,000통 무료

### 단계

#### Step 1: Resend 가입

1. [Resend.com](https://resend.com) 접속
2. 무료 회원가입
3. **API Keys** → **Create API Key**
4. API Key 복사

#### Step 2: 환경 변수 설정

`.env.local` 파일에 추가:

```env
RESEND_API_KEY=re_xxxxxxxxxxxxxxxxxxxx
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

#### Step 3: 패키지 설치

터미널에서 실행:

```bash
npm install resend
```

#### Step 4: 코드 수정

`app/api/send-welcome-email/route.ts` 파일에서 다음 주석을 제거:

```typescript
// 현재 (주석 처리됨):
// const resend = new Resend(process.env.RESEND_API_KEY);
// const { data, error } = await resend.emails.send(emailContent);
// if (error) throw error;

// 변경 후 (주석 제거):
const resend = new Resend(process.env.RESEND_API_KEY);
const { data, error } = await resend.emails.send(emailContent);
if (error) throw error;
```

파일 상단에 import 추가:

```typescript
import { Resend } from 'resend';
```

#### Step 5: 발신자 이메일 설정

1. Resend Dashboard → **Domains**
2. 도메인 추가 또는 기본 도메인 사용
3. `from` 이메일 주소 설정

`route.ts`에서 발신자 주소 수정:

```typescript
from: 'AI 할 일 관리 <onboarding@yourdomain.com>',
// 또는 Resend 기본 도메인 사용:
from: 'AI 할 일 관리 <onboarding@resend.dev>',
```

#### Step 6: 테스트

1. 개발 서버 재시작
2. 회원가입 진행
3. ✅ 실제 이메일 수신 확인!

---

## 📊 두 방법 비교

| 항목 | 방법 1 (Supabase) | 방법 2 (Resend) |
|------|-------------------|-----------------|
| 설정 난이도 | ⭐ 쉬움 | ⭐⭐ 보통 |
| 비용 | 무료 | 무료 (3,000통/월) |
| 이메일 수 | 확인 이메일 1개 | 확인 + 환영 2개 |
| 통계 | 기본 | 상세 (오픈율 등) |
| 커스터마이징 | 제한적 | 완전 자유 |
| 발송 신뢰도 | 높음 | 매우 높음 |

---

## 🎯 추천

### 빠르게 시작하려면
✅ **방법 1 (Supabase 템플릿 수정)** 사용

- 5분 안에 설정 완료
- 추가 비용 없음
- 즉시 사용 가능

### 전문적인 서비스를 원하면
✅ **방법 2 (Resend)** 사용

- 별도 환영 이메일 발송
- 발송 통계 확인
- 높은 전달률

---

## 🧪 테스트 체크리스트

### 방법 1 테스트
- [ ] Supabase 템플릿 수정
- [ ] 새 계정으로 회원가입
- [ ] 이메일 받은편지함 확인
- [ ] 환영 메시지 포함 여부 확인
- [ ] "이메일 인증하기" 버튼 클릭
- [ ] 정상 로그인 확인

### 방법 2 테스트
- [ ] Resend API Key 발급
- [ ] .env.local 설정
- [ ] npm install resend
- [ ] 코드 주석 제거
- [ ] 개발 서버 재시작
- [ ] 회원가입
- [ ] 이메일 2개 수신 확인 (확인 + 환영)

---

## 🆘 문제 해결

### 이메일이 오지 않는 경우

#### 공통
1. **스팸 폴더 확인**
2. **올바른 이메일 주소 입력 확인**
3. **인터넷 연결 확인**

#### 방법 1 (Supabase)
1. Supabase Dashboard → **Logs** 확인
2. Email rate limits 확인
3. SMTP 설정 확인 (Dashboard → Settings → Auth)

#### 방법 2 (Resend)
1. `.env.local`의 API Key 확인
2. Resend Dashboard → **Logs** 확인
3. 발신자 도메인 인증 확인
4. 개발 서버 재시작했는지 확인

### 이메일이 스팸으로 분류되는 경우

1. **SPF, DKIM 레코드 설정** (Resend 자동)
2. **발신자 이름 명확히** ("AI 할 일 관리")
3. **구독 취소 링크 추가** (운영 환경)

---

## 💡 개발 환경 팁

### 개발 중에는
- ✅ 콘솔 출력 유지 (디버깅 용이)
- ✅ 실제 이메일 주소로 테스트
- ✅ 여러 이메일 클라이언트에서 테스트

### 운영 환경에서는
- ✅ 실제 이메일 발송 활성화
- ✅ 발송 로그 모니터링
- ✅ 오류 알림 설정
- ✅ 구독 취소 기능 추가

---

## 📝 다음 단계

이메일 발송 설정 후:

1. ✅ 이메일 디자인 개선
2. ✅ 발송 타이밍 최적화
3. ✅ 환영 시리즈 이메일 (Day 1, 3, 7)
4. ✅ 사용자 행동 기반 이메일
5. ✅ A/B 테스팅

---

## 요약

### 가장 빠른 방법 (추천)

```
Supabase Dashboard 
→ Authentication 
→ Email Templates 
→ Confirm signup 
→ 위의 HTML 복사/붙여넣기 
→ Save
```

### 완료!
이제 회원가입하면 환영 메시지가 포함된 이메일을 받게 됩니다! 🎉
