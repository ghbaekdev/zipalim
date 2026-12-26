'use client';

import { type PointerEvent, type ReactNode, useRef } from 'react';

import { cn } from '@/shared/lib/cn';

type Props = {
  expanded: boolean;
  onExpandedChange: (expanded: boolean) => void;
  /** 시트의 이름. 예: "공고 목록" */
  label: string;
  /** 접었을 때 내용 높이에 맞춘다. 지도 가운데의 핀을 가리지 않게 절반은 넘지 않는다. */
  fitCollapsed?: boolean;
  children: ReactNode;
};

/** 이만큼 끌면 손을 뗄 때 그쪽으로 접거나 펼친다. */
const DRAG_PX = 24;

/**
 * 데스크톱(md 이상)에서는 지도 왼쪽 400px 칸, 모바일에서는 지도 위로 끌어올리는 시트다.
 * 시트는 접힌 높이(건수와 첫 줄)와 펼친 높이 두 단계이고, 손잡이는 키보드로도 누를 수 있는 버튼이다.
 */
export default function MapSheet({
  expanded,
  onExpandedChange,
  label,
  fitCollapsed,
  children,
}: Props) {
  const dragRef = useRef<{ startY: number; moved: boolean } | null>(null);

  function handlePointerDown(event: PointerEvent<HTMLButtonElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { startY: event.clientY, moved: false };
  }

  function handlePointerUp(event: PointerEvent<HTMLButtonElement>) {
    const drag = dragRef.current;
    if (!drag) return;
    const delta = event.clientY - drag.startY;
    if (Math.abs(delta) < DRAG_PX) return;
    drag.moved = true;
    onExpandedChange(delta < 0);
  }

  function handleClick() {
    // 끌어서 접거나 펼친 뒤 따라오는 click은 버린다.
    if (dragRef.current?.moved) {
      dragRef.current = null;
      return;
    }
    dragRef.current = null;
    onExpandedChange(!expanded);
  }

  return (
    <aside
      aria-label={label}
      className={cn(
        'z-20 flex flex-col bg-white',
        'max-md:absolute max-md:inset-x-0 max-md:bottom-0 max-md:rounded-t-3xl max-md:shadow-[0_-4px_16px_rgb(25_31_40/0.14)] max-md:motion-safe:transition-[height] max-md:motion-safe:duration-300 max-md:motion-safe:ease-out',
        expanded
          ? 'max-md:h-[calc(100%-3rem)]'
          : fitCollapsed
            ? 'max-md:max-h-[49%]'
            : 'max-md:h-48',
        'md:border-hub-line md:absolute md:inset-y-0 md:left-0 md:w-[400px] md:border-r',
      )}
    >
      <button
        type="button"
        aria-expanded={expanded}
        aria-label={expanded ? `${label} 접기` : `${label} 펼치기`}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onClick={handleClick}
        className="relative grid h-6 w-full shrink-0 cursor-grab touch-none place-items-center before:absolute before:inset-x-0 before:-top-5 before:bottom-0 before:content-[''] focus-visible:-outline-offset-2 md:hidden"
      >
        <span aria-hidden="true" className="bg-hub-line mt-1 h-1 w-9 rounded-full" />
      </button>
      <div className="flex min-h-0 flex-1 flex-col">{children}</div>
    </aside>
  );
}
