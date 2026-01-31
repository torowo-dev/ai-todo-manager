/**
 * 할 일 목록을 표시하는 컴포넌트
 */
'use client';

import { Todo } from '@/lib/types/todo';
import { TodoCard } from './TodoCard';
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle, EmptyDescription } from '@/components/ui/empty';
import { ClipboardList } from 'lucide-react';

type TodoListProps = {
  todos: Todo[];
  isLoading?: boolean;
  onToggle: (id: string) => void;
  onEdit: (todo: Todo) => void;
  onDelete: (id: string) => void;
};

/**
 * 할 일 목록 컴포넌트
 */
export const TodoList = ({
  todos,
  isLoading = false,
  onToggle,
  onEdit,
  onDelete,
}: TodoListProps) => {
  // 로딩 상태
  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-32 bg-muted animate-pulse rounded-lg"
          />
        ))}
      </div>
    );
  }

  // 빈 상태 UI
  if (todos.length === 0) {
    return (
      <Empty className="py-12">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ClipboardList />
          </EmptyMedia>
          <EmptyTitle>할 일이 없습니다</EmptyTitle>
          <EmptyDescription>새 할 일을 추가해 보세요.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  // 할 일 목록 표시
  return (
    <div className="space-y-3">
      {todos.map((todo) => (
        <TodoCard
          key={todo.id}
          todo={todo}
          onToggle={onToggle}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </div>
  );
};
