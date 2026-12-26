import { Check, Star } from 'lucide-react';

import { cn } from '@/shared/lib/cn';
import { type MapPoint, MapPointMark, MapPointTone } from '@/shared/lib/kakao/mapPoint';

type Props = { point: MapPoint; interactive: boolean };

export default function KakaoMapPin({ point, interactive }: Props) {
  // 톤이 바뀌어도 div와 button은 같은 요소로 남아야 한다. 키보드로 누른 핀이
  // 강조·흐림으로 바뀔 때 초점을 잃지 않게, 모양은 class만 바꾼다.
  const muted = point.tone === MapPointTone.MUTED;
  const active = point.tone === MapPointTone.ACTIVE;
  const { mark } = point;
  const className = cn(
    'group',
    interactive &&
      'focus-visible:outline-hub-accent cursor-pointer focus-visible:outline-2 motion-safe:transition-colors',
    muted
      ? 'grid size-11 place-items-center rounded-full'
      : [
          'relative block min-w-11 rounded-lg border px-2.5 py-1.5 text-center text-[13px] leading-tight font-bold whitespace-nowrap shadow-[0_1px_5px_rgb(25_31_40/0.18)] focus-visible:outline-offset-3',
          // 누르는 자리를 44px 높이로 넓힌다.
          interactive && "before:absolute before:-inset-x-1 before:-inset-y-2 before:content-['']",
          "after:absolute after:-bottom-[5px] after:left-1/2 after:size-2 after:-translate-x-1/2 after:rotate-45 after:border-r after:border-b after:border-solid after:[border-color:inherit] after:bg-inherit after:content-['']",
          point.approximate && 'border-dashed',
          active
            ? 'bg-hub-ink border-hub-ink text-white'
            : mark
              ? 'bg-hub-filter-blue border-hub-filter-blue text-white'
              : [
                  'border-hub-control text-hub-ink bg-white',
                  interactive && 'hover:bg-hub-accent hover:border-hub-accent hover:text-white',
                ],
        ],
  );
  const Icon = mark === MapPointMark.SAVED ? Star : Check;
  const content = muted ? (
    <span
      aria-hidden="true"
      className={cn(
        'bg-hub-accent block size-3.5 rounded-full border-[2.5px] border-white shadow-[0_1px_4px_rgb(25_31_40/0.3)]',
        interactive && 'group-hover:bg-hub-ink motion-safe:transition-colors',
      )}
    />
  ) : (
    <>
      {mark && (
        <Icon
          aria-hidden="true"
          strokeWidth={3}
          className={cn(
            'mr-1 inline size-3.25 align-[-0.125em]',
            mark === MapPointMark.SAVED && 'fill-current',
          )}
        />
      )}
      {point.label}
      {point.sublabel && (
        <span
          className={cn(
            'ml-1.5 text-xs font-semibold',
            active
              ? 'text-white/75'
              : ['text-hub-muted', interactive && 'group-hover:text-[#dbe6ff]'],
          )}
        >
          {point.sublabel}
        </span>
      )}
    </>
  );
  return (
    <div
      className={cn(
        // 오버레이는 아래 끝이 좌표다. 말풍선은 꼬리(after, 아래로 6px)만큼 띄우고,
        // 점은 반만큼 내려 가운데가 좌표에 닿게 한다.
        muted ? 'translate-y-1/2' : 'pb-1.5',
        point.faded && !active && 'opacity-55',
      )}
    >
      {interactive ? (
        <button
          type="button"
          aria-label={point.accessibleName}
          aria-pressed={active}
          className={className}
        >
          {content}
        </button>
      ) : (
        // 미리보기 지도의 핀은 누를 수 없는 그림이다. 초점을 받지 않는다.
        <span role="img" aria-label={point.accessibleName} className={className}>
          {content}
        </span>
      )}
    </div>
  );
}
