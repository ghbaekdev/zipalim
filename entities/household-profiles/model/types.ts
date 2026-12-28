export const HomeOwnership = {
  OWNED: 'owned',
  NOT_OWNED: 'not_owned',
  UNKNOWN: 'unknown',
} as const;
export type HomeOwnership = (typeof HomeOwnership)[keyof typeof HomeOwnership];

export const MarriageStatus = {
  PROSPECTIVE: 'prospective',
  MARRIED: 'married',
  OTHER: 'other',
} as const;
export type MarriageStatus = (typeof MarriageStatus)[keyof typeof MarriageStatus];

export const CurrentHousing = {
  MONTHLY_RENT: 'monthly_rent',
  JEONSE: 'jeonse',
  PARENTS: 'parents',
  OTHER: 'other',
} as const;
export type CurrentHousing = (typeof CurrentHousing)[keyof typeof CurrentHousing];

export const EmploymentStatus = {
  EMPLOYED: 'employed',
  JOB_SEEKING: 'job_seeking',
  STUDENT: 'student',
  FOUNDER: 'founder',
  OTHER: 'other',
} as const;
export type EmploymentStatus = (typeof EmploymentStatus)[keyof typeof EmploymentStatus];

export const EmploymentStatusLabel: Record<EmploymentStatus, string> = {
  [EmploymentStatus.EMPLOYED]: '재직',
  [EmploymentStatus.JOB_SEEKING]: '구직 중',
  [EmploymentStatus.STUDENT]: '학생',
  [EmploymentStatus.FOUNDER]: '창업',
  [EmploymentStatus.OTHER]: '그 외',
};

export type HousingConditions = {
  applicantBirthYear?: number | null;
  partnerBirthYear?: number | null;
  /** 본인과 배우자의 집. `householdHomeOwnership`과 함께 저장한다. 예전에 답했으면 없다. */
  applicantHomeOwnership?: HomeOwnership | null;
  householdHomeOwnership?: HomeOwnership | null;
  assessedHouseholdIncomeKrw?: number | null;
  dualIncome?: boolean | null;
  totalAssetsKrw?: number | null;
  hasVehicle?: boolean | null;
  vehicleValueKrw?: number | null;
  pregnant?: boolean | null;
  children?: { bornOn: string | null }[] | null;
  lowIncomeEligible?: boolean | null;
  hasHousingSubscription?: boolean | null;
  subscriptionPayments?: number | null;
  currentHousing?: CurrentHousing | null;
  employmentStatus?: EmploymentStatus | null;
  smeEmployee?: boolean | null;
};

export type HouseholdProfile = {
  desired_regions: string[];
  applicant_residence_province: string | null;
  applicant_residence_district: string | null;
  applicant_residence_since: string | null;
  partner_residence_province: string | null;
  partner_residence_district: string | null;
  partner_residence_since: string | null;
  marriage_status: MarriageStatus | null;
  marriage_registered_on: string | null;
  household_size: number | null;
  housing_conditions?: HousingConditions | null;
};
