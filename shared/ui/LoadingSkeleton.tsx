import type { ReactNode } from 'react';

import { cn } from '@/shared/lib/cn';

import ListPreviewSwitch from './ListPreviewSwitch';
import Skeleton from './Skeleton';

type Props = {
  label?: string;
  /** rows: 목록 행만, catalog: 검색·필터 카드와 목록 카드, preview: 홈 미리보기 */
  variant?: 'rows' | 'catalog' | 'preview';
  /** 행 개수 */
  rows?: number;
  /** catalog의 필터 칩 개수 */
  filters?: number;
  /** catalog에서 필터 아래 버튼 줄(내 조건 검색 등)이 있는지 */
  actions?: boolean;
  /** catalog의 목록 카드 자리에 그릴, 미리 만들어 둔 목록 */
  preview?: ReactNode;
  /** 주소에 있으면 preview 대신 스켈레톤을 그릴 값 */
  filterKeys?: readonly string[];
  className?: string;
};

const chipWidths = ['w-16', 'w-24', 'w-16', 'w-24', 'w-20'];

export default function LoadingSkeleton({
  label,
  variant = 'rows',
  rows = variant === 'catalog' ? 5 : variant === 'preview' ? 4 : 3,
  filters = 3,
  actions,
  preview,
  filterKeys = [],
  className,
}: Props) {
  const list = (
    <ul aria-hidden="true" className="hub-results">
      {Array.from({ length: rows }, (_, index) => (
        <li
          key={index}
          className={cn(
            'grid items-start gap-2 py-4',
            variant === 'catalog' && 'sm:px-5',
            variant !== 'preview' && 'lg:grid-cols-[minmax(0,1fr)_minmax(10rem,13rem)] lg:gap-x-5',
          )}
        >
          <div className="grid gap-1.5">
            <Skeleton className={cn('h-5 sm:h-6', index % 2 ? 'w-3/5' : 'w-4/5')} />
            {/* 좁은 화면에서는 제목이 대개 두 줄로 넘어간다. */}
            {variant !== 'preview' && <Skeleton className="h-5 w-2/5 sm:hidden" />}
            <Skeleton className="bg-hub-soft h-4 w-1/2 max-w-64" />
          </div>
          <div className="grid gap-1.5">
            <Skeleton className="h-4 w-16" />
            <Skeleton className="bg-hub-soft h-4 w-32" />
          </div>
        </li>
      ))}
    </ul>
  );
  const listCard = (
    <div aria-hidden="true" className="hub-card px-5 pt-5 pb-2 sm:px-3 sm:pt-6 sm:pb-3">
      <div className="flex min-h-11 items-center sm:px-5">
        <Skeleton className="h-7 w-28" />
      </div>
      {list}
    </div>
  );

  return (
    <div className={className}>
      {label && (
        <p role="status" className="sr-only">
          {label}
        </p>
      )}
      {variant === 'catalog' ? (
        <div className="hub-catalog">
          <div aria-hidden="true" className="hub-card grid gap-3 p-4 sm:gap-4 sm:px-8 sm:py-6">
            <Skeleton className="bg-hub-filter-surface h-12 rounded-xl" />
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              {Array.from({ length: filters }, (_, index) => (
                <Skeleton
                  key={index}
                  className={cn(
                    'bg-hub-filter-surface h-11 rounded-[0.625rem]',
                    chipWidths[index % chipWidths.length],
                  )}
                />
              ))}
              {/* 넓은 화면에서는 필터와 같은 줄의 오른쪽 끝에 놓인다. */}
              {actions && (
                <Skeleton className="bg-hub-filter-surface h-12 w-full rounded-xl max-lg:mt-1 lg:ml-auto lg:w-74" />
              )}
            </div>
          </div>
          {preview ? (
            <ListPreviewSwitch filterKeys={filterKeys} preview={preview}>
              {listCard}
            </ListPreviewSwitch>
          ) : (
            listCard
          )}
        </div>
      ) : (
        list
      )}
    </div>
  );
}
