import { connection } from 'next/server';

import { getNewlywedServices } from '@/entities/gov24-services/api/getNewlywedServices';

import { toErrorResponse } from '@/shared/lib/api/errorResponse';

/** 응답이 커서(약 750KB) CDN이 대신 답하게 한다. */
const HEADERS = { 'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=3600' };

export async function GET() {
  // 빌드할 때 공공 API를 부르지 않는다.
  await connection();
  try {
    return Response.json(await getNewlywedServices(), { headers: HEADERS });
  } catch (e) {
    return toErrorResponse(e);
  }
}
