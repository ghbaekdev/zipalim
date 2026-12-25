import type { MetadataRoute } from 'next';

import { getHousingDetails } from '@/entities/housing-notices/api/getHousingDetails';
import { getMyhomeCatalog } from '@/entities/housing-notices/api/getMyhomeCatalog';
import { currentHousingDetail } from '@/entities/housing-notices/lib/currentHousingDetail';
import { isThinNotice } from '@/entities/housing-notices/lib/isThinNotice';
import { getSaleSnapshot } from '@/entities/sale-notices/api/getSaleSnapshot';

import { requestTime } from './_lib/requestTime';
import { canonicalHousingNoticePath, publicPaths, saleNoticePath, siteOrigin } from './_lib/seo';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!siteOrigin) return [];

  const [now, catalog, details, sales] = await Promise.all([
    requestTime(),
    getMyhomeCatalog(),
    getHousingDetails().catch(() => null),
    getSaleSnapshot().catch(() => null),
  ]);
  const rows = new Map(details?.map((row) => [row.notice_slug, row]));
  // noindex로 내는 공고는 사이트맵에도 넣지 않는다.
  const notices =
    catalog?.notices.filter(
      (notice) =>
        !notice.duplicateOf &&
        !isThinNotice({
          notice,
          facts: currentHousingDetail(notice, rows.get(notice.slug))?.facts,
          loadFailed: details === null,
          now,
        }),
    ) ?? [];
  // 공고 상세는 게시일에 내용이 정해지므로 게시일을 lastmod로 알린다.
  const entries = new Map<string, string | null>([
    ...publicPaths.map((path) => [path, null] as const),
    ...notices.map((notice) => [canonicalHousingNoticePath(notice), notice.announceDate] as const),
    ...(sales?.notices.map(({ id, announceDate }) => [saleNoticePath(id), announceDate] as const) ??
      []),
  ]);

  return Array.from(entries, ([path, announceDate]) => ({
    url: new URL(path, siteOrigin).href,
    lastModified: announceDate && ISO_DATE.test(announceDate) ? announceDate : undefined,
  }));
}
