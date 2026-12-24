/** 화면이 바뀐 뒤 키보드와 화면 읽기 프로그램도 따라오도록 카드 제목으로 포커스를 옮긴다. */
export function focusHeading(cardId: string, options?: FocusOptions) {
  const heading = document.getElementById(`${cardId}-heading`);
  if (!heading) return;
  heading.tabIndex = -1;
  heading.focus(options);
}
