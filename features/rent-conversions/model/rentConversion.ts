import type {
  ConversionTerms,
  ConvertibleUnit,
} from '../../../entities/housing-notices/lib/convertRent';

export const RentConversionKind = {
  /** 공고에 적힌 이율로 계산한다. */
  CALCULATOR: 'calculator',
  /** 전환은 되지만 이율이 없어 사용자가 이율을 넣는다. */
  MANUAL: 'manual',
  /** 전환할 수 없다. */
  BLOCKED: 'blocked',
} as const;
export type RentConversionKind = (typeof RentConversionKind)[keyof typeof RentConversionKind];

/** 공고 상세에서 계산기 카드의 위치와 제목. 목차도 같은 값을 쓴다. */
export const RENT_CONVERSION_SECTION = {
  id: 'rent-conversion',
  title: '보증금·월세 바꿔보기',
} as const;

/** key는 단지 안에서 겹치지 않는다. */
export type RentUnitOption = ConvertibleUnit & { key: string; label: string };
export type RentPlace = { name: string; units: RentUnitOption[] };

/** 계산기를 처음 열 때 고를 집 */
export type RentOpening = { placeName: string; unitKey: string };

export type RentCalculation = {
  kind: typeof RentConversionKind.CALCULATOR | typeof RentConversionKind.MANUAL;
  terms: ConversionTerms;
  /** 비어 있지 않고, 단지마다 주택형이 하나 이상 있다. */
  places: RentPlace[];
  notes: string[];
};
export type RentConversion =
  { kind: typeof RentConversionKind.BLOCKED; notes: string[] } | RentCalculation;

export type Loan = { cashKrw: number; ratePercent: number };
export type MonthlyCost = { rentKrw: number; interestKrw: number; totalKrw: number };
