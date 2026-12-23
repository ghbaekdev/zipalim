import PageHeading from '@/shared/ui/PageHeading';
import Skeleton from '@/shared/ui/Skeleton';

const days = Array.from({ length: 35 }, (_, index) => index);
const rows = Array.from({ length: 5 }, (_, index) => index);

export default function NoticeCalendarLoading() {
  return (
    <main className="hub-page" aria-busy="true">
      <div className="hub-container hub-page-content">
        <PageHeading
          title="공고 캘린더"
          description="임대·분양 공고의 접수 일정을 날짜로 봐요."
          loading
        />
        <div className="grid min-w-0 gap-3 sm:gap-4">
          <div className="flex flex-wrap gap-2">
            <Skeleton className="h-11.5 w-40 rounded-[0.875rem]" />
            <Skeleton className="h-11.5 w-18 rounded-xl bg-white" />
            <Skeleton className="h-11.5 w-30 rounded-xl bg-white" />
            <Skeleton className="h-11.5 w-41 rounded-xl bg-white" />
          </div>
          <div className="grid min-w-0 gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1fr)_23rem]">
            <div className="hub-card p-3 sm:p-6">
              <div className="mb-2 flex h-11 items-center">
                <Skeleton className="h-6 w-32" />
              </div>
              <div className="grid grid-cols-7 overflow-hidden">
                <div className="bg-hub-filter-surface col-span-7 h-7 rounded-[0.625rem] lg:h-8" />
                {days.map((day) => (
                  <div
                    key={day}
                    className="border-hub-canvas flex min-h-18 flex-col items-center gap-2 border-b py-1 lg:min-h-64 lg:items-start lg:px-1 lg:pt-1.5"
                  >
                    <Skeleton className="size-7 rounded-full" />
                    <Skeleton className="h-3 w-8 lg:w-3/4" />
                  </div>
                ))}
              </div>
            </div>
            <div className="hub-card grid content-start gap-5 p-5 sm:p-7">
              <Skeleton className="h-7 w-40" />
              {rows.map((row) => (
                <div key={row} className="grid gap-2">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-3 w-2/3" />
                </div>
              ))}
            </div>
          </div>
        </div>
        <p role="status" className="sr-only">
          공고 일정을 불러오는 중이에요.
        </p>
      </div>
    </main>
  );
}
