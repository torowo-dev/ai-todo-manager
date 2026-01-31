/**
 * 인증된 사용자 정보를 자동으로 로드하는 헤더 컴포넌트
 */
'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Header } from './Header';
import type { User } from '@supabase/supabase-js';

/**
 * Supabase 인증 상태를 확인하고 사용자 정보를 표시하는 헤더
 */
export const AuthHeader = () => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const supabase = createClient();

    // 현재 사용자 정보 가져오기
    const getUser = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        setUser(user);
      } catch (error) {
        console.error('사용자 정보 가져오기 실패:', error);
      } finally {
        setIsLoading(false);
      }
    };

    getUser();

    // 인증 상태 변경 구독
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // 로딩 중이거나 사용자가 없으면 헤더를 표시하지 않음
  if (isLoading || !user) {
    return null;
  }

  // 이메일에서 사용자 이름 추출 (@ 앞부분)
  const userName = user.email?.split('@')[0] || '사용자';

  return <Header userName={userName} userEmail={user.email || ''} />;
};
