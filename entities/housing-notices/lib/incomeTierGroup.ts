import { HousingTarget } from '../model/housingDetail.ts';

/** 구간 이름에 적힌 계층. 저장한 조건으로 알 수 없는 계층은 null */
type Group = HousingTarget | null;
export type InGroup = (target: HousingTarget) => boolean | null;

const groupNames: [RegExp, Group][] = [
  [/(?<!예비\s*)신혼/, HousingTarget.NEWLYWED],
  [/예비\s*(?:신혼|부부)/, HousingTarget.ENGAGED],
  [/신생아/, HousingTarget.NEWBORN],
  [/다자녀/, HousingTarget.MULTI_CHILD],
  [/청년/, HousingTarget.YOUTH],
  [/대학생/, HousingTarget.STUDENT],
  [/고령자/, HousingTarget.SENIOR],
  [/수급|차상위/, HousingTarget.LOW_INCOME],
  [
    /한부모|장애인|노부모|생애최초|국가유공자|보훈|북한이탈|아동복지시설|자립준비|철거민|주거약자|기관추천|중장년|유자녀|세대통합|만료주택|주택유형/,
    null,
  ],
  [/(?<!도시\s*)근로자|만\s*\d+\s*세/, null],
];
const joint = /·|,|\/|및|또는|[과와](?=\s)/;

/** 가운뎃점으로 쓰는 다른 글자를 `·`로 맞춘다. */
export const withPlainDots = (label: string) => label.replace(/[ㆍ・]/g, '·');
export const withoutNotes = (label: string) => label.replace(/\([^)]*\)/g, '');

/** '청년 매입임대', '청년 창업특화주택'처럼 계층 이름이 들어 있는 주택 이름 */
const housingNames = /(?:청년|신혼부부)\s*(?:안심\s*주택|매입\s*임대|전세\s*임대|[가-힣]*주택)/g;

/** 모든 구간이 함께 쓰는 주택 이름. 구간을 나누는 말이 아니라 공고 이름이다. */
export function sharedHousingName(labels: string[]) {
  const [name, ...others] = labels.map((label) => withoutNotes(label).match(housingNames)?.[0]);
  return name?.endsWith('주택') && others.every((other) => other === name) ? name : undefined;
}

/** 구간의 대상을 적은 부분. 괄호 안의 설명은 대상이 아니고, 주택 이름만으로는 대상을 알 수 없다. */
const subjectOf = (label: string, noticeName?: string) =>
  withoutNotes(label)
    .replace(/자립준비\s*청년/g, '자립준비')
    .replace(housingNames, (name) => (name === noticeName ? '' : '주택유형 '))
    .trim();

const groupsOf = (text: string) =>
  groupNames.flatMap(([name, group]) => (name.test(text) ? [group] : []));

/** `·`나 '또는'으로 나눈 조각마다 적힌 계층 */
const groupsByPart = (text: string) =>
  text
    .split(joint)
    .map(groupsOf)
    .filter((groups) => groups.length > 0);

/** '우선공급(장애인) 70%'처럼 공급 단계 뒤의 괄호에만 적힌 계층 */
const groupsInNotes = (label: string) =>
  [...label.matchAll(/(?:공급|우선|추첨|순위)\s*\(([^)]*)\)/g)].flatMap(([, note]) =>
    groupsByPart(note),
  );

/** 이 중 하나에 해당하면 되는 계층. 한 조각에 여럿이면 모두 맞아야 한다. */
function alternativesOf(label: string, noticeName?: string) {
  const named = groupsByPart(subjectOf(label, noticeName));
  return named.length ? named : groupsInNotes(label);
}

/** 구간 이름에 적힌 계층 중 저장한 조건으로 판별할 수 있는 것 */
export const namedTargets = (label: string) =>
  alternativesOf(label)
    .flat()
    .filter((group) => group !== null);

/** '신혼부부 제외', '청년 외'처럼 대상을 빼는 말이 있는지. '맞벌이 아님'은 맞벌이 여부로 따로 본다. */
const excludesGroup = (label: string) =>
  /제외|아닌|아님|이외|외(?=[\s,·)]|$)/.test(
    label.replace(
      /(?:맞벌이|외벌이|홑벌이)(?:\s*(?:가구|부부|세대))?(?:가|는)?\s*(?:아님|아닌|제외)?/g,
      '',
    ),
  );

/** 일반공급의 단계 중 신생아만의 것이 아닌 단계가 있는지. '신생아 우선공급·우선공급' */
const hasOpenStage = (subject: string) =>
  subject.startsWith('일반공급') &&
  subject.split('·').some((part) => !part.includes('신생아') && /공급|우선|추첨|순위/.test(part));

/**
 * 이 구간이 확실히 우리 가구에도 열려 있는지. 적힌 계층 중 하나에 해당하거나 계층을 적지 않았을 때다.
 * '생애최초 일반공급'의 일반공급은 생애최초 안의 단계지만, 일반공급으로 시작하면 누구나 신청한다.
 */
export function isOpenTo(label: string, inGroup: InGroup, noticeName?: string) {
  if (excludesGroup(label)) return false;
  const subject = subjectOf(label, noticeName);
  if (hasOpenStage(subject) && !groupsInNotes(label).length) return true;
  const alternatives = alternativesOf(label, noticeName);
  // 어느 특별공급인지 적지 않은 구간은 누구에게나 열려 있지 않다.
  if (!alternatives.length) return !subject.includes('특별공급');
  return alternatives.some((groups) => groups.every((group) => group !== null && inGroup(group)));
}

const couples: Group[] = [HousingTarget.NEWLYWED, HousingTarget.ENGAGED];
const namesOtherGroup = (text: string) => groupsOf(text).some((group) => !couples.includes(group));

/**
 * '대학생·맞벌이 신혼부부', '맞벌이 신혼부부·청년', '일반공급 및 맞벌이'처럼 맞벌이가 아닌 가구도 대상일 수
 * 있는지. 틀리면 부적합이 되므로 괄호 안까지 넓게 본다.
 */
export function joinsOtherGroup(label: string) {
  const text = label.replace(/[()]/g, ' ');
  if (/(?:및|또는)\s*맞벌이/.test(text)) return true;
  const before = text.match(/^(.*)(?:·|,|\/|[과와]\s)\s*맞벌이/)?.[1] ?? '';
  const [, ...after] = text.slice(text.indexOf('맞벌이')).split(joint);
  return namesOtherGroup(before) || after.some(namesOtherGroup);
}
