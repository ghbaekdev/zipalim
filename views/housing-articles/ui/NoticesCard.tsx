import Link from 'next/link';

import { formatCost, formatLimit } from '@/widgets/article-notices/lib/formatLimit';
import { NO_INCOME_LIMIT } from '@/widgets/article-notices/lib/newlywedIncomeLimits';
import type { CostNotice, IncomeNotice } from '@/widgets/article-notices/lib/pickArticleNotices';
import ArticleNoticeTable from '@/widgets/article-notices/ui/ArticleNoticeTable';

import DetailCard from '@/shared/ui/DetailCard';

type Props = { incomes: IncomeNotice[] } | { costs: CostNotice[] };

export const noticesTocItem = { id: 'notices', label: '실제 공고에서는' };

/** 글에서 설명한 값을 실제 공고로 보여주는 카드. 보일 공고가 없으면 공고 목록으로 잇는다. */
export default function NoticesCard(props: Props) {
  const isEmpty = 'incomes' in props ? !props.incomes.length : !props.costs.length;
  return (
    <DetailCard id={noticesTocItem.id} title={noticesTocItem.label}>
      {isEmpty ? (
        <p className="mt-2 leading-relaxed">
          공고마다 금액이 달라요.{' '}
          <Link
            href="/housing"
            className="text-hub-blue-ink font-semibold underline underline-offset-4"
          >
            지금 나온 공고 보기
          </Link>
        </p>
      ) : (
        <>
          <p className="text-hub-muted mt-2 text-sm leading-relaxed">
            {'incomes' in props
              ? '신청할 수 있거나 최근에 나온 공고예요. 금액은 자녀 없는 2인 가구의 월 소득 한도예요.'
              : '신청할 수 있거나 최근에 나온 공고예요. 금액은 신혼부부에게 공급하는 집의 기본 보증금과 월세예요.'}
          </p>
          {'incomes' in props ? (
            <ArticleNoticeTable
              caption="실제 공고의 2인 가구 월 소득 한도"
              headings={['한 사람 소득', '맞벌이']}
              notices={props.incomes}
              format={(limits) =>
                limits === NO_INCOME_LIMIT
                  ? ['소득 기준 없음', '소득 기준 없음']
                  : [formatLimit(limits.single), formatLimit(limits.dual)]
              }
            />
          ) : (
            <ArticleNoticeTable
              caption="실제 공고의 신혼부부 보증금과 월세"
              headings={['보증금', '월세']}
              notices={props.costs}
              format={({ deposit, rent }) => [
                formatCost(deposit),
                rent ? formatCost(rent) : '공고문에서 확인',
              ]}
            />
          )}
        </>
      )}
    </DetailCard>
  );
}
