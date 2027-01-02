import { getNewlywedServices } from '@/entities/gov24-services/api/getNewlywedServices';
import { getServiceDetail } from '@/entities/gov24-services/api/getServiceDetail';

import { toErrorResponse } from '@/shared/lib/api/errorResponse';

const HEADERS = { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' };

/** 화면 목록에 있는 서비스만 답한다. 아무 ID나 받으면 부를 때마다 공공 API 한도를 쓴다. */
export async function GET(_request: Request, ctx: RouteContext<'/api/gov24/service/[id]'>) {
  const { id } = await ctx.params;
  try {
    const { items } = await getNewlywedServices();
    if (!items.some((item) => item.id === id))
      return Response.json({ error: '서비스를 찾을 수 없어요.' }, { status: 404 });
    return Response.json(await getServiceDetail(id), { headers: HEADERS });
  } catch (e) {
    return toErrorResponse(e);
  }
}
