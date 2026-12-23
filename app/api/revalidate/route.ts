import { revalidateTag } from 'next/cache';

import { BENEFITS_CACHE_TAG } from '@/entities/benefits/model/cacheTags';
import { GEOCODED_ADDRESSES_CACHE_TAG } from '@/entities/geocoded-addresses/model/cacheTags';
import { GOV24_SERVICES_CACHE_TAG } from '@/entities/gov24-services/model/cacheTags';
import { HousingCacheTag } from '@/entities/housing-notices/model/cacheTags';
import { SALE_NOTICES_CACHE_TAG } from '@/entities/sale-notices/model/cacheTags';

import { hasBearerToken } from '@/shared/lib/api/hasBearerToken';

const CACHE_TAGS = new Set<string>([
  ...Object.values(HousingCacheTag),
  SALE_NOTICES_CACHE_TAG,
  BENEFITS_CACHE_TAG,
  GOV24_SERVICES_CACHE_TAG,
  GEOCODED_ADDRESSES_CACHE_TAG,
]);

const noStore = (body: object, status = 200) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

/** 적재 스크립트가 Supabase에 게시한 뒤 화면 캐시를 비운다. 본문: `{ "tags": ["housing-catalog"] }` */
export async function POST(request: Request) {
  const secret = process.env.CACHE_REVALIDATE_TOKEN;
  if (!secret) return noStore({ error: 'CACHE_REVALIDATE_TOKEN이 설정되지 않았어요.' }, 503);
  if (!hasBearerToken(request, secret)) return noStore({ error: '토큰을 확인해 주세요.' }, 401);

  const body: unknown = await request.json().catch(() => null);
  const tags = body && typeof body === 'object' && 'tags' in body ? body.tags : undefined;
  if (
    !Array.isArray(tags) ||
    tags.length === 0 ||
    !tags.every((tag) => typeof tag === 'string' && CACHE_TAGS.has(tag))
  )
    return noStore({ error: `tags는 ${[...CACHE_TAGS].join(', ')} 가운데에서 골라 주세요.` }, 400);

  // 'max'는 이전 값을 한 번 더 주고, 메모리 캐시가 그 값을 다시 10분 담는다. 바로 버린다.
  for (const tag of tags) revalidateTag(tag, { expire: 0 });
  return noStore({ revalidated: tags });
}
