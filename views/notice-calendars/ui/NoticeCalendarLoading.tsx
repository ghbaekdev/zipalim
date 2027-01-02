import PageHeading from '@/shared/ui/PageHeading';
import Skeleton from '@/shared/ui/Skeleton';

const cards = Array.from({ length: 6 }, (_, index) => index);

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
            <div className="grid grid-cols-2 content-start gap-3">
              {cards.map((card) => (
                <div key={card} className="hub-card grid min-h-48 content-start gap-3 p-4.5">
                  <Skeleton className="bg-hub-soft h-6 w-20 rounded-lg" />
                  <Skeleton className="h-5 w-4/5" />
                  <Skeleton className="bg-hub-soft h-4 w-full" />
                  <Skeleton className="h-5 w-3/5" />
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
