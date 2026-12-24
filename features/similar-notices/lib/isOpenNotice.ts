import type { HousingFacts } from '@/entities/housing-notices/model/housingDetail';
import type { MyhomeCatalogItem } from '@/entities/housing-notices/model/myhomeCatalog';

import { housingApplicationStatus } from '../../../entities/housing-notices/lib/housingApplicationPeriod.ts';
import { ApplicationStatus } from '../../../entities/housing-notices/model/applicationStatus.ts';
import { MyhomePdfStatus } from '../../../entities/housing-notices/model/myhomeCatalog.ts';

const unsettled: MyhomePdfStatus[] = [
  MyhomePdfStatus.CANCELLED,
  MyhomePdfStatus.CORRECTION_PENDING,
];
const openStatuses: ApplicationStatus[] = [ApplicationStatus.OPEN, ApplicationStatus.UPCOMING];

/** 끝난 공고에서 권해도 되는 공고. 접수 중이거나 예정인 것이 날짜로 확인돼야 한다. */
export function isOpenNotice(
  notice: MyhomeCatalogItem,
  facts: Pick<HousingFacts, 'application'> | undefined,
  now: number,
) {
  return (
    !notice.duplicateOf &&
    !unsettled.includes(notice.pdfStatus) &&
    openStatuses.includes(housingApplicationStatus(notice, facts, now))
  );
}
