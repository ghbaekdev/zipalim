import { getBenefits } from '@/entities/benefits/api/getBenefits';

import { toErrorResponse } from '@/shared/lib/api/errorResponse';

/** 혜택 목록에서 펼친 한 건의 전체 내용 */
export async function GET(
  _request: Request,
  { params }: RouteContext<'/api/benefits/[serviceId]'>,
) {
  try {
    const { serviceId } = await params;
    const benefit = (await getBenefits()).find(({ service_id }) => service_id === serviceId);
    if (!benefit) return Response.json({ error: '혜택 정보를 찾을 수 없어요.' }, { status: 404 });
    return Response.json(benefit);
  } catch (error) {
    return toErrorResponse(error);
  }
}
