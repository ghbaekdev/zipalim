import Link from 'next/link';

import HousingKindTabs from '@/widgets/housing-navigation/ui/HousingKindTabs';

import { saleViewKeys } from '@/features/sale-filters/lib/saleSearchParams';
import SaleNoticeOverview from '@/features/sale-filters/ui/SaleNoticeOverview';

import { MyhomeKind } from '@/entities/housing-notices/model/types';
import { saleItemKey } from '@/entities/sale-notices/lib/saleSaveKey';
import type { SaleListItem } from '@/entities/sale-notices/model/types';

import LoadingSkeleton from '@/shared/ui/LoadingSkeleton';
import PageLoading from '@/shared/ui/PageLoading';
import SectionCard from '@/shared/ui/SectionCard';

import { saleNoticesDescription } from './SaleNoticesView';

type Props = {
  /** 첫 HTML에 넣을 공고. 불러오지 못했거나 없으면 null이고, 그때는 스켈레톤을 그린다. */
  preview: { sales: SaleListItem[]; total: number } | null;
};

/** 내 조건과 주소의 필터를 읽는 동안 보여준다. 검색 로봇이 받는 첫 HTML에도 공고가 있게 한다. */
export default function SaleNoticesLoading({ preview }: Props) {
  return (
    <PageLoading
      title="주택 공고"
      description={saleNoticesDescription}
      label={preview ? undefined : '분양 공고 목록을 불러오는 중이에요.'}
      aside={<HousingKindTabs current={MyhomeKind.SALE} />}
    >
      <LoadingSkeleton
        variant="catalog"
        filters={4}
        filterKeys={saleViewKeys}
        preview={
          preview && (
            <SectionCard
              id="sales-preview-heading"
              title="공고 목록"
              count={preview.total}
              unit="건"
            >
              <ul className="hub-results">
                {preview.sales.map((sale) => (
                  <li key={saleItemKey(sale.source)} className="hub-row">
                    <Link
                      href={sale.href}
                      prefetch={false}
                      className="grid min-w-0 items-start gap-2 py-4 focus-visible:-outline-offset-2 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-x-5"
                    >
                      <SaleNoticeOverview sale={sale} />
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
