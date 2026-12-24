import type { PriceTierAmount } from '../../../entities/housing-notices/lib/mergeTieredUnits';
import { HousingTenure } from '../../../entities/housing-notices/model/housingDetail.ts';

/** 공고 상세에서 집 찾기 카드의 위치와 제목. 목차도 같은 값을 쓴다. */
export const HOME_FINDER_SECTION = { id: 'home-finder', title: '내게 맞는 집 찾기' } as const;

/** 예산으로 거르는 금액. 전세는 보증금, 월세는 월세다. */
export const PriceBasis = { DEPOSIT: 'deposit', RENT: 'rent' } as const;
export type PriceBasis = (typeof PriceBasis)[keyof typeof PriceBasis];

/** 단지·주소·면적·금액·구간이 같은 줄을 합친 집 */
export type FinderHome = {
  /** 목록 안에서 겹치지 않는다. */
  key: string;
  name: string;
  /** '강서구'. 같은 이름이 다른 시도에도 있으면 '서울특별시 중구' */
  region: string;
  exclusiveAreaM2: number | null;
  depositKrw: number | null;
  monthlyRentKrw: number | null;
  /** 소득 구간·순위별 금액. 금액이 하나인 집은 비어 있다. */
  tiers: PriceTierAmount[];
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

const MANWON = 10_000;
const EOK = 100_000_000;

type PriceRule = {
  /** '전세금'. 문구와 그래프 이름에 쓴다. */
  name: string;
  /** 입력칸의 단위 */
  unitKrw: number;
  /** 막대 하나의 폭 후보. 좁은 것부터 */
  barSteps: number[];
  /** 빠른 선택 금액을 내림할 단위. 넓은 것부터 */
  quickSteps: number[];
  /** "더 올리면"과, 결과가 없을 때 올려 볼 금액 */
  raise: { krw: number; label: string };
  emptyRaise: { krw: number; label: string };
};

export const PRICE_RULES: Record<PriceBasis, PriceRule> = {
  [PriceBasis.DEPOSIT]: {
    name: '전세금',
    unitKrw: EOK,
    barSteps: [1000, 2000, 5000, 10_000, 20_000].map((value) => value * MANWON),
    quickSteps: [EOK, EOK / 2, EOK / 10],
    raise: { krw: EOK / 2, label: '5천만원' },
    emptyRaise: { krw: EOK, label: '1억원' },
  },
  [PriceBasis.RENT]: {
    name: '월세',
    unitKrw: MANWON,
    barSteps: [1, 2, 5, 10, 20].map((value) => value * MANWON),
    quickSteps: [10, 5, 1].map((value) => value * MANWON),
    raise: { krw: 5 * MANWON, label: '5만원' },
    emptyRaise: { krw: 10 * MANWON, label: '10만원' },
  },
};

export type PriceAxis = {
  startKrw: number;
  stepKrw: number;
  /** 막대 수 */
  size: number;
  /** 가장 비싼 집 */
  maxKrw: number;
  /** 마지막 막대가 그보다 비싼 집까지 모두 담는지 */
  overflow: boolean;
};

/** 사용자가 바꾸는 조건. GA4에도 이 값만 보낸다. */
export const ChangeKind = {
  REGION: 'region',
  AREA: 'area',
  SUPPLY: 'supply',
  BUDGET: 'budget',
} as const;
export type ChangeKind = (typeof ChangeKind)[keyof typeof ChangeKind];

/** 조건 하나를 바꾸면 나오는 집 수와, 바꾼 뒤의 조건 */
export type HomeChange = { kind: ChangeKind; label: string; count: number; filters: HomeFilters };
