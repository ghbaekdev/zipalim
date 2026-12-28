import type {
  HouseholdProfile,
  HousingConditions,
} from '@/entities/household-profiles/model/types';

import { hasPartner } from '../../../entities/household-profiles/lib/hasPartner.ts';
import { EmploymentStatus } from '../../../entities/household-profiles/model/types.ts';
import {
  MarriageStatusChoice,
  parseHouseholdProfile,
  parseManwon,
} from './parseHouseholdProfile.ts';

type HousingKey = keyof HousingConditions;
type ProfileKey = Exclude<keyof HouseholdProfile, 'housing_conditions'>;
export type ConditionPatch = Partial<HouseholdProfile> & { clearHousing?: HousingKey[] };
export type ConditionDraft = { patch: ConditionPatch; nextStep: number };

export const ConditionStep = {
  REGION: 0,
  MARRIAGE: 1,
  MARRIAGE_DATE: 2,
  HOUSEHOLD: 3,
  CHILDREN: 4,
  INCOME: 5,
  ASSETS: 6,
  RESIDENCE: 7,
  PARTNER_RESIDENCE: 8,
  EXTRA: 9,
  YOUTH_HOUSING: 10,
  YOUTH_WORK: 11,
} as const;

/** 순서는 ConditionStep의 번호와 같다. */
export const conditionQuestions = [
  {
    title: '집을 어디에서 찾고 있나요?',
    label: '희망 지역',
    fields: ['desired_regions'],
    housing: [],
  },
  {
    title: '어떤 상황인가요?',
    label: '혼인 상태',
    fields: ['marriage_status'],
    housing: [],
  },
  {
    title: '언제 혼인신고를 했나요?',
    label: '혼인신고일',
    fields: ['marriage_registered_on'],
    housing: [],
  },
  {
    title: '함께 거주할 가구원과 태어난 해를 알려주세요',
    label: '가구원 수·출생 연도',
    fields: ['household_size'],
    housing: ['applicantBirthYear', 'partnerBirthYear'],
  },
  {
    title: '임신 중이거나 자녀가 있나요?',
    label: '임신·자녀',
    fields: [],
    housing: ['pregnant', 'children'],
  },
  {
    title: '주택 소유와 소득을 알려주세요',
    label: '주택 소유·소득',
    fields: [],
    housing: [
      'applicantHomeOwnership',
      'householdHomeOwnership',
      'assessedHouseholdIncomeKrw',
      'dualIncome',
    ],
  },
  {
    title: '세대의 자산과 자동차를 알려주세요',
    label: '자산·자동차',
    fields: [],
    housing: ['totalAssetsKrw', 'hasVehicle', 'vehicleValueKrw'],
  },
  {
    title: '현재 어디에 거주하고 있나요?',
    label: '본인 거주지',
    fields: [
      'applicant_residence_province',
      'applicant_residence_district',
      'applicant_residence_since',
    ],
    housing: [],
  },
  {
    title: '배우자나 결혼 예정자는 어디에 거주하나요?',
    label: '배우자 거주지',
    fields: ['partner_residence_province', 'partner_residence_district', 'partner_residence_since'],
    housing: [],
  },
  {
    title: '추가로 해당되는 조건이 있나요?',
    label: '수급·청약통장',
    fields: [],
    housing: ['lowIncomeEligible', 'hasHousingSubscription', 'subscriptionPayments'],
  },
  {
    title: '지금 어디에 살고 있나요?',
    label: '지금 사는 집',
    fields: [],
    housing: ['currentHousing'],
  },
  {
    title: '지금 하는 일을 알려주세요',
    label: '하는 일',
    fields: [],
    housing: ['employmentStatus', 'smeEmployee'],
  },
] as const satisfies readonly {
  title: string;
  label: string;
  fields: readonly ProfileKey[];
  housing: readonly HousingKey[];
}[];

