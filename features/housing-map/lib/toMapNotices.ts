import type { GeocodedAddress } from '@/entities/geocoded-addresses/model/types';
import type { HouseholdProfile } from '@/entities/household-profiles/model/types';
import type { HousingBriefRow } from '@/entities/housing-notices/api/getHousingBriefs';
import type { HousingDetailRow } from '@/entities/housing-notices/api/getHousingDetails';
import type { HousingLocationRow } from '@/entities/housing-notices/api/getHousingLocations';
import type { MyhomeCatalogItem } from '@/entities/housing-notices/model/myhomeCatalog';
import type { NoticeDigest } from '@/entities/housing-notices/model/noticeDigest';
import type { NoticeMatch } from '@/entities/housing-notices/model/noticeMatch';
import type { SaleNotice, SaleSnapshot } from '@/entities/sale-notices/model/types';

import { normalizeAddress } from '../../../entities/geocoded-addresses/lib/normalizeAddress.ts';
import { assessHousingNotice } from '../../../entities/housing-notices/lib/assessHousingNotice.ts';
import { currentHousingDetail } from '../../../entities/housing-notices/lib/currentHousingDetail.ts';
import { listsLowestOnly } from '../../../entities/housing-notices/lib/figureText.ts';
import { isRentalListTarget } from '../../../entities/housing-notices/lib/isRentalListTarget.ts';
import { dateCountdown } from '../../../entities/housing-notices/lib/noticeCountdown.ts';
import { toHousingNoticeSummary } from '../../../entities/housing-notices/lib/toHousingNoticeSummary.ts';
import { ApplicationStatus } from '../../../entities/housing-notices/model/applicationStatus.ts';
import {
  HOUSING_DETAIL_SCHEMA,
  HousingTenure,
} from '../../../entities/housing-notices/model/housingDetail.ts';
import { AssessmentStatus } from '../../../entities/housing-notices/model/housingNotice.ts';
import { MyhomePdfStatus } from '../../../entities/housing-notices/model/myhomeCatalog.ts';
import { MyhomeKind } from '../../../entities/housing-notices/model/types.ts';
import { applyhomeLinks } from '../../../entities/sale-notices/lib/applyhomeLinks.ts';
import { listSales } from '../../../entities/sale-notices/lib/listSales.ts';
import { saleSaveKey, savedSaleKeys } from '../../../entities/sale-notices/lib/saleSaveKey.ts';
import { SaleStatus } from '../../../entities/sale-notices/model/types.ts';
import { koreanToday } from '../../../shared/lib/koreanToday.ts';
import type { MapNotice, MapNoticeDetails, MapPlace, MapUnit } from '../model/types';
import { MapNoticeStatus } from '../model/types.ts';
import { withLowestPrices } from './lowestHomePrices.ts';
import { toMapPlace } from './toMapPlace.ts';

type Input = {
  catalog: MyhomeCatalogItem[];
  facts: HousingDetailRow[];
  /** 정리된 상세가 있는 공고. 청약홈 공고의 주소만 바꾼다. 없으면 청약홈 화면을 연다. */
  briefs?: HousingBriefRow[];
  locations: HousingLocationRow[];
  /** 청약홈 공고를 불러오지 못했으면 null */
  snapshot: SaleSnapshot | null;
  geocoded: GeocodedAddress[];
  household: HouseholdProfile | null;
  /** `noticeMatches`의 결과. 조건이 없거나 비교하지 않는 화면이면 비운다. */
  matches?: ReadonlyMap<string, NoticeMatch>;
  /** `noticeDigests`의 결과. 화면에 그리지 않으면 비운다. */
  digests?: ReadonlyMap<string, NoticeDigest>;
  /** `noticeMapDetails`의 결과. 화면에 그리지 않으면 비운다. */
  details?: ReadonlyMap<string, MapNoticeDetails>;
  savedSlugs: string[];
  now: number;
};

/** 청약홈 주택형 이름 앞의 숫자가 전용면적이다. '084.9543A' */
const EXCLUSIVE_AREA = /^\d+(\.\d+)?/;
const MANWON = 10_000;

