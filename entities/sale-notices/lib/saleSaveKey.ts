import type { SaleListItem } from '../model/types';

/** 청약홈 분양 공고를 관심 공고로 저장할 때 `notice_slug`에 붙이는 앞부분. 임대·카탈로그 분양은 slug 그대로다. */
export const APPLYHOME_KEY_PREFIX = 'applyhome-';

export function saleSaveKey(id: string): string {
  return `${APPLYHOME_KEY_PREFIX}${id}`;
}

/** 청약홈 저장 키에서 청약홈 공고 id를 꺼낸다. 청약홈 키가 아니면 null. */
export function parseSaleSaveKey(key: string): string | null {
  if (!key.startsWith(APPLYHOME_KEY_PREFIX)) return null;
  const id = key.slice(APPLYHOME_KEY_PREFIX.length);
  return /^[0-9]+$/.test(id) ? id : null;
}

/**
 * 이 분양이 저장됐다고 볼 모든 키: 청약홈 키와, 청약홈 공고에 묶인 slug.
 * `links`는 `saleSaveLinks`의 결과다. 저장을 이미 대표 공고 slug로 바꿨으면 `applyhomeLinks`로도 충분하다.
 */
export function savedSaleKeys(id: string, links: ReadonlyMap<string, string>): string[] {
  const keys = [saleSaveKey(id)];
  for (const [slug, linkedId] of links) if (linkedId === id) keys.push(slug);
  return keys;
}

/**
 * 카탈로그 공고(와 같은 공고의 다른 slug)가 저장됐다고 볼 모든 키.
 * 입력 slug가 먼저 오고, 그 가운데 청약홈 공고에 묶인 것이 있으면 그 청약홈 공고의 저장 키가 뒤따른다.
 */
export function catalogSaveKeys(
  relatedSlugs: string[],
  links: ReadonlyMap<string, string>,
): string[] {
  const keys = new Set(relatedSlugs);
  for (const slug of relatedSlugs) {
    const id = links.get(slug);
    if (id !== undefined) for (const key of savedSaleKeys(id, links)) keys.add(key);
  }
  return [...keys];
}

/** 목록 줄의 키. 청약홈 공고 둘이 한 상세를 열 수 있어 주소를 키로 쓰지 않는다. */
export function saleItemKey(source: SaleListItem['source']): string {
  return 'applyhomeId' in source ? saleSaveKey(source.applyhomeId) : source.catalogSlug;
}
