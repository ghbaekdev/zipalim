'use server';

import { applyConditionPatch } from '@/features/household-profiles/model/applyConditionPatch';

import { getCurrentAccount } from '@/entities/accounts/api/getCurrentAccount';
import { getViewerHouseholdProfile } from '@/entities/household-profiles/api/getViewerHouseholdProfile';
import { getHousingDetail } from '@/entities/housing-notices/api/getHousingDetail';
import { getMyhomeNotice } from '@/entities/housing-notices/api/getMyhomeNotice';
import { noticeBrief } from '@/entities/housing-notices/lib/noticeBrief';

import { judgeQuickMatch, quickPatch } from '../lib/judgeQuickMatch';
import type { QuickMatchRequest, QuickResult, QuickStep } from './quickMatch';

type Response = { error: string } | { step: QuickStep } | { result: QuickResult; saved: boolean };

const failed = { error: '답을 확인하지 못했어요. 다시 시도해 주세요.' };

/** 공고 상세에서 받은 답으로 다음 질문이나 결과를 준다. 결과가 나오면 그때 한 번 내 조건에 저장한다. */
export async function answerQuickMatch({
  slug,
  answers,
  restarted,
}: QuickMatchRequest): Promise<Response> {
  const patch = quickPatch(answers);
  if (!patch) return { error: '입력한 답을 다시 확인해 주세요.' };
  try {
    const [found, account] = await Promise.all([getMyhomeNotice(slug), getCurrentAccount()]);
    if (!found) return failed;
    const { notice } = found;
    const [row, profile] = await Promise.all([
      getHousingDetail(notice),
      getViewerHouseholdProfile(account?.id),
    ]);
    const detail = row?.result;
    if (!detail) return failed;
    const brief = noticeBrief(detail);
    const judged = judgeQuickMatch(
      {
        notice,
        facts: detail.facts,
        tracks: brief?.supplyTracks ?? [],
        now: Date.now(),
        hasSelfChecks: (brief?.selfChecks ?? []).length > 0,
      },
      profile,
      answers,
      patch,
      restarted === true,
    );
    if ('step' in judged) return judged;
    // 저장하지 못해도 결과는 보여준다.
    const saved = await applyConditionPatch(account?.id, patch).catch(() => false);
    return { ...judged, saved };
  } catch {
    return failed;
  }
}
