type Section = { id: string; top: number };
type Viewport = {
  height: number;
  /** 아래로 더 내릴 수 있는 거리 */
  remaining: number;
  /** 주소의 #을 뺀 값 */
  hash: string;
  /** 화면 위에서 이만큼 내려온 선을 지난 섹션을 읽는 중으로 본다. */
  offset?: number;
};

const READING_LINE = 96;

/** top은 화면 위 기준이고 sections는 문서 순서다. */
export function currentSection(
  sections: Section[],
  { height, remaining, hash, offset = READING_LINE }: Viewport,
) {
  // 끝의 짧은 섹션들은 화면 위까지 올라오지 못하므로 누른 항목을 먼저 본다.
  if (remaining <= 1) {
    const target = sections.find(({ id }) => id === hash);
    return target && target.top >= 0 && target.top < height ? target.id : sections.at(-1)?.id;
  }
  return (sections.findLast(({ top }) => top <= offset) ?? sections[0])?.id;
}
