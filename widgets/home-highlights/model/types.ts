import type { NoticePrice } from '@/entities/housing-notices/lib/noticePrices';

export const HighlightSection = { CLOSING: 'closing', OPENING: 'opening', NEW: 'new' } as const;
export type HighlightSection = (typeof HighlightSection)[keyof typeof HighlightSection];

export const HighlightKind = { RENT: '임대', SALE: '분양' } as const;
export type HighlightKind = (typeof HighlightKind)[keyof typeof HighlightKind];

/** 마감 임박·곧 접수 시작으로 보는 기간(일) */
export const HIGHLIGHT_DAYS = 7;
/** 섹션 하나에 보여주는 공고 수 */
export const HIGHLIGHT_LIMIT = 5;

/** 첫 화면의 공고 카드 한 장 */
export type HomeHighlight = {
  /** 임대는 slug, 분양은 href */
  key: string;
  href: string;
  /** 모집공고 같은 말을 뺀 이름 */
  title: string;
  kind: HighlightKind;
  /** 임대는 공급 유형('행복주택'), 분양은 분양 종류('민영') */
  typeLabel: string;
  /** '서울 동작구 외 2곳'. 모르면 빈 문자열 */
  location: string;
  /** 가장 낮은 금액. 모르면 빈 목록 */
  prices: NoticePrice[];
  /** '42~49㎡' */
  area: string | null;
  /** '4호', '734세대' */
  units: string | null;
  /** '신혼부부 대상', '청년 대상'. 누구나 신청하거나 모르면 null */
  target: string | null;
  opensOn: string | null;
  closesOn: string | null;
  /** 섹션의 기준 날짜 YYYY-MM-DD: 마감일, 접수 시작일, 공고일 */
  date: string;
  /** 오늘부터 date까지 날 수. 새 공고는 0 이하 */
  days: number;
  /** 신혼부부·예비신혼부부·신생아 가구가 신청할 수 있다 */
  forNewlyweds: boolean;
  desiredRegion: boolean;
};

export type HomeHighlightGroup = {
  section: HighlightSection;
  /** HIGHLIGHT_LIMIT건까지. 첫 공고는 크게 보여준다 */
  items: HomeHighlight[];
  /** 자르기 전 건수 */
  total: number;
};
