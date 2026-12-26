import regions from '../../../data/regions.json' with { type: 'json' };
import { isNewAnnouncement } from '../../../shared/lib/isNewAnnouncement.ts';
import { koreanToday } from '../../../shared/lib/koreanToday.ts';
import type { HousingFacts } from '../model/housingDetail';
import { HousingTenure } from '../model/housingDetail.ts';
import type { HousingNoticeSummary } from '../model/housingNotice';
import type { MyhomeCatalogItem } from '../model/myhomeCatalog';
import { MyhomeKind } from '../model/types.ts';
import { currentSido } from './currentSido.ts';
import { housingApplicationPeriod, housingApplicationStatus } from './housingApplicationPeriod.ts';

const districts: Record<string, string[]> = regions;

/** 시·군·구 아래의 구나 지구 이름은 떼고, 모르는 시·군·구면 시·도만 남긴다. */
function toRegion(written: string, sigungu: string | null | undefined) {
  const sido = currentSido(written);
  const district = districts[sido]?.find((name) => sigungu?.startsWith(name));
  return district ? `${sido}|${district}` : sido;
}

function catalogTenure({ kind, supplyType }: MyhomeCatalogItem) {
  if (kind === MyhomeKind.SALE) return HousingTenure.SALE;
  return supplyType.includes('전세') ? HousingTenure.JEONSE : null;
}

export function toHousingNoticeSummary(
  notice: MyhomeCatalogItem,
  facts: HousingFacts | null | undefined,
  now: number,
): HousingNoticeSummary {
  const noticeRegions = facts
    ? facts.regions.map(({ sido, sigungu }) => toRegion(sido, sigungu))
    : notice.regions.map((region) => {
        const [sido, ...rest] = region.trim().split(/\s+/);
        return toRegion(sido, rest.join(' '));
      });
  return {
    slug: notice.slug,
    title: notice.title,
    kind: notice.kind,
    supplier: notice.supplier,
    supplyType: notice.supplyType,
    regions: [...new Set(noticeRegions)],
    announceDate: notice.announceDate,
    isNew: isNewAnnouncement(notice.announceDate, koreanToday(now)),
    tenure: facts?.tenure ?? catalogTenure(notice),
    targetGroups: facts?.targetGroups ?? [],
    applicationStatus: housingApplicationStatus(notice, facts, now),
    ...housingApplicationPeriod(notice, facts),
    organized: Boolean(facts),
  };
}
