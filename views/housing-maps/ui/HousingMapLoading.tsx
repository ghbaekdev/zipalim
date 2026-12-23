import Skeleton from '@/shared/ui/Skeleton';

export const HOUSING_MAP_TITLE = '지도에서 찾기';

const CHIP_WIDTHS = ['w-16', 'w-24', 'w-24', 'w-16', 'w-28', 'w-40'];

/** 지도 화면과 같은 틀: 왼쪽(모바일은 아래 시트) 목록 줄 스켈레톤과 회색 지도 자리 */
export default function HousingMapLoading() {
  return (
    <main
      data-map-screen
      className="hub-page relative flex min-h-[560px] flex-col"
      aria-busy="true"
    >
      <div className="border-hub-line border-b md:hidden">
        <div className="grid h-12 grid-cols-[1fr_auto_1fr] items-center px-2">
          <Skeleton className="h-5 w-20 justify-self-start" />
          <p className="text-base font-bold">{HOUSING_MAP_TITLE}</p>
        </div>
        <div className="flex gap-1.5 overflow-hidden px-4 pb-2">
          {CHIP_WIDTHS.map((width, index) => (
            <Skeleton key={index} className={`h-11 shrink-0 rounded-full ${width}`} />
          ))}
        </div>
      </div>
      <div className="relative min-h-0 flex-1">
        <div className="bg-hub-soft absolute inset-0 md:left-[400px]" />
        <div className="md:border-hub-line absolute inset-x-0 bottom-0 z-20 flex h-48 flex-col overflow-hidden bg-white max-md:rounded-t-2xl max-md:shadow-[0_-4px_16px_rgb(25_31_40/0.14)] md:inset-y-0 md:right-auto md:h-auto md:w-[400px] md:border-r">
          <div className="grid h-6 shrink-0 place-items-center md:hidden">
            <span className="bg-hub-line mt-1 h-1 w-9 rounded-full" />
          </div>
          <div className="hidden px-5 pt-5 pb-3 md:block">
            <p className="mb-3 text-xl font-bold tracking-[-0.03em]">{HOUSING_MAP_TITLE}</p>
            <div className="flex flex-wrap gap-1.5">
              {CHIP_WIDTHS.map((width, index) => (
                <Skeleton key={index} className={`h-11 rounded-full ${width}`} />
              ))}
            </div>
          </div>
          <div className="md:border-hub-line flex h-[52px] shrink-0 items-center justify-between pr-4 pl-5 md:border-t">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-4 w-16" />
          </div>
          <ul className="divide-hub-line border-hub-line divide-y border-t">
            {[0, 1, 2, 3].map((row) => (
              <li key={row} className="grid gap-2 px-5 py-4">
                <Skeleton className="h-3.5 w-28" />
                <Skeleton className="h-5 w-4/5" />
                <Skeleton className="h-4 w-3/5" />
                <Skeleton className="h-4 w-1/2" />
              </li>
            ))}
          </ul>
        </div>
      </div>
      <p role="status" className="sr-only">
        지도와 공고 목록을 불러오는 중이에요.
      </p>
    </main>
  );
}
