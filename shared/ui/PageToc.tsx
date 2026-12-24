'use client';

import { useEffect, useRef } from 'react';

import { useCurrentSection } from '@/shared/lib/useCurrentSection';

export type TocItem = {
  /** 이동할 요소의 id */
  id: string;
  label: string;
  number?: string;
};

type Props = { title: string; items: TocItem[] };

/** 넓은 화면에서 본문 왼쪽에 고정되는 목차. hub-detail 안에 본문과 나란히 둔다. */
export default function PageToc({ title, items }: Props) {
  const navRef = useRef<HTMLElement>(null);
  const current = useCurrentSection(items.map(({ id }) => id));

  // 목차가 화면보다 길 때 현재 항목이 보이게 목차만 움직인다.
  useEffect(() => {
    const nav = navRef.current;
    const link = nav?.querySelector('[aria-current]');
    if (!nav || !link) return;
    const box = nav.getBoundingClientRect();
    const { top, bottom } = link.getBoundingClientRect();
    if (top < box.top) nav.scrollTop -= box.top - top;
    else if (bottom > box.bottom) nav.scrollTop += bottom - box.bottom;
  }, [current]);

  return (
    <nav
      ref={navRef}
      aria-label={title}
      className="sticky top-6 hidden max-h-[calc(100dvh-3rem)] self-start overflow-y-auto rounded-3xl bg-white p-3 text-sm lg:block"
    >
      <p className="flex min-h-11 items-center px-3 font-bold">{title}</p>
      <ol className="grid gap-0.5">
        {items.map(({ id, label, number }) => (
          <li key={id}>
            <a
              href={`#${id}`}
              aria-current={id === current ? 'location' : undefined}
              className="text-hub-muted hover:text-hub-ink hover:bg-hub-card-hover aria-[current]:bg-hub-filter-blue-surface aria-[current]:text-hub-blue-ink flex min-h-10 items-center gap-2 rounded-[0.625rem] px-3 py-1.5 -outline-offset-2! aria-[current]:font-bold"
            >
              {number && <span className="tabular-nums">{number}</span>}
              {label}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
