import PageHeading from '@/shared/ui/PageHeading';
import Skeleton from '@/shared/ui/Skeleton';

const rows = Array.from({ length: 4 }, (_, index) => index);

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
            <Skeleton className="h-11.5 w-26 rounded-xl bg-white" />
            <Skeleton className="h-11.5 w-18 rounded-xl bg-white" />
          </div>
          <div className="grid min-w-0 gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1fr)_21.5rem] lg:gap-6">
            <Skeleton className="h-36 rounded-2xl bg-white lg:order-last lg:h-96" />
            <div className="hub-card grid content-start gap-7 p-5 sm:px-6">
              {rows.map((row) => (
                <div key={row} className="grid gap-2">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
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
