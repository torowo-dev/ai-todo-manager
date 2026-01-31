# Todo 컴포넌트

할 일 관리를 위한 컴포넌트 모음입니다.

## 컴포넌트

### TodoCard

개별 할 일을 표시하는 카드 컴포넌트

**기능:**
- 완료 체크박스
- 제목, 설명 표시
- 우선순위 뱃지 (높음/중간/낮음)
- 카테고리 뱃지 (업무/개인/학습)
- 마감일 표시 (지연 시 빨간색 강조)
- 수정/삭제 메뉴

**Props:**
```typescript
{
  todo: Todo;                    // 할 일 데이터
  onToggle: (id: string) => void; // 완료 토글 핸들러
  onEdit: (todo: Todo) => void;   // 수정 핸들러
  onDelete: (id: string) => void; // 삭제 핸들러
}
```

### TodoList

할 일 목록을 표시하는 컴포넌트

**기능:**
- 할 일 카드 목록 렌더링
- 로딩 스켈레톤 UI
- 빈 상태 UI

**Props:**
```typescript
{
  todos: Todo[];                  // 할 일 배열
  isLoading?: boolean;            // 로딩 상태
  onToggle: (id: string) => void; // 완료 토글 핸들러
  onEdit: (todo: Todo) => void;   // 수정 핸들러
  onDelete: (id: string) => void; // 삭제 핸들러
}
```

### TodoForm

할 일 추가/편집 폼 컴포넌트 (Modal)

**기능:**
- 제목, 설명 입력
- 마감일 선택 (datetime-local)
- 우선순위 선택 (높음/중간/낮음)
- 카테고리 다중 선택 (업무/개인/학습)
- React Hook Form + Zod 검증

**Props:**
```typescript
{
  open: boolean;                           // 모달 열림 상태
  onOpenChange: (open: boolean) => void;   // 모달 상태 변경 핸들러
  onSubmit: (data: CreateTodoInput) => void; // 폼 제출 핸들러
  initialData?: Todo | null;               // 편집 시 초기 데이터
  isLoading?: boolean;                     // 제출 중 로딩 상태
}
```

**검증 규칙:**
- 제목: 필수, 1-120자
- 설명: 선택, 최대 2000자
- 마감일: 선택
- 우선순위: 필수 (기본값: medium)
- 카테고리: 선택 (다중)

## 사용 예제

```tsx
'use client';

import { useState } from 'react';
import { TodoList, TodoForm } from '@/components/todo';
import { Todo, CreateTodoInput } from '@/lib/types/todo';
import { Button } from '@/components/ui/button';

export const TodoPage = () => {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTodo, setEditingTodo] = useState<Todo | null>(null);

  // 완료 토글
  const handleToggle = (id: string) => {
    setTodos((prev) =>
      prev.map((todo) =>
        todo.id === id
          ? { ...todo, completed: !todo.completed }
          : todo
      )
    );
  };

  // 수정 시작
  const handleEdit = (todo: Todo) => {
    setEditingTodo(todo);
    setIsFormOpen(true);
  };

  // 삭제
  const handleDelete = (id: string) => {
    if (confirm('정말 삭제하시겠습니까?')) {
      setTodos((prev) => prev.filter((todo) => todo.id !== id));
    }
  };

  // 폼 제출
  const handleSubmit = (data: CreateTodoInput) => {
    if (editingTodo) {
      // 수정
      setTodos((prev) =>
        prev.map((todo) =>
          todo.id === editingTodo.id
            ? { ...todo, ...data, updated_at: new Date().toISOString() }
            : todo
        )
      );
    } else {
      // 추가
      const newTodo: Todo = {
        id: crypto.randomUUID(),
        user_id: 'current-user-id',
        ...data,
        description: data.description || null,
        due_date: data.due_date || null,
        category: data.category || [],
        completed: false,
        created_date: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        completed_at: null,
      };
      setTodos((prev) => [newTodo, ...prev]);
    }
    
    setIsFormOpen(false);
    setEditingTodo(null);
  };

  return (
    <div className="container mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">할 일 관리</h1>
        <Button onClick={() => setIsFormOpen(true)}>
          + 새 할 일
        </Button>
      </div>

      <TodoList
        todos={todos}
        onToggle={handleToggle}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />

      <TodoForm
        open={isFormOpen}
        onOpenChange={(open) => {
          setIsFormOpen(open);
          if (!open) setEditingTodo(null);
        }}
        onSubmit={handleSubmit}
        initialData={editingTodo}
      />
    </div>
  );
};
```

## 타입 정의

`lib/types/todo.ts`에 정의되어 있습니다:

- `Todo`: 할 일 전체 데이터
- `CreateTodoInput`: 생성 시 입력 데이터
- `UpdateTodoInput`: 수정 시 입력 데이터 (Partial)
- `Priority`: 우선순위 ('high' | 'medium' | 'low')
- `Category`: 카테고리 ('업무' | '개인' | '학습')
- `Status`: 진행 상태 ('in_progress' | 'completed' | 'overdue')

## 스타일링

- Tailwind CSS 사용
- shadcn/ui 컴포넌트 기반
- 브랜드 컬러 (primary, secondary, accent, success, destructive) 적용
- 다크 모드 지원
