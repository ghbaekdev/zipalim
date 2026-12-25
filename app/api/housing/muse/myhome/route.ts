import { fetchMyhomeSource } from '@/entities/housing-notices/api/fetchMyhomeSource';
import { fetchNoticeList } from '@/entities/housing-notices/api/fetchNoticeList';
import { myhomeSourceUrl } from '@/entities/housing-notices/lib/myhomeSourceUrl';
import { noticeListUrl } from '@/entities/housing-notices/lib/noticeListUrl';

import { museResponse, rejectMuseRequest } from '../_lib/museRequest';

/** 해외 서버에서 열리지 않는 마이홈 공고 화면·첨부와 마이홈·LH 공고 목록을 서울 리전에서 대신 받는다. */
export async function GET(request: Request) {
  const rejected = rejectMuseRequest(request);
  if (rejected) return rejected;
  const address = new URL(request.url).searchParams.get('url');
  const list = noticeListUrl(address);
  const source = list ?? myhomeSourceUrl(address);
  if (!source) return museResponse({ error: '마이홈·LH 공고 주소만 받을 수 있어요.' }, 400);
  try {
    const response = await (list ? fetchNoticeList(list) : fetchMyhomeSource(source));
    if (!response.ok) {
      await response.body?.cancel();
      return museResponse({ error: `공식 출처 HTTP ${response.status}` }, 502);
    }
    return new Response(response.body, {
      headers: {
        'Cache-Control': 'no-store',
        'Content-Type': response.headers.get('content-type') ?? 'application/octet-stream',
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': 'sandbox',
      },
    });
  } catch (error) {
    console.error('공식 출처 대신 받기 실패', error);
    const reason = error instanceof Error ? error.name : 'Error';
    return museResponse({ error: `공식 출처가 응답하지 않아요. (${reason})` }, 502);
  }
}
