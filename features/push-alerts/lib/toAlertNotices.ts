import type { HouseholdProfile } from '@/entities/household-profiles/model/types';
import type { HousingDetailRow } from '@/entities/housing-notices/api/getHousingDetails';
import type { MyhomeCatalogItem } from '@/entities/housing-notices/model/myhomeCatalog';
import type { SaleSnapshot } from '@/entities/sale-notices/model/types';

import { currentHousingDetail } from '../../../entities/housing-notices/lib/currentHousingDetail.ts';
import { indexHousingRecruitments } from '../../../entities/housing-notices/lib/indexHousingRecruitments.ts';
import { isCapitalArea } from '../../../entities/housing-notices/lib/isHousingDetailTarget.ts';
import { MyhomePdfStatus } from '../../../entities/housing-notices/model/myhomeCatalog.ts';
import { MyhomeKind } from '../../../entities/housing-notices/model/types.ts';
import {
  announcementKey,
  latestCatalogSales,
} from '../../../entities/sale-notices/lib/saleCorrections.ts';
import { parseSaleSaveKey, saleSaveKey } from '../../../entities/sale-notices/lib/saleSaveKey.ts';
import { saleSaveLinks } from '../../../entities/sale-notices/lib/saleSaveLinks.ts';
import { toCalendarNotices } from '../../notice-calendar/lib/toCalendarNotices.ts';
import type { AlertNotice } from '../model/types';

type Input = {
  catalog: MyhomeCatalogItem[];
  facts: HousingDetailRow[];
  snapshot: SaleSnapshot | null;
  household: HouseholdProfile | null;
  saved: { notice_slug: string }[];
  now: number;
};

/**
 * 한 사람의 알림을 계산할 공고 목록. 날짜와 조건 일치는 캘린더가 보여주는 값을 그대로 쓴다.
 * 캘린더에는 수도권 임대만 있으므로, 조건에 맞는 새 공고도 캘린더에서 보이는 공고로 한정한다.
 */
export function toAlertNotices(input: Input): AlertNotice[] {
  const { catalog, household } = input;
  const bySlug = new Map(catalog.map((notice) => [notice.slug, notice]));
  const sales = new Map((input.snapshot?.notices ?? []).map((notice) => [notice.id, notice]));
  const rows = new Map(input.facts.map((row) => [row.notice_slug, row]));
  const currentKey = currentNoticeKeys(catalog, input.snapshot);
  const hasRegions = Boolean(household?.desired_regions.length);

  // 알림이 여는 주소는 바꾸지 않아 `briefs`를 넘기지 않는다.
  return toCalendarNotices({
    catalog,
    facts: input.facts,
    snapshot: input.snapshot,
    household,
    savedSlugs: input.saved.map(({ notice_slug }) => currentKey(notice_slug)),
    mapHrefs: new Map(),
    now: input.now,
    everyRegion: true,
  }).flatMap((item): AlertNotice[] => {
    const shared = {
      key: item.key,
      href: item.href,
      title: item.title,
      opensOn: item.opensOn,
      closesOn: item.closesOn,
      saved: item.saved,
    };
    const saleId = parseSaleSaveKey(item.key);
    const sale = saleId === null ? undefined : sales.get(saleId);
    if (sale) {
      return [
        {
          ...shared,
          winnersOn: sale.winnersOn,
          announcedOn: sale.announceDate,
          matches: hasRegions && item.matchesConditions,
          datesReliable: true,
          detailReady: true,
        },
      ];
    }
    const notice = bySlug.get(item.key);
    if (!notice) return [];
    const isRent = notice.kind === MyhomeKind.RENT;
    return [
      {
        ...shared,
        winnersOn: null,
        announcedOn: notice.announceDate,
        matches: hasRegions && item.matchesConditions && (!isRent || isCapitalArea(notice)),
        datesReliable: notice.pdfStatus !== MyhomePdfStatus.CORRECTION_PENDING,
        detailReady: !isRent || Boolean(currentHousingDetail(notice, rows.get(notice.slug))),
      },
    ];
  });
}

/** 예전 slug를 지금 보이는 공고의 키로 바꾼다. 정정이나 청약홈 연결로 키가 바뀌어도 같은 공고로 본다. */
export function currentNoticeKeys(
  catalog: MyhomeCatalogItem[],
  snapshot: SaleSnapshot | null,
): (slug: string) => string {
  const links = saleSaveLinks(snapshot?.notices ?? [], catalog);
  const recruitments = indexHousingRecruitments(catalog);
  const latestSales = latestCatalogSales(catalog);
  return (slug) => {
    const saleId = links.get(slug);
    if (saleId !== undefined) return saleSaveKey(saleId);
    const notice = recruitments.get(slug);
    if (!notice) return slug;
    // 공급기관이 잇지 않은 정정공고는 목록처럼 마지막 정정공고로 본다.
    const latest =
      notice.kind === MyhomeKind.SALE ? latestSales.get(announcementKey(notice)) : undefined;
    return latest?.slug ?? notice.slug;
  };
}
