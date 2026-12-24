import { HousingTarget } from '../model/housingDetail.ts';

/** 구간 이름에 적힌 계층. 저장한 조건으로 알 수 없는 계층은 null */
type Group = HousingTarget | null;
export type InGroup = (target: HousingTarget) => boolean | null;

const groupNames: [RegExp, Group][] = [
  [/신혼/, HousingTarget.NEWLYWED],
  [/신생아/, HousingTarget.NEWBORN],
  [/다자녀/, HousingTarget.MULTI_CHILD],
  [/청년/, HousingTarget.YOUTH],
  [/대학생/, HousingTarget.STUDENT],
  [/고령자/, HousingTarget.SENIOR],
  [
    /한부모|장애인|노부모|생애최초|국가유공자|북한이탈주민|아동복지시설|자립준비|기관추천|중장년|세대통합|만료주택/,
    null,
  ],
];
/** 계층 이름이 들어 있지만 그 계층을 가리키지 않는 말. '청년 창업특화주택' */
const housingNames = /(?:청년|신혼부부)\s*(?:안심\s*주택|매입\s*임대|전세\s*임대|[가-힣]*주택)/g;
const joint = /·|,|\/|및|또는/;

export const withoutNotes = (label: string) => label.replace(/\([^)]*\)/g, '');
/** 구간의 대상을 적은 부분. 괄호 안의 설명과 주택 이름은 대상이 아니다. */
const subjectOf = (label: string) =>
  withoutNotes(label)
    .replace(/자립준비\s*청년/g, '자립준비')
    .replace(housingNames, '');

const groupsOf = (text: string) =>
  groupNames.flatMap(([name, group]) => (name.test(text) ? [group] : []));

/** `·`나 '또는'으로 나눈 조각마다 적힌 계층. 한 조각에 여럿이면 모두 맞아야 한다. */
const alternativesOf = (label: string) =>
  subjectOf(label)
    .split(joint)
    .map(groupsOf)
    .filter((groups) => groups.length > 0);

/** 구간 이름에 적힌 계층 중 저장한 조건으로 판별할 수 있는 것 */
export const namedTargets = (label: string) =>
  alternativesOf(label)
    .flat()
    .filter((group) => group !== null);

/**
 * 이 구간이 확실히 우리 가구에도 열려 있는지. 적힌 계층 중 하나에 해당하거나 계층을 적지 않았을 때다.
 * '생애최초 일반공급'의 일반공급은 생애최초 안의 단계지만, 일반공급으로 시작하면 누구나 신청한다.
 */
export function isOpenTo(label: string, inGroup: InGroup) {
  const subject = subjectOf(label).trim();
  if (subject.startsWith('일반공급') && !subject.includes('신생아')) return true;
  const alternatives = alternativesOf(label);
  // 어느 특별공급인지 적지 않은 구간은 누구에게나 열려 있지 않다.
  if (!alternatives.length) return !subject.startsWith('특별공급');
  return alternatives.some((groups) => groups.every((group) => group !== null && inGroup(group)));
}

const namesOtherGroup = (text: string) =>
  groupsOf(text).some((group) => group !== HousingTarget.NEWLYWED);

/** '대학생·맞벌이 신혼부부', '맞벌이 신혼부부·청년'처럼 맞벌이가 아닌 다른 계층도 대상인지 */
export function joinsOtherGroup(label: string) {
  const subject = subjectOf(label);
  const [before, after] = [
    subject.match(/^(.*)(?:·|,|\/|및|또는)\s*맞벌이/)?.[1] ?? '',
    subject.match(
      /맞벌이(?:\s|가구|세대|예비|신혼부부|신혼|부부|·|,|\/|및|또는)*(?:·|,|\/|및|또는)\s*([가-힣]+)/,
    )?.[1] ?? '',
  ];
  return namesOtherGroup(before) || namesOtherGroup(after);
}
