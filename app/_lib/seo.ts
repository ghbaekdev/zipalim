import type { Metadata } from 'next';

import type { HousingArticle } from '@/entities/housing-articles/model/articles';
import type { MyhomeCatalogItem } from '@/entities/housing-notices/model/myhomeCatalog';

import { brand } from '@/shared/lib/brand';

export const siteName = brand.name;
export const siteTitle = `${brand.name} - ${brand.slogan}`;
export const siteDescription = `${brand.description}. 정부 지원 혜택과 공공임대·공공분양 공고를 찾아보세요.`;
export const siteOrigin = process.env.SITE_URL ? new URL(process.env.SITE_URL).origin : undefined;
/** 링크 미리보기에 쓰는 공통 이미지. 페이지가 openGraph를 바꾸면 루트 값이 사라져 함께 넣는다. */
export const shareImages = [
  { url: brand.shareImage, width: 1200, height: 630, alt: `${brand.name}, ${brand.slogan}` },
];
/** 구조화 데이터에서 사이트와 운영 주체를 가리키는 @id. 운영 주소를 모르면 구조화 데이터를 내지 않는다. */
export const siteId = siteOrigin && `${siteOrigin}/#website`;
const organizationId = siteOrigin && `${siteOrigin}/#organization`;

/** 모든 화면에 싣는 사이트·운영 주체 소개(schema.org) */
export function siteJsonLd() {
  if (!siteOrigin) return null;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': organizationId,
        name: siteName,
        url: siteOrigin,
        logo: new URL('/icons/icon-512.png', siteOrigin).href,
        description: brand.description,
        email: brand.contactEmail,
        sameAs: brand.channels.map((channel) => channel.url),
      },
      {
        '@type': 'WebSite',
        '@id': siteId,
        name: siteName,
        url: siteOrigin,
        description: siteDescription,
        inLanguage: 'ko',
        publisher: { '@id': organizationId },
      },
    ],
  };
}

/** 공고 상세의 구조화 데이터가 쓰는 주소. 운영 주소를 모르면 null */
export function structuredPage(path: string) {
  return siteOrigin && siteId ? { url: new URL(path, siteOrigin).href, siteId } : null;
}

/** 해설 글 RSS */
export const feedPath = '/rss.xml';

/** 브라우저와 검색 로봇이 RSS를 찾게 하는 링크 */
const feedAlternates = siteOrigin
  ? { 'application/rss+xml': [{ url: feedPath, title: `${siteName} 청약 해설` }] }
  : undefined;

export const publicPaths = [
  '/',
  '/benefits',
  '/housing',
  '/housing/sales',
  '/map',
  '/calendar',
  '/about',
  '/guide',
  '/contact',
  '/terms',
  '/privacy',
] as const;

export function housingNoticePath(slug: string): `/housing/${string}` {
  return `/housing/${encodeURIComponent(slug)}`;
}

/** 검색엔진과 공유에 쓰는 대표 주소. 정정공고가 올라와도 최초 공고 주소를 유지한다. */
export function canonicalHousingNoticePath({
  recruitmentId,
  slug,
}: Pick<MyhomeCatalogItem, 'recruitmentId' | 'slug'>) {
  return housingNoticePath(recruitmentId ?? slug);
}

export function saleNoticePath(id: string): `/housing/sales/${string}` {
  return `/housing/sales/${encodeURIComponent(id)}`;
}

export function articlePath(slug: string): `/articles/${string}` {
  return `/articles/${encodeURIComponent(slug)}`;
}

/** 게시한 해설 글의 구조화 데이터 */
export function articleJsonLd({ slug, title, summary, publishedOn, checkedOn }: HousingArticle) {
  if (!siteOrigin || !publishedOn) return null;
  const url = new URL(articlePath(slug), siteOrigin).href;
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: title,
    description: summary,
    url,
    mainEntityOfPage: url,
    image: new URL(brand.shareImage, siteOrigin).href,
    datePublished: publishedOn,
    dateModified: checkedOn && checkedOn > publishedOn ? checkedOn : publishedOn,
    inLanguage: 'ko',
    author: { '@id': organizationId },
    publisher: { '@id': organizationId },
    isPartOf: { '@id': siteId },
  };
}

export function pageMetadata(
  path:
    | (typeof publicPaths)[number]
    | '/articles'
    | ReturnType<typeof articlePath>
    | ReturnType<typeof housingNoticePath>
    | ReturnType<typeof saleNoticePath>,
  title: string,
  description: string,
  /** 공유되는 주소가 canonical과 다르면 넣는다. */
  sharePath: string = path,
): Metadata {
  const url = siteOrigin ? new URL(path, siteOrigin).href : undefined;

  return {
    title,
    description,
    alternates: url ? { canonical: url, types: feedAlternates } : undefined,
    openGraph: {
      title,
      description,
      url: siteOrigin ? new URL(sharePath, siteOrigin).href : undefined,
      siteName,
      locale: 'ko_KR',
      type: 'website',
      images: shareImages,
    },
  };
}
