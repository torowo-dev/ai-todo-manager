# 입력 검증 기능 추가 완료 ✅

## 📋 개요

AI 할 일 생성 API에 **포괄적인 입력 검증, 전처리, 후처리 기능**을 추가하여 더욱 안정적이고 정확한 서비스를 제공합니다.

---

## ✅ 추가된 기능

### 1. 입력 검증 (Validation)

#### 빈 문자열 체크
```typescript
if (!input || input.trim().length === 0) {
  return { error: '할 일 내용을 입력해주세요.' };
}
```

#### 최소 길이 제한 (2자)
```typescript
if (input.length < 2) {
  return { error: '할 일 내용이 너무 짧습니다. 최소 2자 이상 입력해주세요.' };
}
```

#### 최대 길이 제한 (500자)
```typescript
if (input.length > 500) {
  return { error: '입력이 너무 깁니다. 500자 이내로 입력해주세요. (현재: 523자)' };
}
```

#### 의미 있는 내용 확인
```typescript
// 특수문자나 이모지만 있는 경우 방지
const hasAlphanumericOrKorean = /[a-zA-Z0-9가-힣]/.test(input);
if (!hasAlphanumericOrKorean) {
  return { error: '할 일 내용에 문자나 숫자가 포함되어야 합니다.' };
}
```

### 2. 전처리 (Preprocessing)

#### 앞뒤 공백 제거
```typescript
input.trim()
```

#### 연속된 공백을 하나로 통합
```typescript
input.replace(/\s+/g, ' ')
```

#### 유니코드 정규화
```typescript
input.normalize('NFC') // 한글 호환성 문자 정규화
```

**예시**:
```javascript
입력: "   내일    오후   3시    회의   "
전처리: "내일 오후 3시 회의"
```

### 3. 후처리 (Postprocessing)

#### 제목 자동 조정
```typescript
// 제목이 너무 긴 경우 (100자 초과)
if (title.length > 100) {
  title = title.substring(0, 97) + '...';
}

// 제목이 없는 경우
if (!title) {
  title = '새 할 일';
}
```

#### 과거 날짜 검증
```typescript
const dueDate = new Date(due_date);
const today = new Date();

if (dueDate < today) {
  console.warn('⚠️ 과거 날짜가 설정되었습니다');
  due_date = null; // 과거 날짜는 제거
  due_time = null;
}
```

#### 필수 필드 기본값 설정
```typescript
// 우선순위 기본값
if (!priority) {
  priority = 'medium';
}

// 카테고리 기본값
if (!category || category.length === 0) {
  category = ['기타'];
}
```

#### 중복 제거
```typescript
// 설명이 제목과 같으면 제거
if (description === title) {
  description = null;
}
```

### 4. 오류 응답 개선

#### 400: 잘못된 입력
```json
{
  "error": "할 일 내용이 너무 짧습니다. 최소 2자 이상 입력해주세요.",
  "received_length": 1,
  "constraints": {
    "min_length": 2,
    "max_length": 500
  }
}
```

#### 429: API 호출 한도 초과
```json
{
  "error": "AI 서비스 사용량을 초과했습니다.\n\n분당 요청 제한을 초과했습니다. 1분 후 다시 시도해주세요.\n\n💡 Gemini 1.5 Flash 무료 할당량:\n- 분당 15회 요청\n- 일일 1,500회 요청\n- 분당 100만 토큰"
}
```

#### 500: AI 처리 실패
```json
{
  "error": "AI로 할 일을 변환하는데 실패했습니다.\n\n다시 시도해주세요.",
  "details": "Model not found" // 개발 환경에서만
}
```

---

## 📊 검증 규칙 상세

### 입력 길이 제약

| 항목 | 최소 | 최대 |
|------|------|------|
| **입력 텍스트** | 2자 | 500자 |
| **제목** | 2자 | 100자 |

### 검증 흐름

```
사용자 입력
    ↓
1. JSON 파싱 검증
    ↓
2. 타입 검증 (string)
    ↓
3. 전처리 (공백 정리, 정규화)
    ↓
4. 길이 검증 (2-500자)
    ↓
5. 내용 검증 (문자/숫자 포함)
    ↓
6. AI 파싱
    ↓
7. 후처리 (날짜 검증, 제목 조정, 기본값)
    ↓
8. 최종 검증 (제목 확인)
    ↓
결과 반환
```

---

## 🧪 테스트 케이스

### 테스트 1: 빈 입력

**입력**:
```json
{ "input": "" }
```

**응답**: `400 Bad Request`
```json
{
  "error": "할 일 내용을 입력해주세요.",
  "received_length": 0,
  "constraints": {
    "min_length": 2,
    "max_length": 500
  }
}
```

### 테스트 2: 너무 짧은 입력

**입력**:
```json
{ "input": "ㅁ" }
```

**응답**: `400 Bad Request`
```json
{
  "error": "할 일 내용이 너무 짧습니다. 최소 2자 이상 입력해주세요.",
  "received_length": 1,
  "constraints": {
    "min_length": 2,
    "max_length": 500
  }
}
```

### 테스트 3: 공백만 있는 입력

