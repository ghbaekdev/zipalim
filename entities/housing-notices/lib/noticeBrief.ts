import { BriefPointLabel } from '../model/housingDetail.ts';
import type { HousingBrief, HousingDetail } from '../model/housingDetail.ts';
import { isText } from './housingDetailValues.ts';

const pointLabels: unknown[] = Object.values(BriefPointLabel);

const listOf = <T>(value: T[] | undefined): T[] => (Array.isArray(value) ? value : []);

/**
 * 없거나 lead·points의 내용이 규격과 다르면 null. 목록 키가 빠졌으면 []로 채운다.
 * points가 2~4개인지는 보지 않는다. 그 검사는 제출할 때 `checkHousingBrief`가 한다.
 */
export function noticeBrief(detail: Pick<HousingDetail, 'brief'>): HousingBrief | null {
  // 저장된 JSON이라 타입대로 다 있다고 믿지 않는다.
  const brief: Partial<HousingBrief> | null | undefined = detail.brief;
  if (!brief || !brief.lead || !isText(brief.lead)) return null;
  const { lead, points } = brief;
  if (!Array.isArray(points) || !points.length) return null;
  if (
    !points.every(
      (point) => pointLabels.includes(point?.label) && isText(point.text) && point.source,
    )
  )
    return null;
  return {
    ...brief,
    lead,
    points,
    questions: listOf(brief.questions),
    selfChecks: listOf(brief.selfChecks),
    contractDepositPercent: brief.contractDepositPercent ?? null,
    priceTiers: listOf(brief.priceTiers),
    supplyTracks: listOf(brief.supplyTracks),
    paymentPlans: listOf(brief.paymentPlans),
    depositOptions: listOf(brief.depositOptions),
    homeSelection: brief.homeSelection ?? null,
    support: listOf(brief.support),
  };
}
