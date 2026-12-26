# 지도·캘린더 개선 1단계: 같은 조건 결과와 금액 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 지도 목록과 캘린더가 공고 상세와 같은 조건 결과를 갖고, 지도의 금액·면적·날짜 표기가 상세와 같아진다.

**Architecture:** 상세 페이지 안에 있던 판정을 `widgets/housing-notice-details/lib/viewerMatch.ts`로 옮긴다. `app/map`과 `app/calendar`가 `noticeMatches`로 계산한 결과를 `toMapNotices`·`toCalendarNotices`에 넘긴다. 금액 문구는 `toSimilarNotice`에 있던 함수를 `entities`로 옮겨 함께 쓴다.

**Tech Stack:** Next.js 16, React Compiler, Tailwind, `node --test`. 새 패키지 없음.

**Spec:** `docs/superpowers/specs/2026-12-25-map-calendar-redesign-design.md`

**전체 순서:** 1단계(이 문서) → 2단계 캘린더 B → 3단계 지도. 2·3단계의 작업 목록은 끝에 있고, 자세한 계획은 앞 단계가 끝난 코드를 보고 쓴다.

## Global Constraints

- DB 마이그레이션, Muse 지시 변경, 방문할 때의 AI 호출이 없다. 운영 DB에는 쓰지 않는다.
- 공고 상세·분양 상세·공고 목록의 화면은 바뀌지 않는다.
- 구독 달력(`feedEvents`)과 알림(`toAlertNotices`)의 기존 테스트가 고치지 않고 통과한다.
- 금액을 모르면 줄을 뺀다. 추정하지 않는다.
- 색은 기존 `hub-*` 토큰만 쓴다. 누르는 곳은 44px 이상이고, 상태는 색과 함께 글자나 아이콘으로도 알린다.
- `interface`·`enum`·`useMemo`·`useCallback` 금지, 값 비교는 const로 한다. 테스트가 읽는 파일은 상대 경로와 `.ts` 확장자로 가져온다.
- 전체 점검: `node --test $(git ls-files -co --exclude-standard | grep 'test\.mjs$') && pnpm lint && pnpm exec tsc --noEmit && pnpm format:check`

### 스펙을 코드와 맞춰 보고 정한 것

- 출생 자녀의 소득 가산은 이미 `facts.raisesIncomeForBirths`에 들어 있어 `getHousingDetails`를 이 단계에서 바꾸지 않는다. "선착순" 표시는 쓰는 곳이 생기는 2단계에서 더한다.
- `getHousingBriefs`는 여섯 화면이 더 읽으므로 넓히지 않고 지도·캘린더용 조회를 따로 둔다. 2026-12-25에 잰 크기는 요약 37건에 109KB다(원격 캐시 한도 2MB).
- 조건 결과는 공고가 여는 상세 주소로 찾는다. 청약홈 공고도 정리된 상세를 열면 그 상세의 결과를 쓴다.
- `noticePeriod`와 같은 D-day는 선착순 표시가 필요해 2단계에서 두 화면에 함께 넣는다.

## Review Focus

- 특별공급이 끝나고 일반공급만 남은 분양 → 상세와 같이 남은 유형으로 말한다 (Task 1 테스트).
- 기혼인 사람이 미혼 전용 공고를 봄 → 맞지 않음 (Task 1 테스트).
- 정정으로 원문이 바뀐 공고 → 옛 상세로 판정하지 않는다 (Task 2 테스트).
- 지역은 맞지만 소득을 넘는 공고 → "내 조건" 필터에서 빠지고, 결과가 없는 공고는 지금처럼 남는다 (Task 3 테스트).
- 일부 집만 월세가 0원 → 월세를 적지 않는다 (Task 4 테스트).

---

### Task 1: 상세의 판정을 함께 쓸 수 있게 옮기기

**Files:**

- Create: `entities/housing-notices/model/noticeMatch.ts`, `widgets/housing-notice-details/lib/viewerMatch.ts`
- Modify: `widgets/housing-notice-details/lib/matchSummary.ts`, `trackSummary.ts`, `ui/MatchHeadline.tsx`, `ui/MatchResultCard.tsx`, `app/housing/[slug]/page.tsx`
- Test: `widgets/housing-notice-details/lib/viewerMatch.test.mjs`