const partnerSteps = [ConditionStep.MARRIAGE_DATE, ConditionStep.PARTNER_RESIDENCE] as const;
const partnerHousing = { partnerBirthYear: '배우자 출생 연도', dualIncome: '맞벌이' } as const;
const partnerHousingKeys = Object.keys(partnerHousing) as (keyof typeof partnerHousing)[];
const youthSteps = [ConditionStep.YOUTH_HOUSING, ConditionStep.YOUTH_WORK] as const;
const youthHousing = {
  currentHousing: '지금 사는 집',
  employmentStatus: '하는 일',
  smeEmployee: '중소기업 재직',
} as const;
const youthHousingKeys = Object.keys(youthHousing) as (keyof typeof youthHousing)[];
/** 청년 정책이 보는 가장 많은 만 나이 */
const youthMaxAge = 39;

/** 만원 단위로 입력받는 금액. 저장은 원 단위다. */
export const manwonInputNames = {
  assessedHouseholdIncomeKrw: 'assessedHouseholdIncomeManwon',
  totalAssetsKrw: 'totalAssetsManwon',
  vehicleValueKrw: 'vehicleValueManwon',
} as const;

export type ManwonKey = keyof typeof manwonInputNames;

export const reviewStep = conditionQuestions.length;
/** `key`는 이벤트 기록에 쓰는 이름이다. 바꾸면 이전 기록과 이어지지 않는다. */
const conditionGroups = [
  { key: 'region', title: '희망 지역', steps: [ConditionStep.REGION] },
  {
    key: 'household',
    title: '우리 부부',
    steps: [
      ConditionStep.MARRIAGE,
      ConditionStep.MARRIAGE_DATE,
      ConditionStep.HOUSEHOLD,
      ConditionStep.CHILDREN,
    ],
  },
  { key: 'finance', title: '주택·소득·자산', steps: [ConditionStep.INCOME, ConditionStep.ASSETS] },
  {
    key: 'residence',
    title: '거주지·기타',
    steps: [ConditionStep.RESIDENCE, ConditionStep.PARTNER_RESIDENCE, ConditionStep.EXTRA],
  },
  { key: 'youth', title: '나의 집과 일', steps: youthSteps },
] as const;

const emptyProfile = {
  desired_regions: [],
  applicant_residence_province: null,
  applicant_residence_district: null,
  applicant_residence_since: null,
  partner_residence_province: null,
  partner_residence_district: null,
  partner_residence_since: null,
  marriage_status: null,
  marriage_registered_on: null,
  household_size: null,
} satisfies HouseholdProfile;

/** 집 질문 하나의 답을 이루는 두 값 */
export const homeKeys = ['applicantHomeOwnership', 'householdHomeOwnership'] as const;

/** 본인 집 답은 세대 답과 한 질문이라, 세대 답이 바뀌거나 지워지면 따로 남기지 않는다. */
const withOwnHome = (keys: readonly HousingKey[]): readonly HousingKey[] =>
  keys.includes('householdHomeOwnership') ? [...keys, 'applicantHomeOwnership'] : keys;

export function overlayConditionPatch(
  base: ConditionPatch | null,
  patch: ConditionPatch,
): ConditionPatch {
  const { housing_conditions: current, clearHousing: cleared, ...currentFields } = base ?? {};
  const { housing_conditions: next, clearHousing: removed, ...nextFields } = patch;
  const housing = { ...current, ...next };
  if (Object.hasOwn(next ?? {}, 'householdHomeOwnership') && !next?.applicantHomeOwnership)
    delete housing.applicantHomeOwnership;
  const clearHousing = [
    ...new Set([
      ...(cleared ?? []).filter((key) => !Object.hasOwn(next ?? {}, key)),
      ...(removed ?? []),
    ]),
  ];
  for (const key of withOwnHome(clearHousing)) delete housing[key];
  return {
    ...currentFields,
    ...nextFields,
    ...(Object.keys(housing).length && { housing_conditions: housing }),
    ...(clearHousing.length && { clearHousing }),
  };
}

