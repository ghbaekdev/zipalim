# 공고 상세 개선 2단계: 머리·묶음·탭·배치 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `/housing/[slug]`를 핵심 숫자 → 요약 → 내 조건 → 질문별 묶음 순서로 다시 짜고, 새 자료 없이 되는 공고 유형별 규칙을 넣는다.

**Architecture:** 공고의 상태(`noticeState`)를 먼저 정하고, 숫자·묶음·금액·일정은 순수 함수로 만들어 서버 컴포넌트가 그린다. 내 조건에 따라 바뀌는 것(머리 한 줄과 숫자, 내 조건 카드, 집 찾기)만 `Suspense` 안에 둔다. 접는 내용은 `<details>`로 첫 HTML에 넣는다.

**Tech Stack:** Next.js 16, React Compiler, Tailwind, `node --test`. 새 패키지 없음.

**Spec:** `docs/superpowers/specs/2026-12-24-notice-detail-redesign-design.md`
**시안:** https://claude.ai/artifact/6UTe7rr7tjRCNrCHfspW8h 의 `Detail-A-*`, `Multi-*`, `Kind-Single`, `Kind-Closed`, `Kind-Old`

## Global Constraints

[1단계의 Global Constraints](2026-12-24-notice-detail-1-match.md#global-constraints)를 그대로 따른다. 더해서:

- 1단계가 `main`에 들어간 뒤 `feat/notice-detail-layout` 브랜치에서 시작한다.
- 본문 순서는 모든 사람에게 같다. 조건에 따라 자리가 바뀌는 것은 집 찾기와 내 조건 카드뿐이고, 둘은 하나의 `Suspense` 안에 있다.
- 공고문 문장은 고치지 않는다. 섹션 `source` 링크는 접힌 섹션마다 남긴다.
- 기존 주소 `#detail-<섹션>`, `#housing-match`, `#home-finder`, `#housing-support`를 유지한다.
- `brief`는 아직 없다. 요약 카드는 `summary`를 쓴다.

## Review Focus

- 접힌 섹션을 가리키는 주소(`#detail-moveIn`)로 바로 들어옴 → 접힌 칸이 열리고 그 자리로 이동 (Task 3 브라우저).
- 같은 단지·면적에 같은 구간 이름의 줄이 여러 개이고 구간끼리 줄 수가 다름 → 합치지 않고 그대로 (Task 1 테스트).
- 마감일이 오늘인 공고 → `D-DAY`이고 마감으로 보지 않음. 마감 시각이 지난 뒤에만 마감 화면 (Task 4 테스트).
- 일정 문구 `8.19(수)부터 별도 공지 시까지 매주 수요일` → 지난 일정으로 접지 않음 (Task 4 테스트).
- 비슷한 공고가 하나도 없거나 목록을 읽지 못함 → 빈 카드 없이 목록 링크만 (Task 7 테스트·브라우저).

---

### Task 1: 같은 집 합치기와 호수 합계

**Files:**

- Create: `entities/housing-notices/lib/mergeTieredUnits.ts`
- Modify: `features/home-finder/lib/toFinderHomes.ts`, `features/home-finder/model/homeFinder.ts`
- Test: `entities/housing-notices/lib/mergeTieredUnits.test.mjs`, `features/home-finder/lib/toFinderHomes.test.mjs`

**Interfaces:**

- Produces:

```ts
export type PriceTierAmount = { supplyType: string; depositKrw: number | null; monthlyRentKrw: number | null };
/** tiers가 비어 있으면 금액이 하나인 집. 있으면 금액 낮은 순이고 depositKrw·monthlyRentKrw는 첫 구간의 값 */
export type NoticeUnit = HousingLocationUnit & { tiers: PriceTierAmount[] };
export type NoticePlace = Omit<HousingLocation, 'units'> & { units: NoticeUnit[] };
mergeTieredUnits(locations: HousingLocation[]): NoticePlace[]
/** 하나라도 모르거나 합계가 recruitUnits보다 크면 null */
totalUnits(places: NoticePlace[], recruitUnits: number | null): number | null
// homeFinder.ts
FinderHome에 tiers: PriceTierAmount[] 추가. toFinderHomes(places: NoticePlace[], geocoded)
```

규칙: 한 주소 안에서 `houseType`과 `exclusiveAreaM2`가 같은 줄을 `supplyType`별로 나눈다. 다음을 모두 만족할 때만 각 이름의 i번째 줄끼리 합친다.

- 이름이 둘 이상이고, 모든 이름이 `/소득\s*\d+\s*%|\d\s*순위|시세\s*\d+\s*%/`에 맞는다.
- 이름마다 `HousingTarget` 값과 `주거약자`·`무장애`·`일반공급`·`우선공급`·`특별공급`이 들어 있는지를 비교했을 때 모두 같다.
- 이름끼리 줄 수가 같고, i번째 줄의 호수도 같다.

- [ ] **Step 1: 실패하는 테스트.**
  - `소득 80% 이하 · 시중시세 70%`와 `소득 80% 초과 · 시중시세 80%`가 한 주소에 3줄씩 → 3채, 첫 집 `tiers`는 `[{…277446000}, {…317081000}]`(`lh-2015122300021157`의 강남역삼동 엔트라움).
  - `청년 1순위 · 시중시세 40%`와 `청년 2·3순위 · 시중시세 50%`는 합친다.
  - 합치지 않음: `청년`/`신혼부부`, `그 외(소득 70% 이하) · 시중시세 40%`/`수급자·지원대상 한부모가족·차상위계층 · 시중시세 30%`, `청년 특별공급`/`청년 일반공급`, 줄 수가 3과 2, 호수가 1과 2.
  - 입력을 바꾸지 않는다. `totalUnits`는 153호 → 153, 하나가 null → null, 합계 306·모집 153 → null.
- [ ] **Step 2:** `node --test entities/housing-notices/lib/mergeTieredUnits.test.mjs features/home-finder/lib/*.test.mjs` → FAIL.
- [ ] **Step 3:** 구현하고 `NoticeHomeFinder`가 합친 목록을 넘기게 한다. 전환 계산기의 `findRentUnit`은 첫 구간의 금액으로 찾으므로 그대로 동작한다.
- [ ] **Step 4:** 같은 명령 → PASS.
- [ ] **Step 5:** `git commit -m "feat(housing): count a home once when only its price tier differs"`

---

### Task 2: 핵심 숫자와 면적별 금액

**Files:**

- Create: `widgets/housing-notice-details/lib/noticeFigures.ts`, `areaPrices.ts`
- Test: 같은 폴더의 `noticeFigures.test.mjs`, `areaPrices.test.mjs`

**Interfaces:**

- Consumes: `NoticePlace`, `totalUnits`, `formatKrw`, `depositRange`·`convertedRent`(`entities/housing-notices/lib/convertRent.ts`)
- Produces:

```ts
export type Figure = { label: string; value: string };
noticeFigures(facts: HousingFacts, places: NoticePlace[]): Figure[]      // 최대 4개
export type AreaPrice = {
  label: string;                 // '46㎡'. 소수점 아래를 버린다
  units: number | null;
  price: string;                 // '1억 650만원 ~ 1억 1,550만원' 또는 '보증금 …' 한 줄
  rent: string | null;
  bar: { base: { depositKrw: number; rentKrw: number }; max: { depositKrw: number; rentKrw: number } } | null;
};
export type PriceTable =
  | { kind: 'areas'; rows: AreaPrice[] }
  | { kind: 'places'; places: { name: string; rows: AreaPrice[] }[] }    // 단지 2~4곳
  | { kind: 'homes'; homes: { name: string; area: string | null; price: string; maxPrice: string | null }[] }
  | null;
areaPrices(detail: HousingDetail, places: NoticePlace[]): PriceTable
```

규칙:

- 임대는 `보증금`(전세는 `전세금`), `월세`, `면적`, `모집`이고 월세가 0이면 `없음`이다. 분양은 `분양가`, `면적`, `모집`이다. 단위는 임대 `호`, 분양 `세대`다.
- 금액은 `places`의 가장 낮은 값을 먼저 쓰고 없으면 `facts.costs`를 쓴다. 최저와 최고가 같으면 `부터`를 붙이지 않는다. 면적은 소수점 아래를 버려 `46~55㎡`, 같으면 `84㎡`다. 단지가 5곳 이상이면 모집은 `87개 단지 · 823호`다. 모르는 값의 칸은 뺀다.
- `homes`: `recruitUnits`가 1~5이고 모든 줄의 호수와 금액을 알며 합계가 같을 때. 이름은 주택형에 호수가 있으면 그 이름(`502호`), 없으면 단지 이름이다. 가격은 `보증금 3,150만원, 월 44만 4,300원`. `maxDepositKrw`는 다른 집이 아니라 `maxPrice`(`최대로 바꾸면 보증금 …, 월 …`)다.
- `bar`: 월세 공고이고 모든 면적 줄이 금액 하나, `maxDepositKrw`, `conversion.increase`를 가질 때만 모든 줄에 넣는다. 하나라도 빠지면 모두 null이다.
- 집 찾기가 나오는 공고(`isHomeFinderTarget`)와 단지·금액이 없는 공고는 `null`이다.

- [ ] **Step 1: 실패하는 테스트.** `rent-21681` 모양(46㎡ 30호 1억 9,960만/79만 8,400원, 55㎡ 312호)은 숫자 4개 `1억 9,960만원부터 · 79만 8,400원부터 · 46~55㎡ · 342호`, 막대의 첫 줄 최대 보증금은 2억 9,460만원 / 한 면적에 금액이 둘이면 `최저 ~ 최고`이고 `bar`가 모두 null / 분양은 마이너스옵션이 `costs.salePriceMinKrw`에 섞여 더 낮아도 `units`의 최저가 / 한 집 공고(`sh-312053` 모양)는 `부터`가 없고 `kind: 'homes'` / 6호면 `areas` / 단지 2곳은 `places` / 소득 구간이 있는 집은 최저 구간부터 최고 구간까지의 범위 / 금액·면적·호수가 모두 null이면 `[]`와 `null`.
- [ ] **Step 2:** `node --test widgets/housing-notice-details/lib/*.test.mjs` → FAIL.
- [ ] **Step 3:** 구현한다.
- [ ] **Step 4:** 같은 명령 → PASS.
- [ ] **Step 5:** `git commit -m "feat(housing): work out key figures and prices by area"`

---

### Task 3: 질문별 묶음과 접힌 섹션

**Files:**

- Create: `widgets/housing-notice-details/lib/questionGroups.ts`, `eligibilityPoints.ts`
- Create: `widgets/housing-notice-details/ui/QuestionGroups.tsx`, `FoldedSection.tsx`, `DetailBlock.tsx`(지금 `HousingDetailSections`에서 옮긴다), `AreaPriceList.tsx`, `shared/ui/OpenHashTarget.tsx`
- Test: `widgets/housing-notice-details/lib/questionGroups.test.mjs`, `eligibilityPoints.test.mjs`

**Interfaces:**

- Consumes: `areaPrices`
- Produces:

```ts
export const QuestionId = {
  WHO: 'question-who', HOME: 'question-home', STAY: 'question-stay',
  WHEN: 'question-when', PREPARE: 'question-prepare', PITFALLS: 'question-pitfalls',
} as const;
export type QuestionGroup = {
  id: QuestionId; title: string; tab: string;
  shown: { section: HousingSection; blocks: HousingBlock[] }[];   // 항상 보이는 본문
  folded: { section: HousingSection; blocks: HousingBlock[] }[];  // 접는 본문
  pitfalls: { tag: string | null; text: string }[];               // PITFALLS만. 앞 3개
};
/** contact는 묶음에 넣지 않고 따로 돌려준다 */
questionGroups(sections: HousingSection[]): { groups: QuestionGroup[]; contact: HousingSection | null }
eligibilityPoints(facts: HousingFacts): { label: string; value: string }[]
```

| `id`     | 제목                       | `tab`       | 보이는 것                       | 접는 것                                    |
| -------- | -------------------------- | ----------- | ------------------------------- | ------------------------------------------ |
| WHO      | `누가 신청할 수 있나요?`   | `자격 기준` | `eligibilityPoints`             | `eligibility`, `incomeAssets`, `selection` |
| HOME     | `어떤 집이고, 얼마인가요?` | `집과 금액` | `areaPrices`, 위치, 전환 계산기 | `overview`, `units`, `costs`               |
| STAY     | `얼마나 살 수 있나요?`     | `거주 기간` | `residencePeriod`의 첫 블록     | `residencePeriod`의 나머지                 |
| WHEN     | `언제 무엇을 하나요?`      | `일정`      | `schedule` 전체                 | `howToApply`, `moveIn`                     |
| PREPARE  | `무엇을 준비하나요?`       | `서류`      | `documents`의 첫 표까지         | `documents`의 나머지                       |
| PITFALLS | `놓치면 안 되는 것`        | `주의할 점` | 앞 3개                          | `pitfalls`의 나머지, `notes`               |

한 섹션이 보이는 쪽과 접는 쪽으로 나뉘면 `detail-<id>`는 보이는 쪽에 한 번만 붙인다. 주의 사항의 나머지 줄은 `나머지 N가지 모두 보기`다.

- [ ] **Step 1: 실패하는 테스트.**
  - 14개 섹션에 서로 다른 블록을 넣고 `shown`·`folded`·`pitfalls`·`contact`를 모두 모으면 모든 블록과 목록 항목이 정확히 한 번씩 나온다.
  - `residencePeriod`, `documents`, `pitfalls`, `notes`가 없으면 그 묶음이 없다. `notes`만 있으면 PITFALLS가 있고 `pitfalls`는 `[]`다. 섹션이 하나뿐이어도 동작한다.
  - 서류 블록이 `[text, table, table]`이면 앞 둘을 보여준다. 표가 없으면 모두 보여준다.
  - `[자격] 1세대 1주택…` → `{ tag: '자격', text: '1세대 1주택…' }`. 머리말이 없으면 `tag: null`. 목록이 2개뿐이면 접는 것이 없다. 목록이 아닌 블록은 접는 쪽에 남는다.
  - `eligibilityPoints`: 무주택·혼인·소득·총자산·청약통장·나이를 `세대원 모두 무주택`, `7년 이내 (예비부부 가능)`, `가구원 수와 맞벌이에 따라 달라요`, `3억 4,500만원 이하부터`, `필요해요`, `만 19세 이상 만 39세 이하`로 적는다. null이거나 요건이 없으면 줄을 뺀다.
- [ ] **Step 2:** `node --test widgets/housing-notice-details/lib/*.test.mjs` → FAIL.
- [ ] **Step 3:** 함수와 화면을 만든다. `FoldedSection`은 서버에서 그리는 `<details id>`이고 `summary` 안의 제목은 `h3`, 원문 링크는 `summary` 밖 본문 첫 줄에 둔다. 일정의 날짜는 제목 아래 줄이다.
- [ ] **Step 4: `OpenHashTarget`.** 처음 열 때와 `hashchange`에서 주소의 id를 찾아 그 요소와 모든 조상 `details`를 열고 `scrollIntoView`한다. 같은 주소를 다시 누를 때도 열리게 문서의 `a[href^="#"]` 클릭을 함께 듣는다.
- [ ] **Step 5:** `node --test widgets/housing-notice-details/lib/*.test.mjs && pnpm exec tsc --noEmit` → PASS.
- [ ] **Step 6:** `git commit -m "feat(housing): group notice sections by the question they answer"`

---

### Task 4: 공고 상태·기간·지난 일정

**Files:**

- Create: `entities/housing-notices/lib/noticeState.ts`, `noticePeriod.ts`, `scheduleSteps.ts`
- Test: 같은 폴더의 `noticeState.test.mjs`, `noticePeriod.test.mjs`, `scheduleSteps.test.mjs`

**Interfaces:**

- Produces:

```ts
export const NoticeState = {
  ACTIVE: 'active', PREPARING: 'preparing', NOT_COVERED: 'notCovered', LOAD_FAILED: 'loadFailed',
  CANCELLED: 'cancelled', CORRECTING: 'correcting', CLOSED: 'closed', LIKELY_CLOSED: 'likelyClosed',
} as const;
noticeState(input: { notice: MyhomeCatalogItem; detail: HousingDetail | null | undefined; loadFailed: boolean; now: number }): NoticeState
isRollingNotice(notice: MyhomeCatalogItem, detail?: HousingDetail | null): boolean
noticePeriod(notice, detail, now): { text: string; badge: string | null }
splitSteps(items: StepItem[], today: string): { past: StepItem[]; rest: StepItem[] }
readLastDate(when: string): string | null     // 확실히 읽히면 마지막 날짜 YYYY-MM-DD
```

규칙:

- 판단 순서: 취소 → 정정 중 → 마감 → 마감 추정 → 불러오기 실패 → 상세 있으면 `ACTIVE` → `isHousingDetailTarget`이면 `PREPARING` → `NOT_COVERED`. 마감은 `housingApplicationStatus`가 `접수 종료`다.
- 마감 추정: 접수 시작과 마감을 모두 모르고, 공고일이 60일을 넘었고, 선착순이 아니다.
- 선착순: 상세가 있고 `application.closesAt`이 null이며, 제목·공급 유형·`schedule`·`howToApply` 문구에 `선착순`이 있다. 카탈로그의 `endsOn`은 목록 게시 기한일 수 있어 화면의 마감일로 쓰지 않는다(`sale-1434`는 2027-04-30). 이 표시만 바꾸고 `housingApplicationStatus`는 고치지 않는다.
- 기간: 일반 공고는 `formatHousingPeriod`와 배지 `D-4`/`D-DAY`(접수 전이면 시작일, 접수 중이면 마감일 기준)다. 선착순은 `2026.08.12(수)부터 · 마감일 없음`, 배지 `선착순`이다. 모르면 `확인 필요`, 배지 없음.
- `readLastDate`는 `2026. 12. 21.(월) 10:00~2026. 12. 23.(수) 16:00`, `2026.12.5.(토) ~ 12.18.(금)`, `‘27.05.18.(화)`를 읽는다. 연도 없는 뒤 날짜는 앞 날짜의 연도를 잇는다. 일이 없는 달, 연도 없는 첫 날짜, `부터`로 열린 기간, `매주`, `별도`, `개별`, `순차`가 있으면 null이다. `이후`는 그 날짜로 읽는다. 오늘보다 앞이면 지난 일정이다.

- [ ] **Step 1: 실패하는 테스트.** 위 규칙의 예시를 그대로 단언한다. 더해서 `sh-308944`(공고일 2026-08-21, 접수일 없음)는 2026-12-24에 `LIKELY_CLOSED`, 2026-10-01에는 아니다. 마감이 `2026-12-16T16:00`이면 15:59에는 `ACTIVE`와 `D-DAY`, 16:01에는 `CLOSED`다. 상세가 있는 지방 임대는 `ACTIVE`, 없으면 `NOT_COVERED`다. `1차 2027.10.19, 2차 2028.5.19`의 마지막 날짜는 `2028-05-19`다.
- [ ] **Step 2:** `node --test entities/housing-notices/lib/*.test.mjs` → FAIL.
- [ ] **Step 3:** 구현한다.
- [ ] **Step 4:** 같은 명령 → PASS.
- [ ] **Step 5:** `git commit -m "feat(housing): tell apart open, closed, cancelled and unsummarized notices"`

---

### Task 5: 머리·요약·탭과 새 배치

**Files:**

- Create: `widgets/housing-notice-details/ui/NoticeHero.tsx`, `NoticeSummaryCard.tsx`, `NoticeStateCard.tsx`, `NoticeActions.tsx`, `shared/ui/PageTabs.tsx`, `shared/lib/useCurrentSection.ts`
- Modify: `views/housing-notices/ui/HousingNoticeCatalogView.tsx`, `app/housing/[slug]/page.tsx`, `app/globals.css`, `widgets/housing-notice-details/lib/housingDetailToc.ts`, `middleAdIndex.ts`, `shared/ui/PageToc.tsx`(훅만 옮기고 화면은 그대로)
- Delete: `widgets/housing-notice-details/ui/HousingDetailSections.tsx`, `lib/detailExtras.ts`
- Test: `widgets/housing-notice-details/lib/housingDetailToc.test.mjs`, `middleAdIndex.test.mjs`

**Interfaces:**

- Consumes: Task 1~4, 1단계의 `matchSummary().headline`
- Produces:

```ts
useCurrentSection(ids: string[], offset?: number): string | undefined   // PageToc에서 옮긴다. offset 기본값은 지금과 같다
PageTabs({ label, items }: { label: string; items: { id: string; label: string }[] })
housingDetailToc(groups: QuestionGroup[], options: { homeFinder: boolean }): { id: string; label: string }[]
middleAdIndex(groups: QuestionGroup[]): number
```

- [ ] **Step 1: 실패하는 테스트.** 탭은 `요약, 집 찾기(있을 때), 자격 기준, 집과 금액, 거주 기간, 일정, 서류, 주의할 점` 순서이고 없는 묶음은 빠진다. 광고는 STAY 뒤, STAY가 없으면 PREPARE 뒤, 묶음이 4개 미만이거나 둘 다 없으면 `-1`이다.
- [ ] **Step 2:** `node --test widgets/housing-notice-details/lib/*.test.mjs` → FAIL. 두 함수를 고친 뒤 PASS.
- [ ] **Step 3: 배치.** `globals.css`에 `hub-notice`(최대 74rem)를 더한다. 바깥에서부터 세 덩어리다.
  1. 머리 줄: `lg:grid-cols-[minmax(0,1fr)_21.5rem]`. 왼쪽 `NoticeHero`, 오른쪽 `NoticeActions`(신청·원문·지도·캘린더). 좁은 화면에서는 버튼이 머리 아래에 온다.
  2. `PageTabs`: 본문 전체 폭의 흰 막대, `lg` 이상에서만 `sticky top-0`. 격자 안에 넣으면 그 칸에서만 고정되므로 격자 밖에 둔다. 현재 항목은 `bg-hub-filter-blue-surface text-hub-blue-ink`와 `aria-current="location"`이다. 섹션의 `scroll-margin-top`은 막대 높이만큼 더한다.
  3. 본문: 같은 두 칸 격자에 `grid-template-areas: "summary match" "finder match" "rest match"`, 행은 `auto auto 1fr`. 내 조건 카드는 오른쪽에서 `sticky`다. 좁은 화면은 DOM 순서를 따르고 DOM은 요약 → (집 찾기·내 조건) → 나머지다.
- [ ] **Step 4: 머리.** 상태 칩, 기관·유형·지역, 제목(`h1`), 신청 기간과 배지, `noticeFigures`, 내 조건 한 줄(좁은 화면에서만, `#housing-match`로 이동). 조건이 없으면 `우리 집도 신청할 수 있는지 확인하기`다. 제목에 `정정`이 있으면 위에 `정정 공고` 칩을 붙인다(`documentRevision`은 정정이 아닌 공고에도 있어 쓰지 않는다). 전체 공급 지역과 연결된 공고 링크는 지금처럼 남긴다. 한 줄은 조건을 읽으므로 자체 `Suspense`에 둔다.
- [ ] **Step 5: 요약과 상태 카드.** 요약 제목은 `AI 요약`, 본문은 `summary`, 아래에 `AI가 공고문을 읽고 정리했어요. 최종 조건은 공고문에서 확인해 주세요.`다. id는 `detail-summary`다. 상세가 없는 상태는 `NoticeStateCard`가 맡는다.

| 상태          | 제목                                         | 본문                                                            | 주 버튼          |
| ------------- | -------------------------------------------- | --------------------------------------------------------------- | ---------------- |
| `PREPARING`   | `공고문을 정리하고 있어요`                   | `금액, 신청 자격, 필요한 서류는 공식 공고문에서 확인해 주세요.` | `공식 공고 보기` |
| `NOT_COVERED` | `이 지역 임대 공고는 요약을 제공하지 않아요` | 위와 같음                                                       | `공식 공고 보기` |
| `CANCELLED`   | `취소된 공고예요`                            | `신청을 받지 않아요.`                                           | `다른 공고 보기` |
| `CORRECTING`  | `공고가 바뀌었어요`                          | `최신 내용은 공식 공고에서 확인해 주세요.`                      | `공식 공고 보기` |
| `LOAD_FAILED` | `공고 상세를 불러오지 못했어요`              | `새로고침해 주세요.`                                            | `공식 공고 보기` |

수도권 밖 분양은 정리 대상이므로 `NOT_COVERED`가 되지 않는다. 취소 공고는 기간·배지·내 조건 카드·저장 알림을 뺀다. 상세가 없는 공고에는 탭과 광고가 없다.

- [ ] **Step 6: 나머지.** `unresolved`는 마지막 묶음 뒤, 그다음 주거비 지원, 문의처다. 전환 계산기와 위치 미리보기는 HOME 묶음 안에 둔다. 옆 광고(`DETAIL_RAIL`)는 새 칸 바깥에 겹치지 않게 놓고, 들어갈 폭이 없으면 `min-[…]` 기준을 올린다. JSON-LD는 바꾸지 않는다.
- [ ] **Step 7:** 전체 점검과 `pnpm build` → PASS.
- [ ] **Step 8: 첫 HTML.** `pnpm start`로 띄우고 `curl -s localhost:3000/housing/rent-21681`의 결과에 14개 섹션 제목과 각 섹션의 마지막 문장이 모두 있고 `h1`이 하나다.
- [ ] **Step 9: 브라우저.** `rent-21681`, `rent-21693`, `sale-1539`, `sale-1434`, `rent-21700`을 390·768·1280·1440px로 본다. 가로 스크롤이 없고, 키보드로 탭과 접힌 칸을 열 수 있고, `#detail-moveIn`으로 들어가면 열린다. `/housing/sales/<id>`와 이용 가이드의 화면이 `main`과 같다.
- [ ] **Step 10:** `docs/architecture.md`와 `docs/patterns.md`의 공고 상세 설명을 고치고 `git commit -m "feat(housing): lead the notice page with figures, summary and my match"`

---

### Task 6: 여러 단지 공고의 집 찾기

**Files:**

- Create: `features/home-finder/lib/supplyGroups.ts`, `features/home-finder/ui/SupplyPicker.tsx`
- Modify: `features/home-finder/model/homeFinder.ts`, `useHomeFinder.ts`, `ui/HomeFinderCard.tsx`, `ConvertibleHomeFinder.tsx`, `HomeList.tsx`, `lib/filterHomes.ts`, `app/housing/[slug]/page.tsx`, `views/housing-notices/ui/HousingNoticeCatalogView.tsx`
- Test: `features/home-finder/lib/supplyGroups.test.mjs`, `filterHomes.test.mjs`

**Interfaces:**

- Consumes: `FinderHome`, `labelClasses`(1단계), `HouseholdProfile`
- Produces:

```ts
export const FinderMode = { SUPPLY: 'supply', NEWLYWED: 'newlywed', PLAIN: 'plain' } as const;
export type SupplyGroup = {
  id: string; label: string; types: string[]; placeCount: number; units: number | null;
  minPriceKrw: number | null; note: string | null;
};
export type FinderPlan = { mode: FinderMode; homes: FinderHome[]; groups: SupplyGroup[]; excluded: { units: number | null } | null };
finderPlan(homes: FinderHome[], targets: HousingTarget[], basis: PriceBasis): FinderPlan
mySupplyGroup(plan: FinderPlan, profile: HouseholdProfile | null, asOf: string): SupplyGroup | null
groupFigures(group: SupplyGroup, homes: FinderHome[], basis: PriceBasis): Figure[]
export const MoveIn = { NEW: 'new', WAITLIST: 'waitlist' } as const;
moveInOf(supplyType: string): MoveIn | null          // '신규공급' → NEW, '재공급(예비)' → WAITLIST
```

규칙:

- `NEWLYWED`: `targetGroups`가 신혼부부·예비신혼부부뿐이다. `SUPPLY`: 모든 유형 이름에 대상 계층이 하나씩만 분명히 있다(`계층`, `소득있음`, `소득無` 같은 덧말은 뗀다). 그 밖은 `PLAIN`이고 유형 이름을 그대로 쓴다. 소득 구간이나 순위로 합쳐진 집(`tiers`)만 있는 공고도 `PLAIN`이다.
- `청년 소득있음`과 `청년 소득없음`은 `청년`으로 묶고 소득없음 집만 남긴다. `note`는 `소득이 없을 때 금액이에요. 소득이 있으면 조금 더 비싸요.`다.
- 내 유형: 기혼 7년 이내나 예비부부는 `신혼부부`, 1단계의 계층 확정 규칙으로 청년·대학생·고령자. 맞는 묶음이 정확히 하나일 때만 돌려준다.
- 이름에 `주거약자`나 `무장애`가 있는 집은 기본 목록에서 빼고 `주거약자용 N호는 뺐어요`(모르면 `주거약자용 집은 뺐어요`)를 적는다. 남는 집이 없으면 빼지 않는다.
- 희망 지역은 거르지 않고, 정렬 값이 같은지와 상관없이 앞에 둔다. 사용자가 정렬을 바꾸면 그 정렬만 따른다. 1단계의 면적별 소득 기준에서 일부 면적만 맞으면 그 면적을 희망 지역보다 먼저 둔다.

- [ ] **Step 1: 실패하는 테스트.** 유형 이름과 결과를 운영 값으로 단언한다.
  - `sh-315316`(`청년 소득있음·청년 소득없음·고령자·신혼부부·대학생·주거급여수급자`) → `SUPPLY`, 묶음 5개. 신혼부부 묶음은 15개 단지. 호수를 하나라도 모르면 `units: null`.
  - `sh-315160` → `NEWLYWED`, `신규공급 일반`은 NEW, `재공급(예비) 일반`은 WAITLIST, 주거약자는 빠진다. `sh-315155` → `PLAIN`. `lh-2015122300021157` → `PLAIN`.
  - `rent-21656`처럼 `신혼부부`와 `신혼부부·한부모가족`이 함께 있으면 `mySupplyGroup`은 null이다. 조건이 없거나 혼인신고일을 모르면 null이다.
  - 희망 지역이 강서구면 강서구 집이 앞에 오고 집 수는 그대로다.
- [ ] **Step 2:** `node --test features/home-finder/lib/*.test.mjs` → FAIL. 구현한 뒤 PASS.
- [ ] **Step 3: 카드.** 처음에 3곳을 보여주고 `나머지 N개 집 보기`로 편다. 예산·면적·지역·그래프는 `예산·면적·지역으로 고르기`로 접는다. `NEWLYWED`와 `PLAIN`은 예산을 펼쳐 두고 처음 값은 `전체`다.
  - `SUPPLY`에서 내 유형이 있으면 제목 `내가 고를 수 있는 집`, `내 조건에 맞춰 신혼부부 집을 먼저 골랐어요.`, `다른 유형도 보기`. 없으면 목록 대신 `SupplyPicker`: `어떤 유형으로 신청하나요?`, `유형마다 고를 수 있는 집과 금액이 달라요.`, 줄마다 `신혼부부 · 15개 단지 · 월 41만 4,000원부터`.
  - `NEWLYWED`는 `모두 신혼부부용이에요. 예산부터 골라보세요.`와 `언제 들어갈 수 있는 집인가요?`(`전체`·`신규 입주`·`예비입주자`).
  - 결과가 없으면 `이 공고의 {신규 입주} 집은 {4억 1,808만원}부터예요. 예산을 올려 보세요.`를 기존 제안 위에 적는다.
  - `tiers`가 있는 집은 구간마다 이름과 금액을 한 줄씩 적고, 걸러 낼 때는 가장 낮은 금액을 쓴다.
- [ ] **Step 4: 순서와 머리 숫자.** `page.tsx`에서 내 조건 카드와 집 찾기를 하나의 서버 컴포넌트 `NoticeMatchAndFinder`로 묶는다. 조건이 있으면 내 조건 → 집 찾기, 없으면 집 찾기 → 잠긴 카드다. 조건을 읽지 못하면 오류 문장 뒤에 집 찾기를 둔다. 내 유형이 있으면 머리 숫자를 `groupFigures`로 바꾸고 `신혼부부 집`이라고 적는다. 이 숫자는 전체 숫자를 fallback으로 둔 `Suspense` 안에 있고, 칸 수가 같아 밀리지 않는다.
- [ ] **Step 5:** 전체 점검 → PASS.
- [ ] **Step 6: 브라우저.** `sh-315316`(조건 있음·없음), `sh-315160`, `sh-315155`, `lh-2015122300021157`(93채, 153호)을 390px와 1440px로 본다. 집을 전환 계산기로 넘기는 버튼이 `rent-21658`에서 동작한다.
- [ ] **Step 7:** `2026-12-22-notice-home-finder-design.md`의 "내 조건으로 미리 고르기는 하지 않는다"에 공급 유형은 예외라고 적고 `git commit -m "feat(home-finder): start from the supply type that fits my household"`

---

### Task 7: 비슷한 공고, 마감 공고, 부부가 신청할 수 없는 공고

**Files:**

- Create: `features/similar-notices/lib/similarNotices.ts`, `nextEdition.ts`, `features/similar-notices/ui/SimilarNoticeList.tsx`
- Create: `entities/housing-notices/lib/coupleAccess.ts`, `widgets/housing-notice-details/ui/ClosedNoticeCard.tsx`, `SinglesOnlyCard.tsx`
- Modify: `app/housing/[slug]/page.tsx`, `views/housing-notices/ui/HousingNoticeCatalogView.tsx`, `docs/architecture.md`
- Test: `features/similar-notices/lib/similarNotices.test.mjs`, `nextEdition.test.mjs`, `entities/housing-notices/lib/coupleAccess.test.mjs`

**Interfaces:**

- Consumes: `NoticeState`, `noticePeriod`, `splitSteps`, `assessHousingNotice`, `getMyhomeCatalog`, `getHousingDetails`
- Produces:

```ts
export type SimilarNotice = { href: string; title: string; meta: string; price: string | null; badge: string | null };
similarNotices(input: {
  current: { slug: string; kind: MyhomeKind; regions: string[]; targets: HousingTarget[] };
  catalog: MyhomeCatalogItem[]; details: HousingDetailRow[];
  profile: HouseholdProfile | null; forCouple: boolean; now: number;
}): SimilarNotice[]                       // 최대 3개
nextEdition(current: MyhomeCatalogItem, catalog: MyhomeCatalogItem[], now: number): MyhomeCatalogItem | null
export const CoupleAccess = { BLOCKED: 'blocked', ENGAGED: 'engaged', NOTE: 'note' } as const;
coupleAccess(facts: HousingFacts | undefined, profile: HouseholdProfile | null): CoupleAccess | null
```

규칙:

- 후보는 접수 중·예정이고 취소·정정 중·중복이 아닌 다른 공고다. 저장한 조건으로 부적합이면 빼고, `forCouple`이면 `unmarriedRequired`가 true인 공고도 뺀다.
- 정렬은 대상 계층이 겹침 → 시군구가 같음, 시도가 같음 → 임대·분양이 같음 → 마감이 빠름이다. 계층도 지역도 겹치지 않으면 넣지 않는다.
- `nextEdition`은 기관이 같고, 제목에서 `제N차`·`N차`·연도·괄호 속 날짜·공백을 뺀 값이 같고, 공고일이 더 늦고, 접수 중·예정인 공고가 정확히 하나일 때만 돌려준다. 회차가 없는 제목은 연결하지 않는다.
- `coupleAccess`는 `unmarriedRequired`가 true일 때만 값이 있다. 기혼 → `BLOCKED`, 예비 → `ENGAGED`, 조건 없음 → `NOTE`, 그 밖 → null.

- [ ] **Step 1: 실패하는 테스트.** 정렬 순서와 최대 3개, 부적합 제외, 자기 자신과 마감 공고 제외, 빈 결과 `[]`를 단언한다. `제8차 장기전세주택2(미리내집) 입주자 모집 공고(2026. 8. 21.)` → 9차를 찾고, 후보가 둘이거나 기관이 다르면 null이다. `coupleAccess` 네 갈래와 `unmarriedRequired`가 null·false일 때 null을 단언한다.
- [ ] **Step 2:** `node --test features/similar-notices/lib/*.test.mjs entities/housing-notices/lib/coupleAccess.test.mjs` → FAIL. 구현한 뒤 PASS.
- [ ] **Step 3: 마감 화면.** 기간 자리에 `신청이 끝난 공고예요`와 지난 기간, 주 버튼 `지금 신청할 수 있는 공고`(임대 `/housing`, 분양 `/housing/sales`). 이어서 `지금 신청할 수 있는 비슷한 공고`, `이 공고에 신청하셨나요?`와 `splitSteps`의 남은 일정(확실히 읽힌 앞으로의 날짜가 있을 때만), 요약, `지난 공고 내용 보기` 안에 접은 묶음 전체다. 배지·신청·알림·내 조건 카드·집 찾기·전환 계산기는 뺀다. 제목은 묶음 그대로 쓴다.
- [ ] **Step 4: 마감 추정.** `신청이 끝났을 가능성이 커요`, `2026.8.21에 나온 공고예요. 정확한 접수일은 공식 공고에서 확인하세요.`, 주 버튼 `공식 공고 보기`. `nextEdition`이 있으면 `새 공고가 나왔어요` 카드를 비슷한 공고 앞에 둔다. 마감 화면에도 같은 카드를 쓴다.
- [ ] **Step 5: 미혼 공고.**
  - `BLOCKED`: 머리 바로 아래 `부부는 신청할 수 없는 공고예요`, `공고일 현재 미혼인 사람만 신청할 수 있어요.`, `부부가 신청할 수 있는 공고 보기`, 비슷한 공고. 내 조건 카드 자리를 이 카드가 대신하고, 신청 버튼은 `다른 공고 보기`가 된다. 묶음은 `공고 내용 보기` 안에 접는다.
  - `ENGAGED`: 내 조건 카드 안에 `입주 전에 혼인하면 자격이 달라질 수 있어요.`와 자격 섹션 원문 링크.
  - `NOTE`: 요약 앞에 `미혼만 신청할 수 있어요` 한 줄. 접지 않는다.
  - 본문은 조건을 기다리지 않는다. `BLOCKED`에서 본문을 접는 것은 `Suspense` 안의 작은 클라이언트 컴포넌트가 이미 그려진 `details`를 닫는 방식으로 하고, 주소에 `#detail-`이 있으면 닫지 않는다.
- [ ] **Step 6:** 목록을 읽지 못하거나 결과가 `[]`이면 카드 대신 `신청할 수 있는 공고 모두 보기` 링크만 보인다. `docs/architecture.md`의 도메인 표에 `similar-notices`를 더한다. 전체 점검 → PASS.
- [ ] **Step 7: 브라우저.** `sh-308944`, 마감된 `lh-2015122300021157`, `lh-2015122300021160`(기혼·예비·조건 없음), 취소 공고 하나를 본다. 로컬에서 `requestTime`을 잠시 2026-12-10으로 고정해 접수 전 모습도 보고 되돌린다.
- [ ] **Step 8:** `git commit -m "feat(housing): point closed and singles-only notices to ones that are open"`

---

### Task 8: 운영 자료로 전체 확인

**Files:**

- Create: `widgets/housing-notice-details/lib/homeSelectionNote.ts`, `homeSelectionNote.test.mjs`
- Modify: `widgets/housing-notice-details/ui/QuestionGroups.tsx`

- [ ] **Step 1: 고를 집이 없는 공고.** `homeSelectionNote(detail): string | null`은 `locations`가 비었거나 모든 집의 금액이 null이면 `공고문에 집 목록이 없어요`, 아니면 null이다. 이때 금액 칸, 지도 버튼, 전환 계산기를 뺀다(이유 구분은 4단계). 테스트는 `[]`, `undefined`, `units: []`, 금액 하나 있음의 네 경우다. FAIL → 구현 → PASS.
- [ ] **Step 2:** 스크래치 스크립트로 운영 DB의 상세 전체(2026-12-24 기준 86건)를 읽기 전용으로 읽어 `mergeTieredUnits`, `noticeFigures`, `areaPrices`, `questionGroups`, `finderPlan`을 돌린다. 예외, `NaN`, `undefined`, 빈 묶음, 빠진 블록이 0건이어야 한다. 숫자의 최저 금액이 `facts.costs`의 최저와 다른 공고는 표로 뽑아 원문을 본다.
- [ ] **Step 3:** 찾은 문제는 해당 Task의 테스트에 사례를 더하고 고친다.
- [ ] **Step 4:** 전체 점검과 `pnpm build` → PASS. `rent-21681`의 1440px 비로그인 페이지 높이를 재어 전(13,154px)과 비교해 사용자에게 알린다.
- [ ] **Step 5:** `git commit -m "feat(housing): say so when a notice lists no homes"`
