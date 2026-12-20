import { trackEvent } from '@/shared/lib/trackEvent';

import type { ConditionDraftIntent } from './conditionDraftIntent';

export type ConditionFlow = {
  /** 조건 입력을 시작한 화면 */
  origin: string;
  guest: boolean;
};

// 답을 저장하면 초안 버전이 바뀌어 폼이 새로 마운트된다. 컴포넌트 상태로는 같은 방문인지 알 수 없어 여기서 기억한다.
let lastStep: string | null = null;
let leaving = false;

function flowParams({ origin, guest }: ConditionFlow) {
  return { origin, guest: String(guest) };
}

/** 단계가 화면에 보였다. 같은 단계를 이어서 보는 동안은 한 번만 보낸다. */
export function trackConditionStepView(flow: ConditionFlow, step: string) {
  if (leaving || lastStep === step) return;
  lastStep = step;
  trackEvent('conditions_step_view', { ...flowParams(flow), step });
}

/** 단계를 넘겼다. 답변 내용은 보내지 않는다. */
export function trackConditionStepDone(
  flow: ConditionFlow,
  step: string,
  action: ConditionDraftIntent,
) {
  trackEvent('conditions_step_done', { ...flowParams(flow), step, action });
}

export function trackConditionsComplete(flow: ConditionFlow) {
  trackEvent('conditions_complete', flowParams(flow));
}

/** 마지막 저장 뒤 다음 화면으로 가기 전에 폼이 첫 단계로 다시 열려도 조회로 세지 않는다. */
export function setConditionFlowLeaving(next: boolean) {
  leaving = next;
}

/** 조건 입력 화면을 떠났다. 다시 들어오면 새 방문으로 센다. */
export function resetConditionFlow() {
  lastStep = null;
  leaving = false;
}
