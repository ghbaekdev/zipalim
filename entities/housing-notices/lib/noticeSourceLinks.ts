import type { MyhomeCatalogItem } from '../model/myhomeCatalog';

type Notice = Pick<MyhomeCatalogItem, 'slug' | 'officialUrl' | 'resolvedOfficialUrl' | 'aliases'>;

const providerOf = (slug: string) => slug.split('-', 1)[0];

function sourceLabel(slug: string, notice: Notice) {
  const provider = providerOf(slug);
  if (provider === 'rent' || provider === 'sale') return '마이홈 공고';
  // 같은 기관이 내리거나 정정해 다시 올리기 전의 글
  if (provider === providerOf(notice.slug)) return '이전에 올라온 공고';
  return provider === 'soco' ? '청년안심주택 공고' : '연결된 기관 공고';
}

/** 같은 공고가 올라온 다른 주소. 이름이 겹치면 번호를 붙여 구분한다. */
export function noticeSourceLinks(notice: Notice): { url: string; label: string }[] {
  const mainUrl = notice.resolvedOfficialUrl ?? notice.officialUrl;
  const slugs = new Map(
    (notice.aliases ?? []).flatMap(({ slug, officialUrl: url }) =>
      url && url !== mainUrl ? [[url, slug] as const] : [],
    ),
  );
  const links = [...slugs].map(([url, slug]) => ({ url, label: sourceLabel(slug, notice) }));
  return links.map(({ url, label }, index) => {
    const same = links.filter((link) => link.label === label);
    if (same.length === 1) return { url, label };
    return { url, label: `${label} ${same.indexOf(links[index]) + 1}` };
  });
}
