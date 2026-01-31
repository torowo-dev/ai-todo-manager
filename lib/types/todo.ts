/**
 * To-Do 관련 타입 정의
 */

/**
 * 우선순위 타입
 */
export type Priority = 'high' | 'medium' | 'low';

/**
 * 카테고리 타입
 */
export type Category = '업무' | '개인' | '학습';

/**
 * 진행 상태 타입 (계산 값)
 */
export type Status = 'in_progress' | 'completed' | 'overdue';

/**
 * To-Do 데이터 타입
 */
export type Todo = {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  created_date: string;
  due_date: string | null;
  priority: Priority;
  category: Category[];
  completed: boolean;
  updated_at: string;
  completed_at: string | null;
};

/**
 * To-Do 생성 시 입력 데이터 타입
 */
export type CreateTodoInput = {
  title: string;
  description?: string;
  due_date?: string;
  priority: Priority;
  category?: Category[];
  completed?: boolean;
};

/**
 * To-Do 수정 시 입력 데이터 타입
 */
export type UpdateTodoInput = Partial<CreateTodoInput>;

/**
 * 우선순위 라벨 매핑
 */
export const PRIORITY_LABELS: Record<Priority, string> = {
  high: '높음',
  medium: '중간',
  low: '낮음',
};

/**
 * 우선순위 색상 매핑 (Tailwind 클래스)
 */
export const PRIORITY_COLORS: Record<Priority, string> = {
  high: 'bg-destructive text-destructive-foreground',
  medium: 'bg-amber-500 text-white',
  low: 'bg-gray-500 text-white',
};

/**
 * 카테고리 색상 매핑
 */
export const CATEGORY_COLORS: Record<Category, string> = {
  업무: 'bg-primary/10 text-primary border-primary/20',
  개인: 'bg-secondary/10 text-secondary border-secondary/20',
  학습: 'bg-accent/10 text-accent border-accent/20',
};

/**
 * 상태 판정 로직
 */
export const getTodoStatus = (todo: Todo): Status => {
  if (todo.completed) {
    return 'completed';
  }
  
  if (todo.due_date && new Date(todo.due_date) < new Date()) {
    return 'overdue';
  }
  
  return 'in_progress';
};
