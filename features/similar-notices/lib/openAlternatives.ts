import type { HouseholdProfile } from '@/entities/household-profiles/model/types';
import type { HousingDetailRow } from '@/entities/housing-notices/api/getHousingDetails';
import type { HousingLocationRow } from '@/entities/housing-notices/api/getHousingLocations';
import type { HousingFacts, HousingLocation } from '@/entities/housing-notices/model/housingDetail';
import type { MyhomeCatalogItem } from '@/entities/housing-notices/model/myhomeCatalog';

import { hasPartner } from '../../../entities/household-profiles/lib/hasPartner.ts';
import { CoupleAccess, coupleAccess } from '../../../entities/housing-notices/lib/coupleAccess.ts';
import { currentHousingDetail } from '../../../entities/housing-notices/lib/currentHousingDetail.ts';
import {
  formatDate,
  formatHousingPeriod,
} from '../../../entities/housing-notices/lib/formatHousingFacts.ts';
import {
  housingApplicationDates,
  lacksDeadline,
} from '../../../entities/housing-notices/lib/housingApplicationPeriod.ts';
import { toHousingNoticeSummary } from '../../../entities/housing-notices/lib/toHousingNoticeSummary.ts';
import type { NextEdition, SimilarNotice } from '../model/similarNotice';
import { currentHomes } from './currentHomes.ts';
import { editionLabel, nextEdition, withDocumentDates } from './nextEdition.ts';
import { similarNotices } from './similarNotices.ts';
import { toSimilarNotice } from './toSimilarNotice.ts';

type Input = {
  notice: MyhomeCatalogItem;
  facts: HousingFacts | undefined;
  catalog: MyhomeCatalogItem[];
  details: HousingDetailRow[];
  locations: HousingLocationRow[];
  /** 저장한 조건이 없으면 null */
  profile: HouseholdProfile | null;
  /** 회차만 다른 새 공고를 따로 보여줄지 */
  withNextEdition: boolean;
  now: number;
};

/** 신청할 수 없는 공고에서 대신 보여줄 공고 */
export function openAlternatives({
  notice,
  facts,
  catalog,
  details,
  locations,
  profile,
  withNextEdition,
  now,
}: Input): { next: NextEdition | null; similar: SimilarNotice[] } {
  const found = withNextEdition
    ? nextEdition(notice, withDocumentDates(catalog, details), now)
    : null;
  const row = details.find(({ notice_slug: slug }) => slug === found?.slug);
  const foundFacts = found ? currentHousingDetail(found, row)?.facts : undefined;
  // 미혼만 신청하는 새 회차는 기혼인 사람에게 권하지 않는다.
  const edition = coupleAccess(foundFacts, profile) === CoupleAccess.BLOCKED ? null : found;
  const { kind, regions, targetGroups: targets } = toHousingNoticeSummary(notice, facts, now);
  const status = profile?.marriage_status;
  return {
    next: edition
      ? toNextEdition(edition, foundFacts, currentHomes(edition, locations), now)
      : null,
    similar: similarNotices({
      current: { slug: notice.slug, kind, regions, targets },
      catalog: edition ? catalog.filter(({ slug }) => slug !== edition.slug) : catalog,
      details,
      locations,
      profile,
      // 혼인 상태를 모르면 미혼만 신청하던 공고에서만 미혼 공고를 함께 권한다.
      forCouple: status ? hasPartner(status) : !facts?.marriage?.unmarriedRequired,
      now,
    }),
  };
}

function toNextEdition(
  notice: MyhomeCatalogItem,
  facts: HousingFacts | undefined,
  homes: HousingLocation[],
  now: number,
): NextEdition {
  return {
    notice: toSimilarNotice(notice, facts, homes, now),
    period: periodText(notice, facts),
    label: `${editionLabel(notice) ?? '새'} 공고 보기`,
  };
}

function periodText(notice: MyhomeCatalogItem, facts: HousingFacts | undefined) {
  if (!lacksDeadline(facts)) return formatHousingPeriod(notice, facts) ?? null;
  const { opensAt } = housingApplicationDates(notice, facts);
  return opensAt && `${formatDate(opensAt)}부터`;
}
