/**
 * 청약홈에만 있는 민영 분양을 수집 목록에 넣을 때의 slug.
 * 마이홈 번호는 다섯 자리 안팎이고 청약홈 번호는 연도로 시작하는 열 자리라 겹치지 않는다.
 */
export const privateSaleSlug = (id: string) => `sale-${id}`;
