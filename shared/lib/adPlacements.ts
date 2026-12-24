export const AD_CLIENT = 'ca-pub-1790049072585669';

/** 광고를 요청하는 주소. 개발·프리뷰 화면은 빈 자리만 보여준다. */
export const AD_HOST = 'zipalim.app';

/**
 * 광고 자리별 AdSense 광고 단위와 화면 폭별 크기.
 * `size`는 광고 크기를 그대로 정하므로 본문 폭을 넘지 않게 고른다. 화면 폭은 rem으로 써야 sm·lg와 순서가 맞는다.
 */
export const AdPlacement = {
  /** PC 상세의 본문 오른쪽 여백. 화면이 넓을 때만 보인다. */
  DETAIL_RAIL: { slot: '2075285253', size: 'h-[600px] w-[160px]' },
  /** 상세 본문 아래 */
  DETAIL_BOTTOM: {
    slot: '5690775832',
    size: 'h-[250px] w-[300px] min-[68.75rem]:h-[90px] min-[68.75rem]:w-[728px]',
  },
  /** 공고 목록 중간 */
  LIST: {
    slot: '8320808601',
    size: 'h-[100px] w-[320px] lg:h-[90px] lg:w-[728px]',
  },
  /** 공고 상세 본문 중간. 73rem부터 내 조건 카드 옆의 왼쪽 칸이 728px을 넘는다(스크롤바 포함). */
  DETAIL_MIDDLE: {
    slot: '2199408338',
    size: 'h-[250px] w-[300px] min-[73rem]:h-[90px] min-[73rem]:w-[728px]',
  },
  /** 홈 지원 혜택 아래. PC에서는 오른쪽 칸 아래 여백을 채운다. */
  HOME: { slot: '2711736196', size: 'h-[250px] w-[300px]' },
} as const;
export type AdPlacement = (typeof AdPlacement)[keyof typeof AdPlacement];

/** 목록 광고는 이만큼의 공고 뒤에 둔다. */
export const LIST_AD_AFTER = 5;
/** 결과가 이보다 적으면 목록 광고를 숨긴다. */
export const LIST_AD_MIN_RESULTS = 8;
