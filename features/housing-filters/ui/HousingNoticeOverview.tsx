import { formatHousingLocations } from '@/entities/housing-notices/lib/formatHousingLocations';
import { ApplicationStatus } from '@/entities/housing-notices/model/applicationStatus';
import type { HousingNoticeSummary } from '@/entities/housing-notices/model/housingNotice';
import { MyhomeKind } from '@/entities/housing-notices/model/types';

import Badge from '@/shared/ui/Badge';

const koreanDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' });
const formatDate = (value: number) => koreanDate.format(value).replaceAll('-', '. ');

type Props = { notice: HousingNoticeSummary };

/** 임대 목록 한 줄의 공고 이름·기관·지역과 접수 기간 */
export default function HousingNoticeOverview({ notice }: Props) {
  const { summary: location } = formatHousingLocations(notice.regions);
  const period = [
    notice.opensAt !== null && `${formatDate(notice.opensAt)} 시작`,
    notice.closesAt !== null && `${formatDate(notice.closesAt)} 마감`,
  ].filter(Boolean);
  return (
    <>
      <div className="grid min-w-0 gap-1">
        <h3 className="hub-result-title">
          {notice.title}
          {notice.isNew && <NewBadge />}
        </h3>
        <p className="text-hub-subtle text-sm">
          {[
            notice.supplier,
            location,
            notice.supplyType || (notice.kind === MyhomeKind.RENT ? '공공임대' : '공공분양'),
            notice.tenure,
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
      </div>
      <div className="text-hub-muted flex flex-wrap items-center gap-x-2 gap-y-1.5 text-sm tabular-nums lg:col-start-2 lg:row-span-2 lg:grid lg:justify-items-start lg:self-center">
        <Badge tone={notice.applicationStatus === ApplicationStatus.OPEN ? 'blue' : 'neutral'}>
          {notice.applicationStatus}
        </Badge>
        {period.length ? (
          <span>{period.join(' · ')}</span>
        ) : (
          notice.announceDate && <span>공고일 {notice.announceDate.replaceAll('-', '. ')}</span>
        )}
      </div>
    </>
  );
}

function NewBadge() {
  return (
    <Badge tone="new" className="relative -top-px ml-1.5 inline-block align-middle">
      NEW
    </Badge>
  );
}
