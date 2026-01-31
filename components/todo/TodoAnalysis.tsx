/**
 * AI 할 일 분석 컴포넌트
 * 오늘/이번 주 할 일을 AI로 분석하여 인사이트 제공
 */
'use client';

import { useState } from 'react';
import { 
  Sparkles, 
  Loader2, 
  Calendar, 
  TrendingUp, 
  Lightbulb, 
  Target, 
  CheckCircle2, 
  Circle,
  AlertTriangle,
  BarChart3,
  RefreshCw,
  ChevronRight
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';

type AnalysisResult = {
  summary: string;
  urgentTasks: string[];
  insights: string[];
  recommendations: string[];
};

type AnalysisMeta = {
  period: string;
  startDate: string;
  endDate: string;
  totalCount: number;
  completedCount: number;
  incompleteCount?: number;
  completionRate: number;
  priorityCount?: {
    high: number;
    medium: number;
    low: number;
  };
  priorityCompletionRate?: {
    high: number;
    medium: number;
    low: number;
  };
  categoryCount?: Record<string, number>;
  timeDistribution?: {
    morning: number;
    afternoon: number;
    evening: number;
    night: number;
    noTime: number;
  };
  deadlineStatus?: {
    overdue: number;
    dueToday: number;
    upcoming: number;
  };
  dayOfWeekDistribution?: Record<string, number>;
};

export const TodoAnalysis = () => {
  const [activeTab, setActiveTab] = useState<'today' | 'week'>('today');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [meta, setMeta] = useState<AnalysisMeta | null>(null);

  /**
   * AI 분석 실행
   */
  const handleAnalyze = async (period: 'today' | 'week') => {
    try {
      setIsAnalyzing(true);
      setError(null);
      setResult(null);

      const response = await fetch('/api/analyze-todos', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ period }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'AI 분석에 실패했습니다.');
      }

      setResult(data.data);
      setMeta(data.meta);
    } catch (err: any) {
      console.error('AI 분석 오류:', err);
      setError(err.message || 'AI 분석 중 문제가 발생했습니다.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" />
          AI 요약 및 분석
        </CardTitle>
        <CardDescription>
          할 일 목록을 AI가 분석하여 인사이트와 추천 사항을 제공합니다
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as 'today' | 'week')} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="today">오늘의 요약</TabsTrigger>
            <TabsTrigger value="week">이번 주 요약</TabsTrigger>
          </TabsList>

          {/* 오늘의 요약 */}
          <TabsContent value="today" className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                오늘 할 일을 분석합니다
              </p>
              <Button
                onClick={() => handleAnalyze('today')}
                disabled={isAnalyzing}
                size="sm"
                className="gap-2"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    분석 중...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    AI 요약 보기
                  </>
                )}
              </Button>
            </div>

            {error && (
              <Alert variant="destructive">
                <div className="flex items-center justify-between">
                  <AlertDescription className="whitespace-pre-line flex-1">
                    {error}
                  </AlertDescription>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleAnalyze('today')}
                    className="ml-4 gap-2"
                  >
                    <RefreshCw className="h-4 w-4" />
                    재시도
                  </Button>
                </div>
              </Alert>
            )}

            {result && activeTab === 'today' && (
              <TodayAnalysisDisplay result={result} meta={meta} />
            )}
          </TabsContent>

          {/* 이번 주 요약 */}
          <TabsContent value="week" className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                이번 주 전체 할 일을 분석합니다
              </p>
              <Button
                onClick={() => handleAnalyze('week')}
                disabled={isAnalyzing}
                size="sm"
                className="gap-2"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    분석 중...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    AI 요약 보기
                  </>
                )}
              </Button>
            </div>

            {error && (
              <Alert variant="destructive">
                <div className="flex items-center justify-between">
                  <AlertDescription className="whitespace-pre-line flex-1">
                    {error}
                  </AlertDescription>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleAnalyze('week')}
                    className="ml-4 gap-2"
                  >
                    <RefreshCw className="h-4 w-4" />
                    재시도
                  </Button>
                </div>
              </Alert>
            )}

            {result && activeTab === 'week' && (
              <WeekAnalysisDisplay result={result} meta={meta} />
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};

/**
 * 오늘의 요약 표시 컴포넌트
 */
const TodayAnalysisDisplay = ({ 
  result, 
  meta 
}: { 
  result: AnalysisResult; 
  meta: AnalysisMeta | null;
}) => {
  return (
    <div className="space-y-6 mt-6">
      {/* 완료율 카드 */}
      <Card className="border-2">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
            {/* 완료율 숫자 */}
            <div className="flex-shrink-0">
              <div className="text-6xl font-bold text-primary">
                {meta?.completionRate?.toFixed(0) || 0}
                <span className="text-3xl">%</span>
              </div>
              <p className="text-sm text-muted-foreground mt-1">오늘의 완료율</p>
            </div>

            {/* Progress 바 */}
            <div className="flex-1 w-full space-y-3">
              <Progress value={meta?.completionRate || 0} className="h-3" />
              <div className="flex justify-between text-sm">
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  완료 <strong>{meta?.completedCount || 0}개</strong>
                </span>
                <span className="flex items-center gap-2">
                  <Circle className="h-4 w-4 text-gray-400" />
                  남은 할 일 <strong>{meta?.incompleteCount || 0}개</strong>
                </span>
              </div>
            </div>
          </div>

          {/* 전체 요약 */}
          <div className="mt-6 pt-6 border-t">
            <div className="flex items-start gap-3">
              <Calendar className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
              <div>
                <h3 className="font-semibold mb-1">전체 요약</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {result.summary}
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 긴급 할 일 */}
      {result.urgentTasks && result.urgentTasks.length > 0 && (
        <Card className="border-l-4 border-l-red-500">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Target className="h-5 w-5 text-red-600" />
              오늘 집중해야 할 할 일
            </CardTitle>
            <CardDescription>
              우선순위가 높거나 마감이 임박한 작업입니다
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {result.urgentTasks.map((task, index) => (
                <div 
                  key={index}
                  className="flex items-start gap-3 p-3 rounded-lg bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900 hover:bg-red-100 dark:hover:bg-red-950/30 transition-colors"
                >
                  <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400 mt-0.5 flex-shrink-0" />
                  <div className="flex-1">
                    <p className="font-medium text-sm">{task}</p>
                  </div>
                  <Badge variant="destructive" className="flex-shrink-0">
                    긴급
                  </Badge>
                </div>
              ))}
            </div>

            {/* 마감일 현황 */}
            {meta?.deadlineStatus && (
              <div className="mt-4 pt-4 border-t">
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/10">
                    <div className="text-2xl font-bold text-red-600">
                      {meta.deadlineStatus.overdue}
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">연체</div>
                  </div>
                  <div className="p-3 rounded-lg bg-orange-50 dark:bg-orange-950/10">
                    <div className="text-2xl font-bold text-orange-600">
                      {meta.deadlineStatus.dueToday}
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">오늘 마감</div>
                  </div>
                  <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/10">
                    <div className="text-2xl font-bold text-blue-600">
                      {meta.deadlineStatus.upcoming}
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">예정</div>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* 인사이트 */}
      {result.insights && result.insights.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <TrendingUp className="h-5 w-5 text-blue-600" />
              발견한 인사이트
            </CardTitle>
            <CardDescription>
              오늘의 할 일에서 발견한 패턴입니다
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 md:grid-cols-2">
              {result.insights.map((insight, index) => (
                <div 
                  key={index}
                  className="flex items-start gap-3 p-4 rounded-lg bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900"
                >
                  <div className="text-blue-600 dark:text-blue-400 text-lg flex-shrink-0">
                    💡
                  </div>
                  <p className="text-sm leading-relaxed">{insight}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* 추천 사항 */}
      {result.recommendations && result.recommendations.length > 0 && (
        <Card className="border-l-4 border-l-green-500">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Lightbulb className="h-5 w-5 text-green-600" />
              실행 가능한 추천
            </CardTitle>
            <CardDescription>
              오늘 바로 시도해볼 수 있는 방법입니다
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {result.recommendations.map((recommendation, index) => (
                <div 
                  key={index}
                  className="flex items-start gap-3 p-3 rounded-lg bg-green-50 dark:bg-green-950/20 hover:bg-green-100 dark:hover:bg-green-950/30 transition-colors cursor-pointer group"
                >
                  <ChevronRight className="h-5 w-5 text-green-600 dark:text-green-400 mt-0.5 flex-shrink-0 group-hover:translate-x-1 transition-transform" />
                  <p className="text-sm leading-relaxed flex-1">{recommendation}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

/**
 * 이번 주 요약 표시 컴포넌트
 */
const WeekAnalysisDisplay = ({ 
  result, 
  meta 
}: { 
  result: AnalysisResult; 
  meta: AnalysisMeta | null;
}) => {
  const maxDayCount = meta?.dayOfWeekDistribution 
    ? Math.max(...Object.values(meta.dayOfWeekDistribution))
    : 1;

  return (
    <div className="space-y-6 mt-6">
      {/* 주간 완료율 카드 */}
      <Card className="border-2">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
            {/* 완료율 숫자 */}
            <div className="flex-shrink-0">
              <div className="text-6xl font-bold text-primary">
                {meta?.completionRate?.toFixed(0) || 0}
                <span className="text-3xl">%</span>
              </div>
              <p className="text-sm text-muted-foreground mt-1">주간 완료율</p>
            </div>

            {/* Progress 바 */}
            <div className="flex-1 w-full space-y-3">
              <Progress value={meta?.completionRate || 0} className="h-3" />
              <div className="flex flex-col sm:flex-row justify-between gap-2 text-sm">
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  완료 <strong>{meta?.completedCount || 0}개</strong>
                </span>
                <span className="flex items-center gap-2">
                  <Circle className="h-4 w-4 text-gray-400" />
                  남은 할 일 <strong>{meta?.incompleteCount || 0}개</strong>
                </span>
                <span className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-blue-600" />
                  총 <strong>{meta?.totalCount || 0}개</strong>
                </span>
              </div>
            </div>
          </div>

          {/* 전체 요약 */}
          <div className="mt-6 pt-6 border-t">
            <div className="flex items-start gap-3">
              <BarChart3 className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
              <div>
                <h3 className="font-semibold mb-1">주간 요약</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {result.summary}
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 요일별 생산성 패턴 */}
      {meta?.dayOfWeekDistribution && Object.keys(meta.dayOfWeekDistribution).length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <BarChart3 className="h-5 w-5 text-purple-600" />
              요일별 생산성 패턴
            </CardTitle>
            <CardDescription>
              이번 주 요일별 할 일 분포를 확인하세요
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {Object.entries(meta.dayOfWeekDistribution)
                .sort((a, b) => {
                  const dayOrder = ['월', '화', '수', '목', '금', '토', '일'];
                  return dayOrder.indexOf(a[0]) - dayOrder.indexOf(b[0]);
                })
                .map(([day, count]) => {
                  const percentage = (count / maxDayCount) * 100;
                  return (
                    <div key={day}>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium w-12">{day}요일</span>
                        <span className="text-sm text-muted-foreground">{count}개</span>
                      </div>
                      <div className="relative h-8 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                        <div 
                          className="absolute h-full bg-gradient-to-r from-purple-500 to-purple-600 rounded-full transition-all duration-500 flex items-center justify-end pr-3"
                          style={{ width: `${percentage}%` }}
                        >
                          {percentage > 20 && (
                            <span className="text-xs font-semibold text-white">
                              {count}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* 우선순위별 완료율 */}
      {meta?.priorityCompletionRate && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Target className="h-5 w-5 text-orange-600" />
              우선순위별 완료율
            </CardTitle>
            <CardDescription>
              어떤 우선순위를 잘 처리하고 있는지 확인하세요
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-3">
              <div className="p-4 rounded-lg bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900">
                <div className="flex items-center justify-between mb-2">
                  <Badge variant="destructive">높음</Badge>
                  <span className="text-2xl font-bold">{meta.priorityCompletionRate.high.toFixed(0)}%</span>
                </div>
                <Progress value={meta.priorityCompletionRate.high} className="h-2" />
                <p className="text-xs text-muted-foreground mt-2">
                  {meta.priorityCount?.high || 0}개 중 완료
                </p>
              </div>

              <div className="p-4 rounded-lg bg-yellow-50 dark:bg-yellow-950/20 border border-yellow-200 dark:border-yellow-900">
                <div className="flex items-center justify-between mb-2">
                  <Badge variant="outline" className="border-yellow-600 text-yellow-600">보통</Badge>
                  <span className="text-2xl font-bold">{meta.priorityCompletionRate.medium.toFixed(0)}%</span>
                </div>
                <Progress value={meta.priorityCompletionRate.medium} className="h-2" />
                <p className="text-xs text-muted-foreground mt-2">
                  {meta.priorityCount?.medium || 0}개 중 완료
                </p>
              </div>

              <div className="p-4 rounded-lg bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-900">
                <div className="flex items-center justify-between mb-2">
                  <Badge variant="outline" className="border-green-600 text-green-600">낮음</Badge>
                  <span className="text-2xl font-bold">{meta.priorityCompletionRate.low.toFixed(0)}%</span>
                </div>
                <Progress value={meta.priorityCompletionRate.low} className="h-2" />
                <p className="text-xs text-muted-foreground mt-2">
                  {meta.priorityCount?.low || 0}개 중 완료
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 긴급 할 일 */}
      {result.urgentTasks && result.urgentTasks.length > 0 && (
        <Card className="border-l-4 border-l-red-500">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Target className="h-5 w-5 text-red-600" />
              이번 주 긴급 할 일
            </CardTitle>
            <CardDescription>
              우선적으로 처리해야 할 작업입니다
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {result.urgentTasks.map((task, index) => (
                <div 
                  key={index}
                  className="flex items-center gap-3 p-3 rounded-lg bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900"
                >
                  <AlertTriangle className="h-4 w-4 text-red-600 dark:text-red-400 flex-shrink-0" />
                  <p className="text-sm flex-1">{task}</p>
                  <Badge variant="destructive" className="text-xs">긴급</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* 인사이트 */}
      {result.insights && result.insights.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <TrendingUp className="h-5 w-5 text-blue-600" />
              주간 인사이트
            </CardTitle>
            <CardDescription>
              이번 주에서 발견한 패턴과 특징입니다
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 md:grid-cols-2">
              {result.insights.map((insight, index) => (
                <div 
                  key={index}
                  className="flex items-start gap-3 p-4 rounded-lg bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900"
                >
                  <div className="text-blue-600 dark:text-blue-400 text-lg flex-shrink-0">
                    💡
                  </div>
                  <p className="text-sm leading-relaxed">{insight}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* 다음 주 계획 제안 (추천 사항) */}
      {result.recommendations && result.recommendations.length > 0 && (
        <Card className="border-l-4 border-l-green-500">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Lightbulb className="h-5 w-5 text-green-600" />
              다음 주 계획 제안
            </CardTitle>
            <CardDescription>
              이번 주 패턴을 바탕으로 한 다음 주 전략입니다
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {result.recommendations.map((recommendation, index) => (
                <div 
                  key={index}
                  className="flex items-start gap-3 p-3 rounded-lg bg-green-50 dark:bg-green-950/20 hover:bg-green-100 dark:hover:bg-green-950/30 transition-colors cursor-pointer group"
                >
                  <ChevronRight className="h-5 w-5 text-green-600 dark:text-green-400 mt-0.5 flex-shrink-0 group-hover:translate-x-1 transition-transform" />
                  <p className="text-sm leading-relaxed flex-1">{recommendation}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
