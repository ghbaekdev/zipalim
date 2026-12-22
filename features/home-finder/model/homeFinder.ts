import { HousingTenure } from '../../../entities/housing-notices/model/housingDetail.ts';

/** 공고 상세에서 집 찾기 카드의 위치와 제목. 목차도 같은 값을 쓴다. */
export const HOME_FINDER_SECTION = { id: 'home-finder', title: '내게 맞는 집 찾기' } as const;

/** 예산으로 거르는 금액. 전세는 보증금, 월세는 월세다. */
export const PriceBasis = { DEPOSIT: 'deposit', RENT: 'rent' } as const;
export type PriceBasis = (typeof PriceBasis)[keyof typeof PriceBasis];

/** 단지·주소·면적·금액이 같은 줄을 합친 집 */
export type FinderHome = {
  /** 목록 안에서 겹치지 않는다. */
  key: string;
  name: string;
  /** '강서구'. 같은 이름이 다른 시도에도 있으면 '서울특별시 중구' */
  region: string;
  exclusiveAreaM2: number | null;
  depositKrw: number | null;
  monthlyRentKrw: number | null;
  /** 정확한 좌표를 모르면 null */
  station: { name: string; distanceM: number } | null;
  /** 공고문 이름 그대로. 호수를 모르면 null */
  supplies: { type: string; count: number | null }[];
};

export const priceBasis = (tenure: HousingTenure): PriceBasis =>
  tenure === HousingTenure.JEONSE ? PriceBasis.DEPOSIT : PriceBasis.RENT;

export const homePrice = (
  { depositKrw, monthlyRentKrw }: Pick<FinderHome, 'depositKrw' | 'monthlyRentKrw'>,
  basis: PriceBasis,
) => (basis === PriceBasis.DEPOSIT ? depositKrw : monthlyRentKrw);

/** 전용면적 구간. min 이상 max 미만 */
export type AreaBand = { id: string; label: string; min: number; max: number };

/** 비어 있거나 null인 조건은 거르지 않는다. */
export type HomeFilters = {
  maxKrw: number | null;
  area: AreaBand | null;
  regions: string[];
  supplies: string[];
};

export const HomeSort = {
  PRICE: 'price',
  DEPOSIT: 'deposit',
  STATION: 'station',
  AREA: 'area',
} as const;
export type HomeSort = (typeof HomeSort)[keyof typeof HomeSort];
