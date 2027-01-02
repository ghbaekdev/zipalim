import Skeleton from '@/shared/ui/Skeleton';

const smallCards = [0, 1, 2, 3];

/** 공고 묶음 버튼과 큰 카드 한 장, 작은 카드 네 장 자리 */
export default function HighlightsLoading() {
  return (
    <div className="grid gap-3 sm:gap-4">
      <p role="status" className="sr-only">
        주택 공고를 불러오는 중이에요.
      </p>
      <Skeleton className="h-14 rounded-2xl sm:w-96" />
      <div aria-hidden="true" className="grid gap-3 sm:gap-4 lg:grid-cols-2">
        <div className="hub-card grid min-h-80 content-start gap-4 p-5 sm:p-7">
          <Skeleton className="h-7 w-28 rounded-lg" />
          <Skeleton className="h-9 w-40" />
          <Skeleton className="bg-hub-soft h-5 w-3/5" />
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-7 w-36" />
        </div>
        <ul className="grid grid-cols-2 gap-3 sm:gap-4">
          {smallCards.map((card) => (
            <li
              key={card}
              className="hub-card grid min-h-52 content-start gap-3 px-4 py-4.5 sm:p-5"
            >
              <Skeleton className="bg-hub-soft h-6 w-12 rounded-lg" />
              <Skeleton className="h-5 w-4/5" />
              <Skeleton className="bg-hub-soft h-4 w-full" />
              <Skeleton className="h-5 w-3/5" />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
