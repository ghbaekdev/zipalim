import { hasPartner } from '../../household-profiles/lib/hasPartner.ts';
import type { HouseholdProfile } from '../../household-profiles/model/types';
import type { HousingFacts } from '../model/housingDetail';
import type { AreaLimit } from '../model/housingNotice';
import { joinsOtherGroup, withoutNotes } from './incomeTierGroup.ts';

export type IncomeTier = HousingFacts['income'][number];

/** 맞벌이가 아닌 가구를 가리키는 말 */
const nonDualWords =
  /맞벌이(?:\s*(?:가구|부부|세대))?(?:가|는)?\s*(?:아님|아닌|제외)|(?:외벌이|홑벌이)(?!(?:가|는)?\s*(?:아님|아닌|제외))/g;
const namesDual = (label: string) => /맞벌이|배우자.*소득|모두 소득/.test(label);
const withoutNonDual = (label: string) => label.replace(nonDualWords, '');
/** 맞벌이가 아닌 가구만 가리키는 구간. '외벌이 100%·맞벌이 120%'처럼 둘 다 적으면 아니다. */
export const isNonDualTier = (label: string) =>
  withoutNonDual(label) !== label && !namesDual(withoutNonDual(label));
export const isDualTier = (label: string) => namesDual(label) && !isNonDualTier(label);
const namesBothKinds = (label: string) => isDualTier(label) && withoutNonDual(label) !== label;
const isChildTier = (label: string) => /자녀|출생|출산|태아|한부모|신생아/.test(label);

/** 자녀 수나 '예비신혼부부 맞벌이 가산'처럼 더 맞아야 하는 조건이 있는 구간 */
const isConditionalTier = (label: string) =>
  isChildTier(label) || withoutNotes(label).includes('가산');
/** 대상 계층에 해당해도 더 맞아야 하는 조건이 있는 구간. 다자녀·한부모·신생아는 계층으로 따로 본다. */
export function hasOtherCondition(label: string) {
  const notes = (label.match(/\([^)]*\)/g) ?? []).join('');
  return isChildTier(notes) || isConditionalTier(withoutNotes(label).replace(groupWords, ''));
}
const groupWords = /다자녀|한부모|신생아/g;
/**
 * 신혼부부와 나란히 적은 한부모·신생아 구간이 비율만 다르게 여럿이면 맞벌이·출산자녀 조건이 이름에서
 * 빠진 것일 수 있어, 가장 낮은 구간이 아니면 확실하지 않다.
 */
export function mayHideCondition(
  { label, limit }: { label: string; limit: number },
  tiers: { label: string; limit: number }[],
) {
  const name = (text: string) => text.replace(/\d+(?:\.\d+)?\s*%/g, '');
  return (
    /한부모|신생아/.test(withoutNotes(label)) &&
    tiers.some((other) => name(other.label) === name(label) && other.limit < limit)
  );
}
/** 구간 이름의 비율. '20%p'는 더하는 폭이라 뺀다. */
const percentsOf = (label: string) =>
  [...label.matchAll(/(\d+(?:\.\d+)?)\s*%(?!p)/g)].map(([, percent]) => Number(percent));

/** 구간의 대상으로 적힌 가구원 수. 괄호 안의 가산 안내는 대상이 아니고, 여럿이면 알 수 없다. */
function subjectSize(label: string) {
  const subject = withoutNotes(label);
  const named = [...subject.matchAll(/(\d+)인 ?(?:(이상|이하) ?)?가구/g)];
  if (new Set(named.map(([name]) => name.replace(/ /g, ''))).size !== 1) return null;
  if (/가구(?:가|는)?\s*(?:아님|아닌|제외)/.test(subject)) return null;
  const [, count, bound] = named[0];
  return {
    min: bound === '이하' ? 1 : Number(count),
    max: bound === '이상' ? Infinity : Number(count),
  };
}

