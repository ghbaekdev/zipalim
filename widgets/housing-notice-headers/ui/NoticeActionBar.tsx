import type { ReactNode } from 'react';

import Button from '@/shared/ui/Button';

type Props = {
  /** 아이콘만 있는 저장·공유 버튼 */
  controls: ReactNode;
  original?: { url: string; label: string };
  /** 원문 대신 둘 버튼. 공고 상태에 따라 할 일이 다른 화면에서 쓴다. */
  action?: ReactNode;
};

/**
 * 좁은 화면의 공고 상세에서 하단 탭 대신 붙는 저장·공유·원문.
 * 막대가 가리는 높이는 main의 data-action-bar를 보고 globals.css가 더한다.
 */
export default function NoticeActionBar({ controls, original, action }: Props) {
  return (
    <div
      role="group"
      aria-label="공고 동작"
      className="border-hub-line [&_[data-slot=button]]:bg-hub-filter-surface [&_a]:bg-hub-filter-surface fixed inset-x-0 bottom-0 z-20 flex gap-2 border-t bg-white px-4 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] sm:hidden"
    >
      <div className="flex gap-2 [&_a]:size-13 [&_button]:size-13">{controls}</div>
      {action}
      {original && (
        <Button
          asChild
          variant="primary"
          className="bg-primary! inline-flex min-h-13 flex-1 items-center justify-center rounded-[0.875rem] px-4"
        >
          <a href={original.url} target="_blank" rel="noreferrer">
            {original.label}
          </a>
        </Button>
      )}
    </div>
  );
}
