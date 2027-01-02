import { revalidateTag } from 'next/cache';
import { after } from 'next/server';

import { geocodeAndSaveAddresses } from '@/entities/geocoded-addresses/api/geocodeAndSaveAddresses';
import { GEOCODED_ADDRESSES_CACHE_TAG } from '@/entities/geocoded-addresses/model/cacheTags';
import { getHousingQueueInput } from '@/entities/housing-notices/api/getHousingQueueInput';
import { publishHousingDetail } from '@/entities/housing-notices/api/publishHousingDetail';
import { recordHousingSubmission } from '@/entities/housing-notices/api/recordHousingSubmission';
import { checkHousingDetail } from '@/entities/housing-notices/lib/checkHousingDetail';
import {
  housingDocuments,
  housingDocumentVersion,
} from '@/entities/housing-notices/lib/housingDocuments';
import { isFromOldInstructions } from '@/entities/housing-notices/lib/isFromOldInstructions';
import {
  countRejections,
  findDetail,
  HOUSING_MAX_REJECTIONS,
  SubmissionOutcome,
  submissionOutcome,
} from '@/entities/housing-notices/lib/selectHousingQueue';
import { HousingCacheTag, housingDetailTag } from '@/entities/housing-notices/model/cacheTags';
import type { HousingDetail } from '@/entities/housing-notices/model/housingDetail';

import { museFailure, museResponse, rejectMuseRequest } from '../_lib/museRequest';

const MAX_BYTES = 1024 * 1024;
/** 응답 뒤에 도는 조회라도 한 공고에서 쿼터를 많이 쓰지 않게 한다. 남은 주소는 매일 동기화가 채운다. */
const GEOCODE_LIMIT = 50;

/** 크기 한도를 넘으면 끝까지 읽지 않고 undefined를 돌려준다. */
async function readBody(request: Request) {
  if (Number(request.headers.get('content-length')) > MAX_BYTES) return undefined;
  if (!request.body) return '';
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (let part = await reader.read(); !part.done; part = await reader.read()) {
    size += part.value.byteLength;
    if (size > MAX_BYTES) {
      await reader.cancel();
      return undefined;
    }
    chunks.push(part.value);
  }
  return Buffer.concat(chunks).toString('utf8');
}

function parseResult(body: string): unknown {
  try {
    // Postgres jsonb는 널 문자를 저장하지 못한다. 깨진 PDF 글자에서 섞여 들어온다.
    return JSON.parse(body.replaceAll('\\u0000', ''));
  } catch {
    return undefined;
  }
}

/** 게시한 공고의 주소를 사전에 채운다. 응답 뒤에 돌고, 실패해도 기록만 한다. */
async function geocodeLocations(slug: string, locations: HousingDetail['locations'] | undefined) {
  try {
    const result = await geocodeAndSaveAddresses(
      (locations ?? []).map(({ address, name }) => ({ address, name })),
      GEOCODE_LIMIT,
    );
    if (!result) return;
    if (result.saved > 0) revalidateTag(GEOCODED_ADDRESSES_CACHE_TAG, { expire: 0 });
    if (result.failed > 0) console.error(`주소 좌표 조회 실패 ${slug}: ${result.failed}건`);
  } catch (error) {
    console.error(`주소 좌표 저장 실패 ${slug}:`, error);
  }
}

/** Muse가 정리한 상세 한 건을 검사해 게시한다. */
export async function POST(request: Request) {
  const rejected = rejectMuseRequest(request);
  if (rejected) return rejected;
  try {
    const body = await readBody(request);
    if (body === undefined) return museResponse({ error: '결과가 1MiB를 넘어요.' }, 413);
    const result = parseResult(body);
    if (!result || typeof result !== 'object' || !('slug' in result))
      return museResponse({ error: 'slug가 있는 JSON 객체를 보내 주세요.' }, 400);

    const input = await getHousingQueueInput();
    const notice = input.notices.find(({ slug }) => slug === result.slug);
    const version = notice && housingDocumentVersion(notice);
    const outcome = submissionOutcome(
      input,
      String(result.slug),
      'documentVersion' in result ? result.documentVersion : undefined,
    );
    if (outcome === SubmissionOutcome.STALE)
      return museResponse(
        { error: 'documentVersion이 지금 원문과 달라요. 다음 대기 목록에서 다시 받아 주세요.' },
        409,
      );
    // 응답을 못 받고 다시 보낸 경우다. 새 시도로 세지 않는다.
    if (outcome === SubmissionOutcome.PUBLISHED) return museResponse({ status: 'published' });
    if (outcome === SubmissionOutcome.CLOSED || !notice || !version)
      return museResponse({ error: '대기 목록에 없는 공고예요.' }, 409);
    if (isFromOldInstructions(outcome, result))
      return museResponse(
        {
          error:
            '지시문이 바뀌었어요. 이 결과는 고쳐서 다시 보내지 말고, 다음 대기 목록에서 새 지시문과 함께 공고를 다시 받아 주세요.',
        },
        409,
      );

    const { errors, warnings } = checkHousingDetail(result, {
      slug: notice.slug,
      announceDate: notice.announceDate,
      documents: housingDocuments(notice),
    });
    const accepted = errors.length === 0;
    if (accepted) {
      await publishHousingDetail(notice, version, result as HousingDetail);
      revalidateTag(HousingCacheTag.DETAILS, { expire: 0 });
      revalidateTag(housingDetailTag(notice.slug), { expire: 0 });
      const { locations } = result as HousingDetail;
      after(() => geocodeLocations(notice.slug, locations));
    }
    await recordHousingSubmission({
      notice_slug: notice.slug,
      document_version: version,
      accepted,
      errors,
      warnings,
    });
    if (accepted) return museResponse({ status: 'published', warnings });
    const detail = findDetail(notice, input.details);
    const attempts = countRejections(notice, input.rejections, detail) + 1;
    return museResponse(
      { status: 'rejected', errors, attemptsLeft: HOUSING_MAX_REJECTIONS - attempts },
      422,
    );
  } catch (error) {
    return museFailure(error);
  }
}
