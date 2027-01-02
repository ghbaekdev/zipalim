import Link from 'next/link';

import {
  CONDITIONS_ON,
  housingConditionPath,
} from '@/features/housing-filters/lib/housingSearchParams';

import { STORED_VALUE } from '@/shared/lib/storedValue';
import Skeleton from '@/shared/ui/Skeleton';

import ConditionChipList from './ConditionChipList';

type Props = {
  /** 저장한 조건을 줄인 칩. 조건이 없으면 넘기지 않는다. */
  conditions?: string[];
  /** 조건이 있던 사람에게 조건을 읽는 동안 보여준다. 칩 자리는 지난번 높이만큼 비운다. */
  loading?: boolean;
};

const cardClass =
  'hub-card grid gap-4 p-5 pt-5.5 sm:px-8 sm:py-7 md:flex md:items-center md:justify-between md:gap-8';
const actionsClass = 'flex flex-col md:shrink-0 md:flex-row-reverse md:items-center md:gap-5';
const primaryClass =
  'bg-primary hover:bg-primary-hover inline-flex h-13 items-center justify-center rounded-[0.875rem] px-7 font-bold text-white motion-safe:transition-colors sm:h-14 sm:rounded-2xl sm:text-[1.0625rem]';
const secondaryClass =
  'text-hub-muted hover:text-hub-ink inline-flex min-h-11 items-center justify-center text-[0.9375rem] font-medium';

/** 홈 첫 카드. 조건이 없으면 입력을 권하고, 있으면 저장한 조건을 요약해 맞춤 공고로 보낸다. */
export default function HousingMatchCard({ conditions, loading }: Props) {
  if (conditions || loading) {
    return (
      <section aria-labelledby="hub-housing-match" className={cardClass}>
        <div className="grid min-w-0 gap-3">
          <h2
            id="hub-housing-match"
            className="text-lg font-bold tracking-tight sm:text-[1.375rem]"
          >
            내 조건
          </h2>
          {loading && (
            <div aria-hidden="true" style={{ height: `var(${STORED_VALUE})` }}>
              <Skeleton className="bg-hub-canvas h-full w-64 max-w-full rounded-lg" />
            </div>
          )}
          {conditions && conditions.length > 0 && <ConditionChipList conditions={conditions} />}
        </div>
        <div className={actionsClass}>
          <Link
            href={`/housing?conditions=${CONDITIONS_ON}#my-conditions`}
            prefetch={false}
            className={primaryClass}
          >
            맞춤 공고 보기
          </Link>
          <Link href="/my-page/conditions" prefetch={false} className={secondaryClass}>
            조건 수정
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="hub-housing-match"
      className="hub-card flex items-center justify-between gap-3.5 py-4 pr-4 pl-5 sm:py-5 sm:pr-6 sm:pl-8"
    >
      <div className="grid min-w-0 gap-0.5 sm:gap-1">
        <h2
          id="hub-housing-match"
          className="text-[1.0625rem] leading-snug font-bold tracking-tight sm:text-xl"
        >
          내 조건에 맞는 공고 찾기
        </h2>
        <p className="text-hub-muted text-sm leading-normal sm:text-base">
          지역, 혼인·자녀, 소득만 입력해요.
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-5">
        <Link href="/housing" className={`${secondaryClass} max-sm:hidden`}>
          전체 공고 보기
        </Link>
        <Link
          href={housingConditionPath(new URLSearchParams())}
          prefetch={false}
          aria-label="내 조건 입력하기"
          className="bg-primary hover:bg-primary-hover inline-flex h-12 items-center justify-center rounded-[0.875rem] px-5 font-bold text-white motion-safe:transition-colors sm:px-7"
        >
          입력하기
        </Link>
      </div>
    </section>
  );
}
