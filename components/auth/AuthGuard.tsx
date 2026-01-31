/**
 * 인증이 필요한 페이지를 보호하는 컴포넌트
 */
'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from './AuthProvider';

type AuthGuardProps = {
  children: React.ReactNode;
  requireAuth?: boolean; // true: 로그인 필요, false: 비로그인만 허용
};

/**
 * 인증 가드
 * - requireAuth=true: 로그인한 사용자만 접근 가능
 * - requireAuth=false: 로그인하지 않은 사용자만 접근 가능
 */
export const AuthGuard = ({ children, requireAuth = true }: AuthGuardProps) => {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;

    if (requireAuth && !user) {
      // 로그인 필요한데 로그인 안 됨
      router.push('/login');
    } else if (!requireAuth && user) {
      // 비로그인만 허용인데 로그인 됨
      router.push('/');
    }
  }, [user, loading, requireAuth, router]);

  // 로딩 중
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">로딩 중...</p>
        </div>
      </div>
    );
  }

  // 인증 상태가 요구사항과 맞지 않으면 아무것도 표시하지 않음
  if (requireAuth && !user) return null;
  if (!requireAuth && user) return null;

  // 정상적인 경우 children 렌더링
  return <>{children}</>;
};