/**
 * '2인 가구'처럼 내 가구원 수만 적은 구간인지. '2인 가구·출산자녀 가산 110%'는 둘 중 하나면 되지만,
 * 자녀 조건을 달리 적은 구간은 가구원 수만으로 해당한다고 볼 수 없다.
 */
export function namesMySize(label: string, size: number) {
  const named = subjectSize(label);
  if (named?.min !== size || named.max !== size) return false;
  return (
    !isChildTier(label) || /인 ?가구\s*·\s*출산\s*자녀 가산\s*\d+\s*%/.test(withoutNotes(label))
  );
}

/** '1인 가구', '3인 이상 가구'처럼 다른 가구원 수만 적은 구간인지. 금액표에 내 가구원 수가 있으면 아니다. */
export function excludesSize(
  { label, monthlyLimitKrwByHouseholdSize: limits }: IncomeTier,
  size: number,
) {
  const named = subjectSize(label);
  if (!named || !limits || limits[size] !== undefined) return false;
  // '2인 가구·출산자녀 가산'은 가구원 수가 달라도 해당할 수 있고, '3순위 본인 1인 가구'는
  // 본인 소득만 1인 기준으로 본다는 뜻일 수 있다.
  if (/가구\s*(?:·|또는)|본인/.test(withoutNotes(label))) return false;
  return size < named.min || size > named.max;
}

/** 가구원 수와 맞벌이 여부로 내게 적용되는 것이 확실한 구간 */
export function isMySizeTier(label: string, size: number, dualIncome: boolean | null | undefined) {
  return (
    dualIncome != null &&
    isDualTier(label) === dualIncome &&
    !namesBothKinds(label) &&
    namesMySize(label, size)
  );
}

/**
 * '맞벌이 120% 이하·출산자녀 가산 120% 이하'처럼 `·`로 나눈 조각 하나가 맞벌이 여부와 비율을
 * 자녀 조건 없이 적은 구간인지. '맞벌이 신혼부부 또는 출생자녀 가산 20%p 120% 이하'처럼 '또는'으로
 * 나누면 끝에 적은 비율을 함께 쓴다. 비율이 모두 같아야 금액이 그 조각의 것이고, 자녀 조각은 비율이
 * 따로 있어야 다른 선택지다. 다른 가구원 수를 적은 조각일 수 있어 'N인'이 있으면 뺀다.
 */
export function hasCompleteSegment(
  { label, percent }: Pick<IncomeTier, 'label' | 'percent'>,
  dualIncome: boolean | null | undefined,
) {
  if (dualIncome == null || percent === null || namesBothKinds(label)) return false;
  if (percentsOf(label).some((listed) => listed !== percent)) return false;
  const shared = label.includes('또는') && /\d\s*%\s*이하/.test(label);
  const segments = label.split(shared ? /또는/ : /·/);
  return (
    segments.length > 1 &&
    segments.every(
      (segment) => shared || !isChildTier(segment) || percentsOf(segment).length > 0,
    ) &&
    segments.some(
      (segment) =>
        (dualIncome ? isDualTier(segment) : isNonDualTier(segment)) &&
        (shared || /\d\s*%\s*이하/.test(segment)) &&
        !isConditionalTier(segment) &&
        !/\d+인/.test(segment),
    )
  );
}

/** '맞벌이 … 또는 출생자녀 가산', '맞벌이 120% 이하·출산자녀 가산 120% 이하' */
const childOrDual = /맞벌이.*또는.*자녀|맞벌이[^·]*%[^·]*·[^·]*자녀[^·]*%/;

/** 맞벌이라고 적혀 있어도 외벌이 가구에 해당할 수 있는 구간 */
export function mayCoverOneIncome(label: string, size: number, profile: HouseholdProfile) {
  if (joinsOtherGroup(label)) return true;
  const { children, pregnant } = profile.housing_conditions ?? {};
  // 부부 둘뿐인 가구에는 자녀가 없다.
  const isChildless = children
    ? children.length === 0
    : hasPartner(profile.marriage_status) && size <= 2;
  return childOrDual.test(label) && (!isChildless || Boolean(pregnant));
}