/** 미혼이고 출생 연도를 모르거나 올해 만 나이가 청년 상한 이하일 수 있는지 */
export function youthConditionsApply(
  profile: ConditionPatch | null,
  year = new Date().getFullYear(),
) {
  if (profile?.marriage_status !== MarriageStatusChoice.OTHER) return false;
  const birthYear = profile.housing_conditions?.applicantBirthYear;
  return birthYear == null || year - birthYear - 1 <= youthMaxAge;
}

export function conditionSteps(profile: ConditionPatch | null) {
  const status = profile?.marriage_status;
  const youth = youthConditionsApply(profile);
  return [...conditionQuestions.keys()]
    .filter((step) => {
      if (step === ConditionStep.MARRIAGE_DATE) return status === MarriageStatusChoice.MARRIED;
      if (step === ConditionStep.PARTNER_RESIDENCE) return hasPartner(status);
      if ((youthSteps as readonly number[]).includes(step)) return youth;
      return true;
    })
    .concat(reviewStep);
}

/** 가구에 맞춘 질문 묶음. 보이는 질문이 없는 묶음은 뺀다. */
export function conditionGroupsFor(
  profile: ConditionPatch | HouseholdProfile | null,
): { key: string; title: string; steps: readonly number[] }[] {
  const available = conditionSteps(profile);
  const partnered = hasPartner(profile?.marriage_status);
  return conditionGroups
    .map((group, index) => (index === 1 && !partnered ? { ...group, title: '나와 가구' } : group))
    .filter(({ steps }) => steps.some((step) => available.includes(step)));
}

/** 저장된 다음 단계에서 이어 갈 묶음의 첫 단계. 남은 묶음이 없으면 확인 단계다. */
export function resumeConditionStep(
  nextStep: number,
  profile: ConditionPatch | HouseholdProfile | null,
) {
  return (
    conditionGroupsFor(profile).find(({ steps }) => steps.some((step) => step >= nextStep))
      ?.steps[0] ?? reviewStep
  );
}

export function mergeConditionProfile(base: ConditionPatch | null, patch: ConditionPatch) {
  const merged = overlayConditionPatch(base, patch);
  const profile: HouseholdProfile = {
    ...emptyProfile,
    ...merged,
    housing_conditions: merged.housing_conditions ?? null,
  };
  delete (profile as ConditionPatch).clearHousing;
  const excluded: string[] = [];

  if (Object.hasOwn(patch, 'marriage_status')) {
    const steps = conditionSteps(profile);
    for (const step of partnerSteps) {
      if (steps.includes(step)) continue;
      const question = conditionQuestions[step];
      if (question.fields.some((key) => profile[key] != null)) excluded.push(question.label);
      Object.assign(profile, questionFields(emptyProfile, question.fields));
    }
  }

  const housing = profile.housing_conditions;
  function omitHousing(key: HousingKey, label: string) {
    if (!housing || !Object.hasOwn(housing, key)) return;
    excluded.push(label);
    delete housing[key];
  }

  if (housing) {
    const change = patch.housing_conditions;
    if (Object.hasOwn(patch, 'marriage_status') && !hasPartner(profile.marriage_status))
      for (const key of partnerHousingKeys) omitHousing(key, partnerHousing[key]);
    // 어떤 경로로 합쳐졌든 청년이 아닌 가구에는 청년 답을 남기지 않는다.
    if (!youthConditionsApply(profile))
      for (const key of youthHousingKeys) omitHousing(key, youthHousing[key]);
    if (
      (Object.hasOwn(change ?? {}, 'employmentStatus') &&
        change?.employmentStatus !== EmploymentStatus.EMPLOYED) ||
      patch.clearHousing?.includes('employmentStatus')
    )
      omitHousing('smeEmployee', youthHousing.smeEmployee);
    if (
      (Object.hasOwn(change ?? {}, 'hasVehicle') && change?.hasVehicle !== true) ||
      patch.clearHousing?.includes('hasVehicle')
    )
      omitHousing('vehicleValueKrw', '자동차가액');
    if (
      (Object.hasOwn(change ?? {}, 'hasHousingSubscription') &&
        change?.hasHousingSubscription !== true) ||
      patch.clearHousing?.includes('hasHousingSubscription')
    )
      omitHousing('subscriptionPayments', '청약통장 납입 횟수');
    for (const key of Object.keys(housing) as HousingKey[]) {
      if (housing[key] === undefined) delete housing[key];
    }
  }
  return { profile, excluded };
}

