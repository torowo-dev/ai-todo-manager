/**
 * AI 기반 할 일 목록 분석 API
 * Gemini API를 사용하여 사용자의 할 일을 분석하고 인사이트 제공
 */
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { generateObject } from 'ai';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

/**
 * 분석 결과 스키마
 */
const AnalysisSchema = z.object({
  summary: z.string().describe('전체 요약 (완료율 포함)'),
  urgentTasks: z.array(z.string()).describe('긴급한 할 일 목록 (최대 5개)'),
  insights: z.array(z.string()).describe('발견한 인사이트 (3-5개)'),
  recommendations: z.array(z.string()).describe('실행 가능한 추천 사항 (3-5개)'),
});

export async function POST(request: Request) {
  try {
    // 1. 요청 바디 파싱
    const { period } = await request.json();

    // 2. 기간 검증
    if (!period || !['today', 'week'].includes(period)) {
      return NextResponse.json(
        { error: '분석 기간을 선택해주세요. (today 또는 week)' },
        { status: 400 }
      );
    }

    // 3. 사용자 인증 확인
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: '로그인이 필요합니다.' },
        { status: 401 }
      );
    }

    // 4. 날짜 범위 계산 (한국 시간)
    const now = new Date();
    const kstOffset = 9 * 60;
    const kstNow = new Date(now.getTime() + kstOffset * 60 * 1000);
    
    let startDate: string;
    let endDate: string;
    
    if (period === 'today') {
      // 오늘
      startDate = kstNow.toISOString().split('T')[0];
      endDate = startDate;
    } else {
      // 이번 주 (월요일 ~ 일요일)
      const dayOfWeek = kstNow.getDay();
      const monday = new Date(kstNow);
      monday.setDate(kstNow.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
      
      const sunday = new Date(monday);
      sunday.setDate(monday.getDate() + 6);
      
      startDate = monday.toISOString().split('T')[0];
      endDate = sunday.toISOString().split('T')[0];
    }

    console.log('분석 기간:', { period, startDate, endDate, userId: user.id });

    // 5. Supabase에서 할 일 목록 조회 (모든 할 일 가져오기)
    const { data: allTodos, error: todosError } = await supabase
      .from('todos')
      .select('*')
      .eq('user_id', user.id)
      .order('created_date', { ascending: false });

    if (todosError) {
      console.error('할 일 조회 오류:', todosError);
      return NextResponse.json(
        { error: '할 일 목록을 불러오는데 실패했습니다.' },
        { status: 500 }
      );
    }

    // 6. 날짜 범위에 맞는 할 일 필터링
    // - 마감일이 해당 기간인 할 일
    // - 마감일이 없고 생성일이 해당 기간인 할 일
    
    // 디버깅: 첫 번째 할 일의 날짜 정보 출력
    if (allTodos && allTodos.length > 0) {
      console.log('첫 번째 할 일 날짜 정보:', {
        due_date: allTodos[0].due_date,
        created_date: allTodos[0].created_date,
        title: allTodos[0].title,
      });
    }
    
    const todos = (allTodos || []).filter(todo => {
      // 마감일이 있으면 마감일 기준
      if (todo.due_date) {
        // ISO 타임스탬프에서 날짜 부분만 추출 (YYYY-MM-DD)
        const dueDate = new Date(todo.due_date).toISOString().split('T')[0];
        const match = dueDate >= startDate && dueDate <= endDate;
        console.log(`할 일 "${todo.title}" - 마감일: ${dueDate}, 필터링: ${match}`);
        return match;
      }
      // 마감일이 없으면 생성일 기준
      if (todo.created_date) {
        const createdDate = new Date(todo.created_date).toISOString().split('T')[0];
        const match = createdDate >= startDate && createdDate <= endDate;
        console.log(`할 일 "${todo.title}" - 생성일: ${createdDate}, 필터링: ${match}`);
        return match;
      }
      console.log(`할 일 "${todo.title}" - 날짜 없음, 제외`);
      return false;
    });

    console.log('필터링 결과:', { 
      전체: allTodos?.length || 0, 
      필터링후: todos.length,
      기간: `${startDate} ~ ${endDate}`
    });

    // 7. 할 일이 없는 경우
    if (!todos || todos.length === 0) {
      return NextResponse.json({
        success: true,
        data: {
          summary: period === 'today' 
            ? '오늘 등록된 할 일이 없습니다.' 
            : '이번 주 등록된 할 일이 없습니다.',
          urgentTasks: [],
          insights: [
            period === 'today' 
              ? '오늘은 할 일이 없어 여유로운 하루를 보낼 수 있습니다.' 
              : '이번 주는 할 일이 없어 계획을 세울 시간입니다.',
          ],
          recommendations: [
            '새로운 할 일을 추가해보세요.',
            '다음 주를 위한 계획을 세워보는 건 어떨까요?',
          ],
        },
        meta: {
          period,
          startDate,
          endDate,
          totalCount: 0,
        }
      });
    }

    // 8. API 키 확인
    const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GOOGLE_API_KEY;
    if (!apiKey) {
      console.error('❌ Gemini API 키가 설정되지 않았습니다.');
      return NextResponse.json(
        { error: 'AI 분석 기능을 사용할 수 없습니다. 관리자에게 문의하세요.' },
        { status: 500 }
      );
    }

    // 9. 통계 계산
    const totalCount = todos.length;
    const completedCount = todos.filter(todo => todo.completed).length;
    const incompleteCount = totalCount - completedCount;
    const completionRate = ((completedCount / totalCount) * 100).toFixed(1);
    
    // 우선순위별 통계
    const priorityCount = {
      high: todos.filter(t => t.priority === 'high').length,
      medium: todos.filter(t => t.priority === 'medium').length,
      low: todos.filter(t => t.priority === 'low').length,
    };

    const priorityCompletionRate = {
      high: priorityCount.high > 0 
        ? ((todos.filter(t => t.priority === 'high' && t.completed).length / priorityCount.high) * 100).toFixed(1) 
        : '0',
      medium: priorityCount.medium > 0 
        ? ((todos.filter(t => t.priority === 'medium' && t.completed).length / priorityCount.medium) * 100).toFixed(1) 
        : '0',
      low: priorityCount.low > 0 
        ? ((todos.filter(t => t.priority === 'low' && t.completed).length / priorityCount.low) * 100).toFixed(1) 
        : '0',
    };

    // 카테고리별 통계
    const categoryCount: Record<string, number> = {};
    todos.forEach(todo => {
      if (todo.category && Array.isArray(todo.category)) {
        todo.category.forEach((cat: string) => {
          categoryCount[cat] = (categoryCount[cat] || 0) + 1;
        });
      }
    });

    // 시간대별 분포 (due_time 기준)
    const timeDistribution = {
      morning: todos.filter(t => t.due_time && t.due_time >= '06:00' && t.due_time < '12:00').length,
      afternoon: todos.filter(t => t.due_time && t.due_time >= '12:00' && t.due_time < '18:00').length,
      evening: todos.filter(t => t.due_time && t.due_time >= '18:00' && t.due_time < '22:00').length,
      night: todos.filter(t => t.due_time && (t.due_time >= '22:00' || t.due_time < '06:00')).length,
      noTime: todos.filter(t => !t.due_time).length,
    };

    // 마감일 분석
    const today = kstNow.toISOString().split('T')[0];
    const overdueTodos = todos.filter(t => 
      !t.completed && t.due_date && t.due_date < today
    );
    const todayDueTodos = todos.filter(t => 
      !t.completed && t.due_date === today
    );
    const upcomingTodos = todos.filter(t => 
      !t.completed && t.due_date && t.due_date > today
    );

    // 요일별 분포 (이번 주 요약인 경우)
    const dayOfWeekDistribution: Record<string, number> = {};
    if (period === 'week') {
      todos.forEach(todo => {
        if (todo.due_date) {
          const date = new Date(todo.due_date);
          const dayName = ['일', '월', '화', '수', '목', '금', '토'][date.getDay()];
          dayOfWeekDistribution[dayName] = (dayOfWeekDistribution[dayName] || 0) + 1;
        }
      });
    }

    // 10. 할 일 데이터를 텍스트로 변환
    const todosText = todos.map((todo, index) => {
      const status = todo.completed ? '✅ 완료' : '⏳ 미완료';
      const priorityMap: Record<string, string> = { 
        high: '🔴 높음', 
        medium: '🟡 보통', 
        low: '🟢 낮음' 
      };
      const priority = priorityMap[todo.priority as string] || '보통';
      const categories = Array.isArray(todo.category) ? todo.category.join(', ') : '없음';
      const dueInfo = todo.due_date 
        ? `마감: ${todo.due_date}${todo.due_time ? ` ${todo.due_time}` : ''}`
        : '마감일 없음';
      
      return `${index + 1}. [${status}] ${todo.title}
   - 우선순위: ${priority}
   - 카테고리: ${categories}
   - ${dueInfo}
   ${todo.description ? `- 설명: ${todo.description}` : ''}`;
    }).join('\n\n');

    console.log('AI 분석 시작:', { totalCount, completedCount, completionRate });

    // 11. Google AI 클라이언트 생성
    const google = createGoogleGenerativeAI({
      apiKey: apiKey,
    });

    // 12. Gemini API 호출
    const result = await generateObject({
      model: google('gemini-2.5-flash'),
      schema: AnalysisSchema,
      prompt: `당신은 친절하고 통찰력 있는 생산성 코치입니다. 사용자의 할 일 목록을 깊이 있게 분석하여 실용적인 인사이트와 동기부여가 되는 추천 사항을 제공하세요.

# 📊 분석 데이터

## 기본 정보
- **분석 기간**: ${period === 'today' ? '오늘 (당일)' : '이번 주 (주간)'}
- **날짜 범위**: ${startDate} ~ ${endDate}
- **총 할 일**: ${totalCount}개
- **완료**: ${completedCount}개 | **미완료**: ${incompleteCount}개
- **전체 완료율**: ${completionRate}%

## 📋 우선순위별 분석
- **높음**: ${priorityCount.high}개 (완료율 ${priorityCompletionRate.high}%)
- **보통**: ${priorityCount.medium}개 (완료율 ${priorityCompletionRate.medium}%)
- **낮음**: ${priorityCount.low}개 (완료율 ${priorityCompletionRate.low}%)

## 🏷️ 카테고리별 분포
${Object.entries(categoryCount).map(([cat, count]) => `- ${cat}: ${count}개 (${((count/totalCount)*100).toFixed(1)}%)`).join('\n')}

## ⏰ 시간대별 업무 분포
- 오전 (06:00-12:00): ${timeDistribution.morning}개
- 오후 (12:00-18:00): ${timeDistribution.afternoon}개
- 저녁 (18:00-22:00): ${timeDistribution.evening}개
- 밤 (22:00-06:00): ${timeDistribution.night}개
- 시간 미지정: ${timeDistribution.noTime}개

## 📅 마감일 현황
- 연체됨 (과거): ${overdueTodos.length}개
- 오늘 마감: ${todayDueTodos.length}개
- 예정됨 (미래): ${upcomingTodos.length}개
${period === 'week' && Object.keys(dayOfWeekDistribution).length > 0 ? `
## 📆 요일별 분포
${Object.entries(dayOfWeekDistribution).map(([day, count]) => `- ${day}요일: ${count}개`).join('\n')}
` : ''}

## 📝 상세 할 일 목록
${todosText}

---

# 🎯 분석 지침 (매우 중요!)

## 1. summary (전체 요약) ⭐
${period === 'today' ? `
**[오늘의 요약 작성 방법]**
- 오늘 하루의 생산성을 한 문장으로 압축
- 완료율을 포함하되, 남은 할 일에 집중
- 오늘 집중해야 할 핵심 메시지 전달
- 예시:
  * "8개 중 5개 완료! (62.5%) 남은 3개도 충분히 해낼 수 있어 💪"
  * "오늘 할 일 12개 중 9개 완료! (75%) 거의 다 왔어, 힘내! 🔥"
  * "5개 중 2개 완료 (40%) 오후 집중력을 발휘할 시간이야! ⚡"
` : `
**[이번 주 요약 작성 방법]**
- 한 주간의 전체적인 흐름과 성과를 요약
- 완료율과 함께 주간 패턴 언급
- 다음 주를 위한 긍정적 마무리
- 예시:
  * "이번 주 25개 중 18개 완료! (72%) 정말 생산적인 한 주였어 🌟"
  * "총 15개 중 10개 완료 (67%) 꾸준한 페이스, 멋져! 👏"
  * "30개 중 22개 완료! (73%) 월화 집중력이 특히 좋았어 💯"
`}

## 2. urgentTasks (긴급 할 일) 🚨
- **선정 기준**:
  1. 우선순위 '높음' + 미완료
  2. 오늘/내일 마감 + 미완료
  3. 연체된 할 일 (과거 마감일)
- **최대 5개까지** 제목만 나열
- 없으면 빈 배열 []
- **중요**: 제목만 간단히! (상태, 날짜, 부연설명 제외)
- 예시: ["프로젝트 발표 준비", "고객 미팅 자료", "주간 보고서"]

## 3. insights (발견한 인사이트) 💡
**데이터 기반으로 3-5개의 통찰 제공**

### 필수 분석 항목:
${period === 'today' ? `
**[오늘 분석 초점]**
1. **완료율 평가**: 완료율이 높으면 칭찬, 낮으면 격려
   - 70% 이상: "완료율 ${completionRate}%! 정말 집중력 있게 하고 있어 🎉"
   - 50-70%: "완료율 ${completionRate}%, 괜찮은 페이스야! 조금만 더 힘내자 💪"
   - 50% 미만: "완료율 ${completionRate}%, 아직 시간 있으니 차근차근 해보자 ⏰"

2. **우선순위별 패턴**: 높은 우선순위의 완료율 분석
   - "높은 우선순위 ${priorityCount.high}개 중 완료율 ${priorityCompletionRate.high}% - 중요한 일부터 잘 처리하고 있어! 🎯"

3. **시간대별 집중도**: 어느 시간대에 할 일이 많은지
   - 오전 많음: "오전 시간대에 ${timeDistribution.morning}개 집중! 아침형 인간이네 ☀️"
   - 오후 많음: "오후에 할 일 ${timeDistribution.afternoon}개! 오전에 준비운동 하고 오후 전력질주 🏃"

4. **긴급도 분석**: 오늘 마감이 얼마나 있는지
   - "오늘 마감 ${todayDueTodos.length}개! 집중력 발휘할 시간이야 ⚡"
   - "연체된 할 일 ${overdueTodos.length}개가 있어, 먼저 정리하면 마음이 가벼워질 거야 🧹"

5. **카테고리 균형**: 업무/개인 균형
   - 업무 많음: "업무 비중이 높네! 개인 시간도 챙기면 좋겠어 🏋️"
   - 균형 좋음: "업무와 개인 생활 밸런스가 좋아! 👍"
` : `
**[주간 분석 초점]**
1. **주간 완료율 평가**:
   - 70% 이상: "이번 주 완료율 ${completionRate}%! 정말 생산적인 한 주였어 🏆"
   - 50-70%: "완료율 ${completionRate}%, 꾸준하게 잘 해내고 있어 💪"
   - 50% 미만: "완료율 ${completionRate}%, 다음 주는 좀 더 여유롭게 계획해보자 📅"

2. **요일별 생산성**: 가장 생산적인 요일 찾기
   - "${Object.entries(dayOfWeekDistribution).sort((a,b) => b[1] - a[1])[0]?.[0]}요일에 할 일이 가장 많았어! 이날이 집중력 최고인 듯 🔥"

3. **우선순위별 완료 패턴**: 어떤 우선순위를 잘 처리하는지
   - "높은 우선순위 완료율 ${priorityCompletionRate.high}% - 중요한 일 처리 능력 탁월! 🎯"
   - "낮은 우선순위 완료율 ${priorityCompletionRate.low}% - 급하지 않은 일도 조금씩 처리하면 좋겠어 🐢"

4. **시간대별 업무 패턴**: 주로 어느 시간대에 일하는지
   - "오후 시간대(${timeDistribution.afternoon}개)에 집중! 오전은 준비, 오후는 실행 패턴이네 🌅"

5. **카테고리 분포 & 균형**:
   - 한쪽 편중: "${Object.entries(categoryCount).sort((a,b) => b[1] - a[1])[0]?.[0]} 카테고리가 ${((Object.values(categoryCount).sort((a,b) => b - a)[0] / totalCount) * 100).toFixed(0)}%! 다음 주는 다른 영역도 신경 써보자 ⚖️"
   - 균형 좋음: "여러 영역을 골고루 챙기고 있어! 밸런스 좋아 👍"

6. **미완료 할 일 패턴**: 어떤 유형을 미루는지
   - 높은 우선순위 미완료 많음: "중요한 일을 좀 미루는 경향이 있어 보여, 다음 주는 우선순위대로 해보자 📌"
`}

### 작성 스타일:
- 이모지를 **자연스럽게** 활용
- 부정적 표현 절대 금지 → 항상 개선점으로 전환
- 데이터 숫자를 구체적으로 언급
- 친구처럼 대화하듯 편안하게

## 4. recommendations (실행 가능한 추천) ✨
**즉시 실천 가능한 구체적 조언 3-5개**

### 추천 카테고리별 예시:
${period === 'today' ? `
**[오늘의 추천 - 당일 집중]**

**A. 우선순위 재조정**
- "긴급한 할 일 ${todayDueTodos.length}개부터 먼저 처리해보자! 🎯"
- "높은 우선순위 ${priorityCount.high - (completedCount)}개가 남았어, 이것만 집중! 🔥"

**B. 시간 관리**
- 오후 집중: "오후에 ${timeDistribution.afternoon}개 집중! 오전엔 가볍게 워밍업하고 오후 전력질주 ⚡"
- 오전 집중: "오전 ${timeDistribution.morning}개를 11시 전까지 끝내면 오후가 여유로워 ☕"
- 저녁: "저녁 시간대 ${timeDistribution.evening}개는 퇴근 전에 마무리하면 완벽! 🌙"

**C. 연체 할 일 처리**
- "${overdueTodos.length}개 연체됐어! 가장 간단한 것부터 하나씩 지워나가보자 🧹"

**D. 휴식 & 재충전**
- "오늘 ${completedCount}개나 했어! 잠깐 쉬었다 마무리하면 더 효율적일 거야 ☕"
- "집중력 떨어지면 10분 산책하고 오면 리셋돼 🚶"

**E. 동기부여**
- "남은 ${incompleteCount}개만 끝내면 완벽한 하루! 너라면 할 수 있어 💪"
- "${completionRate}% 달성! 80% 목표로 조금만 더 힘내보자 🎯"
` : `
**[주간 추천 - 다음 주 준비]**

**A. 다음 주 계획**
- "이번 주 완료율 ${completionRate}%! 다음 주는 ${Math.min(parseFloat(completionRate) + 10, 100)}% 목표로 도전해보자 🎯"
- "${Object.entries(dayOfWeekDistribution).sort((a,b) => b[1] - a[1])[0]?.[0]}요일에 할 일이 많았어! 다음 주는 좀 더 분산시켜보자 📅"

**B. 우선순위 전략**
- "높은 우선순위 ${priorityCount.high}개 중 완료율 ${priorityCompletionRate.high}% - 다음 주는 중요한 일을 주 초에 배치해보자 🎯"
- "낮은 우선순위도 ${priorityCompletionRate.low}% 정도는 처리하면 밀리지 않아 🐢"

**C. 시간 분산**
- "주 중반에 할 일이 몰렸어! 다음 주는 월화에 좀 더 배치하면 여유로워 ⚖️"
- "${timeDistribution.afternoon}개가 오후 집중! 오전도 활용하면 부담 줄어들 거야 🌅"

**D. 카테고리 균형**
- "업무 비중 높았어! 다음 주는 운동/개인 시간도 스케줄에 넣어보자 🏃"
- "여러 영역 골고루 챙겼어! 이 밸런스 유지하면 번아웃 예방돼 👍"

**E. 생산성 패턴 활용**
- "이번 주 패턴을 보니 ${Object.entries(dayOfWeekDistribution).sort((a,b) => b[1] - a[1])[0]?.[0]}요일이 가장 생산적! 중요한 일은 이날 배치하자 📌"
- "완료율 ${completionRate}%면 정말 잘하고 있어! 이 페이스 유지하면 돼 🌟"

**F. 동기부여 & 격려**
- "이번 주 ${completedCount}개나 완료! 스스로 대단하다고 생각해도 돼 🏆"
- "다음 주는 좀 더 여유롭게 계획하고, 성취감 느끼며 하나씩 해보자 ✨"
`}

### 작성 규칙:
- **"~하세요" → "~해보자", "~하면 좋겠어"** 형태로 친근하게
- 숫자를 구체적으로 언급 (예: "3개 남았어", "오후 5개")
- 실천 가능한 구체적 행동 (예: "11시 전까지", "가장 간단한 것부터")
- 긍정적이고 격려하는 톤 유지

---

# ✅ 최종 체크리스트

1. **데이터 기반**: 모든 인사이트와 추천이 실제 데이터에 근거
2. **긍정적 톤**: 비판 금지, 항상 격려와 개선점으로 전환
3. **구체적 숫자**: "많아요"보다 "5개"처럼 구체적으로
4. **실행 가능**: 추상적 조언 금지, 즉시 실천 가능한 것만
5. **친근한 반말**: "~해요" (X) → "~해보자" (O)
6. **이모지 활용**: 각 문장마다 자연스럽게 1개씩
7. **기간별 차별화**: 오늘(당일 집중) vs 이번 주(패턴 분석)

**반드시 JSON 형식으로만 응답하세요!**`,
    });

    console.log('AI 분석 결과:', result.object);

    // 13. 응답 반환
    return NextResponse.json({
      success: true,
      data: result.object,
      meta: {
        period,
        startDate,
        endDate,
        totalCount,
        completedCount,
        incompleteCount,
        completionRate: parseFloat(completionRate),
        priorityCount,
        priorityCompletionRate: {
          high: parseFloat(priorityCompletionRate.high),
          medium: parseFloat(priorityCompletionRate.medium),
          low: parseFloat(priorityCompletionRate.low),
        },
        categoryCount,
        timeDistribution,
        deadlineStatus: {
          overdue: overdueTodos.length,
          dueToday: todayDueTodos.length,
          upcoming: upcomingTodos.length,
        },
        ...(period === 'week' && { dayOfWeekDistribution }),
      }
    });

  } catch (error: any) {
    console.error('❌ AI 분석 중 오류 발생:', error);
    console.error('오류 타입:', error?.constructor?.name);
    console.error('오류 메시지:', error?.message);

    const errorMessage = error?.message?.toLowerCase() || '';

    // 할당량 초과 에러
    if (errorMessage.includes('quota') || errorMessage.includes('limit')) {
      return NextResponse.json(
        { 
          error: 'AI 서비스 사용량을 초과했습니다.\n\n잠시 후 다시 시도해주세요.',
        },
        { status: 429 }
      );
    }

    // 일반 에러
    return NextResponse.json(
      { 
        error: 'AI 분석에 실패했습니다.\n\n다시 시도해주세요.',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined,
      },
      { status: 500 }
    );
  }
}
