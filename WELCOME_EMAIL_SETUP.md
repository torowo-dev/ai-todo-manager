# 회원가입 축하 이메일 설정 가이드

## 개요

회원가입 시 사용자에게 환영 이메일을 자동으로 발송하는 기능입니다.

---

## 🎯 방법 1: Supabase 이메일 템플릿 수정 (가장 간단 ⭐)

Supabase의 기본 회원가입 확인 이메일에 환영 메시지를 추가합니다.

### 설정 방법

1. [Supabase Dashboard](https://supabase.com/dashboard) 접속
2. 프로젝트 선택
3. **Authentication** → **Email Templates** 클릭
4. **Confirm signup** 템플릿 선택
5. 템플릿 내용 수정:

```html
<h2>🎉 AI 할 일 관리에 오신 것을 환영합니다!</h2>

<p>안녕하세요, {{ .Email }}님!</p>

<p>
  <strong>AI 할 일 관리</strong> 서비스에 가입해 주셔서 감사합니다. 
  이메일 인증을 완료하면 모든 기능을 사용할 수 있습니다.
</p>

<h3>✨ 주요 기능</h3>
<ul>
  <li>🤖 AI 기반 자연어 할 일 생성</li>
  <li>📊 스마트한 일일/주간 요약</li>
  <li>🎯 우선순위 기반 효율적 관리</li>
  <li>📱 모바일 & 데스크톱 지원</li>
</ul>

<p>아래 버튼을 클릭하여 이메일 인증을 완료해주세요:</p>

<p>
  <a href="{{ .ConfirmationURL }}" 
     style="display: inline-block; padding: 12px 24px; background-color: #4F46E5; color: white; text-decoration: none; border-radius: 8px; font-weight: bold;">
    이메일 인증하기
  </a>
</p>

<p>
  버튼이 작동하지 않으면 아래 링크를 복사하여 브라우저에 붙여넣으세요:<br>
  {{ .ConfirmationURL }}
</p>

<hr style="margin: 20px 0; border: none; border-top: 1px solid #e5e7eb;">

<p style="color: #6b7280; font-size: 14px;">
  궁금한 점이 있으시면 언제든 문의해주세요.<br>
  생산적인 하루 되세요! 🚀
</p>

<p style="color: #9ca3af; font-size: 12px;">
  본인이 요청하지 않은 이메일이라면 무시하셔도 됩니다.
</p>
```

6. **Save** 버튼 클릭

✅ 이제 회원가입 시 환영 메시지가 포함된 이메일이 자동 발송됩니다!

---

## 🚀 방법 2: 별도 환영 이메일 발송 (고급)

회원가입 확인 이메일과 별도로 환영 이메일을 발송합니다.

### 필요한 것
- 이메일 발송 서비스 (Resend, SendGrid, Nodemailer 등)
- API 키

### Step 1: Resend 설정 (권장)

1. [Resend](https://resend.com) 가입
2. API Key 발급
3. `.env.local`에 추가:

```env
RESEND_API_KEY=re_xxxxxxxxxxxxx
```

### Step 2: Resend 패키지 설치

```bash
npm install resend
```

### Step 3: API Route 생성

`app/api/send-welcome-email/route.ts`:

```typescript
import { Resend } from 'resend';
import { NextResponse } from 'next/server';

const resend = new Resend(process.env.RESEND_API_KEY);

export async function POST(request: Request) {
  try {
    const { email } = await request.json();

    const { data, error } = await resend.emails.send({
      from: 'AI 할 일 관리 <onboarding@yourdomain.com>',
      to: email,
      subject: '🎉 AI 할 일 관리에 오신 것을 환영합니다!',
      html: `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <style>
              body {
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                line-height: 1.6;
                color: #333;
                max-width: 600px;
                margin: 0 auto;
                padding: 20px;
              }
              .header {
                text-align: center;
                padding: 30px 0;
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                color: white;
                border-radius: 10px;
                margin-bottom: 30px;
              }
              .content {
                background: #f9fafb;
                padding: 30px;
                border-radius: 10px;
              }
              .feature {
                margin: 15px 0;
                padding-left: 25px;
              }
              .button {
                display: inline-block;
                padding: 12px 30px;
                background-color: #4F46E5;
                color: white;
                text-decoration: none;
                border-radius: 8px;
                font-weight: bold;
                margin-top: 20px;
              }
              .footer {
                text-align: center;
                margin-top: 30px;
                padding-top: 20px;
                border-top: 1px solid #e5e7eb;
                color: #6b7280;
                font-size: 14px;
              }
            </style>
          </head>
          <body>
            <div class="header">
              <h1>🎉 환영합니다!</h1>
              <p>AI 할 일 관리 서비스에 가입해 주셔서 감사합니다</p>
            </div>

            <div class="content">
              <h2>안녕하세요, ${email}님!</h2>
              
              <p>
                <strong>AI 할 일 관리</strong>와 함께 더 생산적인 하루를 시작하세요.
                인공지능이 여러분의 일정 관리를 도와드립니다.
              </p>

              <h3>✨ 주요 기능을 소개합니다</h3>
              
              <div class="feature">
                <strong>🤖 AI 기반 자연어 할 일 생성</strong><br>
                "내일 오전 10시 팀 회의 준비"처럼 자연스럽게 말하면 AI가 자동으로 할 일을 생성합니다.
              </div>

              <div class="feature">
                <strong>📊 스마트한 일일/주간 요약</strong><br>
                AI가 여러분의 진행 상황을 분석하고 인사이트를 제공합니다.
              </div>

              <div class="feature">
                <strong>🎯 우선순위 기반 관리</strong><br>
                중요한 일을 놓치지 않도록 우선순위를 자동으로 제안합니다.
              </div>

              <div class="feature">
                <strong>📱 어디서나 접근</strong><br>
                모바일과 데스크톱에서 모두 사용 가능합니다.
              </div>

              <p style="text-align: center;">
                <a href="${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}" class="button">
                  지금 시작하기 🚀
                </a>
              </p>
            </div>

            <div class="footer">
              <p>
                궁금한 점이 있으시면 언제든 문의해주세요.<br>
                생산적인 하루 되세요! ✨
              </p>
              <p style="font-size: 12px; color: #9ca3af; margin-top: 15px;">
                본인이 요청하지 않은 이메일이라면 무시하셔도 됩니다.
              </p>
            </div>
          </body>
        </html>
      `,
    });

    if (error) {
      console.error('이메일 발송 오류:', error);
      return NextResponse.json(
        { error: '이메일 발송 실패' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error('환영 이메일 발송 중 오류:', error);
    return NextResponse.json(
      { error: '서버 오류' },
      { status: 500 }
    );
  }
}
```

### Step 4: 회원가입 페이지에서 호출

`app/signup/page.tsx`의 `onSubmit` 함수에 추가:

```typescript
// 회원가입 성공 후
if (data.user) {
  // 환영 이메일 발송 (백그라운드에서 실행)
  fetch('/api/send-welcome-email', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: values.email }),
  }).catch(err => {
    console.error('환영 이메일 발송 실패:', err);
    // 실패해도 회원가입은 정상 진행
  });
  
  setSuccess(true);
  // ... 나머지 코드
}
```

---

## 🎨 방법 3: 데이터베이스 트리거 + Edge Function

더 고급 방법으로, 회원가입 시 자동으로 환영 이메일을 발송합니다.

### SQL 트리거 생성

`schema.sql`에 추가:

```sql
-- 환영 이메일 발송 요청 테이블
create table if not exists public.welcome_email_queue (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  email text not null,
  sent boolean default false,
  created_at timestamptz not null default now()
);

-- 새 사용자 생성 시 환영 이메일 큐에 추가
create or replace function public.queue_welcome_email()
returns trigger as $$
begin
  insert into public.welcome_email_queue (user_id, email)
  values (new.id, new.email);
  return new;
end;
$$ language plpgsql security definer;

create trigger on_user_created_queue_welcome_email
  after insert on auth.users
  for each row
  execute function public.queue_welcome_email();
```

그 다음 Supabase Edge Function이나 cron job으로 큐를 처리합니다.

---

## 📋 추천 방법 요약

### 개발 단계
✅ **방법 1 (Supabase 템플릿)** 사용
- 가장 간단
- 추가 비용 없음
- 즉시 사용 가능

### 운영 단계
✅ **방법 2 (Resend API)** 추천
- 전문적인 이메일 디자인
- 발송 통계 확인 가능
- 높은 전달률
- 월 3,000통 무료

---

## 🎯 이메일 내용 추천

### 제목
- "🎉 AI 할 일 관리에 오신 것을 환영합니다!"
- "환영합니다! 생산성 여정을 시작하세요 🚀"
- "가입 완료! AI와 함께 더 효율적으로 📊"

### 본문 포함 내용
1. ✅ 환영 인사
2. ✅ 서비스 주요 기능 소개
3. ✅ 시작하기 버튼/링크
4. ✅ 도움말/문의처
5. ✅ 구독 취소 링크 (운영 시 필수)

---

## 🧪 테스트

### 확인 사항
1. 이메일이 스팸함에 가지 않는지
2. 모바일에서 잘 보이는지
3. 링크가 정상 작동하는지
4. 발송 속도가 적절한지

### 테스트 도구
- [Litmus](https://www.litmus.com/) - 이메일 미리보기
- [Mail Tester](https://www.mail-tester.com/) - 스팸 점수 확인
- Gmail, Outlook, 네이버 등 다양한 클라이언트에서 테스트

---

## 📊 추가 개선 아이디어

1. **개인화**: 사용자 이름 포함
2. **타이밍**: 가입 직후 + 24시간 후 팁 이메일
3. **세그먼트**: 사용 패턴에 따른 맞춤 이메일
4. **A/B 테스팅**: 다양한 제목/내용 테스트
5. **분석**: 오픈율, 클릭률 추적

---

다음 단계로 진행하시겠습니까? 어떤 방법을 선택하시겠어요? 🚀
