'use client';

import { useCurrentSection } from '@/shared/lib/useCurrentSection';

/** 화면 위에 고정된 막대 바로 아래로 옮긴 섹션을 읽는 중으로 본다. */
const OFFSET = 128;

type Props = { label: string; items: { id: string; label: string }[] };

/**
 * 본문의 섹션으로 옮겨 가는 가로 막대. 넓은 화면에서만 보이고 위에 고정된다.
 * 막대가 가리는 높이는 main의 data-page-tabs를 보고 globals.css가 더한다.
 */
export default function PageTabs({ label, items }: Props) {
  const current = useCurrentSection(
    items.map(({ id }) => id),
    OFFSET,
  );
  return (
    <nav
      aria-label={label}
      // 고정됐을 때 둥근 모서리 뒤로 본문이 비치지 않게 바탕색을 깐다.
      className="bg-hub-canvas sticky top-0 z-20 -my-2 hidden min-w-0 py-2 lg:block"
    >
      <ul className="flex [scrollbar-width:none] gap-1 overflow-x-auto rounded-[1.125rem] bg-white p-1.5">
        {items.map(({ id, label: name }) => (
          <li key={id} className="grow">
            <a
              href={`#${id}`}
              aria-current={id === current ? 'location' : undefined}
              className="text-hub-muted hover:text-hub-ink hover:bg-hub-card-hover aria-[current]:bg-hub-filter-blue-surface aria-[current]:text-hub-blue-ink flex min-h-11 items-center justify-center rounded-xl px-3.5 text-[0.9375rem] font-bold whitespace-nowrap -outline-offset-2!"
            >
              {name}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