**입력**:
```json
{ "input": "     " }
```

**응답**: `400 Bad Request`
```json
{
  "error": "할 일 내용을 입력해주세요."
}
```

### 테스트 4: 특수문자만 있는 입력

**입력**:
```json
{ "input": "!@#$%^&*()" }
```

**응답**: `400 Bad Request`
```json
{
  "error": "할 일 내용에 문자나 숫자가 포함되어야 합니다."
}
```

### 테스트 5: 연속 공백 정규화

**입력**:
```json
{ "input": "내일    오후     3시    회의" }
```

**전처리 후**:
```
"내일 오후 3시 회의"
```

**응답**: `200 OK`
```json
{
  "success": true,
  "data": {
    "title": "회의",
    "due_date": "2026-01-16",
    "due_time": "15:00",
    "priority": "medium",
    "category": ["업무"]
  },
  "meta": {
    "original_input": "내일    오후     3시    회의",
    "processed_input": "내일 오후 3시 회의",
    "input_length": 14
  }
}
```

### 테스트 6: 과거 날짜 입력

**입력**:
```json
{ "input": "어제 회의" }
```

**응답**: `200 OK`
```json
{
  "success": true,
  "data": {
    "title": "회의",
    "due_date": null, // 과거 날짜는 자동 제거
    "due_time": null,
    "priority": "medium",
    "category": ["업무"]
  }
}
```

**콘솔 로그**:
```
⚠️ 과거 날짜가 설정되었습니다: 2026-01-14
```

### 테스트 7: 제목이 너무 긴 경우

**입력**:
```json
{
  "input": "이것은 매우 긴 제목으로 100자를 넘는 아주아주아주아주아주 긴 할 일 제목입니다 계속 이어집니다..."
}
```

**응답**: `200 OK`
```json
{
  "success": true,
  "data": {
    "title": "이것은 매우 긴 제목으로 100자를 넘는 아주아주아주아주아주 긴 할 일 제목입니다 계속 이어집니다 계속 이어집니다 계속 이어...", // 100자로 자동 축약
    "priority": "medium",
    "category": ["기타"]
  }
}
```

### 테스트 8: 제목 생성 실패

AI가 제목을 생성하지 못한 경우:

**응답**: `500 Internal Server Error`
```json
{
  "error": "AI가 할 일 제목을 생성하지 못했습니다.\n\n더 구체적으로 입력해주세요.",
  "suggestion": "예: \"내일 오후 3시 회의\", \"이번 주말 운동하기\""
}
```

---

## 🔧 구현 세부사항

### 1. 입력 검증 상수

```typescript
const INPUT_CONSTRAINTS = {
  MIN_LENGTH: 2,
  MAX_LENGTH: 500,
  MAX_TITLE_LENGTH: 100,
  MIN_TITLE_LENGTH: 2,
} as const;
```

### 2. 전처리 함수

```typescript
const preprocessInput = (input: string): string => {
  return input
    .trim()                  // 앞뒤 공백 제거
    .replace(/\s+/g, ' ')    // 연속 공백 → 하나로
    .normalize('NFC');        // 유니코드 정규화
};
```

### 3. 검증 함수

```typescript
const validateInput = (input: string): { valid: boolean; error?: string } => {
  // 빈 문자열 체크
  if (!input || input.trim().length === 0) {
    return { valid: false, error: '할 일 내용을 입력해주세요.' };
  }

  const trimmedInput = input.trim();

  // 최소 길이
  if (trimmedInput.length < INPUT_CONSTRAINTS.MIN_LENGTH) {
    return { 
      valid: false, 
      error: `할 일 내용이 너무 짧습니다. 최소 ${INPUT_CONSTRAINTS.MIN_LENGTH}자 이상 입력해주세요.` 
    };
  }

  // 최대 길이
  if (trimmedInput.length > INPUT_CONSTRAINTS.MAX_LENGTH) {
    return { 
      valid: false, 
      error: `입력이 너무 깁니다. ${INPUT_CONSTRAINTS.MAX_LENGTH}자 이내로 입력해주세요. (현재: ${trimmedInput.length}자)` 
    };
  }

  // 의미 있는 내용 체크
  const hasAlphanumericOrKorean = /[a-zA-Z0-9가-힣]/.test(trimmedInput);
  if (!hasAlphanumericOrKorean) {
    return { 
      valid: false, 
      error: '할 일 내용에 문자나 숫자가 포함되어야 합니다.' 
    };
  }

  return { valid: true };
};
```

### 4. 후처리 함수

```typescript
const postprocessResult = (result: any, currentDate: string): any => {
  const processed = { ...result };

  // 1. 제목 검증 및 조정
  if (processed.title) {
    // 너무 긴 경우 축약
    if (processed.title.length > INPUT_CONSTRAINTS.MAX_TITLE_LENGTH) {
      processed.title = processed.title.substring(0, INPUT_CONSTRAINTS.MAX_TITLE_LENGTH - 3) + '...';
    }
    
    // 공백 제거
    processed.title = processed.title.trim();
  } else {
    // 기본값
    processed.title = '새 할 일';
  }

  // 2. 날짜 검증 (과거 날짜 제거)
  if (processed.due_date) {
    try {
      const dueDate = new Date(processed.due_date);
      const today = new Date(currentDate);
      
      dueDate.setHours(0, 0, 0, 0);
      today.setHours(0, 0, 0, 0);
      
      if (dueDate < today) {
        console.warn('⚠️ 과거 날짜가 설정되었습니다:', processed.due_date);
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

  // 5. 설명 정리 (중복 제거)
  if (processed.description) {
    processed.description = processed.description.trim();
    if (processed.description === processed.title) {
      processed.description = null;
    }
  }

  return processed;
};
```

