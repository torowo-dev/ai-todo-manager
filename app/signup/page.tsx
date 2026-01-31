/**
 * 회원가입 페이지
 */
'use client';

import { useState, useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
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
 * 회원가입 폼 검증 스키마
 */
const signupSchema = z
  .object({
    email: z
      .string()
      .min(1, '이메일을 입력해주세요.')
      .email('올바른 이메일 형식이 아닙니다.'),
    password: z
      .string()
      .min(1, '비밀번호를 입력해주세요.')
      .min(6, '비밀번호는 최소 6자 이상이어야 합니다.')
      .regex(
        /^(?=.*[a-zA-Z])(?=.*[0-9])/,
        '비밀번호는 영문과 숫자를 포함해야 합니다.'
      ),
    confirmPassword: z.string().min(1, '비밀번호 확인을 입력해주세요.'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: '비밀번호가 일치하지 않습니다.',
    path: ['confirmPassword'],
  });

type SignupFormValues = z.infer<typeof signupSchema>;

/**
 * 회원가입 페이지 컴포넌트
 */
const SignupPage = () => {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [isRateLimited, setIsRateLimited] = useState(false);
  const [retryAfter, setRetryAfter] = useState<number>(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const [needsEmailConfirmation, setNeedsEmailConfirmation] = useState(false);

  // 폼 설정
  const form = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      email: '',
      password: '',
      confirmPassword: '',
    },
  });

  // 컴포넌트 언마운트 시 타이머 정리
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);

  /**
   * Supabase 에러를 사용자 친화적인 메시지로 변환
   */
  const getErrorMessage = (error: string): string => {
    const lowerError = error.toLowerCase();
    
    // 중복 이메일 관련 오류들 (데이터베이스 검증 포함)
    if (
      error.includes('이미 가입된 이메일입니다') ||
      error.includes('다른 계정으로 가입을 부탁드립니다') ||
      lowerError.includes('user already registered') ||
      lowerError.includes('already registered') ||
      lowerError.includes('already been registered') ||
      lowerError.includes('duplicate') ||
      lowerError.includes('already exists')
    ) {
      return '이미 가입된 이메일입니다. 다른 계정으로 가입을 부탁드립니다.';
    }
    
    if (lowerError.includes('password should be at least')) {
      return '비밀번호는 최소 6자 이상이어야 합니다.';
    }
    
    if (lowerError.includes('invalid email')) {
      return '올바른 이메일 형식이 아닙니다.';
    }
    
    if (lowerError.includes('email rate limit exceeded') || lowerError.includes('rate limit')) {
      return '너무 많은 회원가입 시도가 감지되었습니다. 보안을 위해 일시적으로 차단되었습니다. 60초 후에 다시 시도해주세요.';
    }
    
    if (lowerError.includes('unable to validate email address')) {
      return '이메일 주소를 확인할 수 없습니다. 올바른 이메일을 입력해주세요.';
    }
    
    if (lowerError.includes('weak password')) {
      return '비밀번호가 너무 약합니다. 영문, 숫자를 포함하여 6자 이상 입력해주세요.';
    }
    
    return '회원가입 중 오류가 발생했습니다. 다시 시도해주세요.';
  };

  /**
   * 회원가입 폼 제출 핸들러
   */
  const onSubmit = async (values: SignupFormValues) => {
    try {
      setIsLoading(true);
      setError(null);
      setNeedsEmailConfirmation(false);

      const supabase = createClient();

      // ✅ 1단계: 데이터베이스에서 이메일 중복 검증
      console.log('이메일 중복 확인 중:', values.email);
      const { data: emailExists, error: checkError } = await supabase.rpc(
        'check_email_exists',
        { check_email: values.email }
      );

      if (checkError) {
        console.warn('이메일 중복 확인 실패:', checkError.message);
        // 중복 확인 실패 시 계속 진행 (RPC 함수가 없을 수 있음)
      } else if (emailExists === true) {
        console.log('이미 가입된 이메일:', values.email);
        throw new Error('이미 가입된 이메일입니다. 다른 계정으로 가입을 부탁드립니다.');
      }

      // ✅ 2단계: Supabase Auth 회원가입
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: values.email,
        password: values.password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (signUpError) {
        console.error('회원가입 오류:', signUpError);
        throw new Error(signUpError.message);
      }

      // ✅ 3단계: 회원가입 결과 검증
      if (!data.user) {
        console.error('회원가입 실패: 사용자가 생성되지 않았습니다.');
        throw new Error('이미 가입된 이메일입니다. 다른 계정으로 가입을 부탁드립니다.');
      }

      // 이미 확인된 이메일인 경우 (중복 가입 시도 - 추가 안전장치)
      if (data.user.email_confirmed_at) {
        console.log('이미 확인된 사용자:', data.user.email);
        throw new Error('이미 가입된 이메일입니다. 다른 계정으로 가입을 부탁드립니다.');
      }

      // 회원가입 성공
      setSuccess(true);

      // 환영 이메일 발송 (백그라운드에서 실행, 실패해도 회원가입은 정상 진행)
      if (data.user) {
        const userName = data.user.email?.split('@')[0];
        fetch('/api/send-welcome-email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: values.email,
            userName: userName,
          }),
        })
          .then((res) => res.json())
          .then((data) => {
            console.log('환영 이메일 발송 완료:', data);
          })
          .catch((err) => {
            console.error('환영 이메일 발송 실패 (회원가입은 정상 완료):', err);
          });
      }

      // 이메일 확인이 필요한 경우 (session이 null인 경우)
      if (data.user && !data.session) {
        setNeedsEmailConfirmation(true);
        // 이메일 확인 안내 메시지 표시 (UI에서 처리)
      } else {
        // 이메일 확인이 필요 없는 경우 (즉시 로그인 상태)
        // 2초 후 메인 페이지로 이동
        setTimeout(() => {
          router.push('/');
          router.refresh();
        }, 2000);
      }
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : '알 수 없는 오류가 발생했습니다.';
      
      // Rate limit 에러 감지
      const lowerError = errorMessage.toLowerCase();
      if (lowerError.includes('email rate limit exceeded') || lowerError.includes('rate limit')) {
        setIsRateLimited(true);
        setRetryAfter(60); // 60초 대기
        
        // 기존 타이머가 있으면 정리
        if (timerRef.current) {
          clearInterval(timerRef.current);
        }
        
        // 카운트다운 타이머 시작
        timerRef.current = setInterval(() => {
          setRetryAfter((prev) => {
            if (prev <= 1) {
              if (timerRef.current) {
                clearInterval(timerRef.current);
                timerRef.current = null;
              }
              setIsRateLimited(false);
              return 0;
            }
            return prev - 1;
          });
        }, 1000);
      }
      
      setError(getErrorMessage(errorMessage));
      console.error('회원가입 처리 중 오류:', err);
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

        {/* 회원가입 카드 */}
        <Card>
          <CardHeader>
            <CardTitle>회원가입</CardTitle>
            <CardDescription>
              이메일과 비밀번호를 입력하여 계정을 만드세요.
            </CardDescription>
          </CardHeader>

          <CardContent>
            {/* 오류 메시지 */}
            {error && (
              <Alert variant="destructive" className="mb-4">
                <AlertDescription>
                  {error}
                  
                  {/* Rate Limit 에러 시 카운트다운 표시 */}
                  {isRateLimited && retryAfter > 0 && (
                    <div className="mt-3 pt-3 border-t border-destructive/20">
                      <div className="flex items-center gap-2 text-sm">
                        <div className="animate-pulse">⏳</div>
                        <span className="font-semibold">
                          {retryAfter}초 후에 다시 시도할 수 있습니다
                        </span>
                      </div>
                      <p className="text-xs mt-2 text-muted-foreground">
                        💡 이메일 주소를 다시 확인해주세요. 잘못된 형식이나 오타가 있을 수 있습니다.
                      </p>
                    </div>
                  )}
                  
                  {/* 중복 회원 에러 시 로그인 링크 */}
                  {!isRateLimited && (error.includes('이미 등록된') || error.includes('이미 가입된') || error.includes('다른 계정으로') || error.includes('로그인')) && (
                    <div className="mt-3 pt-3 border-t border-destructive/20">
                      <Link
                        href="/login"
                        className="text-sm font-semibold underline hover:no-underline"
                      >
                        → 로그인 페이지로 이동
                      </Link>
                    </div>
                  )}
                </AlertDescription>
              </Alert>
            )}

            {/* 성공 메시지 */}
            {success && (
              <Alert className="mb-4 border-green-500 bg-green-50 dark:bg-green-950">
                <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" />
                <AlertDescription className="text-green-800 dark:text-green-200">
                  {needsEmailConfirmation ? (
                    <>
                      <strong>회원가입이 완료되었습니다!</strong>
                      <br />
                      이메일 인증 링크를 발송했습니다. 이메일을 확인하여 계정을
                      활성화해주세요.
                    </>
                  ) : (
                    <>
                      <strong>회원가입이 완료되었습니다!</strong>
                      <br />
                      메인 페이지로 이동합니다...
                    </>
                  )}
                </AlertDescription>
              </Alert>
            )}

            {/* 회원가입 폼 */}
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(onSubmit)}
                className="space-y-4"
              >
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
                          disabled={isLoading || success}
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
                          placeholder="영문, 숫자 포함 6자 이상"
                          autoComplete="new-password"
                          disabled={isLoading || success}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* 비밀번호 확인 */}
                <FormField
                  control={form.control}
                  name="confirmPassword"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>비밀번호 확인</FormLabel>
                      <FormControl>
                        <Input
                          type="password"
                          placeholder="비밀번호를 다시 입력하세요"
                          autoComplete="new-password"
                          disabled={isLoading || success}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* 이메일 인증 안내 */}
                {!success && (
                  <div className="text-sm text-muted-foreground bg-muted/50 p-3 rounded-md">
                    💡 가입 후 이메일 인증이 필요할 수 있습니다.
                  </div>
                )}

                {/* 회원가입 버튼 */}
                {!success ? (
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={isLoading || isRateLimited}
                  >
                    {isLoading ? (
                      <span className="flex items-center gap-2">
                        <span className="animate-spin">⏳</span>
                        가입 중...
                      </span>
                    ) : isRateLimited && retryAfter > 0 ? (
                      <span className="flex items-center gap-2">
                        <span className="animate-pulse">⏳</span>
                        {retryAfter}초 후 재시도
                      </span>
                    ) : (
                      '회원가입'
                    )}
                  </Button>
                ) : needsEmailConfirmation ? (
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={() => router.push('/login')}
                  >
                    로그인 페이지로 이동
                  </Button>
                ) : null}
              </form>
            </Form>
          </CardContent>

          <CardFooter className="flex flex-col space-y-4">
            <Separator />

            {/* 로그인 링크 */}
            <div className="text-center text-sm text-muted-foreground">
              이미 계정이 있으신가요?{' '}
              <Link
                href="/login"
                className="font-semibold text-primary hover:underline"
              >
                로그인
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

export default SignupPage;
