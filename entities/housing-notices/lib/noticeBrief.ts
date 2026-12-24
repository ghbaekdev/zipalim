import { BriefPointLabel } from '../model/housingDetail.ts';
import type { HousingBrief, HousingDetail, HousingSource } from '../model/housingDetail.ts';
import { isRecord, isText } from './housingDetailValues.ts';

const pointLabels: unknown[] = Object.values(BriefPointLabel);

const listOf = <T>(value: T[] | undefined): T[] => (Array.isArray(value) ? value : []);

/** 문서와, 쪽이나 시트를 모두 아는 근거 */
const isSource = (value: unknown): value is HousingSource =>
  isRecord(value) &&
  isText(value.documentHash) &&
  ((Number.isInteger(value.page) && Number(value.page) > 0) || isText(value.sheet));

/**
 * 없거나 lead·points의 내용이 규격과 다르면 null. 목록 키가 빠졌으면 []로 채운다.
 * 글이나 근거가 없는 질문과 직접 확인할 조건은 그 항목만 뺀다.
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
    questions: listOf(brief.questions).filter(
      (item) => isText(item?.question) && isText(item.answer) && isSource(item.source),
    ),
    selfChecks: listOf(brief.selfChecks).filter(
      (item) => isText(item?.title) && isText(item.text) && isSource(item.source),
    ),
    contractDepositPercent: brief.contractDepositPercent ?? null,
    priceTiers: listOf(brief.priceTiers),
    supplyTracks: listOf(brief.supplyTracks),
    paymentPlans: listOf(brief.paymentPlans),
    depositOptions: listOf(brief.depositOptions),
    homeSelection: brief.homeSelection ?? null,
    support: listOf(brief.support),
  };
}
