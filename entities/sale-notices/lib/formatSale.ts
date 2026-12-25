import type { SaleNotice } from '../model/types';
import { SaleKind } from '../model/types.ts';

/** 52700 → '5.27억', 9800 → '9,800만' */
export function formatManwon(value: number) {
  return value >= 10_000
    ? `${(value / 10_000).toLocaleString('ko-KR', { maximumFractionDigits: 2 })}억`
    : `${value.toLocaleString('ko-KR')}만`;
}

/** '2026-12-02' → '12.02' */
export const formatMonthDay = (date: string) => date.slice(5).replace('-', '.');

type Supply = Pick<SaleNotice, 'kind' | 'houseTypes'>;

export function newlywedUnits({ houseTypes }: Pick<Supply, 'houseTypes'>) {
  return {
    newlywed: houseTypes.reduce((sum, type) => sum + type.newlywedUnits, 0),
    newborn: houseTypes.reduce((sum, type) => sum + type.newbornUnits, 0),
  };
}

export function hasNewlywedSupply(notice: Supply) {
  const { newlywed, newborn } = newlywedUnits(notice);
  return notice.kind === SaleKind.NEWLYWED_TOWN || newlywed + newborn > 0;
}

export function newlywedSupply(notice: Supply) {
  // 신혼희망타운은 전 세대가 대상이라 신혼 특공 칸이 0으로 온다.
  if (notice.kind === SaleKind.NEWLYWED_TOWN) return '전 세대 신혼부부 대상';
  const { newlywed, newborn } = newlywedUnits(notice);
  return (
    [
      newlywed && `신혼부부 특공 ${newlywed.toLocaleString('ko-KR')}세대`,
      newborn && `신생아 특공 ${newborn.toLocaleString('ko-KR')}세대`,
    ]
      .filter(Boolean)
      .join(' · ') || '신혼 특공 없음'
  );
}

/** 정리된 상세에서 청약홈 화면으로 가는 링크. 경쟁 정보는 나온 뒤에만 적는다. */
export function saleLinkLabel({ competition }: Pick<SaleNotice, 'competition'>) {
  return competition ? '청약홈 물량·경쟁 정보 보기' : '청약홈 물량 보기';
}