**Interfaces:**

- Produces:

```ts
// entities/housing-notices/model/noticeMatch.ts
export const MatchTone = { GOOD: 'good', CHECK: 'check', BLOCKED: 'blocked' } as const;
export type NoticeMatch = { tone: MatchTone; headline: string };
// widgets/housing-notice-details/lib/viewerMatch.ts
export type ViewerMatchInput = {
  notice: MyhomeCatalogItem;
  facts: HousingFacts | undefined;
  tracks: SupplyTrack[];
  now: number;
};
assessedOn(notice, now): string
assessForViewer(input, profile): HousingAssessment
tracksForViewer(input, profile | null): TrackMatch[]
/** 상세 머리의 한 줄. 미혼 전용 공고를 기혼이 보면 맞지 않음 */
viewerMatch(input & { upcoming: boolean; hasSelfChecks: boolean }, profile): NoticeMatch
```

- [x] 테스트를 쓴다: 유형이 없으면 `matchSummary`의 `headline`과 같다 / 유형이 있으면 `trackSummary`와 같다 / 특별공급 `closesAt`이 지나고 일반공급만 남으면 "접수 종료" 유형을 세지 않는다 / `unmarriedRequired` 공고를 기혼이 보면 `{ tone: 'blocked', headline: '내 조건과 맞지 않는 항목이 있어요' }`.
- [x] 실패를 확인하고, 페이지의 함수를 옮겨 통과시킨다. 페이지는 새 함수를 불러 쓰고 `MatchHeadline`은 `match: NoticeMatch | null`만 받는다.
- [x] 전체 점검.

### Task 2: 공고 전체의 조건 결과

**Files:**

- Create: `entities/housing-notices/api/getHousingMatchBriefs.ts`, `widgets/housing-notice-details/lib/noticeMatches.ts`
- Test: `widgets/housing-notice-details/lib/noticeMatches.test.mjs`

**Interfaces:**

- Produces:

```ts
export type HousingMatchBriefRow = {
  notice_slug: string;
  document_version: string;
  supplyTracks: SupplyTrack[];
  hasSelfChecks: boolean;
};
getHousingMatchBriefs(): Promise<HousingMatchBriefRow[]>
/** 상세 주소 → 조건 결과. 조건이 없으면 빈 Map */
noticeMatches(input: {
  catalog: MyhomeCatalogItem[];
  facts: HousingDetailRow[];
  briefs: HousingMatchBriefRow[];
  household: HouseholdProfile | null;
  now: number;
}): ReadonlyMap<string, NoticeMatch>
```

저장된 `brief`는 `noticeBrief`를 거친다. 캐시는 `getHousingBriefs`와 같은 두 단계와 태그를 쓴다.

- [x] 테스트를 쓴다: 접수 중·예정만 있다 / 끝난 공고, 취소된 공고, 상세가 없는 공고, `document_version`이 다른 공고는 없다 / 요약 없이 사실만 있어도 있다 / 조건이 없으면 비어 있다.
- [x] 구현하고 통과를 확인한다.

### Task 3: 지도·캘린더에 결과 넣기

**Files:**

- Modify: `features/housing-map/{model/types,lib/toMapNotices,lib/filterMapNotices}.ts`, `features/housing-map/ui/{MapNoticeList,MapNoticePanel}.tsx`, `features/notice-calendar/{model/types,lib/toCalendarNotices,lib/calendarSearchParams}.ts`, `app/map/page.tsx`, `app/calendar/page.tsx`
- Create: `features/housing-map/ui/MatchLine.tsx`
- Test: `toMapNotices.test.mjs`, `filterMapNotices.test.mjs`, `toCalendarNotices.test.mjs`, `calendarSearchParams.test.mjs`

**Interfaces:**

