import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
// Resend를 사용하려면 아래 주석 제거 (npm install resend 먼저 실행)
// import { Resend } from 'resend';

/**
 * 환영 이메일 발송 API
 * 
 * 개발 모드: 콘솔에 로그 출력
 * 운영 모드: Resend로 실제 이메일 발송
 * 
 * 실제 이메일 발송 설정 방법은 ACTUAL_EMAIL_SETUP.md 참고
 */
export async function POST(request: Request) {
  try {
    const { email, userName } = await request.json();

    if (!email) {
      return NextResponse.json(
        { error: '이메일 주소가 필요합니다.' },
        { status: 400 }
      );
    }

    // 이메일 내용 생성
    const emailContent = {
      to: email,
      from: 'AI 할 일 관리 <noreply@yourdomain.com>',
      subject: '🎉 AI 할 일 관리에 오신 것을 환영합니다!',
      html: generateWelcomeEmailHTML(email, userName),
    };

    // 개발 환경: 콘솔에 출력
    console.log('='.repeat(80));
    console.log('📧 환영 이메일 발송');
    console.log('='.repeat(80));
    console.log('수신자:', email);
    console.log('제목:', emailContent.subject);
    console.log('내용:', '\n' + generateWelcomeEmailText(email, userName));
    console.log('='.repeat(80));

    // 실제 이메일 발송 (Resend 사용)
    // 사용하려면: 
    // 1. npm install resend
    // 2. .env.local에 RESEND_API_KEY 추가
    // 3. 파일 상단의 import { Resend } from 'resend'; 주석 제거
    // 4. 아래 주석 제거
    
    /* Resend 이메일 발송 코드 (주석 제거하여 활성화)
    if (process.env.RESEND_API_KEY) {
      try {
        const resend = new Resend(process.env.RESEND_API_KEY);
        const { data: resendData, error: resendError } = await resend.emails.send({
          from: 'AI 할 일 관리 <onboarding@resend.dev>', // 발신자 이메일 (수정 필요)
          to: email,
          subject: emailContent.subject,
          html: emailContent.html,
        });

        if (resendError) {
          console.error('Resend 발송 오류:', resendError);
        } else {
          console.log('✅ Resend를 통해 실제 이메일이 발송되었습니다:', resendData);
        }
      } catch (resendErr) {
        console.error('Resend 발송 중 오류:', resendErr);
      }
    }
    */

    // 데이터베이스에 발송 기록 업데이트 (선택사항)
    try {
      const supabase = await createClient();
      const { error: dbError } = await supabase.rpc('mark_welcome_email_sent', {
        user_email: email,
      });

      if (dbError) {
        // 함수가 없는 경우 (schema.sql 미실행)
        if (dbError.code === 'PGRST202') {
          console.log(
            '💡 환영 이메일 발송 기록 기능이 비활성화되어 있습니다.\n' +
              '   데이터베이스 기록을 원하시면 schema.sql을 Supabase에서 실행해주세요.\n' +
              '   (이 메시지는 기능에 영향을 주지 않습니다.)'
          );
        } else {
          console.warn('⚠️ 환영 이메일 발송 기록 업데이트 실패:', dbError.message);
        }
      } else {
        console.log('✅ 환영 이메일 발송 기록이 데이터베이스에 저장되었습니다.');
      }
    } catch (dbErr) {
      console.log('💡 데이터베이스 기록 기능을 건너뜁니다. (선택사항)');
      // 계속 진행
    }

    return NextResponse.json({
      success: true,
      message: '환영 이메일이 발송되었습니다. (개발 모드: 콘솔 확인)',
      email,
    });
  } catch (error) {
    console.error('환영 이메일 발송 중 오류:', error);
    return NextResponse.json(
      { error: '이메일 발송에 실패했습니다.' },
      { status: 500 }
    );
  }
}

/**
 * 환영 이메일 HTML 생성
 */
