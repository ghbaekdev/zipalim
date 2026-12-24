import type { ReactNode } from 'react';

import { cn } from '@/shared/lib/cn';

type Props = {
  /** 목차에서 이동할 섹션의 id. 제목 id는 `${id}-heading`이 된다. */
  id: string;
  title: string;
  /** 본문 순서. 1이면 파란 01로 보인다. */
  number?: number;
  /** 제목 옆에 놓는 링크나 요약 */
  aside?: ReactNode;
  /** 다른 카드 안에 넣을 때. 카드 바탕과 여백을 빼고 제목을 한 단계 낮춘다. */
  nested?: boolean;
  children: ReactNode;
};

/** 상세 화면의 섹션 하나를 담는 흰 카드 */
export default function DetailCard({ id, title, number, aside, nested, children }: Props) {
  const Heading = nested ? 'h3' : 'h2';
  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className={cn('scroll-mt-4', !nested && 'hub-card hub-card-body')}
    >
      <div className="flex min-h-8 flex-wrap items-baseline gap-x-3">
        <Heading
          id={`${id}-heading`}
          className={cn('font-bold tracking-tight', nested ? 'text-base' : 'text-lg sm:text-xl')}
        >
          {number !== undefined && (
            <span className="text-primary mr-2 tabular-nums">
              {String(number).padStart(2, '0')}
            </span>
          )}
          {title}
        </Heading>
        {aside}
      </div>
      {children}
    </section>
  );
}
