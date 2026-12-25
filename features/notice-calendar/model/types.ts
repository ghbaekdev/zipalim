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
  /** 임대는 카탈로그의 supplyType, 분양(청약홈·카탈로그)은 SaleKind. 없으면 null */
  typeLabel: string | null;
  location: string;
  /** '시도|시군구' 또는 '시도' */
  regions: string[];
  opensOn: string | null;
  closesOn: string | null;
  matchesConditions: boolean;
  /** 이 공고가 여는 상세의 조건 결과. 비교하지 않는 공고는 null */
  match: NoticeMatch | null;
  saved: boolean;
  /** 지도가 이 공고를 보여줄 때만 */
  mapHref: string | null;
  /** 저장한 청약홈 분양만 채운다. 그 밖에는 [] */
  stages: CalendarStage[];
};
