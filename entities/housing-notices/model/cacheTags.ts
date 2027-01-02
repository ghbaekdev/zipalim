/** 공고 데이터 캐시 태그. 적재·게시 뒤 `/api/revalidate`나 게시 경로에서 비운다. */
export const HousingCacheTag = {
  CATALOG: 'housing-catalog',
  /** 여러 공고의 상세에서 뽑은 목록·요약·위치 */
  DETAILS: 'housing-details',
  /** 상세 본문 전부. 한 건만 바뀌었으면 `housingDetailTag`를 비운다. */
  DETAIL_BODIES: 'housing-detail-bodies',
} as const;

/** 공고 한 건의 상세 본문. 한 건을 게시할 때 다른 공고의 본문까지 Supabase에서 다시 받지 않게 한다. */
export const housingDetailTag = (slug: string) => `housing-detail:${slug}`;
