/**
 * 메인 페이지 헤더 컴포넌트
 */
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, LogOut, User } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';

type HeaderProps = {
  userName?: string;
  userEmail?: string;
  onLogout?: () => void;
};

/**
 * 헤더 컴포넌트 - 서비스 로고, 사용자 정보, 로그아웃
 */
export const Header = ({
  userName = '사용자',
  userEmail = 'user@example.com',
  onLogout,
}: HeaderProps) => {
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  /**
   * 로그아웃 핸들러
   */
  const handleLogout = async () => {
    try {
      setIsLoggingOut(true);

      // 커스텀 로그아웃 핸들러가 있으면 사용
      if (onLogout) {
        onLogout();
        return;
      }

      // 기본 Supabase 로그아웃 처리
      const supabase = createClient();
      const { error } = await supabase.auth.signOut();

      if (error) {
        console.error('로그아웃 오류:', error);
        alert('로그아웃 중 오류가 발생했습니다. 다시 시도해주세요.');
        return;
      }

      // 로그아웃 성공 - 로그인 페이지로 이동
      console.log('로그아웃 성공');
      router.push('/login');
      router.refresh();
    } catch (err) {
      console.error('로그아웃 처리 중 오류:', err);
      alert('로그아웃 중 오류가 발생했습니다. 다시 시도해주세요.');
    } finally {
      setIsLoggingOut(false);
    }
  };
  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center justify-between px-4">
        {/* 로고 및 서비스 이름 */}
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary/10">
            <CheckCircle2 className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
              AI 할 일 관리
            </h1>
            <p className="text-xs text-muted-foreground">
              스마트한 할 일 관리
            </p>
          </div>
        </div>

        {/* 사용자 메뉴 */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="relative h-10 w-10 rounded-full">
              <Avatar className="h-10 w-10">
                <AvatarFallback className="bg-primary/10 text-primary">
                  <User className="h-5 w-5" />
                </AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-56" align="end" forceMount>
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-1">
                <p className="text-sm font-medium leading-none">{userName}</p>
                <p className="text-xs leading-none text-muted-foreground">
                  {userEmail}
                </p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="cursor-pointer"
            >
              <LogOut className="mr-2 h-4 w-4" />
              <span>{isLoggingOut ? '로그아웃 중...' : '로그아웃'}</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
};
