# 공고 상세 개선 4단계: 유형별 화면 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `brief`의 유형별 자료로 내 소득의 금액, 특별공급 유형별 자격, 내는 시점별 비용, 보증금 비율, 지원금을 보여준다.

**Architecture:** 유형마다 화면을 따로 만들지 않고, 자료가 있을 때만 해당 카드가 바뀐다. 판정과 계산은 순수 함수, 고르는 상태는 작은 클라이언트 컴포넌트가 갖는다. 자료가 없으면 2·3단계 화면 그대로다.

**Tech Stack:** Next.js 16, React Compiler, Tailwind, `node --test`. 새 패키지 없음.

**Spec:** `docs/superpowers/specs/2026-12-24-notice-detail-redesign-design.md`의 "공고 유형별 규칙"
**시안:** https://claude.ai/artifact/6UTe7rr7tjRCNrCHfspW8h 의 `Kind-Income-*`, `Kind-Special-*`, `Kind-Share`, `Kind-Land`

## Global Constraints

[1단계의 Global Constraints](2026-12-24-notice-detail-1-match.md#global-constraints)를 그대로 따른다. 더해서:

- 3단계가 배포되고 실제 `brief`를 원문과 대조한 뒤 시작한다. 프롬프트의 예시와 실제 값이 다르면 이 계획의 테스트 값을 실제 값으로 바꾼다.
- 모든 화면은 `noticeBrief(detail)`를 거친 값만 읽는다.
- 고르는 버튼으로 숨는 내용도 첫 HTML에 있다(`hidden` 속성).
- 목록·지도·캘린더의 판정은 이 단계에서 바꾸지 않는다.

### 스펙을 풀어 정한 것

- 스펙은 "우리가 묻지 않는 조건이 남으면 확인 필요"라고 하지만, 신혼부부 특별공급에도 `부동산 2억 1,550만원 이하`가 `selfChecks`에 들어가고 시안은 이 유형을 신청 가능으로 센다. 그래서 **`부동산`이 들어간 항목만 남으면 신청 가능으로 세고 직접 확인할 조건에 적는다.** 다른 항목(과거 주택 소유, 소득세 5년 등)이 있으면 확인 필요다.

## Review Focus

- 소득이 정확히 80% 금액과 같음 → "80% 이하" 구간 (Task 1 테스트).
- 가구원 수가 금액표에 없음 → 구간을 추측하지 않고 "둘 다" (Task 1 테스트).
- 특별공급 접수가 끝나고 일반공급만 남음 → 특별공급은 "접수 종료"이고 신청 가능 개수에서 빠지며 D-day는 일반공급 기준 (Task 2 테스트).
- 같은 시점의 금액 중 하나가 null → 합계를 적지 않고 내역만 적음 (Task 4 테스트).
- 비율 선택지가 일부 주택형에만 있음 → 없는 주택형은 기본 금액을 그대로 보여줌 (Task 5 테스트).

---

### Task 1: 내 소득의 금액 구간

**Files:**

- Create: `entities/housing-notices/lib/myPriceTier.ts`, `features/home-finder/ui/TierSwitch.tsx`
- Modify: `features/home-finder/model/useHomeFinder.ts`, `ui/HomeFinderCard.tsx`, `ui/HomeList.tsx`, `widgets/housing-notice-details/lib/noticeFigures.ts`, `app/housing/[slug]/page.tsx`
- Test: `entities/housing-notices/lib/myPriceTier.test.mjs`, `widgets/housing-notice-details/lib/noticeFigures.test.mjs`

**Interfaces:**

- Consumes: `PriceTier`, `NoticeUnit.tiers`, `FinderHome.tiers`
- Produces:

```ts
export type MyPriceTier = { supplyType: string; label: string; limitKrw: number; incomeKrw: number; householdSize: number };
/** 소득·가구원 수가 있고 정확히 한 구간에만 들 때만 돌려준다 */
myPriceTier(tiers: PriceTier[], profile: HouseholdProfile | null): MyPriceTier | null
/** 고른 구간의 금액으로 바꾼 집. null이면 '둘 다' */
homesInTier(homes: FinderHome[], supplyType: string | null): FinderHome[]
```

**3단계 결과를 보고 더한 것** (2026-12-25)

- 어느 구간이든 소득 두 쪽이 모두 `null`이면 그 집은 소득으로 구간을 고르지 않는다. 가운데 구간일 수 있다.
- 실제 자료: `sh-315491`(80% 기준 2인 5,279,643원, 5인까지), `sh-314821`(50% 기준 2인 3,519,762원, `50% 초과 70% 이하`는 초과 쪽만 있음). 두 공고의 `supplyType`과 금액을 고정값으로 테스트에 더한다.

- [ ] **Step 1: 실패하는 테스트.** `이하 { "2": 4693016 }`와 `초과 { "2": 4693016 }`에서 2인 620만원 → 초과, 4,693,016원 → 이하, 4,693,017원 → 초과. 5인이거나 소득이 null이거나 두 값이 모두 null인 구간(순위로 갈림)만 있으면 null. 세 구간 중 둘에 들면 null. 구간이 확정된 머리 숫자는 `1억 42만원부터 · 11만 2,190원부터`(`lh-2015122300021157`의 초과 금액). `homesInTier`는 집 수를 바꾸지 않는다.
- [ ] **Step 2:** `node --test entities/housing-notices/lib/myPriceTier.test.mjs widgets/housing-notice-details/lib/*.test.mjs features/home-finder/lib/*.test.mjs` → FAIL. 구현한 뒤 PASS.
- [ ] **Step 3: 화면.** 묶음 앞에 `같은 집이라도 소득에 따라 금액이 달라요.` 확정되면 `우리 집은 80% 초과 금액이에요`, `2인 가구 80% 기준은 월 469만원이고, 우리 집은 620만원이에요.`와 버튼 `80% 초과 (우리 집)`·`80% 이하`·`둘 다`. 확정되지 않으면 처음 값이 `둘 다`이고 `(우리 집)`과 기준 문장이 없다. 구간이 셋 이상이면 버튼도 그만큼이다. 내 조건 카드의 설명에 `금액은 소득 80% 초과 기준이에요.`를 더하고, 80%를 넘는다고 부적합으로 쓰지 않는다. 집 찾기가 없는 공고(단지 5곳 미만)는 `AreaPriceList`에 같은 버튼을 쓴다.
- [ ] **Step 4:** 전체 점검 → PASS. `git commit -m "feat(housing): show the price of my income tier"`

---

### Task 2: 공급 유형별 판정

**Files:**

- Create: `entities/housing-notices/lib/trackRequirements.ts`, `assessSupplyTracks.ts`
- Modify: `entities/housing-notices/lib/noticePeriod.ts`
- Test: 같은 폴더의 `trackRequirements.test.mjs`, `assessSupplyTracks.test.mjs`, `noticePeriod.test.mjs`

**Interfaces:**

- Consumes: `SupplyTrack`, `assessHousingNotice`, `HouseholdProfile`
- Produces:

```ts
meetsRequirement(requirement: TrackRequirement, profile: HouseholdProfile, asOf: string, maxMarriageYears: number | null): boolean | null
export const TrackVerdict = { FITS: 'fits', CHECK: 'check', OTHER: 'other', BLOCKED: 'blocked', CLOSED: 'closed' } as const;
export type TrackResult = {
  track: SupplyTrack; verdict: TrackVerdict; items: AssessmentItem[];
  /** 내가 드는 가장 앞 단계의 이름과, 단계마다 내 가구의 한도 */
  stages: { label: string; limitKrw: number | null; mine: boolean }[];
};
assessSupplyTracks(facts: HousingFacts, tracks: SupplyTrack[], profile: HouseholdProfile, asOf: string, now: number): TrackResult[]
noticePeriod(notice, detail, now)   // supplyTracks가 있으면 아직 끝나지 않은 유형의 가장 이른 접수일로 배지를 만든다
```

규칙:

- 유형마다 `facts`에서 `incomeLabels`·`assetLabels`에 해당하는 구간만 남긴 facts로 `assessHousingNotice`를 부른다. 혼인은 `maxMarriageYears`, 통장은 `subscription`으로 바꾸고, 대상 항목은 `requiresAny` 결과로 바꾼다. 지역은 뺀다.
- `subscription.months`는 우리가 가입 기간을 받지 않으므로 `requirement`(`6개월 · 6회 이상`)에만 쓰고 판정은 횟수로 한다.
- 소득은 단계 중 하나라도 맞으면 적합이고, `comparison`은 내가 드는 가장 앞 단계의 한도다.
- 이름이 모두 `기준 없음`으로 시작하면 소득·자산 항목이 없다. `부동산`이 이름에 있는 자산 구간은 총자산과 비교하지 않는다.
- 결과: `closesAt`이 지남 → `CLOSED`. `requiresAny`가 모두 false → `OTHER`. 부적합 항목이 있음 → `BLOCKED`. 확인 필요 항목이 있거나 `requiresAny`가 null이거나 `부동산`이 없는 `selfChecks`가 있음 → `CHECK`. 나머지 → `FITS`.
- `기관 추천`과 `부모 부양`은 조건으로 알 수 없지만 가구 조건이 없는 것으로 보고 `OTHER`에 넣는다. `requiresAny`에 다른 값이 함께 있고 그 값이 true면 그 값을 따른다.
- 순서는 `FITS`, `CHECK`, `BLOCKED`, `CLOSED`, `OTHER`이고 같은 결과 안에서는 공고 순서다.

**3단계 결과를 보고 더한 것** (2026-12-25)

- `requiresAny`는 유형 이름으로 보충해서 읽는다(`trackRequirements.ts`의 `requirementsOf(track)`). 이미 게시된 자료에 빠진 것이 있다.
  - 이름에 `청년`이나 `대학생`이 있는데 `미혼 청년`이 없으면 더한다(`soco-6947` 청년 특별공급·`rent-21693` 대학생 계층은 `[]`, `soco-6953` 청년 또는 신혼 일반공급은 `[신혼부부, 예비신혼부부]`). `청년안심주택`이라는 말은 유형으로 보지 않는다.
  - 이름에 `신혼`이 있고 `[]`이면 `신혼부부`, `예비신혼부부`를 더한다.
  - 이름에 `사전청약`이 있으면 `기관 추천`으로 본다(`sale-1534`의 사전청약 당첨자는 `[]`이다).
- 유형의 `selfChecks`가 모두 확인 필요로 만들지는 않는다. 아래 항목은 화면에는 적되 `CHECK`의 근거에서 뺀다.
  - 우리가 이미 비교한 조건을 되풀이한 것: 혼인 중이 아님, 혼인 기간, 자녀 나이·수, 만 나이, 자동차, 청약통장 가입·횟수, 무주택(현재). `과거 주택을 소유한 적`, `최근 5년 동안 주택을 소유`, `저축액`은 여기에 들지 않고 확인 필요로 남는다.
  - 내 가구가 아닌 가구에만 걸리는 것: `한부모가족은 …`, `예비신혼부부는 …`, `1인 가구는 …`으로 시작하는 문장(내가 그 가구이거나 알 수 없으면 근거로 센다).
  - 선정 순서 안내: `우선공급 단계는`, `1순위는`, `순위가 정해져요`.
  - 알아보지 못한 문장은 확인 필요로 둔다.
- 분양의 "3인 이하" 표는 `coverSmallHouseholds`가 판정 때 채운다. 2인 부부의 `sale-1539` 신혼부부 특별공급 한도는 우선공급 맞벌이 9,040,516원이다.
- 실제 자료의 고정값: `sale-1539`(10개 유형), `sale-1534`(12개 유형, 사전청약은 12월 22일에 끝남), `sh-315316`·`rent-21693`(계층 5개), `rent-21681`(주거약자용). 결혼 3년 맞벌이 2인이 `대학생`, `청년`, `사전청약 당첨자`에서 `FITS`나 `CHECK`가 되면 안 된다.

- [ ] **Step 1: 실패하는 테스트.** `sale-1539`의 유형 이름과 소득 이름(1단계 전에 확인한 운영 값: `신혼부부 특별공급 우선공급`, `… 우선공급 맞벌이`, `… 일반공급`, `… 추첨공급` 등)을 고정값으로 쓴다.
  - 자녀 없는 결혼 3년 맞벌이 2인, 월 620만원, 통장 24회: 신혼부부 특별공급 `FITS`(`comparison.limit`은 우선공급 맞벌이 금액), 60㎡ 초과 일반공급 `FITS`이고 소득 항목 없음, 생애최초 `CHECK`, 신생아·다자녀·노부모부양·기관추천 `OTHER`.
  - 소득이 우선공급은 넘고 일반공급 단계에 들면 `FITS`이고 두 번째 단계가 `mine`이다. 모든 단계를 넘으면 `BLOCKED`.
  - `now`가 12월 28일 18:00이면 특별공급은 모두 `CLOSED`, 배지는 일반공급 접수 시작인 12월 29일 기준이다.
  - 자녀 생일을 모르면 `2세 미만 자녀`는 null이고 그 유형은 `CHECK`다. 통장 납입 5회, 필요 6회 → `BLOCKED`.
  - `meetsRequirement`는 12개 값마다 true·false·null 중 가능한 경우를 하나씩 단언한다.
- [ ] **Step 2:** `node --test entities/housing-notices/lib/*.test.mjs` → FAIL. 구현한 뒤 PASS. 1단계 판정 테스트는 그대로 통과한다.
- [ ] **Step 3:** `git commit -m "feat(housing): check every supply track on its own rules"`

---

### Task 3: 공급 유형 카드와 일정

**Files:**

- Create: `widgets/housing-notice-details/ui/TrackMatchCard.tsx`, `TrackPicker.tsx`, `widgets/housing-notice-details/lib/trackSummary.ts`
- Modify: `widgets/housing-notice-details/ui/HousingAssessmentPanel.tsx`, `QuestionGroups.tsx`, `lib/noticeFigures.ts`, `app/housing/[slug]/page.tsx`
- Test: `widgets/housing-notice-details/lib/trackSummary.test.mjs`

**Interfaces:**

- Consumes: `TrackResult[]`, `matchSummary`
- Produces: `trackSummary(results: TrackResult[]): Pick<MatchSummary, 'tone' | 'title' | 'description' | 'headline'>`

**3단계 결과를 보고 더한 것** (2026-12-25)

- 두 유형이 같은 합계 세대수를 가질 수 있으니 유형의 세대수를 그냥 더하지 않는다. 실제 값: `sale-1539` 일반공급 60㎡ 이하·초과가 각각 99, `rent-21693` 대학생·청년이 각각 184. 머리의 나눈 숫자는 `특별공급`/`일반공급` 합이 전체 모집 수와 맞을 때만 쓴다(`sale-1539`: 295 + 99 = 394). 맞지 않으면 지금처럼 합계만 적는다.
- 지도의 "내 조건에 맞아요"와 목록의 "적합"은 직접 확인할 조건을 반영하지 않는다. 이 작업에서 바꾸지 않고, Task 6에서 문구 안을 화면으로 만들어 사용자에게 묻는다.

- [ ] **Step 1: 실패하는 테스트.** `FITS` 2개 → 제목 `2개 유형에 신청할 수 있어 보여요`, 한 줄도 같다. `FITS` 0개에 `CHECK` 1개 → `확인할 유형이 1개 있어요`. 모두 `BLOCKED`나 `OTHER` → `맞는 공급 유형이 없어요`, `tone: 'blocked'`. 모두 `CLOSED` → `접수가 끝난 유형만 남았어요`. 특별공급과 일반공급이 함께 `FITS`여도 중복 신청이 된다는 문장은 만들지 않는다(공고마다 다르며 `questions`가 답한다).
- [ ] **Step 2:** FAIL → 구현 → PASS.
- [ ] **Step 3: 카드.** `FITS`·`CHECK`·`BLOCKED`·`CLOSED`를 버튼 줄로 보여준다: 이름, 접수일, 세대수, 한 줄 결과. 처음에는 첫 줄이 골라져 있고, 고르면 아래에 `{이름} 기준`, 항목과 막대, `이 조건은 직접 확인해 주세요`, 단계별 한도가 나온다. `OTHER`는 `다른 유형 N가지`로 접고 필요한 조건을 적는다. 고르기는 라디오 묶음(화살표 키)이고 모든 유형의 내용이 HTML에 있다.
- [ ] **Step 4: 머리와 일정.** 이름에 `특별공급`이 있는 유형과 `일반공급`이 있는 유형의 세대수를 모두 알면 모집 칸을 `특별공급 295세대`와 `일반공급 99세대`로 나눈다. 같은 합계를 되풀이한 면적별 항목(`일반공급 · 60㎡ 이하`와 `초과`)은 한 번만 센다. WHEN 묶음 앞에 유형별 접수일을 적고 끝난 유형에는 `접수 종료`를 붙인다.
- [ ] **Step 5:** `supplyTracks`가 비었거나 조건이 없으면 지금 화면 그대로다. 청년안심주택(`soco-6942`)의 일반공급은 `소득·자산 기준 없음`으로 보인다. 전체 점검 → PASS.
- [ ] **Step 6:** `git commit -m "feat(housing): compare special and general supply side by side"`

---

### Task 4: 언제 얼마를 내는지

**Files:**

- Create: `widgets/housing-notice-details/lib/paymentTimeline.ts`, `widgets/housing-notice-details/ui/PaymentPlanCard.tsx`, `ShareSchedule.tsx`
- Modify: `widgets/housing-notice-details/ui/QuestionGroups.tsx`
- Test: `widgets/housing-notice-details/lib/paymentTimeline.test.mjs`

**Interfaces:**

- Consumes: `PaymentPlan`, `formatManwon`
- Produces:

```ts
export type PaymentRow = { when: PaymentWhen; title: string; total: string | null; lines: { label: string; amount: string; note: string | null }[] };
paymentTimeline(plan: PaymentPlan): PaymentRow[]                       // later는 뺀다
shareSchedule(plan: PaymentPlan): { label: string; percent: number; amount: string; note: string | null }[]
```

규칙: 순서와 제목은 `계약할 때`, `공사 중`, `입주할 때`, `매달`이다. 합계는 `amountKrw × times`를 같은 시점끼리 더한다. 금액이 하나라도 null이면 `total: null`이다. 같은 금액을 여러 번 내면 줄에 `9,489만원씩 6번`을 적는다. 해당하지 않는 시점은 빼지만, 분양에서 `monthly`가 없으면 `매달 없음`을 넣는다. `later`는 `label`의 `N%`를 읽어 막대로 그린다. 하나라도 읽지 못하거나 비율의 합이 100을 넘으면 막대 없이 목록만 보여준다. `note`에 `이자`가 있으면 금액 뒤에 ` + 이자`를 붙인다.

**3단계 결과를 보고 더한 것** (2026-12-25)

- 방식이 둘 이상이고 이름에 `사전청약`이 있는 방식이 있으면 그 방식을 뒤로 보내고, 처음에는 다른 방식을 고른다(`sale-1534`는 사전청약 당첨자가 첫 항목이다).
- 실제 자료의 고정값: `sale-1539`(계약금 46,762,000원, 중도금 46,762,000원 × 6, 입주할 때 잔금 79,786,000원과 주택도시기금 60,500,000원), `sale-1534`(방식 2개, 중도금 55,984,000원 × 4). 시점별 합계를 모두 더하면 예시 주택의 분양가(467,620,000원 / 373,230,000원 ± 1만원)가 된다.
- `lh-2015122300021169`처럼 `관리비 예치금`만 금액이 없으면 합계는 적지 않는다. 내역에는 아는 금액과 "금액은 계약할 때 안내"를 적는다.

- [ ] **Step 1: 실패하는 테스트.** 지분적립형: 입주할 때 잔금 1억 289만원과 임대보증금 3억 3,000만원 → 합계 4억 3,289만원, 줄 2개. 중도금 94,890,000원 × 6 → 5억 6,934만원. 토지임대부: 매달 42만 6,000원, 공사 중 줄 없음. 금액 하나가 null → `total: null`. `2회차 지분 20%`와 `가산이자가 붙어요` → `{ percent: 20, amount: '1억 2,690만원 + 이자' }`.
- [ ] **Step 2:** `node --test widgets/housing-notice-details/lib/paymentTimeline.test.mjs` → FAIL. 구현한 뒤 PASS.
- [ ] **Step 3: 화면.** HOME 묶음에서 금액 목록 아래 `언제 얼마를 내나요?`와 `{example} 기준`을 반드시 적는다. 방식이 둘 이상이면 `분양 방식` 버튼부터 고른다. 지분 막대의 제목은 `나머지 지분은 나눠 사요`다. `points` 가운데 `거주`가 있고 문장에 `거주의무`나 `전매`가 있으면 같은 카드 아래 `언제 팔 수 있나요?`로 보여준다. `paymentPlans`가 `[]`이면 접힌 `costs`만 남는다.
- [ ] **Step 4:** 전체 점검 → PASS. `git commit -m "feat(housing): lay out sale payments by when they are due"`

---

### Task 5: 보증금 비율, 지원금, 나중에 정해지는 집

**Files:**

- Create: `widgets/housing-notice-details/lib/depositChoices.ts`, `widgets/housing-notice-details/ui/DepositChoices.tsx`, `SupportCard.tsx`
- Modify: `widgets/housing-notice-details/lib/homeSelectionNote.ts`, `noticeFigures.ts`, `questionGroups.ts`, `views/housing-notices/ui/HousingNoticeCatalogView.tsx`
- Test: `depositChoices.test.mjs`, `homeSelectionNote.test.mjs`, `noticeFigures.test.mjs`

**Interfaces:**

- Consumes: `DepositOption`, `HousingSupport`, `HomeSelection`
- Produces:

```ts
export type DepositChoice = {
  percent: number;
  rows: { supplyType: string; houseType: string; depositKrw: number | null; monthlyRentKrw: number | null; basic: boolean }[];
};
depositChoices(options: DepositOption[], places: NoticePlace[]): DepositChoice[]    // 비율 낮은 순. 비율이 하나뿐이면 []
homeSelectionNote(detail: HousingDetail): { title: string | null; text: string } | null
```

**3단계 결과를 보고 더한 것** (2026-12-25)

- 실제 자료의 고정값: `soco-6952`(40·45·50%, 주택형 3개), `soco-6953`(30·50·70%, 같은 `houseType`이 공급 유형마다 금액이 다름, 호수 없음), `soco-6954`(30·50·70%).
- 비율 선택지가 있으면 계약금을 한 금액으로 쓰지 않는다(`features/home-finder/ui/HomeList.tsx`).

- [ ] **Step 1: 실패하는 테스트.** `soco-6930`의 50·60·70% → 선택지 3개이고 줄 수는 주택형 수와 같다. 60%가 없는 주택형은 기본 금액과 `basic: true`. 비율이 하나면 `[]`. `findOwn` → 묶음 제목 `얼마나 지원받나요?`, `assignedLater` → `집과 금액은 선정된 뒤 안내돼요`, `null`이고 집이 없음 → `공고문에 집 목록이 없어요`, 집이 있음 → null. `findOwn`의 머리 숫자는 `지원 비율`·`최대 지원금`·`모집`이고, 조건이 여럿이면 `40%부터`, `최대 7,000만원`이다. 비율과 금액이 모두 null이면 칸을 뺀다. 지원 기간은 구조화된 값이 없으므로 머리에 적지 않고 STAY 묶음에서 보여준다.
- [ ] **Step 2:** `node --test widgets/housing-notice-details/lib/*.test.mjs` → FAIL. 구현한 뒤 PASS.
- [ ] **Step 3: 화면.** 비율 버튼 아래 `공고문에 적힌 비율 중에서 골라요`. 선택지가 있으면 전환 계산기와 막대를 그리지 않고 탭에서도 뺀다. 지원금은 조건마다 비율·한도·`note`·쪽 링크를 적는다. `assignedLater`는 `facts.regions`의 모집 지역과 `units` 섹션의 첫 표(지역별 호수)를 보여준다. 두 경우 모두 지도 버튼을 뺀다.
- [ ] **Step 4:** 전체 점검 → PASS. `git commit -m "feat(housing): show deposit choices and housing support"`

---

### Task 6: 전체 확인

**3단계 결과를 보고 더한 것** (2026-12-25)

- `scripts/myhome/fact-numbers.mjs`에 `checkBriefNumbers(brief, documents)`를 더하고 `quality-report.mjs`가 함께 부른다. `lead`·`points`·`questions`·`selfChecks`의 문장 금액, `priceTiers`, `paymentPlans`, `depositOptions`, `support`를 본다. 문장의 금액은 만원 아래를 버린 값이고, 만원 단위 소수 표(41.95)도 있다. 근거 쪽은 표가 시작하는 쪽일 수 있어 어긋남을 오류로 적지 않는다. 테스트는 `fact-numbers.test.mjs`에 둔다.
- 원문을 읽는 로컬 스크립트는 `MYHOME_PYTHON=.cache/myhome-py313/bin/python`으로 실행한다.
- 지도·목록 문구 안을 화면으로 만들어 사용자에게 묻는다. 예: `적합 · 직접 확인할 조건 있음`.

- [ ] **Step 1:** 스크래치 스크립트로 운영 DB의 `brief`가 있는 상세 전체와 예시 가구 세 개에 이 단계의 함수를 모두 돌린다. 예외, `NaN`, `undefined`, 빈 제목이 0건이어야 한다. 실제 `requiresAny`·`selfChecks` 값과 판정 결과를 표로 뽑아 사용자에게 보여준다.
- [ ] **Step 2: 브라우저.** 390·768·1280·1440px에서 `sale-1539`, `rent-21681`, `sh-315316`, `sh-315160`, `sh-315155`, `rent-21693`, `sale-1434`, `rent-21700`을 본다. 마감되어 `brief`가 없는 유형(`gh-65302`, `sh-312005`, `soco-6930`, `soco-6942`, `sh-313843`, `gh-65404`, `lh-2015122300021157`)은 공고문 값으로 만든 `brief`를 로컬에서만 끼워 접수 전 날짜로 보고 되돌린다.
- [ ] **Step 3:** 키보드로 유형·비율·구간 버튼을 고르고, 분양 상세(`/housing/sales/<id>`)와 광고 자리가 그대로인지 본다.
- [ ] **Step 4:** 국민임대, 6년 분양전환, 이익공유형, 신혼희망타운 공공분양의 상세가 새로 쌓였으면 기본 화면을 보고 문제를 사용자에게 알린다. `docs/architecture.md`를 고치고 마지막 커밋을 만든다.
