import { toMapListNotice } from '@/features/housing-map/lib/toMapListNotice';
import { MapNoticeStatus } from '@/features/housing-map/model/types';

import { toErrorResponse } from '@/shared/lib/api/errorResponse';

import { readMapNotices } from '../../../../_lib/readMapNotices';
import { requestTime } from '../../../../_lib/requestTime';

/** 지도에서 접수 종료를 고르면 받는 공고. 관심 공고와 내 조건 표시가 있어 캐시하지 않는다. */
export async function GET() {
  try {
    const { notices } = await readMapNotices(await requestTime());
    return Response.json(
      notices.filter(({ status }) => status === MapNoticeStatus.CLOSED).map(toMapListNotice),
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch (error) {
    return toErrorResponse(error);
  }
}
