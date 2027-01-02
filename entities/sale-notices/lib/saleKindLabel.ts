import { SaleKind } from '../model/types.ts';

/** 카드에 쓰는 분양 유형. '민영'만 쓰면 분양인지 알기 어렵다. */
export const saleKindLabel = (kind: SaleKind) => (kind === SaleKind.PRIVATE ? '민영분양' : kind);
