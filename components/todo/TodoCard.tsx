/**
 * 개별 할 일을 표시하는 카드 컴포넌트
 */
'use client';

import { Calendar, MoreVertical } from 'lucide-react';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Todo,
  PRIORITY_LABELS,
  PRIORITY_COLORS,
  CATEGORY_COLORS,
  getTodoStatus,
} from '@/lib/types/todo';

type TodoCardProps = {
  todo: Todo;
  onToggle: (id: string) => void;
  onEdit: (todo: Todo) => void;
  onDelete: (id: string) => void;
};

/**
 * 할 일 카드 컴포넌트
 */
export const TodoCard = ({ todo, onToggle, onEdit, onDelete }: TodoCardProps) => {
  const status = getTodoStatus(todo);
  const isOverdue = status === 'overdue';
  const isCompleted = todo.completed;

  // 마감일 포맷팅
  const formattedDueDate = todo.due_date
    ? format(new Date(todo.due_date), 'yyyy년 M월 d일 HH:mm', { locale: ko })
    : null;

  return (
    <Card className="p-4 hover:shadow-md transition-shadow">
      <div className="flex items-start gap-3">
        {/* 완료 체크박스 */}
        <Checkbox
          checked={isCompleted}
          onCheckedChange={() => onToggle(todo.id)}
          className="mt-1"
        />

        {/* 할 일 내용 */}
        <div className="flex-1 min-w-0">
          {/* 제목 */}
          <h3
            className={`font-semibold text-base mb-2 ${
              isCompleted ? 'line-through text-muted-foreground' : ''
            }`}
          >
            {todo.title}
          </h3>

          {/* 설명 */}
          {todo.description && (
            <p
              className={`text-sm mb-3 ${
                isCompleted ? 'text-muted-foreground' : 'text-foreground/80'
              }`}
            >
              {todo.description}
            </p>
          )}

          {/* 뱃지 영역 */}
          <div className="flex flex-wrap gap-2 items-center">
            {/* 우선순위 뱃지 */}
            <Badge className={PRIORITY_COLORS[todo.priority]} variant="secondary">
              {PRIORITY_LABELS[todo.priority]}
            </Badge>

            {/* 카테고리 뱃지 */}
            {todo.category.map((cat) => (
              <Badge
                key={cat}
                variant="outline"
                className={CATEGORY_COLORS[cat]}
              >
                {cat}
              </Badge>
            ))}

            {/* 마감일 표시 */}
            {formattedDueDate && (
              <div
                className={`flex items-center gap-1 text-sm ${
                  isOverdue && !isCompleted
                    ? 'text-destructive font-semibold'
                    : 'text-muted-foreground'
                }`}
              >
                <Calendar className="w-4 h-4" />
                <span>{formattedDueDate}</span>
                {isOverdue && !isCompleted && (
                  <Badge variant="destructive" className="ml-1">
                    지연
                  </Badge>
                )}
              </div>
            )}
          </div>
        </div>

        {/* 메뉴 버튼 */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="shrink-0">
              <MoreVertical className="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => onEdit(todo)}>
              수정
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => onDelete(todo.id)}
              className="text-destructive"
            >
              삭제
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </Card>
  );
};
