import type { HouseholdProfile } from '../../household-profiles/model/types';
import type { HousingBlock, HousingFacts, HousingSection } from '../model/housingDetail';
import { HousingBlockType } from '../model/housingDetail.ts';
import type { AssessmentItem } from '../model/housingNotice';
import { assessIncome } from './assessIncome.ts';
import { INELIGIBLE, unknown } from './assessmentResult.ts';
import { countBornAfter } from './childrenBornAfter.ts';
import { mayCoverMyIncomes } from './incomeTierLabel.ts';

/** DB의 `birth_blocks` 열도 이 말로 조각을 고른다. 바꾸면 그 열도 마이그레이션으로 바꾼다. */
const BIRTH = /출생|출산/;
const RAISES = /가산(?!점|금)|완화|상향|올라/;
/** 신청할 때가 아니라 살면서 다시 계약할 때의 기준이거나, 올리지 않는다는 말 */
const NOT_NOW = /재계약|갱신|(?:가산|완화|상향)(?:되|하)지 않/;

/** '2023.3.28. 이후'에서 끊기지 않게 말이 끝나는 자리에서만 나눈다. */
const sentences = (text: string) => text.split(/(?<=[요다])\.\s*/);

/** 함께 읽어야 뜻이 통하는 말의 묶음. 표의 문장에는 줄 이름을 붙인다. */
function statementsOf(block: HousingBlock): string[] {
  switch (block.type) {
    case HousingBlockType.TEXT:
      return sentences(block.text);
    case HousingBlockType.LIST:
      return block.items.flatMap(sentences);
    case HousingBlockType.TABLE:
      return [
        block.caption ?? '',
        ...block.rows.flatMap(([name, ...cells]) =>
          cells.flatMap(sentences).map((text) => `${name} ${text}`),
        ),
      ];
    default:
      return [];
  }
}

/** 본문 전체나, 목록에서 읽는 출생·출산을 적은 조각(`birth_blocks` 열) */
export type BirthSource = { facts: HousingFacts; sections: Pick<HousingSection, 'blocks'>[] };

/**
 * 2023년 3월 28일 이후 태어난 자녀가 있으면 소득 기준을 올린다고 적은 공고인지.
 * 자산 기준만 올리거나 1·2인 가구에 가산하는 공고는 아니다.
 */
export function raisesIncomeForBirths({ sections, facts }: BirthSource): boolean {
  return [
    ...sections.flatMap(({ blocks }) => blocks.flatMap(statementsOf)),
    ...facts.assets.map(({ label }) => label),
  ].some(
    (text) => BIRTH.test(text) && text.includes('소득') && RAISES.test(text) && !NOT_NOW.test(text),
  );
}

/** 이 날짜 뒤에 태어난 자녀부터 기준을 올린다. */
const BORN_AFTER = '2023-03-27';

/** 올라갈 수 있는 가장 큰 %p. 해당하는 자녀가 없으면 0이고, 답하지 않았으면 있을 수 있다고 본다. */
function reliefPercent(conditions: HouseholdProfile['housing_conditions']) {
  if (!conditions?.children) return 20;
  const unborn = conditions.pregnant === false ? 0 : 1;
  if (!countBornAfter(conditions, BORN_AFTER).max && !unborn) return 0;
  // 해당하는 자녀가 하나여도 그 전에 태어난 자녀가 있으면 둘일 때와 같다(sale-1539 17쪽).
  return conditions.children.length + unborn > 1 ? 20 : 10;
}

/** 표의 금액에서 구한 100% 금액. 1·2인 금액에는 가산이 들어 있을 수 있어 가장 작은 값을 쓴다. */
function fullAmount(income: HousingFacts['income'], size: number) {
  const amounts = income.flatMap(({ percent, monthlyLimitKrwByHouseholdSize: limits }) => {
    const limit = limits?.[size];
    return percent && limit ? [(limit * 100) / percent] : [];
  });
  return amounts.length ? Math.min(...amounts) : null;
}

/** 출생 자녀로 올린 구간 가운데 우리 가구에 적용될 수 있는 것이 표에 있는지 */
function hasBirthTier(income: HousingFacts['income'], size: number, profile: HouseholdProfile) {
  // 자녀가 있으면 적어도 2인이라 1인 금액은 적혀 있지 않다.
  const people = Math.max(size, 2);
  return income.some(
    ({ label, monthlyLimitKrwByHouseholdSize: limits }) =>
      BIRTH.test(label) &&
      mayCoverMyIncomes(label, people, profile) &&
      (!limits || limits[people] !== undefined),
  );
}

/**
 * 출생 자녀로 올린 한도 안일 수 있으면 소득 부적합을 확인 필요로 바꾼다. 적합이라고 하지는 않는다.
 * `facts.income`은 한 유형이나 공고 전체의 구간이다. 우리 가구의 올린 구간이 이미 적혀 있으면 그대로 둔다.
 */
export function withBirthRelief<T extends Omit<AssessmentItem, 'key' | 'label'>>(
  item: T,
  facts: HousingFacts,
  profile: HouseholdProfile,
  asOf: string,
): T {
  const { household_size: size, housing_conditions: conditions } = profile;
  const income = conditions?.assessedHouseholdIncomeKrw ?? null;
  if (item.status !== INELIGIBLE || income === null || size === null) return item;
  const percent = reliefPercent(conditions);
  if (!percent) return item;
  // 태아는 가구원으로도 센다.
  const sizes = conditions?.pregnant === false ? [size] : [size, size + 1];
  if (sizes.some((people) => hasBirthTier(facts.income, people, profile))) return item;
  const mayFit = sizes.some((household_size) => {
    const counted = {
      ...profile,
      household_size,
      housing_conditions: { ...conditions, pregnant: false },
    };
    const result = assessIncome(facts, counted, asOf);
    const limit = result?.status === INELIGIBLE ? result.comparison?.limit : undefined;
    const full = fullAmount(facts.income, household_size);
    if (limit === undefined || full === null) return true;
    return income <= limit + Math.ceil((full * percent) / 100);
  });
  return mayFit
    ? {
        ...item,
        ...unknown('출산 가구는 소득 기준이 올라가요. 공고에서 확인해 주세요'),
        comparison: undefined,
      }
    : item;
}
