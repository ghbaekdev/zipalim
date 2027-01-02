import type { HousingDetailRow } from '../api/getHousingDetails';
import type { HousingLocationRow } from '../api/getHousingLocations';
import type { HousingMatchBriefRow } from '../api/getHousingMatchBriefs';
import { ApplicationStatus } from '../model/applicationStatus.ts';
import { HOUSING_DETAIL_SCHEMA } from '../model/housingDetail.ts';
import type { MyhomeCatalogItem } from '../model/myhomeCatalog';
import { MyhomePdfStatus } from '../model/myhomeCatalog.ts';
import type { NoticeDigest } from '../model/noticeDigest';
import { currentHousingDetail } from './currentHousingDetail.ts';
import { formatManwon } from './formatHousingFacts.ts';
import { housingApplicationDates, housingApplicationStatus } from './housingApplicationPeriod.ts';
import { OPENS, toCountdown } from './noticeCountdown.ts';
import { groupName, noticePeriod } from './noticePeriod.ts';
import { noticePrices } from './noticePrices.ts';
import { noticePriceText } from './noticePriceText.ts';
import { isRollingNotice } from './noticeState.ts';

type Input = {
  catalog: MyhomeCatalogItem[];
  facts: HousingDetailRow[];
  briefs: HousingMatchBriefRow[];
  locations: HousingLocationRow[];
  now: number;
};

/** 정리한 상세가 있고 아직 끝나지 않은 공고의 상세 주소 → 상세와 같은 금액·남은 날·요약 */
export function noticeDigests({
  catalog,
  facts,
  briefs,
  locations,
  now,
}: Input): ReadonlyMap<string, NoticeDigest> {
  const factRows = new Map(facts.map((row) => [row.notice_slug, row]));
  const briefRows = new Map(briefs.map((row) => [row.notice_slug, row]));
  const locationRows = new Map(locations.map((row) => [row.notice_slug, row]));
  return new Map(
    catalog.flatMap((notice): [string, NoticeDigest][] => {
      const row = currentHousingDetail(notice, factRows.get(notice.slug));
      // 취소·정정 중인 공고의 값은 옛 값일 수 있다.
      if (
        !row ||
        notice.pdfStatus === MyhomePdfStatus.CANCELLED ||
        notice.pdfStatus === MyhomePdfStatus.CORRECTION_PENDING
      ) {
        return [];
      }
      const status = housingApplicationStatus(notice, row.facts, now);
      if (status === ApplicationStatus.CLOSED) return [];
      const detail = { facts: row.facts, mentionsRolling: row.mentionsRolling ?? false };
      const brief = currentHousingDetail(notice, briefRows.get(notice.slug));
      const places = currentHousingDetail(notice, locationRows.get(notice.slug));
      const tracks = brief?.supplyTracks ?? [];
      const period = noticePeriod(notice, detail, now, tracks);
      const upcoming = status === ApplicationStatus.UPCOMING;
      const { opensAt } = housingApplicationDates(notice, row.facts);
      const priced = [
        row.facts.tenure,
        row.facts.costs,
        (places?.schema_version === HOUSING_DETAIL_SCHEMA && places.locations) || [],
      ] as const;
      return [
        [
          `/housing/${notice.slug}`,
          {
            price: noticePriceText(...priced),
            prices: noticePrices(...priced, formatManwon),
            countdown: period.badge
              ? toCountdown(
                  period.badge,
                  period.badgeLabel ??
                    (upcoming && period.badge.startsWith('D') ? OPENS : undefined),
                  status === ApplicationStatus.OPEN && !period.status,
                )
              : null,
            period: period.text,
            statusText: period.status ?? null,
            rolling: isRollingNotice(notice, detail),
            trackStarts: trackStarts(tracks, opensAt?.slice(0, 10)),
            lead: brief?.lead ?? null,
          },
        ],
      ];
    }),
  );
}

/** 시작일이 같은 유형끼리 묶는다. 공고 전체의 시작일과 같은 날은 뺀다. */
function trackStarts(tracks: HousingMatchBriefRow['supplyTracks'], opensOn: string | undefined) {
  const dated = tracks.flatMap(({ name, opensAt }) =>
    opensAt ? [{ name, on: opensAt.slice(0, 10) }] : [],
  );
  return [...Map.groupBy(dated, ({ on }) => on)]
    .filter(([on]) => on !== opensOn)
    .map(([on, group]) => {
      const names = [...new Set(group.map(({ name }) => name))];
      return { label: groupName(names) ?? names.join('·'), on };
    })
    .sort((a, b) => a.on.localeCompare(b.on));
}
