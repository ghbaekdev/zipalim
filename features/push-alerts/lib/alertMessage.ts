import { AlertKind } from '../../../entities/push-alerts/model/types.ts';
import { daysBetween } from '../../../shared/lib/calendarDate.ts';
import { withUtm } from '../../../shared/lib/withUtm.ts';
import type { PlannedAlert } from '../model/types';
import { formatAlertDate } from './formatAlertDate.ts';

const PUSH_UTM = { source: 'push', medium: 'push' };

export type AlertMessage = { title: string; body: string; url: string; tag: string };

function label(kind: AlertKind, targetOn: string, today: string) {
  if (kind === AlertKind.OPENS) return '접수 시작';
  if (kind === AlertKind.WINNERS) return '당첨자 발표';
  if (kind === AlertKind.MATCHES) return '새 공고';
  const left = daysBetween(today, targetOn);
  return left === 1 ? '내일 마감' : `마감 ${left}일 전`;
}

function singleBody(kind: AlertKind, targetOn: string) {
  if (kind === AlertKind.MATCHES) return '내 조건과 맞는지 확인해 보세요';
  const date = formatAlertDate(targetOn);
  if (kind === AlertKind.OPENS) return `${date}부터 접수해요`;
  if (kind === AlertKind.WINNERS) return `${date} 발표예요. 청약홈에서 확인해 주세요`;
  return `${date} 접수 마감`;
}

/** 알림 한 통의 문구와 눌렀을 때 열 경로 */
export function alertMessage({ kind, items }: PlannedAlert, today: string): AlertMessage {
  const [{ targetOn, notice }] = items;
  const title = `${label(kind, targetOn, today)} · ${notice.title}`;
  const tag = `${kind}-${today}`;
  if (items.length === 1) {
    const url = withUtm(notice.href, PUSH_UTM);
    return { title, body: singleBody(kind, targetOn), url, tag };
  }
  const isMatch = kind === AlertKind.MATCHES;
  return {
    title: `${title} 외 ${items.length - 1}건`,
    body: isMatch ? '캘린더에서 확인해 주세요' : '관심 공고에서 확인해 주세요',
    url: withUtm(isMatch ? '/calendar?conditions=on' : '/my-page?tab=saved', PUSH_UTM),
    tag,
  };
}
