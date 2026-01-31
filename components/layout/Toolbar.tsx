/**
 * 검색, 필터, 정렬 툴바 컴포넌트
 */
'use client';

import { Search, Filter, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Priority, Category } from '@/lib/types/todo';

type ToolbarProps = {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  selectedPriorities: Priority[];
  onPrioritiesChange: (priorities: Priority[]) => void;
  selectedCategories: Category[];
  onCategoriesChange: (categories: Category[]) => void;
  selectedStatus: string;
  onStatusChange: (status: string) => void;
  sortBy: string;
  onSortChange: (sort: string) => void;
};

/**
 * 툴바 컴포넌트 - 검색, 필터, 정렬
 */
export const Toolbar = ({
  searchQuery,
  onSearchChange,
  selectedPriorities,
  onPrioritiesChange,
  selectedCategories,
  onCategoriesChange,
  selectedStatus,
  onStatusChange,
  sortBy,
  onSortChange,
}: ToolbarProps) => {
  // 우선순위 옵션
  const priorities: { value: Priority; label: string }[] = [
    { value: 'high', label: '높음' },
    { value: 'medium', label: '중간' },
    { value: 'low', label: '낮음' },
  ];

  // 카테고리 옵션
  const categories: { value: Category; label: string }[] = [
    { value: '업무', label: '업무' },
    { value: '개인', label: '개인' },
    { value: '학습', label: '학습' },
  ];

  // 상태 옵션
  const statuses = [
    { value: 'all', label: '전체' },
    { value: 'in_progress', label: '진행 중' },
    { value: 'completed', label: '완료' },
    { value: 'overdue', label: '지연' },
  ];

  // 정렬 옵션
  const sortOptions = [
    { value: 'created', label: '생성일순' },
    { value: 'due', label: '마감일순' },
    { value: 'priority', label: '우선순위순' },
  ];

  // 우선순위 토글
  const togglePriority = (priority: Priority) => {
    if (selectedPriorities.includes(priority)) {
      onPrioritiesChange(selectedPriorities.filter((p) => p !== priority));
    } else {
      onPrioritiesChange([...selectedPriorities, priority]);
    }
  };

  // 카테고리 토글
  const toggleCategory = (category: Category) => {
    if (selectedCategories.includes(category)) {
      onCategoriesChange(selectedCategories.filter((c) => c !== category));
    } else {
      onCategoriesChange([...selectedCategories, category]);
    }
  };

  // 필터 초기화
  const clearFilters = () => {
    onPrioritiesChange([]);
    onCategoriesChange([]);
    onStatusChange('all');
    onSearchChange('');
  };

  // 활성 필터 개수
  const activeFiltersCount =
    selectedPriorities.length +
    selectedCategories.length +
    (selectedStatus !== 'all' ? 1 : 0) +
    (searchQuery ? 1 : 0);

  return (
    <div className="flex flex-col gap-3 p-4 border-b bg-muted/30">
      <div className="flex flex-col sm:flex-row gap-3">
        {/* 검색 입력 */}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="할 일 검색..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-9"
          />
        </div>

        {/* 필터 버튼 */}
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" className="relative">
              <Filter className="mr-2 h-4 w-4" />
              필터
              {activeFiltersCount > 0 && (
                <Badge
                  variant="destructive"
                  className="ml-2 px-1.5 py-0.5 h-5 min-w-[20px]"
                >
                  {activeFiltersCount}
                </Badge>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-80" align="end">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-medium">필터</h4>
                {activeFiltersCount > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={clearFilters}
                    className="h-8 px-2"
                  >
                    <X className="h-4 w-4 mr-1" />
                    초기화
                  </Button>
                )}
              </div>

              <Separator />

              {/* 우선순위 필터 */}
              <div>
                <Label className="text-sm font-medium mb-2 block">
                  우선순위
                </Label>
                <div className="space-y-2">
                  {priorities.map((priority) => (
                    <div
                      key={priority.value}
                      className="flex items-center space-x-2"
                    >
                      <Checkbox
                        id={`priority-${priority.value}`}
                        checked={selectedPriorities.includes(priority.value)}
                        onCheckedChange={() => togglePriority(priority.value)}
                      />
                      <Label
                        htmlFor={`priority-${priority.value}`}
                        className="text-sm font-normal cursor-pointer"
                      >
                        {priority.label}
                      </Label>
                    </div>
                  ))}
                </div>
              </div>

              <Separator />

              {/* 카테고리 필터 */}
              <div>
                <Label className="text-sm font-medium mb-2 block">
                  카테고리
                </Label>
                <div className="space-y-2">
                  {categories.map((category) => (
                    <div
                      key={category.value}
                      className="flex items-center space-x-2"
                    >
                      <Checkbox
                        id={`category-${category.value}`}
                        checked={selectedCategories.includes(category.value)}
                        onCheckedChange={() => toggleCategory(category.value)}
                      />
                      <Label
                        htmlFor={`category-${category.value}`}
                        className="text-sm font-normal cursor-pointer"
                      >
                        {category.label}
                      </Label>
                    </div>
                  ))}
                </div>
              </div>

              <Separator />

              {/* 상태 필터 */}
              <div>
                <Label className="text-sm font-medium mb-2 block">상태</Label>
                <Select value={selectedStatus} onValueChange={onStatusChange}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {statuses.map((status) => (
                      <SelectItem key={status.value} value={status.value}>
                        {status.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </PopoverContent>
        </Popover>

        {/* 정렬 드롭다운 */}
        <Select value={sortBy} onValueChange={onSortChange}>
          <SelectTrigger className="w-full sm:w-[180px]">
            <SelectValue placeholder="정렬" />
          </SelectTrigger>
          <SelectContent>
            {sortOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* 활성 필터 표시 */}
      {activeFiltersCount > 0 && (
        <div className="flex flex-wrap gap-2 items-center">
          <span className="text-sm text-muted-foreground">활성 필터:</span>
          {searchQuery && (
            <Badge variant="secondary" className="gap-1">
              검색: {searchQuery}
              <X
                className="h-3 w-3 cursor-pointer"
                onClick={() => onSearchChange('')}
              />
            </Badge>
          )}
          {selectedPriorities.map((priority) => (
            <Badge key={priority} variant="secondary" className="gap-1">
              우선순위: {priorities.find((p) => p.value === priority)?.label}
              <X
                className="h-3 w-3 cursor-pointer"
                onClick={() => togglePriority(priority)}
              />
            </Badge>
          ))}
          {selectedCategories.map((category) => (
            <Badge key={category} variant="secondary" className="gap-1">
              {category}
              <X
                className="h-3 w-3 cursor-pointer"
                onClick={() => toggleCategory(category)}
              />
            </Badge>
          ))}
          {selectedStatus !== 'all' && (
            <Badge variant="secondary" className="gap-1">
              상태: {statuses.find((s) => s.value === selectedStatus)?.label}
              <X
                className="h-3 w-3 cursor-pointer"
                onClick={() => onStatusChange('all')}
              />
            </Badge>
          )}
        </div>
      )}
    </div>
  );
};
