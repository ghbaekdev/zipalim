import { cn } from '@/shared/lib/cn';

import SampleFigure from './SampleFigure';

const clusters = [
  { count: 3, position: 'top-[24%] left-[20%]' },
  { count: 5, position: 'top-[62%] left-[74%]' },
  { count: 2, position: 'top-[16%] left-[82%]' },
] as const;

export default function MapSample() {
  return (
    <SampleFigure caption="주택 지도의 예시 그림이에요. 실제 위치가 아니에요.">
      <div
        role="img"
        aria-label="지도 위에 주소가 모인 곳은 숫자로, 한 곳은 금액이 적힌 말풍선으로 표시된 모습"
        className="relative h-64 overflow-hidden rounded-xl bg-[#eaf0e6] sm:h-80"
      >
        <svg
          viewBox="0 0 400 270"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 size-full"
        >
          <path
            d="M-10 95C70 70 120 130 200 118S330 60 410 92V150C330 122 290 175 200 172S70 128-10 150Z"
            fill="#cfe1f3"
          />
          <g stroke="#fff" fill="none" strokeLinecap="round">
            <path
              d="M40-10 95 280M-10 215 410 190M250-10 300 280M-10 40 410 22M150 172 175 280"
              strokeWidth="7"
            />
            <path
              d="M0 250 130 205 220 250M320 0 395 110M95 0 20 92M330 175 410 245"
              strokeWidth="3"
            />
          </g>
        </svg>
        {clusters.map(({ count, position }) => (
          <span
            key={position}
            className={cn(
              'bg-primary absolute grid size-10 -translate-1/2 place-items-center rounded-full text-sm font-bold text-white tabular-nums shadow-[0_0_0_6px_rgb(49_130_246/0.2)]',
              position,
            )}
          >
            {count}
          </span>
        ))}
        <span className="absolute top-[70%] left-[44%] -translate-1/2 rounded-lg bg-white px-3 py-2 text-sm font-bold whitespace-nowrap shadow-[0_1px_5px_rgb(25_31_40/0.2)]">
          1억/41만
        </span>
      </div>
    </SampleFigure>
  );
}
