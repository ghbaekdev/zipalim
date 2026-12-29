type Range = { minKrw: number; maxKrw: number; stepKrw: number; minAddedKrw?: number };

/**
 * 슬라이더의 칸. 0이 기본 보증금이고, 한 칸은 전환 단위다. 끝 칸은 한도에 맞춘다.
 * 최소 증액이 있으면 올리는 첫 칸이 그 금액이다.
 */
export function depositSteps(
  depositKrw: number,
  { minKrw, maxKrw, stepKrw, minAddedKrw = 0 }: Range,
) {
  const firstKrw = Math.max(stepKrw, minAddedKrw);
  const roomKrw = maxKrw - depositKrw;
  const addedAt = (step: number) => (step > 0 ? firstKrw + (step - 1) * stepKrw : step * stepKrw);
  return {
    min: 0 - Math.ceil((depositKrw - minKrw) / stepKrw),
    max:
      roomKrw <= 0 || roomKrw < minAddedKrw
        ? 0
        : 1 + Math.ceil(Math.max(0, roomKrw - firstKrw) / stepKrw),
    depositAt: (step: number) => Math.min(maxKrw, Math.max(minKrw, depositKrw + addedAt(step))),
  };
}
