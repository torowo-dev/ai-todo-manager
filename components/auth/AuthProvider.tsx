/**
 * 인증 상태를 전역으로 관리하는 Provider
 */
'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import type { User } from '@supabase/supabase-js';

type AuthContextType = {
  user: User | null;
  loading: boolean;
};

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
});

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

type AuthProviderProps = {
  children: React.ReactNode;
};

/**
 * 인증 상태 Provider
 * - 로그인 상태 전역 관리
 * - 인증 상태 변경 실시간 감지
 * - 자동 리다이렉트 처리
 */
export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const supabase = createClient();

    // 현재 세션 확인
    const getUser = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        setUser(user);
      } catch (error) {
        console.error('사용자 정보 가져오기 실패:', error);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    getUser();

    // 인증 상태 변경 구독
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // 인증 상태에 따른 자동 리다이렉트
  useEffect(() => {
    if (loading) return;

    // 공개 페이지 (인증 없이 접근 가능)
    const publicPaths = ['/login', '/signup', '/reset-password'];
    const isPublicPath = publicPaths.some((path) => pathname.startsWith(path));

    // 로그인 안 된 상태에서 보호된 페이지 접근 시도
    if (!user && !isPublicPath) {
      console.log('🔒 인증 필요 - 로그인 페이지로 이동');
      router.push('/login');
      return;
    }

    // 로그인된 상태에서 로그인/회원가입 페이지 접근 시도
    if (user && isPublicPath) {
      console.log('✅ 이미 로그인됨 - 메인 페이지로 이동');
      router.push('/');
      return;
    }
  }, [user, loading, pathname, router]);

  return (
    <AuthContext.Provider value={{ user, loading }}>
      {children}
    </AuthContext.Provider>
  );
};