const rentalStatus: Partial<Record<ApplicationStatus, MapNoticeStatus>> = {
  [ApplicationStatus.OPEN]: MapNoticeStatus.OPEN,
  [ApplicationStatus.UPCOMING]: MapNoticeStatus.UPCOMING,
  [ApplicationStatus.CLOSED]: MapNoticeStatus.CLOSED,
};
const saleStatus: Partial<Record<SaleStatus, MapNoticeStatus>> = {
  [SaleStatus.OPEN]: MapNoticeStatus.OPEN,
  [SaleStatus.UPCOMING]: MapNoticeStatus.UPCOMING,
  [SaleStatus.CLOSED]: MapNoticeStatus.CLOSED,
};

const toDate = (time: number | null) => (time === null ? null : koreanToday(time));

/**
 * 임대·분양 공고와 주소 사전을 지도 화면의 공고 목록으로 합친다. 좌표가 하나도 없는 공고는 뺀다.
 * 마감한 공고도 기한 없이 '접수 종료'로 남긴다. 기본 화면에서 숨기는 일은 필터가 한다.
 */
export function toMapNotices(input: Input): MapNotice[] {
  const { catalog, household, now } = input;
  const factRows = new Map(input.facts.map((row) => [row.notice_slug, row]));
  const locationRows = new Map(input.locations.map((row) => [row.notice_slug, row]));
  const dictionary = new Map(
    input.geocoded.map((entry) => [normalizeAddress(entry.address), entry]),
  );
  const saved = new Set(input.savedSlugs);
  const matchOf = (href: string, status: MapNoticeStatus) =>
    status === MapNoticeStatus.CLOSED ? null : (input.matches?.get(href) ?? null);
  const today = koreanToday(now);
  /** 정리한 상세가 있으면 상세와 같은 값을, 없으면 접수일로 정한 남은 날만 쓴다. */
  const shown = (
    href: string,
    status: MapNoticeStatus,
    dates: { opensOn: string | null; closesOn: string | null },
  ) => {
    const closed = status === MapNoticeStatus.CLOSED;
    const digest = closed ? undefined : input.digests?.get(href);
    const details = closed ? undefined : input.details?.get(href);
    return {
      statusText: digest?.statusText ?? null,
      countdown: digest ? digest.countdown : dateCountdown(status, dates, today),
      period: digest?.period ?? null,
      rolling: digest?.rolling ?? false,
      lead: digest?.lead ?? null,
      figures: details?.figures ?? [],
      group: details?.group ?? null,
      rentNote: details?.rentNote ?? null,
    };
  };
  const catalogBySlug = new Map(catalog.map((notice) => [notice.slug, notice]));
  const links = applyhomeLinks(input.snapshot?.notices ?? [], catalog);
  const applyhomeById = new Map(input.snapshot?.notices.map((notice) => [notice.id, notice]));

  const currentFacts = (notice: MyhomeCatalogItem) =>
    currentHousingDetail(notice, factRows.get(notice.slug))?.facts;
  /** 지금 원문을 지금 규격으로 정리한 위치만 쓴다. */
  const currentLocations = (notice: MyhomeCatalogItem) => {
    const row = currentHousingDetail(notice, locationRows.get(notice.slug));
    return row?.schema_version === HOUSING_DETAIL_SCHEMA ? row.locations : null;
  };
  const place = (
    name: string,
    address: string,
    units: MapUnit[],
    sourcePage: number | null,
  ): MapPlace =>
    toMapPlace({ name, address, units, sourcePage }, dictionary.get(normalizeAddress(address)));
  const catalogPlaces = (notice: MyhomeCatalogItem) =>
    (currentLocations(notice) ?? []).map((location) =>
      place(
        location.name,
        location.address,
        location.units.map((unit) => ({ ...unit, supplyAreaM2: null })),
        location.source.page ?? null,
      ),
    );

  const rentals = catalog.flatMap((notice): MapNotice[] => {
    const facts = currentFacts(notice);
    const summary = toHousingNoticeSummary(notice, facts, now);
    // 임대 목록의 공고와, 같은 기준(중복 아님·취소 아님)에서 접수가 끝난 공고
    const closed =
      summary.applicationStatus === ApplicationStatus.CLOSED &&
      notice.kind === MyhomeKind.RENT &&
      !notice.duplicateOf &&
      notice.pdfStatus !== MyhomePdfStatus.CANCELLED;
    if (!closed && !isRentalListTarget(notice, facts, now)) return [];
    const status = rentalStatus[summary.applicationStatus];
    if (!status) return [];
    const assessment =
      household &&
      assessHousingNotice(
        facts,
        household,
        notice.announceDate ?? koreanToday(now),
        notice.regions,
      );
    const href = `/housing/${notice.slug}`;
    const dates = { opensOn: toDate(summary.opensAt), closesOn: toDate(summary.closesAt) };
    return [
      {
        key: notice.slug,
        href,
        kind: MyhomeKind.RENT,
        tenure: facts?.tenure ?? null,
        title: notice.title,
        supplier: notice.supplier,
        typeLabel: notice.supplyType || null,
        status,
        ...dates,
        ...shown(href, status, dates),
        regions: summary.regions,
        recruitUnits: facts?.recruitUnits ?? null,
        listsLowestOnly: false,
        match: matchOf(href, status),
        regionLabel: null,
        // 임대 목록과 같이 부적합만 뺀다.
        matchesConditions:
          Boolean(assessment) && assessment?.status !== AssessmentStatus.INELIGIBLE,
        savable: true,
        saved: saved.has(notice.slug),
        places: catalogPlaces(notice),
      },
    ];
  });

  const sales = listSales({
    snapshot: input.snapshot,
    catalog,
    briefs: input.briefs,
    household,
    now,
    closedDays: null,
  }).flatMap((item): MapNotice[] => {
    const status = saleStatus[item.status];
    if (!status) return [];
    const match = matchOf(item.href, status);
    const shared = {
      href: item.href,
      kind: MyhomeKind.SALE,
      tenure: HousingTenure.SALE,
      title: item.title,
      typeLabel: item.kind,
      status,
      closesOn: item.closesOn,
      regions: item.regions,
      match,
      regionLabel: !match && item.marks.length ? `${item.marks.join(' · ')} 공고` : null,
      matchesConditions: item.marks.length > 0,
      savable: true,
    };
    if ('applyhomeId' in item.source) {
      const notice = applyhomeById.get(item.source.applyhomeId);
      if (!notice) return [];
      const minSalePriceKrw = item.minPriceManwon === null ? null : item.minPriceManwon * MANWON;
      // 정리한 상세를 여는 공고만 주택형별 최저가를 안다.
      const organized = catalogBySlug.get(item.href.replace('/housing/', ''));
      const units = withLowestPrices(
        applyhomeUnits(notice),
        (organized && currentLocations(organized)?.flatMap((location) => location.units)) ?? [],
        minSalePriceKrw,
      );
      return [
        {
          ...shared,
          key: saleSaveKey(notice.id),
          saved: savedSaleKeys(notice.id, links).some((key) => saved.has(key)),
          supplier: notice.developer || null,
          opensOn: notice.application.startsOn,
          ...shown(item.href, status, item),
          statusText: item.nextOpening ?? null,
          // 청약홈에는 접수 마감일이 있다. 묶음은 카탈로그 상세의 단지 순번이라 쓰지 않는다.
          rolling: false,
          group: null,
          recruitUnits: notice.totalUnits,
          // 청약홈은 주택형마다 최고가를 저장한다.
          listsLowestOnly: false,
          minSalePriceKrw,
          places: [place(notice.title, notice.address, units, null)],
        },
      ];
    }
    const notice = catalogBySlug.get(item.source.catalogSlug);
    if (!notice) return [];
    // 분양 목록과 같이 기관 목록의 기간을 쓴다.
    const summary = toHousingNoticeSummary(notice, null, now);
    const facts = currentFacts(notice);
    const places = catalogPlaces(notice);
    const units = places.flatMap((own) => own.units);
    return [
      {
        ...shared,
        key: notice.slug,
        saved: saved.has(notice.slug),
        supplier: notice.supplier,
        opensOn: toDate(summary.opensAt),
        ...shown(item.href, status, item),
        recruitUnits: facts?.recruitUnits ?? null,
        listsLowestOnly: facts ? listsLowestOnly(units, facts.costs) : false,
        places,
      },
    ];
  });

  return [...rentals, ...sales].filter(({ places }) =>
    places.some(({ position }) => position !== null),
  );
}

function applyhomeUnits(notice: SaleNotice): MapUnit[] {
  return notice.houseTypes.map((type) => {
    const area = EXCLUSIVE_AREA.exec(type.name);
    return {
      supplyType: '전체',
      houseType: type.name,
      exclusiveAreaM2: area ? Number(area[0]) : null,
      supplyAreaM2: type.supplyAreaM2,
      count: type.generalUnits + type.specialUnits,
      depositKrw: null,
      monthlyRentKrw: null,
      salePriceKrw: type.topPriceManwon === null ? null : type.topPriceManwon * MANWON,
    };
  });
}
