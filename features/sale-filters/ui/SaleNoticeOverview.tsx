import { formatManwon } from '@/entities/sale-notices/lib/formatSale';
import { SaleStatus } from '@/entities/sale-notices/model/types';
import type { SaleListItem } from '@/entities/sale-notices/model/types';

import Badge from '@/shared/ui/Badge';

type Props = { sale: SaleListItem };

/** 분양 목록 한 줄의 공고 이름·세대수·가격과 일정 */
export default function SaleNoticeOverview({ sale }: Props) {
  return (
    <>
      <div className="grid min-w-0 gap-1">
        <h3 className="hub-result-title">
          {sale.title}
          {sale.isNew && (
            <Badge tone="new" className="relative -top-px ml-1.5 inline-block align-middle">
              NEW
            </Badge>
          )}
        </h3>
        <p className="text-hub-subtle text-sm tabular-nums">
          {[
            sale.kind,
            sale.location,
            sale.totalUnits !== null && `${sale.totalUnits.toLocaleString('ko-KR')}세대`,
            sale.minPriceManwon !== null && `${formatManwon(sale.minPriceManwon)}~`,
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
        {sale.newlywed && <p className="text-sm tabular-nums">{sale.newlywed}</p>}
        {sale.marks.length > 0 && (
          <p className="mt-1 flex flex-wrap gap-1.5">
            {sale.marks.map((mark) => (
              <Badge key={mark} tone="blue">
                {mark}
              </Badge>
            ))}
          </p>
        )}
      </div>
      <div className="text-hub-muted flex flex-wrap items-center gap-x-2 gap-y-1.5 text-sm tabular-nums lg:self-center">
        <span className="flex lg:w-full">
          <Badge tone={sale.status === SaleStatus.OPEN && !sale.nextOpening ? 'blue' : 'neutral'}>
            {sale.nextOpening ?? sale.status}
          </Badge>
        </span>
        {sale.schedule.map((text) => (
          <span key={text}>{text}</span>
        ))}
      </div>
    </>
  );
}