/** 우리 가구의 맞벌이 여부로 뺄 수 없는 구간. 외벌이면 맞벌이 구간을, 맞벌이면 외벌이 구간을 뺀다. */
export function mayCoverMyIncomes(label: string, size: number, profile: HouseholdProfile) {
  const dualIncome = profile.housing_conditions?.dualIncome;
  if (dualIncome === false) return !isDualTier(label) || mayCoverOneIncome(label, size, profile);
  return !(dualIncome && isNonDualTier(label));
}

/**
 * '110% 이하(2인 가구 등)'처럼 다른 가구원 수에 맞춘 구간인지. 내 가구원 수의 금액이 함께 있어도
 * 출산자녀 가산처럼 이름에 적지 않은 조건이 있어야 쓰는 금액이다.
 */
export function isMadeForOtherSize(label: string, size: number) {
  const people = label.match(/\((\d+)인\s*가구\s*등\)/)?.[1];
  return people !== undefined && Number(people) !== size;
}

/** 구간 이름에 하나만 적힌 면적 조건. '60㎡ 이하' */
export function areaOf(label: string) {
  const areas = [...label.matchAll(/(\d+(?:\.\d+)?)\s*㎡\s*(이하|초과)/g)];
  if (areas.length !== 1) return null;
  const [, size, bound] = areas[0];
  const limit: AreaLimit = { sizeM2: Number(size), isUpTo: bound === '이하' };
  return { size, name: `${size}㎡ ${bound}`, limit };
}

/** 면적 하나를 경계로 소득 기준이 갈리면 면적별 구간. 아니면 빈 목록 */
export function splitByArea<Tier extends IncomeTier>(tiers: Tier[]) {
  const areas = tiers
    .filter((tier) => tier.monthlyLimitKrwByHouseholdSize)
    .map(({ label }) => areaOf(label));
  const names = [...new Set(areas.map((area) => area?.name))];
  if (new Set(areas.map((area) => area?.size)).size !== 1 || names.length !== 2) return [];
  // 금액 없이 다른 면적을 적은 구간이 있으면 두 면적이 전부가 아니다.
  if (tiers.some(({ label }) => label.includes('㎡') && !names.includes(areaOf(label)?.name)))
    return [];
  return names.flatMap((name) =>
    name
      ? [
          {
            name,
            // 금액도 면적도 없는 구간은 어느 면적에나 해당할 수 있다.
            tiers: tiers.filter(({ label }) => (areaOf(label)?.name ?? name) === name),
          },
        ]
      : [],
  );
}

/** 구간 이름에 적힌 면적 조건 전부 */
const areaText = (label: string) =>
  (label.match(/\d+(?:\.\d+)?\s*㎡\s*(?:이하|초과)?/g) ?? []).join().replace(/\s/g, '');

/** 공급 유형과 순위. '우선공급 1순위' → '1순위,우선' */
const supplyText = (label: string) =>
  [...new Set(label.match(/우선|일반|추첨|특별|\d(?:·\d)*순위/g))].sort().join();

/**
 * 내 가구원 수를 적은 구간이 이 구간을 대신하는지. 맞벌이 여부·면적·공급 유형이 같고 비율이 더
 * 높지 않을 때만이다. 맞벌이와 외벌이를 함께 적은 구간은 알 수 없다.
 */
export const replaces = (named: Omit<IncomeTier, 'source'>, tier: Omit<IncomeTier, 'source'>) =>
  ![named, tier].some(({ label }) => namesBothKinds(label)) &&
  isDualTier(named.label) === isDualTier(tier.label) &&
  areaText(named.label) === areaText(tier.label) &&
  supplyText(named.label) === supplyText(tier.label) &&
  named.basis === tier.basis &&
  named.percent !== null &&
  tier.percent !== null &&
  tier.percent <= named.percent;
