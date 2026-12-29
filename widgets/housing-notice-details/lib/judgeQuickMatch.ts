import type { HouseholdProfile } from '@/entities/household-profiles/model/types';
import type { AssessmentItem } from '@/entities/housing-notices/model/housingNotice';

import {
  HomeAnswer,
  homeAnswerOf,
  toHomeOwnership,
} from '../../../entities/household-profiles/lib/homeAnswer.ts';
import { parseHousingConditions } from '../../../entities/household-profiles/lib/parseHousingConditions.ts';
import { MarriageStatus } from '../../../entities/household-profiles/model/types.ts';
import { TrackVerdict } from '../../../entities/housing-notices/lib/assessSupplyTracks.ts';
import {
  HousingKindGroup,
  housingKindGroup,
} from '../../../entities/housing-notices/lib/housingKindGroup.ts';
import {
  AssessmentKey,
  AssessmentStatus,
} from '../../../entities/housing-notices/model/housingNotice.ts';
import { MatchTone } from '../../../entities/housing-notices/model/noticeMatch.ts';
import {
  type ConditionPatch,
  homeKeys,
  mergeConditionProfile,
} from '../../../features/household-profiles/lib/conditionDraft.ts';
import type { QuickAnswers, QuickResult, QuickStep } from '../model/quickMatch';
import { QuickQuestion } from '../model/quickMatch.ts';
import { matchSummary } from './matchSummary.ts';
import { trackSummary } from './trackSummary.ts';
import type { ViewerMatchInput } from './viewerMatch';
import { assessForViewer, tracksForViewer, viewerMatch } from './viewerMatch.ts';

export type QuickMatchInput = ViewerMatchInput & { hasSelfChecks: boolean };

const order: readonly QuickQuestion[] = [
  QuickQuestion.HOME,
  QuickQuestion.MARRIAGE,
  QuickQuestion.AGE,
];
const labels: Record<QuickQuestion, string> = {
  [QuickQuestion.HOME]: '무주택',
  [QuickQuestion.MARRIAGE]: '혼인',
  [QuickQuestion.AGE]: '나이',
};
/** 답이 쓰인 비교 항목. 앞에 있는 것을 먼저 보여준다. */
const itemKeys: Record<QuickQuestion, readonly AssessmentKey[]> = {
  [QuickQuestion.HOME]: [AssessmentKey.HOMELESS],
  [QuickQuestion.MARRIAGE]: [AssessmentKey.MARRIAGE, AssessmentKey.TARGET],
  [QuickQuestion.AGE]: [AssessmentKey.AGE],
};

/** 답을 내 조건으로 바꾼다. 보기에 없는 값이 있으면 null */
export function quickPatch({ home, marriage, age }: QuickAnswers): ConditionPatch | null {
  if (home !== undefined && !(Object.values(HomeAnswer) as unknown[]).includes(home)) return null;
  if (marriage !== undefined && !(Object.values(MarriageStatus) as unknown[]).includes(marriage))
    return null;
  const housing = parseHousingConditions({
    ...(home && toHomeOwnership(home)),
    ...(age !== undefined && { applicantBirthYear: age }),
  });
  if (!housing) return null;
  return {
    ...(marriage && { marriage_status: marriage }),
    ...(Object.keys(housing).length > 0 && { housing_conditions: housing }),
  };
}

const profileOf = (base: HouseholdProfile | null, patch: ConditionPatch) =>
  mergeConditionProfile(base, patch).profile;

const withoutQuickAnswers = (base: HouseholdProfile | null) =>
  profileOf(base, {
    marriage_status: null,
    clearHousing: [...homeKeys, 'applicantBirthYear'],
  });

const isOpen = (input: QuickMatchInput, profile: HouseholdProfile) =>
  viewerMatch({ ...input, upcoming: false }, profile).tone === MatchTone.CHECK;

