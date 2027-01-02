import type { Figure } from '@/entities/housing-notices/model/figure';
import type { HousingTenure } from '@/entities/housing-notices/model/housingDetail';
import type { NoticeCountdown } from '@/entities/housing-notices/model/noticeDigest';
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
  /** 청약홈 분양은 주택형의 최고가 */
  salePriceKrw: number | null;
  /** 청약홈 주택형의 최저가. 공고문을 정리해 알 때만 있다. */
  minSalePriceKrw?: number;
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

/** 면적·분양가 필터가 보는 값. 단지마다 같은 집은 한 번만 적는다. */
export type MapHome = Pick<MapUnit, 'exclusiveAreaM2' | 'salePriceKrw' | 'minSalePriceKrw'>;

/** 공고를 고르면 받는, 주소 한 곳의 주택형별 금액 */
export type MapPlaceUnits = Pick<MapPlace, 'units' | 'sourcePage'>;

/** 고른 공고의 주택형별 금액을 받는 상태 */
export type PlaceUnitsState = { loading: boolean; failed: boolean; retry: () => void };

/** 지도를 열 때 보내는 주소 한 곳. 핀과 필터에 쓰는 값만 있고, 주택형별 금액은 공고를 고른 뒤에 채운다. */
export type MapListPlace = Omit<MapPlace, keyof MapPlaceUnits> &
  Partial<MapPlaceUnits> & {
    homes: MapHome[];
    /** 핀의 글자. 묶음이 있는 공고는 묶음의 금액 */
    label: string;
    /** 화면 읽기 도구가 읽는 핀 이름 */
    accessibleName: string;
  };

/** 단지가 많은 공고에서 먼저 보여줄 유형의 집 */
export type MapGroup = {
  /** '신혼부부' */
  label: string;
  /** 공고문의 유형 이름 */
  types: string[];
  /** `MapNotice.places`의 순번 */
  places: number[];
  figures: Figure[];
};

/** 핀과 단지에 적은 임대 금액이 어떤 조건의 것인지 */
export type RentNote = {
  text: string;
  /** 상세에 전환 계산기가 있는지 */
  calculator: boolean;
};

/** 상세와 같은 대표 숫자와, 처음 보여줄 단지 묶음 */
export type MapNoticeDetails = {
  figures: Figure[];
  group: MapGroup | null;
  rentNote: RentNote | null;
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
  /** '행복주택', '민영'. 모르면 null */
  typeLabel: string | null;
  status: MapNoticeStatus;
  /** '접수 중' 대신 쓰는 말. '다음 접수 01.04(월)' */
  statusText: string | null;
  /** 상세와 같은 남은 날. 끝났거나 날짜를 모르면 null */
  countdown: NoticeCountdown | null;
  /** 상세의 신청 기간 문구. 정리한 상세가 없으면 null */
  period: string | null;
  /** 마감일 없이 선착순으로 받는지 */
  rolling: boolean;
  /** AI 요약의 첫 문장 */
  lead: string | null;
  /** 상세가 없으면 비어 있다 */
  figures: Figure[];
  /** 먼저 보여줄 단지 묶음. 없으면 전체를 보여준다 */
  group: MapGroup | null;
  /** 보증금을 바꾸거나 비율을 고를 수 없으면 null */
  rentNote: RentNote | null;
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

/** 지도를 열 때 보내는 공고. 주택형은 공고 하나에 수백 줄이라 빼고 보낸다. */
export type MapListNotice = Omit<MapNotice, 'places'> & {
  places: MapListPlace[];
  /** 목록 줄의 요약 두 줄 */
  summary: [string, string];
};
