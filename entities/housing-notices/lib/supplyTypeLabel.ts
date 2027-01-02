/** 카드에 쓰는 주택 유형. '행복주택(신혼희망)', '청년안심주택(민간임대)'의 괄호는 좁은 카드에서 줄을 넘긴다. */
export const supplyTypeLabel = (supplyType: string) => supplyType.replace(/\(.*\)$/, '');
