import type { TrackResult } from '@/entities/housing-notices/lib/assessSupplyTracks';

import {
  isProperty,
  TrackVerdict,
} from '../../../entities/housing-notices/lib/assessSupplyTracks.ts';
import { AssessmentStatus } from '../../../entities/housing-notices/model/housingNotice.ts';
import { MatchTone } from '../../../entities/housing-notices/model/noticeMatch.ts';
import type { MatchSummary } from './matchSummary';
import { MatchAction } from './matchSummary.ts';

type Options = {
  /** 공고 전체에 직접 확인할 조건이 있는지 */
  hasSelfChecks?: boolean;
};

const withVerdict = (results: TrackResult[], verdict: TrackVerdict) =>
  results.filter((result) => result.verdict === verdict);

/** 공급 유형마다 비교한 결과의 결론. 유형끼리 함께 신청할 수 있는지는 말하지 않는다. */
export function trackSummary(
  results: TrackResult[],
  { hasSelfChecks = false }: Options = {},
): Pick<MatchSummary, 'tone' | 'title' | 'description' | 'headline'> {
  const fits = withVerdict(results, TrackVerdict.FITS);
  const checks = withVerdict(results, TrackVerdict.CHECK);
  const closed = results.filter(({ isClosed }) => isClosed);

  if (fits.length) {
    const remains =
      hasSelfChecks ||
      fits.some(({ track }) => track.assetLabels.some((label) => isProperty({ label })));
    return conclusion(
      MatchTone.GOOD,
      `${fits.length}개 유형에 신청할 수 있어 보여요`,
      [
        checks.length
          ? `확인할 유형도 ${checks.length}개 있어요.`
          : '유형마다 기준을 따로 비교했어요.',
        ...(remains ? ['직접 확인할 조건이 남아 있어요.'] : []),
      ].join(' '),
    );
  }
  if (checks.length)
    return conclusion(
      MatchTone.CHECK,
      `확인할 유형이 ${checks.length}개 있어요`,
      '유형마다 무엇을 확인해야 하는지 볼 수 있어요.',
    );
  if (results.length > 0 && closed.length === results.length)
    return conclusion(
      MatchTone.BLOCKED,
      '접수가 끝난 유형만 남았어요',
      '더 신청할 수 있는 유형이 없어요.',
    );
  return conclusion(
    MatchTone.BLOCKED,
    '맞는 공급 유형이 없어요',
    closed.length
      ? '접수가 남은 유형 중에는 내 조건에 맞는 것이 없어요.'
      : '유형마다 필요한 조건을 아래에서 볼 수 있어요.',
  );
}

const conclusion = (tone: MatchTone, title: string, description: string) => ({
  tone,
  title,
  description,
  headline: title,
});

/** 결론에 맞는 버튼 하나. 확인할 유형만 남았으면 입력할 수 있는 조건을 먼저 권한다. */
export function trackAction(results: TrackResult[], upcoming: boolean): MatchSummary['action'] {
  if (withVerdict(results, TrackVerdict.FITS).length)
    return upcoming ? { kind: MatchAction.ALERT } : null;
  const checks = withVerdict(results, TrackVerdict.CHECK);
  if (!checks.length) return { kind: MatchAction.OTHERS };
  const unknowns = checks.flatMap(({ items }) =>
    items.filter(({ status }) => status === AssessmentStatus.UNKNOWN),
  );
  const askable = unknowns.find(({ missing }) => missing);
  if (askable) return { kind: MatchAction.INPUT, item: askable };
  return unknowns.length ? { kind: MatchAction.SOURCE, item: unknowns[0] } : null;
}
