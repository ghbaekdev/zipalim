import 'server-only';

import { serviceKey } from '@/shared/lib/api/dataGoKr';

/**
 * 마이홈·LH 공고 목록을 받는다. 주소는 `noticeListUrl`로 검사한 것만 넘기고 서비스 키는 여기서 붙인다.
 * 수집기의 제한(15초)보다 먼저 끝나야 실패 원인이 전해진다.
 */
export async function fetchNoticeList(list: string): Promise<Response> {
  const url = new URL(list);
  url.searchParams.set('serviceKey', serviceKey());
  return fetch(url, {
    cache: 'no-store',
    redirect: 'manual',
    signal: AbortSignal.timeout(12_000),
  });
}