function generateWelcomeEmailHTML(email: string, userName?: string): string {
  const displayName = userName || email.split('@')[0];

  return `
<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>환영합니다!</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Malgun Gothic', sans-serif;
      line-height: 1.6;
      color: #333;
      margin: 0;
      padding: 0;
      background-color: #f5f5f5;
    }
    .container {
      max-width: 600px;
      margin: 0 auto;
      background-color: white;
    }
    .header {
      text-align: center;
      padding: 40px 20px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
    }
    .header h1 {
      margin: 0;
      font-size: 28px;
    }
    .header p {
      margin: 10px 0 0 0;
      font-size: 16px;
      opacity: 0.9;
    }
    .content {
      padding: 40px 30px;
    }
    .greeting {
      font-size: 18px;
      font-weight: bold;
      margin-bottom: 20px;
    }
    .features {
      margin: 30px 0;
    }
    .feature {
      margin: 20px 0;
      padding: 15px;
      background-color: #f9fafb;
      border-radius: 8px;
      border-left: 4px solid #667eea;
    }
    .feature-title {
      font-weight: bold;
      font-size: 16px;
      margin-bottom: 8px;
    }
    .feature-desc {
      color: #666;
      font-size: 14px;
    }
    .cta {
      text-align: center;
      margin: 40px 0;
    }
    .button {
      display: inline-block;
      padding: 14px 32px;
      background-color: #4F46E5;
      color: white;
      text-decoration: none;
      border-radius: 8px;
      font-weight: bold;
      font-size: 16px;
    }
    .footer {
      background-color: #f9fafb;
      padding: 30px;
      text-align: center;
      color: #6b7280;
      font-size: 14px;
      border-top: 1px solid #e5e7eb;
    }
    .footer p {
      margin: 10px 0;
    }
    .tips {
      background-color: #fef3c7;
      padding: 20px;
      border-radius: 8px;
      margin: 20px 0;
    }
    .tips-title {
      font-weight: bold;
      margin-bottom: 10px;
    }
  </style>
</head>
<body>
  <div class="container">
    <!-- 헤더 -->
    <div class="header">
      <h1>🎉 환영합니다!</h1>
      <p>AI 할 일 관리 서비스에 가입해 주셔서 감사합니다</p>
    </div>

    <!-- 본문 -->
    <div class="content">
      <div class="greeting">
        안녕하세요, ${displayName}님!
      </div>

      <p>
        <strong>AI 할 일 관리</strong>와 함께 더 생산적인 하루를 시작하세요.
        인공지능이 여러분의 일정 관리를 도와드립니다.
      </p>

      <!-- 주요 기능 -->
      <div class="features">
        <h3>✨ 주요 기능을 소개합니다</h3>
        
        <div class="feature">
          <div class="feature-title">🤖 AI 기반 자연어 할 일 생성</div>
          <div class="feature-desc">
            "내일 오전 10시 팀 회의 준비"처럼 자연스럽게 말하면 AI가 자동으로 할 일을 생성합니다.
          </div>
        </div>

        <div class="feature">
          <div class="feature-title">📊 스마트한 일일/주간 요약</div>
          <div class="feature-desc">
            AI가 여러분의 진행 상황을 분석하고 인사이트를 제공합니다.
          </div>
        </div>

        <div class="feature">
          <div class="feature-title">🎯 우선순위 기반 관리</div>
          <div class="feature-desc">
            중요한 일을 놓치지 않도록 우선순위를 자동으로 제안합니다.
          </div>
        </div>

        <div class="feature">
          <div class="feature-title">📱 어디서나 접근</div>
          <div class="feature-desc">
            모바일과 데스크톱에서 모두 사용 가능합니다.
          </div>
        </div>
      </div>

      <!-- 시작 팁 -->
      <div class="tips">
        <div class="tips-title">💡 빠른 시작 팁</div>
        <ol style="margin: 10px 0; padding-left: 20px;">
          <li>첫 할 일을 추가해보세요</li>
          <li>AI 자연어 입력 기능을 체험해보세요</li>
          <li>우선순위를 설정하여 중요한 일부터 처리하세요</li>
          <li>주간 요약으로 생산성을 점검하세요</li>
        </ol>
      </div>

      <!-- CTA 버튼 -->
      <div class="cta">
        <a href="${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}" class="button">
          지금 시작하기 🚀
        </a>
      </div>

      <p style="text-align: center; color: #6b7280; font-size: 14px;">
        궁금한 점이 있으시면 언제든 문의해주세요.
      </p>
    </div>

    <!-- 푸터 -->
    <div class="footer">
      <p>
        <strong>AI 할 일 관리</strong><br>
        생산적인 하루를 만드는 스마트한 선택
      </p>
      <p style="font-size: 12px; color: #9ca3af; margin-top: 20px;">
        본인이 요청하지 않은 이메일이라면 무시하셔도 됩니다.<br>
        이 이메일은 ${email}로 발송되었습니다.
      </p>
    </div>
  </div>
</body>
</html>
  `.trim();
}

/**
 * 환영 이메일 텍스트 버전 생성 (콘솔 출력용)
 */
function generateWelcomeEmailText(email: string, userName?: string): string {
  const displayName = userName || email.split('@')[0];

  return `
🎉 환영합니다!
AI 할 일 관리 서비스에 가입해 주셔서 감사합니다

안녕하세요, ${displayName}님!

AI 할 일 관리와 함께 더 생산적인 하루를 시작하세요.
인공지능이 여러분의 일정 관리를 도와드립니다.

✨ 주요 기능을 소개합니다

🤖 AI 기반 자연어 할 일 생성
"내일 오전 10시 팀 회의 준비"처럼 자연스럽게 말하면 AI가 자동으로 할 일을 생성합니다.

📊 스마트한 일일/주간 요약
AI가 여러분의 진행 상황을 분석하고 인사이트를 제공합니다.

🎯 우선순위 기반 관리
중요한 일을 놓치지 않도록 우선순위를 자동으로 제안합니다.

📱 어디서나 접근
모바일과 데스크톱에서 모두 사용 가능합니다.

💡 빠른 시작 팁
1. 첫 할 일을 추가해보세요
2. AI 자연어 입력 기능을 체험해보세요
3. 우선순위를 설정하여 중요한 일부터 처리하세요
4. 주간 요약으로 생산성을 점검하세요

지금 시작하기: ${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}

궁금한 점이 있으시면 언제든 문의해주세요.
생산적인 하루 되세요! 🚀

---
본인이 요청하지 않은 이메일이라면 무시하셔도 됩니다.
이 이메일은 ${email}로 발송되었습니다.
  `.trim();
}
