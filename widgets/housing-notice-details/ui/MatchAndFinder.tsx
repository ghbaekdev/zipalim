import type { ReactNode } from 'react';

type Props = {
  /** 내 조건 카드. 마감·취소된 공고면 비운다. */
  match: ReactNode;
  /** 단지가 많은 공고의 집 찾기 카드 */
  finder: ReactNode;
  /** 내 조건 카드를 집 찾기보다 앞에 둘지. 넓은 화면은 카드가 오른쪽 칸에 있어 읽는 순서만 바뀐다. */
  matchFirst: boolean;
};

/** hub-notice-body 안에서 내 조건 카드와 집 찾기가 차지하는 자리 */
export default function MatchAndFinder({ match, finder, matchFirst }: Props) {
  // 카드가 화면보다 길면 카드 안에서 넘겨 본다.
  const matchArea = match && (
    <div
      data-area="match"
      className="min-w-0 empty:hidden lg:sticky lg:top-22 lg:max-h-[calc(100dvh-7rem)] lg:self-start lg:overflow-y-auto lg:rounded-3xl"
    >
      {match}
    </div>
  );
  const finderArea = finder && (
    <div data-area="finder" className="min-w-0">
      {finder}
    </div>
  );
  return matchFirst ? (
    <>
      {matchArea}
      {finderArea}
    </>
  ) : (
    <>
      {finderArea}
      {matchArea}
    </>
  );
}