function questionFields(profile: HouseholdProfile, fields: readonly ProfileKey[]) {
  return Object.fromEntries(fields.map((key) => [key, profile[key]]));
}

function removeFields(
  draft: ConditionPatch,
  fields: readonly ProfileKey[],
  housing: readonly HousingKey[],
) {
  const { housing_conditions, clearHousing, ...rest } = draft;
  for (const key of fields) delete rest[key];
  const conditions = { ...housing_conditions };
  for (const key of withOwnHome(housing)) delete conditions[key];
  const cleared = clearHousing?.filter((key) => !housing.includes(key));
  return {
    ...rest,
    ...(Object.keys(conditions).length && { housing_conditions: conditions }),
    ...(cleared?.length && { clearHousing: cleared }),
  };
}

export function skipConditionStep(draft: ConditionPatch, step: number) {
  const question = conditionQuestions[step];
  return question ? removeFields(draft, question.fields, question.housing) : draft;
}

export function rebaseConditionDraft(
  draft: ConditionPatch,
  change: ConditionPatch,
  applied: HouseholdProfile,
) {
  const fields = Object.keys(change).filter(
    (key) => key !== 'housing_conditions' && key !== 'clearHousing',
  ) as ProfileKey[];
  const housing = [
    ...(Object.keys(change.housing_conditions ?? {}) as HousingKey[]),
    ...(change.clearHousing ?? []),
  ];
  if (Object.hasOwn(change, 'marriage_status')) {
    const steps = conditionSteps(applied);
    for (const step of partnerSteps) {
      if (!steps.includes(step)) fields.push(...conditionQuestions[step].fields);
    }
    if (!hasPartner(applied.marriage_status)) housing.push(...partnerHousingKeys);
  }
  if (
    (Object.hasOwn(change.housing_conditions ?? {}, 'employmentStatus') &&
      change.housing_conditions?.employmentStatus !== EmploymentStatus.EMPLOYED) ||
    change.clearHousing?.includes('employmentStatus')
  )
    housing.push('smeEmployee');
  if (
    (Object.hasOwn(change.housing_conditions ?? {}, 'hasVehicle') &&
      change.housing_conditions?.hasVehicle !== true) ||
    change.clearHousing?.includes('hasVehicle')
  )
    housing.push('vehicleValueKrw');
  if (
    (Object.hasOwn(change.housing_conditions ?? {}, 'hasHousingSubscription') &&
      change.housing_conditions?.hasHousingSubscription !== true) ||
    change.clearHousing?.includes('hasHousingSubscription')
  )
    housing.push('subscriptionPayments');
  const rebased = removeFields(draft, fields, housing);
  // 남은 초안을 얹은 가구가 청년이 아니면 초안의 청년 답도 지운다.
  return youthConditionsApply(overlayConditionPatch(applied, rebased))
    ? rebased
    : removeFields(rebased, [], youthHousingKeys);
}

/** 앞선 답변에 따라 화면에 보이는 주택 조건. 보이지 않는 답은 저장하지도 지우지도 않는다. */
function visibleHousingKeys(
  step: number,
  marriageStatus: HouseholdProfile['marriage_status'] | undefined,
  submitted: HousingConditions,
): HousingKey[] {
  return (conditionQuestions[step]?.housing ?? []).filter((key) => {
    if (key === 'partnerBirthYear' || key === 'dualIncome') return hasPartner(marriageStatus);
    if (key === 'vehicleValueKrw') return submitted.hasVehicle === true;
    if (key === 'subscriptionPayments') return submitted.hasHousingSubscription === true;
    if (key === 'smeEmployee') return submitted.employmentStatus === EmploymentStatus.EMPLOYED;
    return true;
  });
}

