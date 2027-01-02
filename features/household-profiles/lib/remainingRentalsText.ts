/** 조건 입력 화면의 공고 수 한 줄. 확인이 필요한 공고도 세므로 '맞는 공고'라고 하지 않는다. */
export function remainingRentalsText(count: number | null, hasRegions: boolean) {
  if (count === null) return null;
  if (count) return `지금까지 답으로 남은 임대 공고 ${count}건`;
  // 좁은 휴대폰에서도 한 줄에 들어가야 버튼이 밀리지 않는다.
  return `남은 임대 공고가 없어요.${hasRegions ? ' 희망 지역을 넓혀 보세요.' : ''}`;
}
