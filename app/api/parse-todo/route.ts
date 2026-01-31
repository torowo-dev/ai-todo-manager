/**
 * AI 기반 자연어 할 일 파싱 API
 * Gemini API를 사용하여 자연어를 구조화된 할 일 데이터로 변환
 */
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { generateObject } from 'ai';
import { NextResponse } from 'next/server';
import { z } from 'zod';

/**
 * 입력 검증 상수
 */
const INPUT_CONSTRAINTS = {
  MIN_LENGTH: 2,
  MAX_LENGTH: 500,
  MAX_TITLE_LENGTH: 100,
  MIN_TITLE_LENGTH: 2,
} as const;

/**
 * 입력 전처리: 공백 정리 및 정규화
 */
const preprocessInput = (input: string): string => {
  return input
    .trim() // 앞뒤 공백 제거
    .replace(/\s+/g, ' ') // 연속된 공백을 하나로 통합
    .normalize('NFC'); // 유니코드 정규화 (한글 호환)
};

/**
 * 입력 검증: 길이 및 내용 확인
 */
const validateInput = (input: string): { valid: boolean; error?: string } => {
  // 빈 문자열 체크
  if (!input || input.trim().length === 0) {
    return { valid: false, error: '할 일 내용을 입력해주세요.' };
  }

  const trimmedInput = input.trim();

  // 최소 길이 체크
  if (trimmedInput.length < INPUT_CONSTRAINTS.MIN_LENGTH) {
    return { 
      valid: false, 
      error: `할 일 내용이 너무 짧습니다. 최소 ${INPUT_CONSTRAINTS.MIN_LENGTH}자 이상 입력해주세요.` 
    };
  }

  // 최대 길이 체크
  if (trimmedInput.length > INPUT_CONSTRAINTS.MAX_LENGTH) {
    return { 
      valid: false, 
      error: `입력이 너무 깁니다. ${INPUT_CONSTRAINTS.MAX_LENGTH}자 이내로 입력해주세요. (현재: ${trimmedInput.length}자)` 
    };
  }

  // 의미 있는 내용이 있는지 체크 (특수문자나 이모지만 있는 경우 방지)
  const hasAlphanumericOrKorean = /[a-zA-Z0-9가-힣]/.test(trimmedInput);
  if (!hasAlphanumericOrKorean) {
    return { 
      valid: false, 
      error: '할 일 내용에 문자나 숫자가 포함되어야 합니다.' 
    };
  }

  return { valid: true };
};

/**
 * 후처리: AI 결과 검증 및 조정
 */
const postprocessResult = (result: any, currentDate: string): any => {
  const processed = { ...result };

  // 1. 제목 검증 및 조정
  if (processed.title) {
    // 제목이 너무 긴 경우 자동 축약
    if (processed.title.length > INPUT_CONSTRAINTS.MAX_TITLE_LENGTH) {
      processed.title = processed.title.substring(0, INPUT_CONSTRAINTS.MAX_TITLE_LENGTH - 3) + '...';
    }
    
    // 제목이 너무 짧은 경우 경고 (하지만 거부하지는 않음)
    if (processed.title.length < INPUT_CONSTRAINTS.MIN_TITLE_LENGTH) {
      console.warn('⚠️ 제목이 너무 짧습니다:', processed.title);
    }

    // 제목 앞뒤 공백 제거
    processed.title = processed.title.trim();
  } else {
    // 제목이 없는 경우 기본값 설정
    processed.title = '새 할 일';
  }

  // 2. 날짜 검증 (과거 날짜 체크)
  if (processed.due_date) {
    try {
      const dueDate = new Date(processed.due_date);
      const today = new Date(currentDate);
      
      // 날짜를 자정으로 맞춰서 비교 (시간 무시)
      dueDate.setHours(0, 0, 0, 0);
      today.setHours(0, 0, 0, 0);
      
      if (dueDate < today) {
        console.warn('⚠️ 과거 날짜가 설정되었습니다:', processed.due_date);
        // 과거 날짜는 null로 설정
        processed.due_date = null;
        processed.due_time = null;
      }
    } catch (error) {
      console.error('❌ 날짜 파싱 오류:', error);
      processed.due_date = null;
      processed.due_time = null;
    }
  }

  // 3. 우선순위 기본값
  if (!processed.priority || !['high', 'medium', 'low'].includes(processed.priority)) {
    processed.priority = 'medium';
  }

  // 4. 카테고리 기본값
  if (!processed.category || !Array.isArray(processed.category) || processed.category.length === 0) {
    processed.category = ['기타'];
  }

  // 5. 설명 정리
  if (processed.description) {
    processed.description = processed.description.trim();
    // 설명이 제목과 같으면 제거
    if (processed.description === processed.title) {
      processed.description = null;
    }
  }

  return processed;
};

