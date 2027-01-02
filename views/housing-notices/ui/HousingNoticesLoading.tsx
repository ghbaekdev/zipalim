import Link from 'next/link';

import HousingKindTabs from '@/widgets/housing-navigation/ui/HousingKindTabs';

import { housingViewKeys } from '@/features/housing-filters/lib/housingSearchParams';
import HousingNoticeOverview from '@/features/housing-filters/ui/HousingNoticeOverview';

import type { HousingNoticeSummary } from '@/entities/housing-notices/model/housingNotice';
import { MyhomeKind } from '@/entities/housing-notices/model/types';

import LoadingSkeleton from '@/shared/ui/LoadingSkeleton';
import PageLoading from '@/shared/ui/PageLoading';
import SectionCard from '@/shared/ui/SectionCard';

import { housingNoticesDescription } from './HousingNoticesView';

type Props = {
  /** 첫 HTML에 넣을 공고. 불러오지 못했거나 없으면 null이고, 그때는 스켈레톤을 그린다. */
  preview: { notices: HousingNoticeSummary[]; total: number } | null;
};

/** 내 조건과 주소의 필터를 읽는 동안 보여준다. 검색 로봇이 받는 첫 HTML에도 공고가 있게 한다. */
export default function HousingNoticesLoading({ preview }: Props) {
  return (
    <PageLoading
      title="주택 공고"
      description={housingNoticesDescription}
      label={preview ? undefined : '임대 공고 목록을 불러오는 중이에요.'}
      aside={<HousingKindTabs current={MyhomeKind.RENT} />}
    >
      <LoadingSkeleton
        variant="catalog"
        filters={5}
        actions
        filterKeys={housingViewKeys}
        preview={
          preview && (
            <SectionCard
              id="notices-preview-heading"
              title="공고 목록"
              count={preview.total}
              unit="건"
            >
              <ul className="hub-results">
                {preview.notices.map((notice) => (
                  <li key={notice.slug} className="hub-row">
                    <Link
                      href={`/housing/${notice.slug}`}
                      prefetch={false}
                      className="mr-12 grid min-w-0 items-start gap-2 py-4 focus-visible:-outline-offset-2 sm:mr-11 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-x-5"
                    >
                      <HousingNoticeOverview notice={notice} />
                    </Link>
                  </li>
                ))}
              </ul>
            </SectionCard>
          )
        }
      />
    </PageLoading>
  );
}
