import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

/**
 * 서버 컴포넌트 및 서버 액션에서 사용하는 Supabase 클라이언트를 생성합니다.
 * Next.js의 cookies API를 통해 인증 상태를 관리합니다.
 */
export const createClient = async () => {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  // 환경 변수 유효성 검사
  if (!supabaseUrl || !supabaseKey) {
    throw new Error(
      '❌ Supabase 환경 변수가 설정되지 않았습니다.\n\n' +
        '다음 환경 변수를 .env.local 파일에 추가해주세요:\n' +
        '- NEXT_PUBLIC_SUPABASE_URL\n' +
        '- NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY\n\n' +
        '자세한 내용은 SUPABASE_SETUP.md 파일을 참고하세요.'
    );
  }

  // URL 형식 검증
  if (!supabaseUrl.startsWith('http://') && !supabaseUrl.startsWith('https://')) {
    throw new Error(
      `❌ 잘못된 Supabase URL 형식입니다: "${supabaseUrl}"\n\n` +
        'URL은 https://로 시작하는 완전한 주소여야 합니다.\n' +
        '예시: https://xxxxxxxxxxxxx.supabase.co\n\n' +
        '.env.local 파일에서 NEXT_PUBLIC_SUPABASE_URL 값을 확인하세요.\n' +
        '자세한 내용은 SUPABASE_SETUP.md 파일을 참고하세요.'
    );
  }

  const cookieStore = await cookies();

  return createServerClient(
    supabaseUrl,
    supabaseKey,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          } catch (error) {
            // setAll 메서드는 서버 컴포넌트에서 호출될 수 있으며,
            // 이 경우 쿠키 설정이 실패할 수 있습니다.
            // 서버 액션이나 라우트 핸들러에서는 정상적으로 작동합니다.
          }
        },
      },
    }
  );
};
