/**
 * 로그인 페이지
 */
'use client';

import { useState, useEffect, Suspense } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { CheckCircle2, Sparkles } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { AuthGuard } from '@/components/auth';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';

/**
 * 로그인 폼 검증 스키마
 */
const loginSchema = z.object({
  email: z
    .string()
    .min(1, '이메일을 입력해주세요.')
    .email('올바른 이메일 형식이 아닙니다.'),
  password: z
    .string()
    .min(1, '비밀번호를 입력해주세요.')
    .min(6, '비밀번호는 최소 6자 이상이어야 합니다.'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

/**
 * 로그인 페이지 컨텐츠 컴포넌트 (useSearchParams 사용)
 */
const LoginPageContent = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isEmailNotConfirmed, setIsEmailNotConfirmed] = useState(false);
  const [isInvalidCredentials, setIsInvalidCredentials] = useState(false);
  const [isResendingEmail, setIsResendingEmail] = useState(false);
  const [resendSuccess, setResendSuccess] = useState(false);

  // 폼 설정
  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  // URL 파라미터에서 오류 메시지 확인
  useEffect(() => {
    const errorFromUrl = searchParams.get('error');
    if (errorFromUrl) {
      setError(decodeURIComponent(errorFromUrl));
      // URL에서 error 파라미터 제거
      router.replace('/login', { scroll: false });
    }
  }, [searchParams, router]);

  /**
   * Supabase 에러를 사용자 친화적인 메시지로 변환
   */
  const getErrorMessage = (error: string): string => {
    if (error.includes('Invalid login credentials')) {
      return '이메일 또는 비밀번호가 올바르지 않습니다. 계정이 없으시다면 회원가입을 진행해주세요.';
    }
    if (error.includes('Email not confirmed')) {
      return '이메일 인증이 완료되지 않았습니다. 이메일을 확인해주세요.';
    }
    if (error.includes('User not found')) {
      return '존재하지 않는 계정입니다. 회원가입을 진행해주세요.';
    }
    if (error.includes('Email rate limit exceeded')) {
      return '너무 많은 요청이 발생했습니다. 잠시 후 다시 시도해주세요.';
    }
    return '로그인 중 오류가 발생했습니다. 다시 시도해주세요.';
  };

  /**
   * 이메일 인증 재전송 핸들러
   */
  const handleResendEmail = async () => {
    try {
      setIsResendingEmail(true);
      setResendSuccess(false);

      const email = form.getValues('email');
      if (!email) {
        alert('이메일 주소를 입력해주세요.');
        return;
      }

      const supabase = createClient();
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: email,
      });

      if (error) {
        console.error('이메일 재전송 오류:', error);
        alert('이메일 재전송에 실패했습니다. 잠시 후 다시 시도해주세요.');
        return;
      }

      setResendSuccess(true);
      setTimeout(() => setResendSuccess(false), 5000);
    } catch (err) {
      console.error('이메일 재전송 처리 중 오류:', err);
      alert('이메일 재전송에 실패했습니다. 잠시 후 다시 시도해주세요.');
    } finally {
      setIsResendingEmail(false);
    }
  };

  /**
   * 로그인 폼 제출 핸들러
   */
  const onSubmit = async (values: LoginFormValues) => {
    try {
      setIsLoading(true);
      setError(null);
      setIsEmailNotConfirmed(false);
      setIsInvalidCredentials(false);
      setResendSuccess(false);

      const supabase = createClient();

      // Supabase Auth 로그인
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: values.email,
        password: values.password,
      });

      if (signInError) {
        console.error('로그인 오류:', signInError);
        
        // 이메일 미인증 오류 체크
        if (signInError.message.includes('Email not confirmed')) {
          setIsEmailNotConfirmed(true);
        }
        
        // 잘못된 로그인 정보 오류 체크
        if (signInError.message.includes('Invalid login credentials')) {
          setIsInvalidCredentials(true);
        }
        
        throw new Error(signInError.message);
      }

      // 로그인 성공
      if (data.session) {
        console.log('로그인 성공:', data.user?.email);
        
        // 메인 페이지로 이동
        router.push('/');
        router.refresh();
      }
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : '알 수 없는 오류가 발생했습니다.';
      setError(getErrorMessage(errorMessage));
      console.error('로그인 처리 중 오류:', err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthGuard requireAuth={false}>
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 via-background to-secondary/5 p-4">
        <div className="w-full max-w-md">
        {/* 서비스 로고 및 소개 */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10 mb-4">
            <CheckCircle2 className="w-8 h-8 text-primary" />
          </div>
          
          <h1 className="text-3xl font-bold mb-2 bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
            AI 할 일 관리
          </h1>
          
          <p className="text-muted-foreground flex items-center justify-center gap-2">
            <Sparkles className="w-4 h-4 text-secondary" />
            AI가 도와주는 스마트한 할 일 관리
          </p>
        </div>

        {/* 로그인 카드 */}
        <Card>
          <CardHeader>
            <CardTitle>로그인</CardTitle>
            <CardDescription>
              이메일과 비밀번호를 입력하여 로그인하세요.
            </CardDescription>
          </CardHeader>

          <CardContent>
            {/* 오류 메시지 */}
            {error && (
              <Alert variant="destructive" className="mb-4">
                <AlertDescription>
                  {error}
                  {isEmailNotConfirmed && (
                    <div className="mt-3 pt-3 border-t border-destructive/20">
                      <p className="text-sm mb-2">
                        📧 인증 이메일을 받지 못하셨나요?
                      </p>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleResendEmail}
                        disabled={isResendingEmail}
                        className="w-full"
                      >
                        {isResendingEmail ? '전송 중...' : '인증 이메일 재전송'}
                      </Button>
                    </div>
                  )}
                  {isInvalidCredentials && (
                    <div className="mt-3 pt-3 border-t border-destructive/20">
                      <Link
                        href="/signup"
                        className="text-sm font-semibold underline hover:no-underline inline-flex items-center gap-1"
                      >
                        → 회원가입 페이지로 이동
                      </Link>
                    </div>
                  )}
                </AlertDescription>
              </Alert>
            )}

            {/* 이메일 재전송 성공 메시지 */}
            {resendSuccess && (
              <Alert className="mb-4 border-green-500 bg-green-50 dark:bg-green-950">
                <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" />
                <AlertDescription className="text-green-800 dark:text-green-200">
                  인증 이메일을 다시 발송했습니다. 이메일을 확인해주세요.
                </AlertDescription>
              </Alert>
            )}

            {/* 로그인 폼 */}
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                {/* 이메일 */}
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>이메일</FormLabel>
                      <FormControl>
                        <Input
                          type="email"
                          placeholder="example@email.com"
                          autoComplete="email"
                          disabled={isLoading}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* 비밀번호 */}
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>비밀번호</FormLabel>
                      <FormControl>
                        <Input
                          type="password"
                          placeholder="••••••••"
                          autoComplete="current-password"
                          disabled={isLoading}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* 비밀번호 찾기 링크 */}
                <div className="flex justify-end">
                  <Link
                    href="/reset-password"
                    className="text-sm text-primary hover:underline"
                  >
                    비밀번호를 잊으셨나요?
                  </Link>
                </div>

                {/* 로그인 버튼 */}
                <Button
                  type="submit"
                  className="w-full"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <span className="flex items-center gap-2">
                      <span className="animate-spin">⏳</span>
                      로그인 중...
                    </span>
                  ) : (
                    '로그인'
                  )}
                </Button>
              </form>
            </Form>
          </CardContent>

          <CardFooter className="flex flex-col space-y-4">
            <Separator />
            
            {/* 회원가입 링크 */}
            <div className="text-center text-sm text-muted-foreground">
              아직 계정이 없으신가요?{' '}
              <Link
                href="/signup"
                className="font-semibold text-primary hover:underline"
              >
                회원가입
              </Link>
            </div>
          </CardFooter>
        </Card>

        {/* 서비스 특징 */}
        <div className="mt-8 text-center space-y-2">
          <p className="text-sm text-muted-foreground">
            ✨ AI 기반 자연어 할 일 생성
          </p>
          <p className="text-sm text-muted-foreground">
            📊 스마트한 일일/주간 요약
          </p>
          <p className="text-sm text-muted-foreground">
            🎯 우선순위 기반 효율적 관리
          </p>
        </div>
      </div>
      </div>
    </AuthGuard>
  );
};

/**
 * 로그인 페이지 (Suspense로 감싼 wrapper)
 */
const LoginPage = () => {
  return (
    <Suspense fallback={<div className="flex items-center justify-center min-h-screen">로딩 중...</div>}>
      <LoginPageContent />
    </Suspense>
  );
};

export default LoginPage;