/** 잘 모르겠다고 답한 것도 답이라 다시 묻지 않는다. */
const isAnswered: Record<QuickQuestion, (profile: HouseholdProfile) => boolean> = {
  [QuickQuestion.HOME]: (profile) => homeAnswerOf(profile.housing_conditions) !== null,
  [QuickQuestion.MARRIAGE]: (profile) => profile.marriage_status !== null,
  [QuickQuestion.AGE]: (profile) => profile.housing_conditions?.applicantBirthYear != null,
};
const missingKeys: Record<QuickQuestion, readonly AssessmentItem['missing'][]> = {
  [QuickQuestion.HOME]: homeKeys,
  [QuickQuestion.MARRIAGE]: ['marriage_status'],
  [QuickQuestion.AGE]: ['applicantBirthYear'],
};

/** 다른 질문에 이렇게 답하면 이 질문이 필요해지는지 볼 때 쓰는 답. 나이는 대학생·청년·중장년·고령자 */
const ages = [22, 30, 45, 70];
const guessesAt = (now: number): Record<QuickQuestion, readonly QuickAnswers[]> => ({
  [QuickQuestion.HOME]: [{ home: HomeAnswer.NONE }],
  [QuickQuestion.MARRIAGE]: Object.values(MarriageStatus).map((marriage) => ({ marriage })),
  [QuickQuestion.AGE]: ages.map((age) => ({ age: new Date(now).getFullYear() - age })),
});

/**
 * 지금 조건으로 결론이 나지 않을 때 이 공고에 더 필요한 첫 질문. 물을 것이 없으면 null
 * 나이를 알아야 혼인이 필요한지 정해지는 공고도 있어, 남은 답을 어림으로 채워 보고 필요해질 질문까지 센다.
 */
export function nextQuickStep(
  input: QuickMatchInput,
  base: HouseholdProfile | null,
): QuickStep | null {
  // 민영분양은 이 질문들로 결론이 나지 않는다.
  if (!input.facts || housingKindGroup(input.notice) === HousingKindGroup.PRIVATE_SALE) return null;
  const profile = profileOf(base, {});
  if (!isOpen(input, profile)) return null;
  const guesses = guessesAt(input.now);
  const unanswered = order.filter((question) => !isAnswered[question](profile));
  const questions = unanswered.filter((question) =>
    guessedProfiles(
      guesses,
      profile,
      unanswered.filter((other) => other !== question),
    ).some(
      (guessed) =>
        isOpen(input, guessed) &&
        openItems(input, guessed).some(
          ({ missing }) => missing && missingKeys[question].includes(missing),
        ),
    ),
  );
  return questions.length ? { question: questions[0], remaining: questions.length } : null;
}

/** 질문마다 비워 두거나 어림으로 답한 모든 조합 */
function guessedProfiles(
  guesses: Record<QuickQuestion, readonly QuickAnswers[]>,
  profile: HouseholdProfile,
  questions: readonly QuickQuestion[],
) {
  return questions.reduce<HouseholdProfile[]>(
    (profiles, question) =>
      profiles.flatMap((current) => [
        current,
        ...guesses[question].map((answers) => profileOf(current, quickPatch(answers) ?? {})),
      ]),
    [profile],
  );
}

/** 결론을 정하는 비교 항목. 공급 유형이 있으면 아직 남은 유형의 것만 본다. */
function openItems(input: QuickMatchInput, profile: HouseholdProfile): AssessmentItem[] {
  const tracks = tracksForViewer(input, profile);
  if (!tracks.length)
    return assessForViewer(input, profile).items.filter(({ key }) => key !== AssessmentKey.REGION);
  const open = tracks.filter(
    ({ verdict }) => verdict === TrackVerdict.CHECK || verdict === TrackVerdict.FITS,
  );
  return (open.length ? open : tracks).flatMap(({ items }) => items);
}

