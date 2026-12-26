import { formatKrw } from '../../../entities/housing-notices/lib/formatHousingFacts.ts';
import type { PriceTierAmount } from '../../../entities/housing-notices/lib/mergeTieredUnits';
import { pricedTenure } from '../../../entities/housing-notices/lib/pricedTenure.ts';
import { HousingTenure } from '../../../entities/housing-notices/model/housingDetail.ts';
import type { AreaLimit } from '../../../entities/housing-notices/model/housingNotice';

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
  address: string;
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

export const priceBasis = (facts: Parameters<typeof pricedTenure>[0]): PriceBasis =>
  pricedTenure(facts) === HousingTenure.JEONSE ? PriceBasis.DEPOSIT : PriceBasis.RENT;

/** 금액으로 거르고 그래프를 그릴 때 보는 값. 구간이 없는 집은 tiers를 비우거나 뺀다. */
export type PricedHome = Pick<FinderHome, 'depositKrw' | 'monthlyRentKrw'> &
  Partial<Pick<FinderHome, 'tiers'>>;

/** 구간마다 금액이 다르면 아는 금액 중 가장 낮은 값. 하나도 모르면 null */
export function lowestAmount(home: PricedHome, key: 'depositKrw' | 'monthlyRentKrw') {
  if (!home.tiers?.length) return home[key];
  const known = home.tiers.flatMap((tier) => tier[key] ?? []);
  return known.length ? Math.min(...known) : null;
}

export const homePrice = (home: PricedHome, basis: PriceBasis) =>
  lowestAmount(home, basis === PriceBasis.DEPOSIT ? 'depositKrw' : 'monthlyRentKrw');

/** '4억 1,808만원', '월 41만 4,000원' */
export const priceLabel = (krw: number, basis: PriceBasis) =>
  basis === PriceBasis.DEPOSIT ? formatKrw(krw) : `월 ${formatKrw(krw)}`;

/** 공고를 무엇부터 고르게 할지 */
export const FinderMode = {
  /** 계층 이름으로 나뉘어 공급 유형부터 고른다. */
  SUPPLY: 'supply',
  /** 신혼부부만 신청해 유형을 묻지 않는다. */
  NEWLYWED: 'newlywed',
  /** 유형 이름을 그대로 두고 예산부터 고른다. */
  PLAIN: 'plain',
} as const;
export type FinderMode = (typeof FinderMode)[keyof typeof FinderMode];

/** 같은 계층이 신청하는 공급 유형 묶음 */
export type SupplyGroup = {
  id: string;
  /** '신혼부부' */
  label: string;
  /** 공고문의 유형 이름 */
  types: string[];
  placeCount: number;
  /** 하나라도 모르면 null */
  units: number | null;
  /** 예산으로 거르는 금액의 최저. 모르면 null */
  minPriceKrw: number | null;
  note: string | null;
  /** 소득에 따라 두 번 적힌 집의 한쪽 금액만 남겼으면 '소득이 있을 때'. 아니면 없다. */
  incomeCondition?: string;
};

export type FinderPlan = {
  mode: FinderMode;
  homes: FinderHome[];
  /** mode가 SUPPLY일 때만 있다. */
  groups: SupplyGroup[];
  /** 기본 목록에서 뺀 주거약자용 집. 호수를 모르면 null */
  excluded: { units: number | null } | null;
  /** 뺀 집을 다시 넣은 목록. 뺀 집이 없으면 null */
  withExcluded: { homes: FinderHome[]; groups: SupplyGroup[] } | null;
};

/** 들어갈 수 있는 때 */
export const MoveIn = { NEW: 'new', WAITLIST: 'waitlist' } as const;
export type MoveIn = (typeof MoveIn)[keyof typeof MoveIn];
export const MOVE_IN_LABELS: Record<MoveIn, string> = {
  [MoveIn.NEW]: '신규 입주',
  [MoveIn.WAITLIST]: '예비입주자',
};

/** 거르지 않고 앞에 둘 집 */
export type HomePreference = {
  /** FinderHome.region과 같은 이름 */
  regions: string[];
  /** 일부 면적의 소득 기준만 맞을 때 그 면적 */
  area: AreaLimit | null;
};

/** 전용면적 구간. min 이상 max 미만 */
export type AreaBand = { id: string; label: string; min: number; max: number };

/** 비어 있거나 null인 조건은 거르지 않는다. */
export type HomeFilters = {
  maxKrw: number | null;
  area: AreaBand | null;
  regions: string[];
  supplies: string[];
  moveIn: MoveIn | null;
};

export const HomeSort = {
  /** 내 조건에 맞는 면적과 희망 지역 먼저, 그 안에서 금액 낮은 순 */
  MINE: 'mine',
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
  MOVE_IN: 'move_in',
  BUDGET: 'budget',
} as const;
export type ChangeKind = (typeof ChangeKind)[keyof typeof ChangeKind];

/** 조건 하나를 바꾸면 나오는 집 수와, 바꾼 뒤의 조건 */
export type HomeChange = { kind: ChangeKind; label: string; count: number; filters: HomeFilters };