- `toMapNotices`·`toCalendarNotices`의 입력에 `matches?: ReadonlyMap<string, NoticeMatch>`, 결과에 `match: NoticeMatch | null`. 접수가 끝난 공고는 null이다.
- `MapNotice.conditionLabel`은 `regionLabel`로 바꾼다. 결과가 없는 분양에만 "희망 지역 공고"처럼 적는다.
- "내 조건" 필터는 `matchesConditions`이면서 `match?.tone`이 `BLOCKED`가 아닌 공고를 남긴다. `matchesConditions`의 값은 바꾸지 않는다.

- [x] 테스트를 쓰고 실패를 확인한다. 예전 "내 조건에 맞아요" 기대값은 `match`로 바꾼다.
- [x] 구현한다. 줄은 체크·물음표·엑스 아이콘과 `headline`이다.
- [x] 전체 점검. 알림·구독 테스트 파일에 변경이 없는지 `git status`로 본다.

### Task 4: 금액·면적·날짜 문구

**Files:**

- Create: `entities/housing-notices/lib/noticePriceText.ts` (`toSimilarNotice`의 `priceText`를 옮긴다)
- Modify: `features/similar-notices/lib/toSimilarNotice.ts`, `features/housing-map/lib/describeMapNotice.ts`
- Test: `entities/housing-notices/lib/noticePriceText.test.mjs`, `features/housing-map/lib/describeMapNotice.test.mjs`

**Interfaces:**

```ts
/** '보증금 5,000만원부터 · 월 25만원부터'. 모르면 null */
noticePriceText(tenure: HousingTenure, costs: HousingFacts['costs'], places: { units: Amounts[] }[]): string | null
```

| 입력                                           | 결과                                   |
| ---------------------------------------------- | -------------------------------------- |
| 보증금 5,000만·1억 2,600만, 월세 25만·51만     | `보증금 5,000만원부터 · 월 25만원부터` |
| 전세 3억, 월세 0                               | `전세 3억원`                           |
| 면적 59.6, 60.2                                | `59~60㎡`                              |
| 면적 60.1, 60.4                                | `60㎡`                                 |
| 12-28 ~ 12-28                                  | `12. 28.(월) 하루`                     |
| `경기도 과천시 주암동, 63`                     | `과천시 주암동`                        |
| 청약홈 최저 4억 6,762만, 주택형 최고가 5억·7억 | `분양가 4억 6,762만원부터`             |

- [x] 위 표를 테스트로 쓰고 실패를 확인한 뒤 구현한다.
- [x] 전체 점검.

### Task 5: 실제 공고로 확인

- [x] 운영 데이터를 읽기만 해서 여러 조건으로 접수 중·예정 공고 전체를 돌린다. 옮기기 전 상세의 계산(`main`의 코드)과 `noticeMatches`의 문장이 모두 같은지, 지도 목록 문구에 `월 0`, `X~X`가 없는지 본다.
- [x] `pnpm build` 후 상세·지도·캘린더를 열어 화면과 콘솔을 확인한다.

---

## 다음 단계의 작업 목록

**2단계 캘린더 B**

1. 남은 날과 선착순: `getHousingDetails`에 선착순 표시, 지도·캘린더 공고에 상세와 같은 배지
2. 날짜별 목록 계산: 오늘 접수 중, 선착순·상시(60일 초과, 마감 7일 이하는 제외), 앞으로의 날, 지난 날, 유형별 접수일
3. 목록 화면과 필터, 빈 안내, 더 보기
4. 모바일 7일 띠와 펼치는 달력, 데스크톱 작은 달력과 관심 공고 일정
5. 막대와 유형 색 지우기, 서비스 소개·이용 가이드, 상세에서 여는 날짜 확인

**3단계 지도**

1. 핀 문구와 겹침 계산(점으로 줄이기), 맞는 공고·관심 공고 표시
2. 단지 묶음(내 유형 → 신혼부부 → 전체)과 전환
3. 고른 공고 패널: 신청 기간, 대표 숫자, 조건 결과, AI 요약 첫 문장, 단지 목록
4. 단지 카드와 같은 줄 합치기
5. 필터 세 개로 줄이기, 이용 가이드
