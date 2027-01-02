import Link from 'next/link';

import { HousingSort } from '@/features/housing-filters/lib/housingSearchParams';
import { SaleSort } from '@/features/sale-filters/lib/saleSearchParams';

import { ApplicationStatus } from '@/entities/housing-notices/model/applicationStatus';
import { SaleStatus } from '@/entities/sale-notices/model/types';

import { cn } from '@/shared/lib/cn';
import SectionCard from '@/shared/ui/SectionCard';

import { HighlightSection, type HomeHighlightGroup } from '../model/types';
import HighlightCard from './HighlightCard';
import HighlightTabs from './HighlightTabs';

type Props = {
  /** null은 임대·분양 공고를 모두 불러오지 못한 경우 */
  groups: HomeHighlightGroup[] | null;
  /** 임대와 분양 가운데 한쪽을 불러오지 못했다 */
  partial?: boolean;
};

const listPath = (path: string, status: string, sort: string) =>
  `${path}?${new URLSearchParams({ status, sort })}`;

const lists = [
  { href: '/housing', label: '임대 공고 모두 보기' },
  { href: '/housing/sales', label: '분양 공고 모두 보기' },
];

const moreClass =
  'text-hub-muted hover:text-hub-ink inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4';

const moreCardClass =
  'hub-card hover:bg-hub-card-hover text-hub-muted flex min-h-12 items-center justify-center text-[0.9375rem] font-semibold motion-safe:transition-colors sm:rounded-2xl';

/** 보여줄 공고가 없을 때 목록으로 가는 길 */
function ListLinks() {
  return (
    <nav aria-label="공고 목록" className="flex flex-wrap gap-x-6 px-1">
      {lists.map(({ href, label }) => (
        <Link key={href} href={href} className={moreClass}>
          {label}
        </Link>
      ))}
    </nav>
  );
}

const sections = {
  [HighlightSection.CLOSING]: {
    title: '마감 임박',
    rentals: listPath('/housing', ApplicationStatus.OPEN, HousingSort.DEADLINE),
    sales: listPath('/housing/sales', SaleStatus.OPEN, SaleSort.DEADLINE),
  },
  [HighlightSection.OPENING]: {
    title: '곧 시작',
    rentals: listPath('/housing', ApplicationStatus.UPCOMING, HousingSort.DEADLINE),
    sales: listPath('/housing/sales', SaleStatus.UPCOMING, SaleSort.DEADLINE),
  },
  [HighlightSection.NEW]: {
    title: '새 공고',
    rentals: '/housing',
    sales: '/housing/sales',
  },
} satisfies Record<HighlightSection, object>;

export default function HighlightsPreview({ groups, partial }: Props) {
  const missing = partial && (
    <p role="status" className="text-hub-muted px-1 text-sm">
      일부 공고를 불러오지 못했어요. 임대·분양 목록에서 다시 확인해 주세요.
    </p>
  );

  if (!groups?.length) {
    return (
      <SectionCard id="hub-notices" title="주택 공고" className="pb-3">
        <p className="text-hub-muted py-2 text-sm sm:px-5">
          {!groups
            ? '공고를 불러오지 못했습니다.'
            : partial
              ? '일부 공고를 불러오지 못했어요. 불러온 공고 중에는 이번 주에 마감하거나 시작하는 공고가 없어요.'
              : '이번 주에 마감하거나 시작하는 공고가 없어요.'}
        </p>
        <div className="sm:px-4">
          <ListLinks />
        </div>
      </SectionCard>
    );
  }

  const tabs = groups.map(({ section, items: [lead, ...others], total }) => {
    const { title, rentals, sales } = sections[section];
    return {
      section,
      label: title,
      total,
      panel: (
        <div className="grid gap-3 sm:gap-4">
          <div className={cn('grid gap-3 sm:gap-4', others.length > 0 && 'lg:grid-cols-2')}>
            <HighlightCard lead section={section} item={lead} />
            {others.length > 0 && (
              <ul className="grid grid-cols-2 gap-3 sm:gap-4">
                {others.map((item) => (
                  // 남는 칸이 생기지 않게 홀수의 마지막 카드는 두 칸을 쓴다.
                  <li key={item.key} className="min-w-0 last:odd:col-span-2">
                    <HighlightCard section={section} item={item} />
                  </li>
                ))}
              </ul>
            )}
          </div>
          <nav aria-label={`${title} 공고 목록`} className="grid grid-cols-2 gap-3 sm:gap-4">
            <Link href={rentals} className={moreCardClass}>
              임대 모두 보기
            </Link>
            <Link href={sales} className={moreCardClass}>
              분양 모두 보기
            </Link>
          </nav>
        </div>
      ),
    };
  });

  return (
    <section aria-labelledby="hub-notices" className="grid min-w-0 gap-3 sm:gap-4">
      <h2 id="hub-notices" className="sr-only">
        주택 공고
      </h2>
      <HighlightTabs tabs={tabs} />
      {missing}
    </section>
  );
}
