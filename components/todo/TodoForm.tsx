/**
 * 할 일 추가/편집 폼 컴포넌트
 */
'use client';

import { useEffect, useState, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Sparkles, Loader2, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Todo,
  CreateTodoInput,
  Priority,
  Category,
  PRIORITY_LABELS,
} from '@/lib/types/todo';

/**
 * 폼 검증 스키마
 */
const todoFormSchema = z.object({
  title: z
    .string()
    .min(1, '제목을 입력해주세요.')
    .max(120, '제목은 120자 이내로 입력해주세요.'),
  description: z.string().max(2000, '설명은 2000자 이내로 입력해주세요.').optional(),
  due_date: z.string().optional(),
  priority: z.enum(['high', 'medium', 'low'] as const),
  category: z.array(z.enum(['업무', '개인', '학습'] as const)).optional(),
});

type TodoFormValues = z.infer<typeof todoFormSchema>;

type TodoFormProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: CreateTodoInput) => void;
  initialData?: Todo | null;
  isLoading?: boolean;
};

/**
 * 카테고리 옵션
 */
const CATEGORIES: Category[] = ['업무', '개인', '학습'];

/**
 * 할 일 폼 컴포넌트
 */
export const TodoForm = ({
  open,
  onOpenChange,
  onSubmit,
  initialData,
  isLoading = false,
}: TodoFormProps) => {
  // AI 입력 상태
  const [aiInput, setAiInput] = useState('');
  const [isAiParsing, setIsAiParsing] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<string>('ai');
  
  // Rate Limiting (5초 간격)
  const lastRequestTimeRef = useRef<number>(0);
  const [cooldownRemaining, setCooldownRemaining] = useState<number>(0);
  const cooldownIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const MIN_REQUEST_INTERVAL = 5000; // 5초

  // 폼 설정
  const form = useForm<TodoFormValues>({
    resolver: zodResolver(todoFormSchema),
    defaultValues: {
      title: '',
      description: '',
      due_date: '',
      priority: 'medium',
      category: [],
    },
  });

  // 편집 모드일 때 초기값 설정
  useEffect(() => {
    if (initialData) {
      form.reset({
        title: initialData.title,
        description: initialData.description || '',
        due_date: initialData.due_date
          ? new Date(initialData.due_date).toISOString().slice(0, 16)
          : '',
        priority: initialData.priority,
        category: initialData.category,
      });
    } else {
      form.reset({
        title: '',
        description: '',
        due_date: '',
        priority: 'medium',
        category: [],
      });
    }
  }, [initialData, form]);

  // Cleanup: 컴포넌트 언마운트 시 인터벌 정리
  useEffect(() => {
    return () => {
      if (cooldownIntervalRef.current) {
        clearInterval(cooldownIntervalRef.current);
      }
    };
  }, []);

  /**
   * AI로 자연어 입력 파싱
   */
  const handleAiParse = async () => {
    if (!aiInput.trim()) {
      setAiError('할 일 내용을 입력해주세요.');
      return;
    }

    // Rate Limiting 체크
    const now = Date.now();
    const timeSinceLastRequest = now - lastRequestTimeRef.current;
    
    if (timeSinceLastRequest < MIN_REQUEST_INTERVAL && lastRequestTimeRef.current > 0) {
      const remainingSeconds = Math.ceil((MIN_REQUEST_INTERVAL - timeSinceLastRequest) / 1000);
      setAiError(`너무 빠릅니다! ${remainingSeconds}초 후에 다시 시도해주세요.\n\n💡 할당량 보호를 위해 최소 5초 간격으로 요청이 가능합니다.`);
      
      // 카운트다운 시작
      setCooldownRemaining(remainingSeconds);
      
      if (cooldownIntervalRef.current) {
        clearInterval(cooldownIntervalRef.current);
      }
      
      cooldownIntervalRef.current = setInterval(() => {
        setCooldownRemaining((prev) => {
          if (prev <= 1) {
            if (cooldownIntervalRef.current) {
              clearInterval(cooldownIntervalRef.current);
              cooldownIntervalRef.current = null;
            }
            setAiError(null);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      
      return;
    }

    try {
      setIsAiParsing(true);
      setAiError(null);
      lastRequestTimeRef.current = now;

      const response = await fetch('/api/parse-todo', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ input: aiInput }),
      });

      const result = await response.json();

      if (!response.ok) {
        // API 키 설정 에러인 경우 더 자세한 안내
        if (result.setupGuide) {
          throw new Error(result.error || 'AI 파싱에 실패했습니다.');
        }
        throw new Error(result.error || 'AI 파싱에 실패했습니다.');
      }

      // AI 파싱 결과를 폼에 채우기
      const parsedData = result.data;
      
      // due_date와 due_time을 datetime-local 형식으로 변환
      let dueDateValue = '';
      if (parsedData.due_date) {
        dueDateValue = parsedData.due_date;
        if (parsedData.due_time) {
          dueDateValue += `T${parsedData.due_time}`;
        } else {
          dueDateValue += 'T09:00';
        }
      }

      form.reset({
        title: parsedData.title || '',
        description: parsedData.description || '',
        due_date: dueDateValue,
        priority: parsedData.priority || 'medium',
        category: parsedData.category || [],
      });

      // 직접 입력 탭으로 전환
      setActiveTab('manual');
      setAiInput(''); // AI 입력 초기화
    } catch (error: any) {
      console.error('AI 파싱 오류:', error);
      setAiError(error.message || 'AI로 할 일을 변환하는데 실패했습니다.');
    } finally {
      setIsAiParsing(false);
    }
  };

  // 폼 제출 핸들러
  const handleSubmit = (values: TodoFormValues) => {
    const submitData: CreateTodoInput = {
      title: values.title,
      description: values.description || undefined,
      due_date: values.due_date || undefined,
      priority: values.priority,
      category: values.category || [],
    };
    
    onSubmit(submitData);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {initialData ? '할 일 수정' : '새 할 일 추가'}
          </DialogTitle>
          <DialogDescription>
            {initialData
              ? '할 일 정보를 수정하고 저장 버튼을 눌러주세요.'
              : 'AI로 간편하게 입력하거나 직접 입력할 수 있습니다.'}
          </DialogDescription>
        </DialogHeader>

        {/* 편집 모드가 아닐 때만 탭 표시 */}
        {!initialData ? (
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="ai">
                <Sparkles className="mr-2 h-4 w-4" />
                AI로 입력
              </TabsTrigger>
              <TabsTrigger value="manual">직접 입력</TabsTrigger>
            </TabsList>

            {/* AI 입력 탭 */}
            <TabsContent value="ai" className="space-y-4 mt-4">
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">
                    자연어로 할 일 입력
                  </label>
                  <Textarea
                    placeholder="예: 내일 오후 3시까지 중요한 팀 회의 준비하기"
                    rows={4}
                    value={aiInput}
                    onChange={(e) => setAiInput(e.target.value)}
                    disabled={isAiParsing}
                  />
                  <p className="text-xs text-muted-foreground">
                    💡 날짜, 시간, 우선순위를 포함해서 자유롭게 입력하세요.
                  </p>
                </div>

                {aiError && (
                  <Alert variant="destructive">
                    <AlertDescription className="whitespace-pre-line">
                      {aiError}
                    </AlertDescription>
                  </Alert>
                )}

                <Button
                  type="button"
                  onClick={handleAiParse}
                  disabled={isAiParsing || !aiInput.trim() || cooldownRemaining > 0}
                  className="w-full"
                  size="lg"
                >
                  {isAiParsing ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      AI가 분석 중...
                    </>
                  ) : cooldownRemaining > 0 ? (
                    <>
                      <Clock className="mr-2 h-4 w-4" />
                      {cooldownRemaining}초 후 재시도
                    </>
                  ) : (
                    <>
                      <Sparkles className="mr-2 h-4 w-4" />
                      AI로 변환하기
                    </>
                  )}
                </Button>

                <div className="bg-muted/50 rounded-lg p-4 space-y-3">
                  <div>
                    <p className="text-sm font-medium mb-2">💡 사용 예시</p>
                    <ul className="text-xs text-muted-foreground space-y-1">
                      <li>• "내일 오후 3시까지 중요한 팀 회의 준비하기"</li>
                      <li>• "이번 주말에 운동하기"</li>
                      <li>• "다음주 월요일까지 보고서 작성"</li>
                      <li>• "오늘 저녁 6시 장보기"</li>
                    </ul>
                  </div>
                  <div className="border-t pt-2">
                    <p className="text-xs text-muted-foreground">
                      ⏱️ <strong>요청 제한:</strong> 할당량 보호를 위해 최소 5초 간격으로 요청이 가능합니다.
                    </p>
                  </div>
                </div>
              </div>
            </TabsContent>

            {/* 직접 입력 탭 */}
            <TabsContent value="manual" className="mt-4">
              <Form {...form}>
                <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
            {/* 제목 */}
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>제목 *</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="할 일 제목을 입력하세요"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* 설명 */}
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>설명</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="할 일에 대한 상세 설명을 입력하세요"
                      rows={4}
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    최대 2000자까지 입력 가능합니다.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* 마감일 */}
            <FormField
              control={form.control}
              name="due_date"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>마감일</FormLabel>
                  <FormControl>
                    <Input
                      type="datetime-local"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    마감일을 설정하지 않으면 기한 없는 할 일로 등록됩니다.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* 우선순위 */}
            <FormField
              control={form.control}
              name="priority"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>우선순위 *</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="우선순위를 선택하세요" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {Object.entries(PRIORITY_LABELS).map(([value, label]) => (
                        <SelectItem key={value} value={value}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* 카테고리 */}
            <FormField
              control={form.control}
              name="category"
              render={() => (
                <FormItem>
                  <div className="mb-4">
                    <FormLabel>카테고리</FormLabel>
                    <FormDescription>
                      해당하는 카테고리를 모두 선택하세요.
                    </FormDescription>
                  </div>
                  {CATEGORIES.map((category) => (
                    <FormField
                      key={category}
                      control={form.control}
                      name="category"
                      render={({ field }) => {
                        return (
                          <FormItem
                            key={category}
                            className="flex flex-row items-start space-x-3 space-y-0"
                          >
                            <FormControl>
                              <Checkbox
                                checked={field.value?.includes(category)}
                                onCheckedChange={(checked) => {
                                  return checked
                                    ? field.onChange([...(field.value || []), category])
                                    : field.onChange(
                                        field.value?.filter(
                                          (value) => value !== category
                                        )
                                      );
                                }}
                              />
                            </FormControl>
                            <FormLabel className="font-normal cursor-pointer">
                              {category}
                            </FormLabel>
                          </FormItem>
                        );
                      }}
                    />
                  ))}
                  <FormMessage />
                </FormItem>
              )}
            />

                  <DialogFooter>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => onOpenChange(false)}
                      disabled={isLoading}
                    >
                      취소
                    </Button>
                    <Button type="submit" disabled={isLoading}>
                      {isLoading ? '저장 중...' : '저장'}
                    </Button>
                  </DialogFooter>
                </form>
              </Form>
            </TabsContent>
          </Tabs>
        ) : (
          // 편집 모드: 탭 없이 바로 폼 표시
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
              {/* 제목 */}
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>제목 *</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="할 일 제목을 입력하세요"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* 설명 */}
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>설명</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="할 일에 대한 상세 설명을 입력하세요"
                        rows={4}
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      최대 2000자까지 입력 가능합니다.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* 마감일 */}
              <FormField
                control={form.control}
                name="due_date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>마감일</FormLabel>
                    <FormControl>
                      <Input
                        type="datetime-local"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      마감일을 설정하지 않으면 기한 없는 할 일로 등록됩니다.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* 우선순위 */}
              <FormField
                control={form.control}
                name="priority"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>우선순위 *</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="우선순위를 선택하세요" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {Object.entries(PRIORITY_LABELS).map(([value, label]) => (
                          <SelectItem key={value} value={value}>
                            {label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* 카테고리 */}
              <FormField
                control={form.control}
                name="category"
                render={() => (
                  <FormItem>
                    <div className="mb-4">
                      <FormLabel>카테고리</FormLabel>
                      <FormDescription>
                        해당하는 카테고리를 모두 선택하세요.
                      </FormDescription>
                    </div>
                    {CATEGORIES.map((category) => (
                      <FormField
                        key={category}
                        control={form.control}
                        name="category"
                        render={({ field }) => {
                          return (
                            <FormItem
                              key={category}
                              className="flex flex-row items-start space-x-3 space-y-0"
                            >
                              <FormControl>
                                <Checkbox
                                  checked={field.value?.includes(category)}
                                  onCheckedChange={(checked) => {
                                    return checked
                                      ? field.onChange([...(field.value || []), category])
                                      : field.onChange(
                                          field.value?.filter(
                                            (value) => value !== category
                                          )
                                        );
                                  }}
                                />
                              </FormControl>
                              <FormLabel className="font-normal cursor-pointer">
                                {category}
                              </FormLabel>
                            </FormItem>
                          );
                        }}
                      />
                    ))}
                    <FormMessage />
                  </FormItem>
                )}
              />

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                  disabled={isLoading}
                >
                  취소
                </Button>
                <Button type="submit" disabled={isLoading}>
                  {isLoading ? '저장 중...' : '저장'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  );
};
