import Link from 'next/link';

import Button from '@/shared/ui/Button';

type Props = {
  /** 부부가 신청할 수 있는 공고 목록 */
  listHref: string;
};

/** 미혼만 신청하는 공고를 기혼인 사람이 볼 때 내 조건 카드를 대신한다. */
export default function SinglesOnlyCard({ listHref }: Props) {
  return (
    <section
      id="housing-match"
      aria-labelledby="housing-match-heading"
      className="bg-hub-ink scroll-mt-4 rounded-[1.25rem] p-5 text-white sm:rounded-3xl sm:p-8 lg:p-5"
    >
      <p className="text-sm font-semibold">내 조건과 비교</p>
      <h2
        id="housing-match-heading"
        className="mt-3 text-[1.375rem] leading-snug font-extrabold tracking-tight"
      >
        부부는 신청할 수 없는 공고예요
      </h2>
      <p className="mt-1 text-[0.9375rem] leading-relaxed font-medium">
        공고일 현재 미혼인 사람만 신청할 수 있어요.
      </p>
      <Button
        asChild
        className="text-hub-blue-ink mt-4 inline-flex min-h-13 w-full max-w-sm items-center justify-center rounded-[0.875rem] bg-white px-4 py-2 text-center font-bold hover:bg-white hover:shadow-lg focus-visible:outline-white motion-safe:transition-shadow"
      >
        <Link href={listHref}>부부가 신청할 수 있는 공고 보기</Link>
      </Button>
    </section>
  );
}
