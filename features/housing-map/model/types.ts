import type { HousingTenure } from '@/entities/housing-notices/model/housingDetail';
import type { NoticeMatch } from '@/entities/housing-notices/model/noticeMatch';
import type { MyhomeKind } from '@/entities/housing-notices/model/types';

export const MapNoticeStatus = {
  OPEN: '접수 중',
  UPCOMING: '접수 예정',
  CLOSED: '접수 종료',
} as const;
export type MapNoticeStatus = (typeof MapNoticeStatus)[keyof typeof MapNoticeStatus];

/** 청약홈 분양 공고의 `MapNotice.key` 앞에 붙인다. 임대·카탈로그 분양은 slug 그대로다. */
export { APPLYHOME_KEY_PREFIX } from '../../../entities/sale-notices/lib/saleSaveKey.ts';

/** 주소 한 곳의 공급 유형·주택형 한 줄. 금액은 원 단위 */
export type MapUnit = {
  supplyType: string;
  houseType: string;
  exclusiveAreaM2: number | null;
  /** 청약홈 분양만 안다. */
  supplyAreaM2: number | null;
  count: number | null;
  depositKrw: number | null;
  monthlyRentKrw: number | null;
  salePriceKrw: number | null;
};

export type MapPlace = {
  name: string;
  address: string;
  /** 주소 사전에서 좌표를 찾지 못했으면 null */
  position: { lat: number; lng: number } | null;
  /** 지구·블록·단지 이름으로 찾은 대략적인 위치 */
  approximate: boolean;
  /** 대략적인 위치면 null */
  station: { name: string; distanceM: number } | null;
  units: MapUnit[];
  /** 공고문 쪽 번호. 청약홈 분양은 null */
  sourcePage: number | null;
};

/** 지도 화면의 공고 한 건. 좌표가 있는 주소가 하나 이상이다. */
export type MapNotice = {
  /** 주소 파라미터 `notice`에 쓰는 값 */
  key: string;
  href: string;
  kind: MyhomeKind;
  /** 분양은 '분양', 임대는 상세의 전세·월세. 상세가 없으면 null */
  tenure: HousingTenure | null;
  title: string;
  supplier: string | null;
  status: MapNoticeStatus;
  /** YYYY-MM-DD */
  opensOn: string | null;
  closesOn: string | null;
  /** '시도|시군구' 또는 '시도' */
  regions: string[];
  recruitUnits: number | null;
  /** 층마다 다른 분양가 중 가장 낮은 것만 저장한 공고. 금액에 '부터'를 붙인다. */
  listsLowestOnly: boolean;
  /** 공고 전체의 가장 낮은 분양가. 청약홈은 주택형마다 최고가만 알려 줘 집의 금액보다 낮을 수 있다. */
  minSalePriceKrw?: number | null;
  /** 이 공고가 여는 상세의 조건 결과. 비교하지 않는 공고는 null */
  match: NoticeMatch | null;
  /** 조건 결과가 없는 분양의 '희망 지역 공고' */
  regionLabel: string | null;
  /** 임대·분양 목록의 "내 조건에 맞는 공고"에 남는지. 지도는 여기서 `match`가 맞지 않는 공고를 더 뺀다. */
  matchesConditions: boolean;
  /** 관심 공고로 저장할 수 있는지 */
  savable: boolean;
  saved: boolean;
  places: MapPlace[];
};
