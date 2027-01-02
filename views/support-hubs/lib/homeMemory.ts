/**
 * 지난번 홈의 모양을 이 브라우저에 적어 두는 이름.
 * 미리 만든 홈은 방문자를 모르므로, 이 값으로 비슷한 모양을 먼저 그려 화면이 밀리지 않게 한다.
 */
export const HomeMemory = {
  /** 저장한 공고 카드가 보였으면 '1' */
  SAVED_CARD: 'zipalim:home-saved-card',
  /** 내 조건 칩이 차지한 높이('29px'). 조건의 내용은 적지 않는다. */
  CONDITIONS_HEIGHT: 'zipalim:home-conditions-height',
} as const;
export type HomeMemory = (typeof HomeMemory)[keyof typeof HomeMemory];

/** 빈 문자열은 기억할 모양이 없다는 뜻이다. */
export function rememberHome(key: HomeMemory, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // 저장소를 막아 둔 브라우저에서는 누구에게나 같은 모양을 먼저 보여준다.
  }
}