// 할 일 스키마 정의
const TodoSchema = z.object({
  title: z.string().describe('할 일의 제목 (간결하게 20자 이내)'),
  description: z.string().optional().describe('할 일의 상세 설명 (선택사항)'),
  priority: z.enum(['high', 'medium', 'low']).describe('우선순위: high(긴급/중요), medium(보통), low(나중에)'),
  category: z.array(z.enum(['업무', '개인', '학습', '운동', '쇼핑', '기타'])).describe('카테고리 (여러 개 가능)'),
  due_date: z.string().optional().describe('마감일 (YYYY-MM-DD 형식, 예: 2026-01-16)'),
  due_time: z.string().optional().describe('마감 시간 (HH:mm 형식, 예: 15:00)'),
});

export async function POST(request: Request) {
  try {
    // 1. 요청 바디 파싱
    let body;
    try {
      body = await request.json();
    } catch (error) {
      return NextResponse.json(
        { 
          error: '잘못된 요청 형식입니다.',
          hint: 'JSON 형식으로 데이터를 전송해주세요.'
        },
        { status: 400 }
      );
    }

    const { input } = body;

    // 2. 타입 검증
    if (typeof input !== 'string') {
      return NextResponse.json(
        { 
          error: '할 일 내용은 문자열이어야 합니다.',
          received: typeof input
        },
        { status: 400 }
      );
    }

    // 3. 입력 전처리
    const processedInput = preprocessInput(input);

    // 4. 입력 검증
    const validation = validateInput(processedInput);
    if (!validation.valid) {
      return NextResponse.json(
        { 
          error: validation.error,
          received_length: processedInput.length,
          constraints: {
            min_length: INPUT_CONSTRAINTS.MIN_LENGTH,
            max_length: INPUT_CONSTRAINTS.MAX_LENGTH,
          }
        },
        { status: 400 }
      );
    }

    // API 키 확인 (GOOGLE_GENERATIVE_AI_API_KEY 또는 GOOGLE_API_KEY)
    const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GOOGLE_API_KEY;
    if (!apiKey) {
      console.error('❌ Gemini API 키가 설정되지 않았습니다.');
      console.error('💡 .env.local 파일에 다음 중 하나를 추가하세요:');
      console.error('   GOOGLE_GENERATIVE_AI_API_KEY=your_api_key');
      console.error('   또는');
      console.error('   GOOGLE_API_KEY=your_api_key');
      
      return NextResponse.json(
        { 
          error: 'AI 기능을 사용하려면 Gemini API 키가 필요합니다.\n\n.env.local 파일에 다음을 추가하세요:\nGOOGLE_API_KEY=your_api_key\n\n자세한 내용은 GEMINI_API_SETUP.md를 참고하세요.',
          setupGuide: '/GEMINI_API_SETUP.md'
        },
        { status: 500 }
      );
    }

    // 현재 날짜와 시간 정보 (한국 시간)
    const now = new Date();
    const kstOffset = 9 * 60; // KST는 UTC+9
    const kstNow = new Date(now.getTime() + kstOffset * 60 * 1000);
    const currentDate = kstNow.toISOString().split('T')[0];
    const currentTime = kstNow.toTimeString().split(' ')[0].substring(0, 5);
    const currentYear = kstNow.getFullYear();
    const currentDayOfWeek = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'][kstNow.getDay()];
    
    // 날짜 계산 헬퍼
    const tomorrow = new Date(kstNow);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowDate = tomorrow.toISOString().split('T')[0];
    
    const dayAfterTomorrow = new Date(kstNow);
    dayAfterTomorrow.setDate(dayAfterTomorrow.getDate() + 2);
    const dayAfterTomorrowDate = dayAfterTomorrow.toISOString().split('T')[0];

    console.log('AI 파싱 시작:', { 
      original: input,
      processed: processedInput, 
      length: processedInput.length,
      currentDate, 
      currentTime, 
      currentDayOfWeek 
    });

    // Google AI 클라이언트 생성 (API 키 명시적 전달)
    const google = createGoogleGenerativeAI({
      apiKey: apiKey,
    });

    // Gemini API 호출
    // gemini-2.5-flash: 2026년 최신 안정 모델
    const result = await generateObject({
      model: google('gemini-2.5-flash'),
      schema: TodoSchema,
      prompt: `당신은 한국어 할 일 관리 전문가입니다. 사용자의 자연어 입력을 분석하여 구조화된 할 일 데이터로 변환하세요.

## 현재 시간 정보
- 현재 날짜: ${currentDate}
- 현재 시간: ${currentTime}
- 현재 년도: ${currentYear}
- 현재 요일: ${currentDayOfWeek}
- 내일 날짜: ${tomorrowDate}
- 모레 날짜: ${dayAfterTomorrowDate}

## 사용자 입력
"${processedInput}"

## 변환 규칙

### 1. 제목(title) 추출
- 핵심 행동만 간결하게 추출 (20자 이내)
- 불필요한 수식어 제거
- 예: "급하게 회의 준비하기" → "회의 준비"

### 2. 설명(description)
- 추가 세부사항이 있으면 포함
- 없으면 생략 (null)

### 3. 날짜 처리 규칙 (due_date) ⚠️ 정확히 계산
- "오늘" → ${currentDate}
- "내일" → ${tomorrowDate}
- "모레" → ${dayAfterTomorrowDate}
- "이번 주 금요일" → 현재 날짜(${currentDate})에서 가장 가까운 금요일 (오늘이 금요일이면 오늘, 지났으면 다음 주 금요일)
- "다음 주 월요일" → 다음 주의 월요일 날짜
- "3일 후" → ${currentDate}에서 3일 더한 날짜
- "일주일 후" → ${currentDate}에서 7일 더한 날짜
- 날짜 언급 없음 → null
- 년도 없으면 ${currentYear} 사용
- 형식: YYYY-MM-DD (예: 2026-01-16)

### 4. 시간 처리 규칙 (due_time) ⚠️ 정확한 매칭
- "아침" → "09:00"
- "점심" → "12:00"
- "오후" → "14:00"
- "저녁" → "18:00"
- "밤" → "21:00"
- "오전 9시", "9시" → "09:00"
- "오후 3시", "15시" → "15:00"
- "오후 5시 30분" → "17:30"
- 시간 언급 없지만 날짜 있음 → "09:00" (기본값)
- 날짜도 시간도 없음 → null
- 형식: HH:mm (예: 09:00, 15:30)

### 5. 우선순위(priority) 키워드 기반 판단
⚠️ 다음 키워드가 포함되면 해당 우선순위로 분류:

**high (높음)**:
- 키워드: "급하게", "중요한", "빨리", "꼭", "반드시", "긴급", "중요"
- 예: "급하게 보고서 작성" → high

**low (낮음)**:
- 키워드: "여유롭게", "천천히", "언젠가", "나중에", "여유"
- 예: "여유롭게 책 읽기" → low

**medium (보통)** - 기본값:
- 키워드: "보통", "적당히" 또는 우선순위 키워드 없음
- 예: "운동하기" → medium

### 6. 카테고리(category) 분류 키워드 기반
⚠️ 입력에서 다음 키워드를 찾아 해당 카테고리 선택 (1-2개):

**업무**:
- 키워드: "회의", "보고서", "프로젝트", "업무", "팀", "발표", "미팅"
- 예: "팀 회의 준비" → ["업무"]

**개인**:
- 키워드: "쇼핑", "친구", "가족", "개인", "장보기", "구매", "만남"
- 예: "친구 만나기" → ["개인"]

**운동** (학습 카테고리의 운동에서 분리):
- 키워드: "운동", "헬스", "요가", "조깅", "수영", "필라테스", "병원", "건강"
- 예: "헬스장 가기" → ["운동"]

**학습**:
- 키워드: "공부", "책", "강의", "학습", "독서", "공부하기", "읽기"
- 예: "영어 공부" → ["학습"]

**쇼핑**:
- 키워드: "쇼핑", "장보기", "구매", "사기", "마트"
- 예: "마트 가기" → ["쇼핑"]

**기타**:
- 위 키워드에 해당하지 않으면 → ["기타"]

### 7. JSON 응답 형식 ⚠️ 반드시 준수
반드시 다음 형식의 JSON으로만 응답하세요:

{
  "title": "할 일 제목",
  "description": "설명 또는 null",
  "priority": "high" | "medium" | "low",
  "category": ["카테고리1", "카테고리2"],
  "due_date": "YYYY-MM-DD" | null,
  "due_time": "HH:mm" | null
}

## 변환 예시

### 예시 1
입력: "내일 오후 3시까지 중요한 팀 회의 준비하기"
출력:
{
  "title": "팀 회의 준비",
  "priority": "high",
  "category": ["업무"],
  "due_date": "${tomorrowDate}",
  "due_time": "15:00"
}

### 예시 2
입력: "주말에 여유롭게 책 읽기"
출력:
{
  "title": "책 읽기",
  "priority": "low",
  "category": ["학습"],
  "due_date": "[이번 주 토요일 날짜]",
  "due_time": "09:00"
}

### 예시 3
입력: "급하게 버그 수정하기"
출력:
{
  "title": "버그 수정",
  "priority": "high",
  "category": ["업무"],
  "due_date": null,
  "due_time": null
}

### 예시 4
입력: "모레 아침에 운동하기"
출력:
{
  "title": "운동",
  "priority": "medium",
  "category": ["운동"],
  "due_date": "${dayAfterTomorrowDate}",
  "due_time": "09:00"
}

### 예시 5
입력: "다음주 월요일 저녁에 친구 만나기"
출력:
{
  "title": "친구 만나기",
  "priority": "medium",
  "category": ["개인"],
  "due_date": "[다음 주 월요일 날짜 계산]",
  "due_time": "18:00"
}

⚠️ 중요: 반드시 위 규칙을 정확히 따라 JSON 형식으로만 응답하세요.`,
    });

    console.log('AI 파싱 원본 결과:', result.object);

    // 5. 후처리: 결과 검증 및 조정
    const processedResult = postprocessResult(result.object, currentDate);
    
    console.log('AI 파싱 후처리 결과:', processedResult);

    // 6. 최종 검증
    if (!processedResult.title || processedResult.title.trim().length === 0) {
      return NextResponse.json(
        { 
          error: 'AI가 할 일 제목을 생성하지 못했습니다.\n\n더 구체적으로 입력해주세요.',
          suggestion: '예: "내일 오후 3시 회의", "이번 주말 운동하기"'
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: processedResult,
      meta: {
        original_input: input,
        processed_input: processedInput,
        input_length: processedInput.length,
      }
    });
  } catch (error: any) {
    console.error('❌ AI 파싱 중 오류 발생:', error);
    console.error('오류 타입:', error?.constructor?.name);
    console.error('오류 메시지:', error?.message);
    console.error('오류 상세:', error?.cause || error?.response?.data || 'N/A');

    // 에러 타입별 처리
    const errorMessage = error?.message?.toLowerCase() || '';
    const errorString = JSON.stringify(error).toLowerCase();

    // API 키 관련 에러
    if (
      errorMessage.includes('api key') ||
      errorMessage.includes('api_key') ||
      errorMessage.includes('invalid_api_key') ||
      errorMessage.includes('authentication') ||
      errorMessage.includes('unauthorized') ||
      errorString.includes('401')
    ) {
      return NextResponse.json(
        { 
          error: 'Gemini API 키가 올바르지 않습니다.\n\n다음을 확인해주세요:\n1. API 키가 올바른지 확인\n2. Google AI Studio에서 키가 활성화되었는지 확인\n3. 서버를 재시작했는지 확인',
          hint: 'https://makersuite.google.com/app/apikey'
        },
        { status: 500 }
      );
    }

    // 할당량 초과 에러
    if (
      errorMessage.includes('quota') || 
      errorMessage.includes('limit') ||
      errorMessage.includes('rate') ||
      errorMessage.includes('resource') ||
      errorString.includes('429')
    ) {
      // 실제 에러 메시지에서 제한 정보 추출
      let quotaInfo = '잠시 후 다시 시도해주세요.';
      
      if (errorMessage.includes('minute')) {
        quotaInfo = '분당 요청 제한을 초과했습니다. 1분 후 다시 시도해주세요.';
      } else if (errorMessage.includes('day')) {
        quotaInfo = '일일 요청 제한을 초과했습니다. 내일 다시 시도해주세요.';
      } else if (errorMessage.includes('token')) {
        quotaInfo = '토큰 제한을 초과했습니다. 입력을 짧게 하거나 잠시 후 다시 시도해주세요.';
      }
      
      return NextResponse.json(
        { 
          error: `AI 서비스 사용량을 초과했습니다.\n\n${quotaInfo}\n\n💡 Gemini 2.5 Flash 무료 할당량:\n- 분당 15회 요청 (RPM)\n- 일일 1,500회 요청 (RPD)\n- 분당 100만 토큰 (TPM)`,
          details: process.env.NODE_ENV === 'development' ? error.message : undefined,
        },
        { status: 429 }
      );
    }

    // 모델 관련 에러
    if (errorMessage.includes('model') || errorMessage.includes('not found')) {
      return NextResponse.json(
        { 
          error: 'AI 모델을 찾을 수 없습니다.\n\n사용 중인 모델이 더 이상 지원되지 않을 수 있습니다.',
          details: process.env.NODE_ENV === 'development' ? error.message : undefined,
        },
        { status: 500 }
      );
    }

    // 일반 에러
    return NextResponse.json(
      { 
        error: 'AI로 할 일을 변환하는데 실패했습니다.\n\n다시 시도해주세요.',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined,
      },
      { status: 500 }
    );
  }
}