export function readConditionStep(
  step: number,
  form: FormData,
  regions: Record<string, readonly string[]>,
  marriageStatus: HouseholdProfile['marriage_status'] = null,
) {
  const question = conditionQuestions[step];
  const error = '입력한 조건을 다시 확인해 주세요.';
  if (!question) return { error };
  const scoped = new FormData();
  for (const key of question.fields) {
    for (const name of [key, key.replace(/_since$/, '_month')]) {
      if (scoped.has(name)) continue;
      for (const value of form.getAll(name)) scoped.append(name, value);
    }
  }
  let visibleHousing: HousingKey[] = [];
  if (question.housing.length) {
    try {
      const raw = form.get('housing_conditions');
      if (typeof raw !== 'string' || raw.length > 6000) return { error };
      const housing = JSON.parse(raw);
      for (const key of question.housing) {
        const input = key in manwonInputNames && form.get(manwonInputNames[key as ManwonKey]);
        if (typeof input !== 'string') continue;
        const amount = parseManwon(input);
        if (amount === undefined) return { error: '금액을 만원 단위 숫자로 입력해 주세요.' };
        if (amount === null) delete housing[key];
        else housing[key] = amount;
      }
      visibleHousing = visibleHousingKeys(step, marriageStatus, housing);
      scoped.set(
        'housing_conditions',
        JSON.stringify(
          Object.fromEntries(
            visibleHousing
              .filter((key) => Object.hasOwn(housing, key))
              .map((key) => [key, housing[key]]),
          ),
        ),
      );
    } catch {
      return { error };
    }
  }
  const parsed = parseHouseholdProfile(scoped, regions);
  if (parsed.error !== null) return { error: parsed.error };
  return {
    error: null,
    visibleHousing,
    patch: {
      ...questionFields(parsed.data, question.fields),
      ...(question.housing.length && { housing_conditions: parsed.data.housing_conditions }),
    } as ConditionPatch,
  };
}

export function readConditionGroup(
  steps: readonly number[],
  form: FormData,
  regions: Record<string, readonly string[]>,
  base: ConditionPatch | null,
) {
  let patch: ConditionPatch = {};
  for (const step of steps) {
    const current = { ...base, ...patch };
    if (!conditionSteps(current).includes(step)) continue;
    const parsed = readConditionStep(step, form, regions, current.marriage_status);
    if (parsed.error != null) return { error: parsed.error };
    patch = overlayConditionPatch(
      patch,
      changedConditionFields(parsed.patch, base, parsed.visibleHousing),
    );
  }
  return { error: null, patch } as const;
}

/** 기준과 달라진 답만 남긴다. 보이는 답이 비었는데 기준에 있으면 지운 것으로 본다. */
export function changedConditionFields(
  candidate: ConditionPatch,
  base: ConditionPatch | null,
  visibleHousing: readonly HousingKey[] = [],
): ConditionPatch {
  const { housing_conditions: submitted, ...fields } = candidate;
  const saved = base?.housing_conditions;
  const values = Object.entries(fields).filter(([key, value]) => {
    const empty = Array.isArray(value) ? [] : null;
    return JSON.stringify(value) !== JSON.stringify(base?.[key as ProfileKey] ?? empty);
  });
  // 본인 집과 세대 집은 한 질문의 답이라 하나만 바뀌어도 함께 보낸다.
  const homeChanged = homeKeys.some(
    (key) => submitted?.[key] !== undefined && submitted[key] !== saved?.[key],
  );
  const housing = Object.entries(submitted ?? {}).filter(([key, value]) =>
    (homeKeys as readonly string[]).includes(key)
      ? homeChanged
      : JSON.stringify(value) !== JSON.stringify(saved?.[key as HousingKey]),
  );
  const clearHousing = visibleHousing.filter(
    (key) => saved?.[key] !== undefined && submitted?.[key] === undefined,
  );
  return {
    ...Object.fromEntries(values),
    ...(housing.length && { housing_conditions: Object.fromEntries(housing) }),
    ...(clearHousing.length && { clearHousing }),
  };
}
