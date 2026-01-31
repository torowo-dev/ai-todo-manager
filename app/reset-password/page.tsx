/**
 * 비밀번호 재설정 페이지
 */
'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import Link from 'next/link';
import { CheckCircle2, ArrowLeft, Mail } from 'lucide-react';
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

/**
 * 비밀번호 재설정 폼 검증 스키마
 */
const resetPasswordSchema = z.object({
  email: z
    .string()
    .min(1, '이메일을 입력해주세요.')
    .email('올바른 이메일 형식이 아닙니다.'),
});

type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;

/**
 * 비밀번호 재설정 페이지 컴포넌트
 */
const ResetPasswordPage = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // 폼 설정
  const form = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      email: '',
    },
  });

  /**
   * 비밀번호 재설정 폼 제출 핸들러
   */
  const onSubmit = async (values: ResetPasswordFormValues) => {
    try {
      setIsLoading(true);
      setError(null);

      // TODO: Supabase Auth 비밀번호 재설정 이메일 발송
      console.log('비밀번호 재설정 이메일 발송:', values.email);

      // 임시: 2초 후 성공 시뮬레이션
      await new Promise((resolve) => setTimeout(resolve, 2000));

      setSuccess(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : '이메일 발송 중 오류가 발생했습니다. 다시 시도해주세요.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * 재전송 핸들러
   */
  const handleResend = async () => {
    const email = form.getValues('email');
    if (!email) {
      setError('이메일을 먼저 입력해주세요.');
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      // TODO: 이메일 재발송 로직
      await new Promise((resolve) => setTimeout(resolve, 1000));

      setSuccess(true);
    } catch (err) {
      setError('이메일 재발송에 실패했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthGuard requireAuth={false}>
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 via-background to-secondary/5 p-4">
        <div className="w-full max-w-md">
        {/* 서비스 로고 */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10 mb-4">
            <CheckCircle2 className="w-8 h-8 text-primary" />
          </div>

          <h1 className="text-3xl font-bold mb-2 bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
            AI 할 일 관리
          </h1>
        </div>

        {/* 비밀번호 재설정 카드 */}
        <Card>
          <CardHeader>
            <CardTitle>비밀번호 재설정</CardTitle>
            <CardDescription>
              가입 시 사용한 이메일 주소를 입력하면 비밀번호 재설정 링크를
              보내드립니다.
            </CardDescription>
          </CardHeader>

          <CardContent>
            {/* 오류 메시지 */}
            {error && (
              <Alert variant="destructive" className="mb-4">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {/* 성공 메시지 */}
            {success ? (
              <div className="space-y-4">
                <Alert className="border-success bg-success/10">
                  <Mail className="h-4 w-4 text-success" />
                  <AlertDescription className="text-success ml-2">
                    비밀번호 재설정 이메일을 발송했습니다!
                    <br />
                    이메일을 확인하여 비밀번호를 재설정하세요.
                  </AlertDescription>
                </Alert>

                <div className="text-sm text-muted-foreground space-y-2">
                  <p>• 이메일이 도착하지 않았다면 스팸 메일함을 확인해보세요.</p>
                  <p>• 이메일을 받지 못하셨나요?</p>
                </div>

                <Button
                  variant="outline"
                  className="w-full"
                  onClick={handleResend}
                  disabled={isLoading}
                >
                  {isLoading ? '재전송 중...' : '이메일 재전송'}
                </Button>
              </div>
            ) : (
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
                            disabled={isLoading}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* 전송 버튼 */}
                  <Button type="submit" className="w-full" disabled={isLoading}>
                    {isLoading ? '전송 중...' : '재설정 이메일 전송'}
                  </Button>
                </form>
              </Form>
            )}
          </CardContent>

          <CardFooter className="flex flex-col space-y-3">
            {/* 로그인 페이지로 돌아가기 */}
            <Link
              href="/login"
              className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              로그인 페이지로 돌아가기
            </Link>
          </CardFooter>
        </Card>

        {/* 도움말 */}
        <div className="mt-6 text-center">
          <p className="text-sm text-muted-foreground">
            계정에 문제가 있으신가요?{' '}
            <a
              href="mailto:support@example.com"
              className="text-primary hover:underline"
            >
              고객센터 문의
            </a>
          </p>
        </div>
      </div>
      </div>
    </AuthGuard>
  );
};

export default ResetPasswordPage;
