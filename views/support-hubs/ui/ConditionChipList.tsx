'use client';

import { useEffect, useRef } from 'react';

import { HomeMemory, rememberHome } from '../lib/homeMemory';

type Props = { conditions: string[] };

/** 저장한 조건 칩. 다음에 홈을 열 때 같은 자리를 비워 두도록 높이를 적어 둔다. */
export default function ConditionChipList({ conditions }: Props) {
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (!list.current) return;
    // 글꼴을 받거나 창 폭이 바뀌면 칩의 줄 수가 달라진다.
    const observer = new ResizeObserver(([{ target }]) => {
      const { height } = target.getBoundingClientRect();
      // 다른 화면으로 옮겨 가려지면 0이 된다.
      if (height) rememberHome(HomeMemory.CONDITIONS_HEIGHT, `${height}px`);
    });
    observer.observe(list.current);
    return () => observer.disconnect();
  }, []);

  return (
    <ul ref={list} aria-label="저장한 조건" className="flex flex-wrap gap-1.5">
      {conditions.map((condition) => (
        <li
          key={condition}
          className="bg-hub-canvas text-hub-muted rounded-lg px-2.5 py-1.5 text-[0.8125rem] font-medium"
        >
          {condition}
        </li>
      ))}
    </ul>
  );
}
