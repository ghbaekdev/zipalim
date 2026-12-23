import Skeleton from '@/shared/ui/Skeleton';

import { myPageTitle } from './MyPageView';

/** MyPageView의 제목, 탭, 내 조건 탭 모양 */
export default function MyPageLoading() {
  return (
    <main className="hub-page" aria-busy="true">
      <div className="hub-container hub-page-content">
        <p className="hub-page-heading px-1">{myPageTitle}</p>
        <p role="status" className="sr-only">
          계정 정보를 불러오는 중이에요.
        </p>
        <div aria-hidden="true">
          <div className="mt-2 flex items-center gap-2.5 px-1">
            <Skeleton className="size-7 rounded-lg" />
            <Skeleton className="bg-hub-soft h-4 w-44" />
          </div>
          <div className="mt-4 flex gap-1.5 py-1 sm:mt-5">
            <span className="bg-hub-ink flex min-h-11 items-center rounded-full px-3.5 text-[0.9375rem] font-bold text-white sm:px-4.5">
              내 조건
            </span>
            <span className="text-hub-muted flex min-h-11 items-center rounded-full bg-white px-3.5 text-[0.9375rem] font-semibold sm:px-4.5">
              관심 공고
            </span>
            <span className="text-hub-muted flex min-h-11 items-center rounded-full bg-white px-3.5 text-[0.9375rem] font-semibold sm:px-4.5">
              알림
            </span>
          </div>
          <div className="hub-split mt-3 sm:mt-4">
            <div className="hub-card grid gap-3 p-5 sm:p-7">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-6 w-3/4" />
              <div className="bg-hub-canvas h-1.5 rounded-full" />
              <Skeleton className="bg-primary/30 h-13 rounded-[0.875rem]" />
            </div>
            <div className="grid gap-3 sm:gap-4">
              {[2, 3].map((rows) => (
                <div key={rows} className="hub-card p-5 sm:px-7">
                  <Skeleton className="bg-hub-soft mb-3 h-4 w-20" />
                  {Array.from({ length: rows }, (_, row) => (
                    <div
                      key={row}
                      className="border-hub-canvas grid gap-1.5 border-b py-3 last:border-0"
                    >
                      <Skeleton className="h-4 w-28" />
                      <Skeleton className="bg-hub-soft h-4 w-48 max-w-full" />
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
