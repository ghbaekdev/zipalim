import type { HousingFacts } from '../model/housingDetail';
import type { MyhomeCatalogItem } from '../model/myhomeCatalog';
import { MyhomePdfStatus } from '../model/myhomeCatalog.ts';
import { MyhomeKind } from '../model/types.ts';
import { housingApplicationDates } from './housingApplicationPeriod.ts';

type Page = {
  /** 이 공고의 대표 주소 */
  url: string;
  /** 사이트 전체를 가리키는 WebSite의 @id */
  siteId: string;
  /** 검색 설명과 같은 문장 */
  description?: string;
  /** 내용이 마지막으로 바뀐 날 YYYY-MM-DD */
  modifiedOn?: string | null;
};

/** 한국 시각 YYYY-MM-DD는 그대로, YYYY-MM-DDTHH:mm에는 시간대를 붙인다. */
const koreanDate = (value: string | null) =>
  value === null || value.length === 10 ? (value ?? undefined) : `${value}:00+09:00`;

/**
 * 검색·답변 엔진이 읽는 공고 요약(schema.org). 화면에 보이는 값만 담는다.
 * 취소된 공고는 모집 내용을 빼고 페이지 정보만 알린다.
 */
export function housingNoticeJsonLd(
  notice: MyhomeCatalogItem,
  facts: Pick<HousingFacts, 'application' | 'regions'> | null | undefined,
  { url, siteId, description, modifiedOn }: Page,
) {
  const officialUrl = notice.resolvedOfficialUrl ?? notice.officialUrl ?? undefined;
  const { opensAt, closesAt } = housingApplicationDates(notice, facts);
  const regions =
    facts?.regions.map(({ sido, sigungu }) => [sido, sigungu].filter(Boolean).join(' ')) ??
    notice.regions;

  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    url,
    name: notice.title,
    description: description || undefined,
    inLanguage: 'ko',
    datePublished: notice.announceDate ?? undefined,
    dateModified: modifiedOn ?? undefined,
    isPartOf: { '@id': siteId },
    isBasedOn: officialUrl,
    mainEntity:
      notice.pdfStatus === MyhomePdfStatus.CANCELLED
        ? undefined
        : {
            '@type': 'Offer',
            name: notice.title,
            category: notice.supplyType || undefined,
            businessFunction: `http://purl.org/goodrelations/v1#${notice.kind === MyhomeKind.SALE ? 'Sell' : 'LeaseOut'}`,
            offeredBy: notice.supplier
              ? { '@type': 'Organization', name: notice.supplier }
              : undefined,
            areaServed: regions.map((name) => ({ '@type': 'AdministrativeArea', name })),
            availabilityStarts: koreanDate(opensAt),
            availabilityEnds: koreanDate(closesAt),
            url: officialUrl,
          },
  };
}