---

## 📈 효과

### 1. 안정성 향상 🛡️

```
이전: 예외 처리 부족 → 서버 에러
개선: 포괄적인 검증 → 명확한 에러 메시지
```

### 2. 사용자 경험 개선 ❤️

```
이전: 모호한 에러
개선: 구체적인 가이드
     "할 일 내용이 너무 짧습니다. 최소 2자 이상 입력해주세요."
```

### 3. 데이터 품질 향상 📊

```
이전: 공백, 과거 날짜, 빈 제목
개선: 정규화된 입력, 검증된 날짜, 기본값 보장
```

### 4. 디버깅 용이성 🔍

```
콘솔 로그:
AI 파싱 시작: {
  original: "   내일    회의   ",
  processed: "내일 회의",
  length: 6
}

AI 파싱 원본 결과: { ... }
AI 파싱 후처리 결과: { ... }
```

---

## 🚀 사용 방법

### 서버 재시작

```bash
Ctrl + C
npm run dev
```

### 테스트

```bash
# 1. 정상 입력
curl -X POST http://localhost:3000/api/parse-todo \
  -H "Content-Type: application/json" \
  -d '{"input": "내일 오후 3시 회의"}'

# 2. 빈 입력 (400 에러)
curl -X POST http://localhost:3000/api/parse-todo \
  -H "Content-Type: application/json" \
  -d '{"input": ""}'

# 3. 너무 짧은 입력 (400 에러)
curl -X POST http://localhost:3000/api/parse-todo \
  -H "Content-Type: application/json" \
  -d '{"input": "ㅁ"}'

# 4. 공백만 있는 입력 (400 에러)
curl -X POST http://localhost:3000/api/parse-todo \
  -H "Content-Type: application/json" \
  -d '{"input": "     "}'

# 5. 연속 공백 (정규화 테스트)
curl -X POST http://localhost:3000/api/parse-todo \
  -H "Content-Type: application/json" \
  -d '{"input": "내일    오후     회의"}'
```

---

## 🔧 수정된 파일

| 파일 | 변경 사항 |
|------|-----------|
| `app/api/parse-todo/route.ts` | ✅ 입력 검증 상수 추가 |
| `app/api/parse-todo/route.ts` | ✅ `preprocessInput` 함수 추가 |
| `app/api/parse-todo/route.ts` | ✅ `validateInput` 함수 추가 |
| `app/api/parse-todo/route.ts` | ✅ `postprocessResult` 함수 추가 |
| `app/api/parse-todo/route.ts` | ✅ POST 함수에 검증 로직 통합 |
| `app/api/parse-todo/route.ts` | ✅ 오류 응답 개선 |
| `INPUT_VALIDATION_ADDED.md` | 📖 이 문서 (검증 가이드) |

---

## 💡 추가 개선 아이디어 (향후)

### 1. 금지어 필터링

```typescript
const FORBIDDEN_WORDS = ['비속어1', '비속어2'];
if (FORBIDDEN_WORDS.some(word => input.includes(word))) {
  return { error: '부적절한 내용이 포함되어 있습니다.' };
}
```

### 2. 입력 히스토리 저장

```typescript
// 사용자별 최근 입력 저장 → 중복 방지
if (recentInputs.includes(input)) {
  return { warning: '최근에 동일한 할 일을 생성했습니다.' };
}
```

### 3. 스팸 방지

```typescript
// 동일 IP에서 짧은 시간에 많은 요청
if (requestCount > 100) {
  return { error: '너무 많은 요청입니다.' };
}
```

### 4. 입력 제안

```typescript
// 불완전한 입력에 대한 제안
if (input.length < 5) {
  return { 
    suggestion: '더 구체적으로 입력해보세요. 예: "내일 오후 3시 회의"' 
  };
}
```

---

## 🎉 완료!

**포괄적인 입력 검증 기능이 추가되었습니다!**

- ✅ 입력 검증 (길이, 내용, 타입)
- ✅ 전처리 (공백 정리, 정규화)
- ✅ 후처리 (날짜 검증, 제목 조정, 기본값)
- ✅ 명확한 오류 메시지
- ✅ 상세한 로깅

**서버를 재시작하고 다양한 입력으로 테스트해보세요!** 🚀

---

## 📚 관련 문서

- `RATE_LIMITING_ADDED.md` - Rate Limiting 기능
- `PROMPT_IMPROVEMENT.md` - 프롬프트 개선
- `QUOTA_ERROR_FIX.md` - 할당량 문제 해결
- `AI_TODO_GENERATION.md` - AI 기능 전체 가이드
