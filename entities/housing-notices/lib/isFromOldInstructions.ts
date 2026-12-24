import { SubmissionOutcome } from './selectHousingQueue.ts';

/**
 * `brief`가 생기기 전 지시문으로 쓴 결과. 정리하는 도중에 배포되면 온다.
 * 거절로 세면 세 번 만에 공고가 대기 목록에서 빠지므로, 기록하지 않고 다시 받게 한다.
 * 키가 있는데 값이 틀렸으면(null 포함) 지금 지시문으로 쓴 결과다.
 */
export function isFromOldInstructions(outcome: SubmissionOutcome, result: object) {
  return outcome === SubmissionOutcome.ACCEPT && !('brief' in result);
}
