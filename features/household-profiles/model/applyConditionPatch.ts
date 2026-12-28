import { revalidatePath } from 'next/cache';
import 'server-only';

import { getGuestConditions } from '@/entities/household-profiles/api/getGuestConditions';
import { getHouseholdConditionDraft } from '@/entities/household-profiles/api/getHouseholdConditionDraft';
import { getHouseholdProfile } from '@/entities/household-profiles/api/getHouseholdProfile';
import { writeGuestConditions } from '@/entities/household-profiles/api/writeGuestConditions';
import { writeHouseholdConditionDraft } from '@/entities/household-profiles/api/writeHouseholdConditionDraft';

import {
  type ConditionDraft,
  type ConditionPatch,
  mergeConditionProfile,
  rebaseConditionDraft,
} from '../lib/conditionDraft';

/** 조건 입력 화면 밖에서 받은 답을 내 조건에 더한다. 작성 중이던 초안은 남긴다. 저장했으면 true */
export async function applyConditionPatch(accountId: string | undefined, patch: ConditionPatch) {
  const { profile: applied, version, draft } = await readConditions(accountId);
  const { profile } = mergeConditionProfile(applied, patch);
  const rest = draft && { ...draft, patch: rebaseConditionDraft(draft.patch, patch, profile) };
  const requestId = crypto.randomUUID();
  const result = accountId
    ? await writeHouseholdConditionDraft(version, requestId, rest, profile)
    : await writeGuestConditions(requestId, rest, profile);
  if (result !== 'saved') return false;
  revalidatePath('/my-page');
  revalidatePath('/housing');
  revalidatePath('/housing/[slug]', 'page');
  revalidatePath('/benefits/personalized');
  return true;
}

async function readConditions(accountId: string | undefined) {
  if (!accountId) return getGuestConditions<ConditionDraft>();
  const [profile, current] = await Promise.all([
    getHouseholdProfile(accountId),
    getHouseholdConditionDraft<ConditionDraft>(accountId),
  ]);
  return { profile, ...current };
}
