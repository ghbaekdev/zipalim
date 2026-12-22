type Range = { minKrw: number; maxKrw: number; stepKrw: number };

/** 슬라이더의 칸. 0이 기본 보증금이고, 한 칸은 전환 단위다. 끝 칸은 한도에 맞춘다. */
export function depositSteps(depositKrw: number, { minKrw, maxKrw, stepKrw }: Range) {
  return {
    min: 0 - Math.ceil((depositKrw - minKrw) / stepKrw),
    max: Math.ceil((maxKrw - depositKrw) / stepKrw),
    depositAt: (step: number) => Math.min(maxKrw, Math.max(minKrw, depositKrw + step * stepKrw)),
  };
}
