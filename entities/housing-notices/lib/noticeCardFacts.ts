import type { HousingDetailRow } from '../api/getHousingDetails';
import type { HousingLocationRow } from '../api/getHousingLocations';
import type { MyhomeCatalogItem } from '../model/myhomeCatalog';
import { MyhomePdfStatus } from '../model/myhomeCatalog.ts';
import { currentHousingDetail } from './currentHousingDetail.ts';
import { areaText } from './figureText.ts';
import { formatManwon } from './formatHousingFacts.ts';
import { type NoticePrice, noticePrices } from './noticePrices.ts';

/** 첫 화면 카드에 쓰는 값 */
export type NoticeCardFacts = {
  prices: NoticePrice[];
  area: string | null;
  recruitUnits: number | null;
};

type Input = {
  catalog: MyhomeCatalogItem[];
  details: HousingDetailRow[];
  locations: HousingLocationRow[];
};

/** 지금 원문으로 정리한 상세가 있는 공고의 slug → 카드에 쓰는 값 */
export function noticeCardFacts({
  catalog,
  details,
  locations,
}: Input): Record<string, NoticeCardFacts> {
  const detailRows = new Map(details.map((row) => [row.notice_slug, row]));
  const locationRows = new Map(locations.map((row) => [row.notice_slug, row]));
  return Object.fromEntries(
    catalog.flatMap((notice) => {
      const facts = currentHousingDetail(notice, detailRows.get(notice.slug))?.facts;
      // 취소·정정 중인 공고의 값은 옛 값일 수 있다.
      if (
        !facts ||
        notice.pdfStatus === MyhomePdfStatus.CANCELLED ||
        notice.pdfStatus === MyhomePdfStatus.CORRECTION_PENDING
      ) {
        return [];
      }
      const places = currentHousingDetail(notice, locationRows.get(notice.slug))?.locations ?? [];
      const areas = places.flatMap(({ units }) => units.map((unit) => unit.exclusiveAreaM2));
      return [
        [
          notice.slug,
          {
            prices: noticePrices(facts.tenure, facts.costs, places, formatManwon),
            area: areaText(areas, facts.exclusiveAreaM2),
            recruitUnits: facts.recruitUnits,
          },
        ],
      ];
    }),
  );
}
