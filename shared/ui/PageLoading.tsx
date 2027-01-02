import type { ReactNode } from 'react';

import { cn } from '@/shared/lib/cn';

import LoadingSkeleton from './LoadingSkeleton';
import PageHeading from './PageHeading';

type Props = {
  title: string;
  /** 불러오는 중이라는 안내. 본문을 이미 보여주고 있으면 넣지 않는다. */
  label?: string;
  description?: string;
  /** 실제 화면의 본문 폭. container: hub-container, reading: hub-reading */
  width?: 'container' | 'reading';
  /** 제목 오른쪽(모바일은 아래)에 놓이는 요소 자리 */
  aside?: ReactNode;
  /** 본문 스켈레톤. 없으면 목록 행을 그린다. */
  children?: ReactNode;
};

/** 제목과 설명은 실제 글자로 그리고 불러올 본문만 스켈레톤으로 둔다. */
export default function PageLoading({
  title,
  label,
  description,
  width = 'container',
  aside,
  children,
}: Props) {
  return (
    <main className="hub-page" aria-busy={label ? true : undefined}>
      <div
        className={cn(width === 'reading' ? 'hub-reading' : 'hub-container', 'hub-page-content')}
      >
        <PageHeading title={title} description={description} loading>
          {aside}
        </PageHeading>
        {children ?? <LoadingSkeleton label={label} />}
        {children && label && (
          <p role="status" className="sr-only">
            {label}
          </p>
        )}
      </div>
    </main>
  );
}
