/**
 * 메인 페이지 - AI 할 일 관리
 */
'use client';

import { useState, useMemo, useEffect, Suspense } from 'react';
import { Plus, Sparkles, BarChart3, CheckCircle2, Loader2 } from 'lucide-react';
import { useSearchParams, useRouter } from 'next/navigation';
import { AuthGuard, useAuth } from '@/components/auth';
import { AuthHeader } from '@/components/layout/AuthHeader';
import { Toolbar } from '@/components/layout/Toolbar';
import { TodoList, TodoForm, TodoAnalysis } from '@/components/todo';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { createClient } from '@/lib/supabase/client';
import {
  Todo,
  CreateTodoInput,
  Priority,
  Category,
  getTodoStatus,
} from '@/lib/types/todo';

/**
 * 메인 페이지 컨텐츠 컴포넌트 (useSearchParams 사용)
 */
const HomePageContent = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  
  // 상태 관리
  const [todos, setTodos] = useState<Todo[]>([]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTodo, setEditingTodo] = useState<Todo | null>(null);
  const [showVerifiedMessage, setShowVerifiedMessage] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // 필터 및 검색 상태
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPriorities, setSelectedPriorities] = useState<Priority[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<Category[]>([]);
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [sortBy, setSortBy] = useState('created');

  /**
   * Supabase에서 할 일 목록 조회
   */
  const fetchTodos = async () => {
    try {
      setIsLoading(true);
      setError(null);

      if (!user) {
        console.log('사용자 정보 없음');
        return;
      }

      const supabase = createClient();

      const { data, error: fetchError } = await supabase
        .from('todos')
        .select('*')
        .eq('user_id', user.id)
        .order('created_date', { ascending: false });

      if (fetchError) {
        console.error('할 일 조회 실패:', fetchError);
        throw new Error('할 일 목록을 불러오는데 실패했습니다.');
      }

      setTodos(data || []);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : '알 수 없는 오류가 발생했습니다.';
      setError(errorMessage);
      console.error('할 일 조회 중 오류:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // 이메일 인증 성공 메시지 표시
  useEffect(() => {
    const verified = searchParams.get('verified');
    if (verified === 'true') {
      setShowVerifiedMessage(true);
      // URL에서 verified 파라미터 제거
      router.replace('/', { scroll: false });
      // 5초 후 메시지 자동 숨김
      setTimeout(() => setShowVerifiedMessage(false), 5000);
    }
  }, [searchParams, router]);

  // 사용자 로그인 후 할 일 목록 조회
  useEffect(() => {
    if (user) {
      fetchTodos();
    }
  }, [user]);

  /**
   * 필터링 및 정렬된 할 일 목록
   */
  const filteredAndSortedTodos = useMemo(() => {
    let result = [...todos];

    // 검색 필터
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(
        (todo) =>
          todo.title.toLowerCase().includes(query) ||
          todo.description?.toLowerCase().includes(query)
      );
    }

    // 우선순위 필터
    if (selectedPriorities.length > 0) {
      result = result.filter((todo) =>
        selectedPriorities.includes(todo.priority)
      );
    }

    // 카테고리 필터
    if (selectedCategories.length > 0) {
      result = result.filter((todo) =>
        todo.category.some((cat) => selectedCategories.includes(cat))
      );
    }

    // 상태 필터
    if (selectedStatus !== 'all') {
      result = result.filter((todo) => getTodoStatus(todo) === selectedStatus);
    }

    // 정렬
    result.sort((a, b) => {
      switch (sortBy) {
        case 'due':
          // 마감일순 (null은 마지막)
          if (!a.due_date) return 1;
          if (!b.due_date) return -1;
          return new Date(a.due_date).getTime() - new Date(b.due_date).getTime();
        case 'priority':
          // 우선순위순 (high > medium > low)
          const priorityOrder = { high: 0, medium: 1, low: 2 };
          return priorityOrder[a.priority] - priorityOrder[b.priority];
        case 'created':
        default:
          // 생성일순 (최신 우선)
          return (
            new Date(b.created_date).getTime() -
            new Date(a.created_date).getTime()
          );
      }
    });

    return result;
  }, [
    todos,
    searchQuery,
    selectedPriorities,
    selectedCategories,
    selectedStatus,
    sortBy,
  ]);

  /**
   * 완료 토글
   */
  const handleToggle = async (id: string) => {
    try {
      const todo = todos.find((t) => t.id === id);
      if (!todo || !user) return;

      const supabase = createClient();
      const newCompletedStatus = !todo.completed;

      const { error: updateError } = await supabase
        .from('todos')
        .update({
          completed: newCompletedStatus,
          completed_at: newCompletedStatus ? new Date().toISOString() : null,
        })
        .eq('id', id)
        .eq('user_id', user.id);

      if (updateError) {
        console.error('할 일 상태 변경 실패:', updateError);
        throw new Error('할 일 상태를 변경하는데 실패했습니다.');
      }

      // 로컬 상태 업데이트
      setTodos((prev) =>
        prev.map((t) =>
          t.id === id
            ? {
                ...t,
                completed: newCompletedStatus,
                completed_at: newCompletedStatus ? new Date().toISOString() : null,
                updated_at: new Date().toISOString(),
              }
            : t
        )
      );
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : '할 일 상태 변경 실패';
      alert(errorMessage);
      console.error('할 일 토글 중 오류:', err);
    }
  };

  /**
   * 수정 시작
   */
  const handleEdit = (todo: Todo) => {
    setEditingTodo(todo);
    setIsFormOpen(true);
  };

  /**
   * 삭제
   */
  const handleDelete = async (id: string) => {
    if (!confirm('정말 삭제하시겠습니까?')) {
      return;
    }

    try {
      if (!user) {
        throw new Error('로그인이 필요합니다.');
      }

      const supabase = createClient();

      const { error: deleteError } = await supabase
        .from('todos')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id);

      if (deleteError) {
        console.error('할 일 삭제 실패:', deleteError);
        throw new Error('할 일을 삭제하는데 실패했습니다.');
      }

      // 로컬 상태 업데이트
      setTodos((prev) => prev.filter((todo) => todo.id !== id));
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : '할 일 삭제 실패';
      alert(errorMessage);
      console.error('할 일 삭제 중 오류:', err);
    }
  };

  /**
   * 폼 제출 (추가/수정)
   */
  const handleSubmit = async (data: CreateTodoInput) => {
    try {
      if (!user) {
        throw new Error('로그인이 필요합니다.');
      }

      const supabase = createClient();

      if (editingTodo) {
        // 수정
        const { data: updatedTodo, error: updateError } = await supabase
          .from('todos')
          .update({
            title: data.title,
            description: data.description || null,
            priority: data.priority,
            category: data.category || [],
            due_date: data.due_date || null,
          })
          .eq('id', editingTodo.id)
          .eq('user_id', user.id)
          .select()
          .single();

        if (updateError) {
          console.error('할 일 수정 실패:', updateError);
          throw new Error('할 일을 수정하는데 실패했습니다.');
        }

        // 로컬 상태 업데이트
        setTodos((prev) =>
          prev.map((todo) =>
            todo.id === editingTodo.id ? updatedTodo : todo
          )
        );
      } else {
        // 추가
        const newTodo = {
          user_id: user.id,
          title: data.title,
          description: data.description || null,
          priority: data.priority,
          category: data.category || [],
          due_date: data.due_date || null,
          completed: false,
        };

        const { data: createdTodo, error: insertError } = await supabase
          .from('todos')
          .insert([newTodo])
          .select()
          .single();

        if (insertError) {
          console.error('할 일 추가 실패:', insertError);
          throw new Error('할 일을 추가하는데 실패했습니다.');
        }

        // 로컬 상태 업데이트 (최신 항목을 맨 앞에 추가)
        setTodos((prev) => [createdTodo, ...prev]);
      }

      setIsFormOpen(false);
      setEditingTodo(null);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : '할 일 저장 실패';
      alert(errorMessage);
      console.error('할 일 저장 중 오류:', err);
    }
  };


  /**
   * 새 할 일 추가 버튼
   */
  const handleAddNew = () => {
    setEditingTodo(null);
    setIsFormOpen(true);
  };

  // 통계 계산
  const stats = useMemo(() => {
    const total = todos.length;
    const completed = todos.filter((t) => t.completed).length;
    const inProgress = todos.filter((t) => getTodoStatus(t) === 'in_progress')
      .length;
    const overdue = todos.filter((t) => getTodoStatus(t) === 'overdue').length;

    return { total, completed, inProgress, overdue };
  }, [todos]);

  return (
    <AuthGuard requireAuth={true}>
      <div className="min-h-screen bg-background">
        {/* 헤더 - 실제 로그인한 사용자 정보 표시 */}
        <AuthHeader />

      {/* 메인 컨텐츠 */}
      <main className="container mx-auto p-4 max-w-7xl">
        {/* 이메일 인증 성공 메시지 */}
        {showVerifiedMessage && (
          <Alert className="mb-6 border-green-500 bg-green-50 dark:bg-green-950">
            <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" />
            <AlertDescription className="text-green-800 dark:text-green-200">
              <strong>이메일 인증이 완료되었습니다!</strong>
              <br />
              이제 모든 기능을 사용할 수 있습니다. 환영합니다! 🎉
            </AlertDescription>
          </Alert>
        )}

        {/* 통계 카드 */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <Card className="p-4">
            <div className="text-sm text-muted-foreground mb-1">전체</div>
            <div className="text-2xl font-bold">{stats.total}</div>
          </Card>
          <Card className="p-4">
            <div className="text-sm text-muted-foreground mb-1">진행 중</div>
            <div className="text-2xl font-bold text-primary">
              {stats.inProgress}
            </div>
          </Card>
          <Card className="p-4">
            <div className="text-sm text-muted-foreground mb-1">완료</div>
            <div className="text-2xl font-bold text-success">
              {stats.completed}
            </div>
          </Card>
          <Card className="p-4">
            <div className="text-sm text-muted-foreground mb-1">지연</div>
            <div className="text-2xl font-bold text-destructive">
              {stats.overdue}
            </div>
          </Card>
        </div>

        {/* AI 요약 및 분석 */}
        {!isLoading && todos.length > 0 && (
          <div className="mb-6">
            <TodoAnalysis />
          </div>
        )}

        {/* 액션 버튼 (할 일이 있을 때만 표시) */}
        {!isLoading && todos.length > 0 && (
          <>
            <div className="flex flex-wrap gap-3 mb-4">
              <Button onClick={handleAddNew} size="lg">
                <Plus className="mr-2 h-5 w-5" />새 할 일
              </Button>
              <Button variant="secondary" size="lg">
                <Sparkles className="mr-2 h-5 w-5" />
                AI로 할 일 만들기
              </Button>
              <Button variant="outline" size="lg">
                <BarChart3 className="mr-2 h-5 w-5" />
                AI 요약
              </Button>
            </div>

            {/* 툴바 (검색, 필터, 정렬) */}
            <Toolbar
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              selectedPriorities={selectedPriorities}
              onPrioritiesChange={setSelectedPriorities}
              selectedCategories={selectedCategories}
              onCategoriesChange={setSelectedCategories}
              selectedStatus={selectedStatus}
              onStatusChange={setSelectedStatus}
              sortBy={sortBy}
              onSortChange={setSortBy}
            />
          </>
        )}

        {/* 에러 메시지 */}
        {error && (
          <Alert variant="destructive" className="mb-6">
            <AlertDescription>
              {error}
              <Button
                variant="outline"
                size="sm"
                onClick={fetchTodos}
                className="ml-4"
              >
                다시 시도
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {/* 로딩 상태 */}
        {isLoading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <span className="ml-3 text-muted-foreground">할 일 목록을 불러오는 중...</span>
          </div>
        )}

        {/* 할 일 목록 */}
        {!isLoading && !error && (
          <>
            <div className="mt-6">
              <TodoList
                todos={filteredAndSortedTodos}
                onToggle={handleToggle}
                onEdit={handleEdit}
                onDelete={handleDelete}
              />
            </div>

            {/* 결과 개수 표시 */}
            {filteredAndSortedTodos.length !== todos.length && (
              <div className="mt-4 text-center text-sm text-muted-foreground">
                {todos.length}개 중 {filteredAndSortedTodos.length}개 표시
              </div>
            )}

            {/* 빈 상태 */}
            {todos.length === 0 && (
              <div className="text-center py-12">
                <p className="text-muted-foreground mb-4">
                  아직 할 일이 없습니다. 새로운 할 일을 추가해보세요!
                </p>
                <Button onClick={handleAddNew} size="lg">
                  <Plus className="mr-2 h-5 w-5" />
                  첫 번째 할 일 추가하기
                </Button>
              </div>
            )}
          </>
        )}
      </main>

      {/* 할 일 추가/수정 폼 */}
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
    </AuthGuard>
  );
};

/**
 * 메인 페이지 (Suspense로 감싼 wrapper)
 */
const HomePage = () => {
  return (
    <Suspense fallback={<div className="flex items-center justify-center min-h-screen">로딩 중...</div>}>
      <HomePageContent />
    </Suspense>
  );
};

export default HomePage;
