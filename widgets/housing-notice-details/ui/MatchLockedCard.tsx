import { LockKeyhole } from 'lucide-react';
import Link from 'next/link';

import Button from '@/shared/ui/Button';

type Props = {
  conditionPath: string;
  /** 로그인했으면 null */
  loginHref: string | null;
};

/** 막대 폭은 장식이다. 실제 판정과 관계없다. */
const lockedItems = [
  { label: '무주택', width: 'w-3/5' },
  { label: '혼인', width: 'w-2/5' },
  { label: '소득', width: 'w-4/5' },
  { label: '총자산', width: 'w-1/2' },
];

/** 비교할 조건이 없을 때. 판정이 있는 것처럼 보이지 않게 항목 이름만 보여준다. */
export default function MatchLockedCard({ conditionPath, loginHref }: Props) {
  return (
    <section
      id="housing-match"
      aria-labelledby="housing-match-heading"
      className="bg-hub-filter-blue-surface scroll-mt-4 rounded-[1.25rem] p-5 sm:rounded-3xl sm:p-8 lg:p-5"
    >
      <p className="text-hub-blue-ink flex items-center gap-1.5 text-sm font-bold">
        <LockKeyhole aria-hidden="true" className="size-4" />내 조건과 비교
      </p>
      <h2
        id="housing-match-heading"
        className="mt-3 text-[1.375rem] leading-snug font-extrabold tracking-tight text-balance"
      >
        이 공고, 우리 집도 신청할 수 있을까요?
      </h2>
      <p className="text-hub-muted mt-1.5 text-[0.9375rem] leading-relaxed">
        {loginHref
          ? '로그인하면 신청 자격을 항목별로 비교해 드려요.'
          : '가구 조건을 한 번만 입력하면 모든 공고에서 바로 비교해 드려요.'}
      </p>
      <ul
        aria-label="비교하는 항목"
        className="divide-hub-filter-blue-surface mt-4 divide-y rounded-2xl bg-white px-4 py-1"
      >
        {lockedItems.map(({ label, width }) => (
          <li key={label} className="grid grid-cols-[4rem_minmax(0,1fr)] items-center gap-3 py-3">
            <span className="text-[0.9375rem] font-bold">{label}</span>
            <span
              aria-hidden="true"
              className={`bg-hub-filter-blue-hover h-3 rounded-full ${width}`}
            />
          </li>
        ))}
      </ul>
      <div className="mt-4 grid max-w-sm gap-1">
        <Button
          asChild
          variant="primary"
          className="inline-flex min-h-13 items-center justify-center rounded-[0.875rem] px-4 text-base"
        >
          {loginHref ? (
            <Link href={loginHref} prefetch={false}>
              로그인하고 확인하기
            </Link>
          ) : (
            <Link href={conditionPath}>내 조건 입력하기</Link>
          )}
        </Button>
        {loginHref ? (
          <Link
            href={conditionPath}
            className="text-hub-blue-ink inline-flex min-h-11 items-center justify-center text-[0.9375rem] font-bold hover:underline"
          >
            로그인 없이 조건만 입력하기
          </Link>
        ) : (
          <p className="text-hub-muted mt-2 text-center text-sm">
            무주택 여부, 혼인, 소득, 자산만 있으면 돼요.
          </p>
        )}
      </div>
    </section>
  );
}
