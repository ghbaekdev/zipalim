import type { HouseholdProfile, HousingConditions } from '../../household-profiles/model/types';
import type { ApplicationStatus } from './applicationStatus';
import type { HousingTarget, HousingTenure } from './housingDetail';
import type { MyhomeKind } from './types';

export const AssessmentStatus = {
  ELIGIBLE: '적합',
  UNKNOWN: '확인 필요',
  INELIGIBLE: '부적합',
} as const;
export type AssessmentStatus = (typeof AssessmentStatus)[keyof typeof AssessmentStatus];

export const AssessmentKey = {
  REGION: 'region',
  RESIDENCE: 'residence',
  HOMELESS: 'homeless',
  INCOME: 'income',
  TOTAL_ASSETS: 'totalAssets',
  CAR: 'car',
  AGE: 'age',
  MARRIAGE: 'marriage',
  TARGET: 'target',
  SUBSCRIPTION: 'subscription',
} as const;
export type AssessmentKey = (typeof AssessmentKey)[keyof typeof AssessmentKey];

/** 확인하려면 더 입력해야 하는 조건 */
export type MissingCondition = keyof HouseholdProfile | keyof HousingConditions;

export type AssessmentItem = {
  key: AssessmentKey;
  label: string;
  status: AssessmentStatus;
  reason: string;
  /** 공고 기준 */
  requirement?: string;
  /** 내 값 */
  mine?: string;
  /** 적용 구간이 확정된 적합·부적합일 때만 있다. */
  comparison?: { value: number; limit: number };
  /** 확인 필요의 이유가 입력하지 않은 조건이면 그 조건. 없으면 공고 쪽 이유다. */
  missing?: MissingCondition;
};

/** 저장한 가구 조건으로 미리 확인한 결과. 최종 자격은 공급기관이 판단한다. */
export type HousingAssessment = { status: AssessmentStatus; items: AssessmentItem[] };

/** 목록과 첫 화면에 쓰는 공고 한 건. 정리된 상세가 있으면 그 값을 먼저 쓴다. */
export type HousingNoticeSummary = {
  slug: string;
  title: string;
  kind: MyhomeKind;
  supplier: string;
  supplyType: string;
  /** '시도|시군구' 또는 '시도' */
  regions: string[];
  announceDate: string | null;
  /** 공고일이 최근 7일 안 */
  isNew: boolean;
  tenure: HousingTenure | null;
  targetGroups: HousingTarget[];
  applicationStatus: ApplicationStatus;
  opensAt: number | null;
  closesAt: number | null;
  organized: boolean;
  assessment?: HousingAssessment;
};
