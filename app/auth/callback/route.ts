import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

/**
 * 이메일 확인 콜백 핸들러
 * 
 * Supabase에서 이메일 확인 링크를 클릭하면 이 엔드포인트로 리다이렉트됩니다.
 * 코드를 확인하고 세션을 생성한 후 메인 페이지로 이동합니다.
 */
export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get('code');
  const error = requestUrl.searchParams.get('error');
  const errorDescription = requestUrl.searchParams.get('error_description');

  // 오류가 있는 경우
  if (error) {
    console.error('이메일 확인 오류:', error, errorDescription);
    
    // 사용자 친화적인 오류 메시지로 리다이렉트
    let errorMessage = '이메일 인증에 실패했습니다.';
    
    if (error === 'access_denied' && errorDescription?.includes('expired')) {
      errorMessage = '이메일 인증 링크가 만료되었습니다. 다시 시도해주세요.';
    }
    
    return NextResponse.redirect(
      `${requestUrl.origin}/login?error=${encodeURIComponent(errorMessage)}`
    );
  }

  // 인증 코드가 있는 경우
  if (code) {
    try {
      const supabase = await createClient();

      // 코드를 세션으로 교환
      const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);

      if (exchangeError) {
        console.error('코드 교환 오류:', exchangeError);
        return NextResponse.redirect(
          `${requestUrl.origin}/login?error=${encodeURIComponent('이메일 인증에 실패했습니다.')}`
        );
      }

      // 성공 - 메인 페이지로 리다이렉트
      console.log('✅ 이메일 인증 성공');
      return NextResponse.redirect(
        `${requestUrl.origin}/?verified=true`
      );
    } catch (err) {
      console.error('이메일 확인 처리 중 오류:', err);
      return NextResponse.redirect(
        `${requestUrl.origin}/login?error=${encodeURIComponent('서버 오류가 발생했습니다.')}`
      );
    }
  }

  // 코드도 없고 오류도 없는 경우
  console.warn('인증 코드가 없습니다.');
  return NextResponse.redirect(`${requestUrl.origin}/login`);
}
