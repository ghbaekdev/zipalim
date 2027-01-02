'use server';

import regions from '@/data/regions.json';
import { revalidatePath } from 'next/cache';

import { getCurrentAccount } from '@/entities/accounts/api/getCurrentAccount';
import { getGuestConditions } from '@/entities/household-profiles/api/getGuestConditions';
import { getHouseholdConditionDraft } from '@/entities/household-profiles/api/getHouseholdConditionDraft';
import { getHouseholdProfile } from '@/entities/household-profiles/api/getHouseholdProfile';
import { writeGuestConditions } from '@/entities/household-profiles/api/writeGuestConditions';
import { writeHouseholdConditionDraft } from '@/entities/household-profiles/api/writeHouseholdConditionDraft';
import type { HouseholdProfile } from '@/entities/household-profiles/model/types';

import {
  type ConditionDraft,
  conditionGroupsFor,
  type ConditionPatch,
  conditionSteps,
  mergeConditionProfile,
  overlayConditionPatch,
  readConditionGroup,
  rebaseConditionDraft,
  reviewStep,
  skipConditionStep,
} from '../lib/conditionDraft';
import { ConditionDraftIntent } from './conditionDraftIntent';
import { countRemainingRentals } from './countRemainingRentals';

type Request = {
  version: string | null;
  requestId: string;
  intent: ConditionDraftIntent;
  step: number;
  /** 로그인하지 않고 연 폼인지. 그동안 로그인 상태가 바뀌었으면 저장하지 않는다. */
  guest?: boolean;
};

type Result =
  | { error: string; conflict?: boolean; signedOut?: boolean }
  | {
      error: null;
      conflict?: never;
      signedOut?: never;
      version?: string | null;
      draft: ConditionDraft | null;
      /** 지금까지 답으로 남은 임대 공고 수. 다음 질문으로 넘어갈 때만 센다. */
      remaining?: number | null;
      preview?: { profile: HouseholdProfile; excluded: string[]; change: ConditionPatch };
    };

const conflict = {
  error: '다른 탭이나 기기에서 조건이 변경됐어요. 최신 조건을 다시 열어 주세요.',
  conflict: true,
} as const;
const unauthorized = {
  error: '로그인이 만료됐어요. 다시 로그인해 주세요.',
  signedOut: true,
} as const;
const signedIn = {
  error: '로그인한 계정의 조건을 다시 열어 주세요.',
  conflict: true,
} as const;
const intents: readonly ConditionDraftIntent[] = Object.values(ConditionDraftIntent);
/** 답을 담고 다음 질문이나 확인 단계로 넘어가는 동작 */
const movingIntents: readonly ConditionDraftIntent[] = [
  ConditionDraftIntent.NEXT,
  ConditionDraftIntent.SKIP,
  ConditionDraftIntent.REVIEW,
];
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function updateConditionDraft(request: Request, form: FormData): Promise<Result> {
  const { intent, version, requestId, step } = request;
  if (
    !uuid.test(requestId) ||
    (version != null && !uuid.test(version)) ||
    !Number.isInteger(step) ||
    !intents.includes(intent)
  ) {
    return { error: '다시 입력해 주세요.' };
  }
  try {
    const account = await getCurrentAccount();
    if (!account && !request.guest) return unauthorized;
    if (account && request.guest) return signedIn;
    // 로그인하지 않았으면 조건과 초안을 DB 대신 이 브라우저의 쿠키에서 읽고 쓴다.
    let current: { version: string | null; draft: ConditionDraft | null };
    let guestProfile: HouseholdProfile | null = null;
    if (account) current = await getHouseholdConditionDraft<ConditionDraft>(account.id);
    else ({ profile: guestProfile, ...current } = await getGuestConditions<ConditionDraft>());
    const moving = movingIntents.includes(intent);
    if (current.version === requestId) {
      return {
        error: null,
        ...current,
        ...(moving && {
          remaining: await countRemainingRentals(
            account ? await getHouseholdProfile(account.id).catch(() => undefined) : guestProfile,
            current.draft,
          ),
        }),
      };
    }
    if (current.version !== version) return conflict;
    const applied =
      intent === ConditionDraftIntent.DISCARD
        ? null
        : account
          ? await getHouseholdProfile(account.id)
          : guestProfile;

    const item =
      intent === ConditionDraftIntent.PREVIEW_ITEM || intent === ConditionDraftIntent.APPLY_ITEM;
    const appliedDraft = current.draft?.patch ?? {};
    const pending = mergeConditionProfile(applied, appliedDraft).profile;
    let draft = current.draft;
    let updated = null;

    if (intent === ConditionDraftIntent.DISCARD) {
      draft = null;
    } else if (intent === ConditionDraftIntent.APPLY) {
      if (!draft || !Object.keys(draft.patch).length)
        return { error: '적용할 조건을 입력해 주세요.' };
      updated = pending;
      draft = null;
    } else {
      const group = conditionGroupsFor(pending).find(({ steps }) => steps[0] === step);
      const steps: readonly number[] = item
        ? conditionSteps(applied).filter(
            (candidate) => candidate === step && candidate !== reviewStep,
          )
        : (group?.steps ?? []);
      if (!steps.length) return { error: '이전 질문의 답변을 확인해 주세요.' };
      let change: ConditionPatch = {};
      if (intent !== ConditionDraftIntent.SKIP) {
        const parsed = readConditionGroup(steps, form, regions, item ? applied : pending);
        if (parsed.error != null) return { error: parsed.error };
        change = parsed.patch;
      }
      if (item) {
        if (!Object.keys(change).length) return { error: '바꾼 답변이 없어요.' };
        const preview = mergeConditionProfile(applied, change);
        const remaining = draft && rebaseConditionDraft(draft.patch, change, preview.profile);
        draft = draft && remaining ? { ...draft, patch: remaining } : null;
        if (intent === ConditionDraftIntent.PREVIEW_ITEM)
          return { error: null, preview: { ...preview, change }, draft };
        updated = preview.profile;
      } else {
        const patch =
          intent === ConditionDraftIntent.SKIP
            ? steps.reduce(skipConditionStep, appliedDraft)
            : overlayConditionPatch(appliedDraft, change);
        const nextStep =
          intent === ConditionDraftIntent.REVIEW
            ? reviewStep
            : (conditionGroupsFor(mergeConditionProfile(applied, patch).profile).find(
                ({ steps }) => steps[0] > step,
              )?.steps[0] ?? reviewStep);
        draft = { patch, nextStep };
      }
    }
    const result = account
      ? await writeHouseholdConditionDraft(version, requestId, draft, updated)
      : await writeGuestConditions(requestId, draft, updated);
    if (result === 'too_large')
      return { error: '조건이 많아 이 브라우저에 담을 수 없어요. 희망 지역을 줄여 주세요.' };
    if (result === 'invalid') return { error: '입력한 조건을 다시 확인해 주세요.' };
    if (result === 'conflict') return conflict;
    if (result === 'unauthorized') return unauthorized;
    if (updated || intent === ConditionDraftIntent.DISCARD) revalidatePath('/my-page');
    if (updated) {
      revalidatePath('/housing');
      revalidatePath('/housing/[slug]', 'page');
      revalidatePath('/benefits/personalized');
    }
    return {
      error: null,
      version: requestId,
      draft,
      ...(moving && { remaining: await countRemainingRentals(applied, draft) }),
    };
  } catch {
    return { error: '조건을 저장하지 못했어요. 다시 시도해 주세요.' };
  }
}