/** 답을 더해 다음 질문이나 결과를 정한다. 맞지 않는 답이 나오면 남은 질문을 묻지 않는다. */
export function judgeQuickMatch(
  input: QuickMatchInput,
  base: HouseholdProfile | null,
  answers: QuickAnswers,
  patch: ConditionPatch,
  restarted: boolean,
): { step: QuickStep } | { result: QuickResult } {
  const step = nextQuickStep(input, profileOf(restarted ? withoutQuickAnswers(base) : base, patch));
  if (step) return { step };
  return { result: quickResult(input, profileOf(base, patch), answers) };
}

/** 나이 요건 없이 청년처럼 대상만 적은 공고라, 태어난 해가 대상을 정하는지 */
function ageDecidesTarget(
  input: QuickMatchInput,
  profile: HouseholdProfile,
  open: AssessmentItem[],
) {
  if (open.some(({ key }) => key === AssessmentKey.AGE)) return false;
  const ageless = profileOf(profile, { clearHousing: ['applicantBirthYear'] });
  return openItems(input, ageless).some(
    ({ key, missing }) => key === AssessmentKey.TARGET && missing === 'applicantBirthYear',
  );
}

const ranks = [AssessmentStatus.ELIGIBLE, AssessmentStatus.UNKNOWN, AssessmentStatus.INELIGIBLE];

function quickResult(
  input: QuickMatchInput,
  profile: HouseholdProfile,
  answers: QuickAnswers,
): QuickResult {
  const { tone } = viewerMatch({ ...input, upcoming: false }, profile);
  const open = openItems(input, profile);
  const answered = order.filter((question) => answers[question] !== undefined);
  // 유형마다 결과가 다르면 가장 잘 맞는 유형의 결과를 보여준다.
  const items = answered.flatMap((question) => {
    const byTarget = question === QuickQuestion.AGE && ageDecidesTarget(input, profile, open);
    const keys = byTarget ? [AssessmentKey.TARGET] : itemKeys[question];
    const matched = keys.flatMap((key) => open.filter((item) => item.key === key));
    const best = ranks.flatMap((status) => matched.filter((item) => item.status === status));
    return best.length ? [{ ...best[0], label: labels[question] }] : [];
  });

  if (tone === MatchTone.BLOCKED) {
    // 바로 앞까지는 맞지 않는 것이 없었으므로 마지막 답이 결론을 정했다.
    const last = answered.at(-1);
    return {
      tone,
      title: '이 공고는 신청하기 어려워 보여요',
      description: last
        ? `${labels[last]} 조건이 맞지 않아요.`
        : '내 조건과 맞지 않는 항목이 있어요.',
      items: items.filter(({ status }) => status === AssessmentStatus.INELIGIBLE),
      hasMore: false,
    };
  }
  if (tone === MatchTone.GOOD) {
    const tracks = tracksForViewer(input, profile);
    const { title, description } = tracks.length
      ? trackSummary(tracks, input)
      : matchSummary(assessForViewer(input, profile), { ...input, upcoming: false });
    return { tone, title, description, items, hasMore: false };
  }

  const met = items.filter(({ status }) => status === AssessmentStatus.ELIGIBLE).length;
  const unsure = items.length - met;
  const left = [
    ...new Set(
      open
        .filter(({ status, missing }) => status === AssessmentStatus.UNKNOWN && missing)
        .map(({ label }) => label),
    ),
  ];
  const familyHome = items.find(
    ({ key, status }) => key === AssessmentKey.HOMELESS && status === AssessmentStatus.UNKNOWN,
  );
  return {
    tone,
    title: !met
      ? '확인할 조건이 있어요'
      : unsure
        ? `지금까지 ${met}개 맞고, ${unsure}개는 확인이 필요해요`
        : `지금까지 ${met}개 맞아요`,
    description:
      answers[QuickQuestion.HOME] === HomeAnswer.FAMILY && familyHome
        ? `${familyHome.reason}.`
        : left.length
          ? `${left.slice(0, 3).join('·')}${left.length > 3 ? ` 외 ${left.length - 3}개` : ''} 조건이 남았어요.`
          : '나머지 조건은 공고문에서 확인해 주세요.',
    items,
    hasMore: left.length > 0,
  };
}
