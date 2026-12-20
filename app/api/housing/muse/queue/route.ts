import { getHousingQueueInput } from '@/entities/housing-notices/api/getHousingQueueInput';
import { getMuseTaskInstructions } from '@/entities/housing-notices/api/getMuseTaskInstructions';
import {
  downloadableHousingDocuments,
  housingDocumentVersion,
} from '@/entities/housing-notices/lib/housingDocuments';
import {
  housingDailyLimit,
  selectHousingQueue,
} from '@/entities/housing-notices/lib/selectHousingQueue';

import { museFailure, museResponse, rejectMuseRequest } from '../_lib/museRequest';

/**
 * Muse 예약이 읽는 대기 목록. 작업 지시문을 함께 보내 예약을 다시 걸지 않고 규격을 고친다.
 * 밀린 공고를 손으로 처리할 때는 `?all=1`로 하루 상한 없이 받는다.
 */
export async function GET(request: Request) {
  const rejected = rejectMuseRequest(request);
  if (rejected) return rejected;
  const all = new URL(request.url).searchParams.get('all') === '1';
  try {
    const [instructions, input] = await Promise.all([
      getMuseTaskInstructions(),
      getHousingQueueInput(),
    ]);
    return museResponse({
      instructions,
      submitUrl: new URL('/api/housing/muse/results', request.url).href,
      notices: selectHousingQueue({
        ...input,
        limit: all
          ? Infinity
          : housingDailyLimit(process.env.HOUSING_DAILY_LIMIT) - input.publishedToday,
      }).map((notice) => ({
        slug: notice.slug,
        documentVersion: housingDocumentVersion(notice),
        title: notice.title,
        supplier: notice.supplier,
        kind: notice.kind,
        supplyType: notice.supplyType,
        announceDate: notice.announceDate,
        officialUrl: notice.resolvedOfficialUrl ?? notice.officialUrl,
        documents: downloadableHousingDocuments(notice),
      })),
    });
  } catch (error) {
    return museFailure(error);
  }
}
