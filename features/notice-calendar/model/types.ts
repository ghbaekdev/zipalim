import type { NoticePrice } from '@/entities/housing-notices/lib/noticePrices';
import type { NoticeCountdown } from '@/entities/housing-notices/model/noticeDigest';
import type { NoticeMatch } from '@/entities/housing-notices/model/noticeMatch';
import type { MyhomeKind } from '@/entities/housing-notices/model/types';

/** 그날 이름으로 보여줄 일정 한 건. on은 YYYY-MM-DD */
export type CalendarStage = { label: string; on: string };

export type CalendarNotice = {
  /** 임대·카탈로그 분양은 slug, 청약홈 분양은 applyhome-<id> */
  key: string;
  href: string;
  kind: MyhomeKind;
  title: string;
  /** 카드에 쓰는 짧은 이름. '강변역 강변 스카이타워' */
  name: string;
  /** '행복주택', '민영분양'. 없으면 null */
  typeLabel: string | null;
  location: string;
  /** '시도|시군구' 또는 '시도' */
  regions: string[];
  opensOn: string | null;
  closesOn: string | null;
  /** '접수 중', '다음 접수 01.04(월)' */
  status: string;
  /** 접수가 끝났는지. 마감일이 오늘이어도 마감 시각이 지났으면 true */
  closed: boolean;
  /** 상세와 같은 남은 날. 끝났거나 날짜를 모르면 null */
  countdown: NoticeCountdown | null;
  /** 가장 낮은 금액. 만원 아래는 버린다. 모르면 비운다. */
  prices: NoticePrice[];
  /** 마감일 없이 선착순으로 받는지. closesOn이 있어도 목록 게시 기한이라 마감일로 쓰지 않는다. */
  rolling: boolean;
  /** 마감일은 모르지만 공고문을 정리했고 아직 받는다고 볼 수 있는지 */
  ongoing: boolean;
  /** 공고 전체와 접수 시작일이 다른 공급 유형 */
  trackStarts: CalendarStage[];
  matchesConditions: boolean;
  /** 이 공고가 여는 상세의 조건 결과. 비교하지 않는 공고는 null */
  match: NoticeMatch | null;
  /** 조건 결과가 없는 분양의 '희망 지역 공고' */
  regionLabel: string | null;
  saved: boolean;
  /** 지도가 이 공고를 보여줄 때만 */
  mapHref: string | null;
  /** 저장한 청약홈 분양만 채운다. 그 밖에는 [] */
  stages: CalendarStage[];
};
