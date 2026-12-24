# 공고 상세 개선 1단계: 판정 자료와 내 조건 카드 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 공고 상세의 "내 조건과 비교"를 기준·내 값·막대가 보이는 카드로 바꾸고, 조건이 없으면 결과를 가린 채 로그인과 조건 입력을 권한다.

**Architecture:** `assessHousingNotice`가 항목마다 공고 기준·내 값·비교 숫자·빠진 조건을 함께 돌려준다. 화면용 결론과 버튼은 위젯의 순수 함수 `matchSummary`가 정하고, 카드는 서버 컴포넌트로 그린다. 카드의 자리는 이 단계에서 바꾸지 않는다.

**Tech Stack:** Next.js 16, React Compiler, Tailwind, `node --test`. 새 패키지 없음.

**Spec:** `docs/superpowers/specs/2026-12-24-notice-detail-redesign-design.md`
**시안:** https://claude.ai/artifact/6UTe7rr7tjRCNrCHfspW8h 의 `Detail-Match-States`, `Detail-A-Mobile`

**전체 순서:** 1단계(이 문서) → [2단계 화면](2026-12-24-notice-detail-2-layout.md) → [3단계 brief](2026-12-24-notice-detail-3-brief.md) → [4단계 유형별 화면](2026-12-24-notice-detail-4-kinds.md). 단계마다 브랜치를 따로 만들고 배포할 수 있는 상태로 끝낸다.

## Global Constraints

네 단계에 모두 적용한다.

- 청약홈 분양 상세(`/housing/sales/[id]`)와 이용 가이드는 바뀌지 않는다. `HousingNoticeHeader`, `PageToc`, `hub-detail`은 고치지 않는다.
- 공고문에서 정리한 내용은 지우지 않는다. 접더라도 첫 HTML에 남긴다. `app/housing`에 `loading.tsx`를 두지 않고 `instant = false`를 유지한다.
- `HOUSING_DETAIL_SCHEMA`는 2로 둔다.
- 방문할 때 AI를 호출하지 않는다. 당첨 가능성과 일반공급 순위를 말하지 않는다.
- 값이 없거나 애매하면 추측하지 않고 기본 화면이나 "확인 필요"로 돌아간다. null인 금액·면적·호수는 칸을 뺀다.
- 색은 기존 `hub-*` 토큰만 쓴다. 진한 파랑은 신청 버튼과 판정 카드에만 쓴다. 터치 영역은 44px 이상이다.
- `interface`·`enum`·`useMemo`·`useCallback` 금지, 값 비교는 const로 한다. `entities`에 hook을 두지 않는다. 테스트가 읽는 파일은 상대 경로와 `.ts` 확장자로 가져온다.
- 테스트는 `node --test <파일>`, 전체 점검은 `node --test 'entities/**/*.test.mjs' 'features/**/*.test.mjs' 'widgets/**/*.test.mjs' && pnpm lint && pnpm exec tsc --noEmit`이다. 아래에서 "전체 점검"은 이 명령이다.

### 스펙을 자료와 맞춰 보고 정한 것

- **거주지가 달라도 부적합으로 보지 않는다.** `facts.residency.regions`에는 신청 요건뿐 아니라 우선순위 지역도 들어 있다(`sale-1539`는 수도권이면 신청할 수 있는데 값은 `['수원시']`). 같으면 적합, 다르거나 입력하지 않았으면 확인 필요다. 이 항목은 전체 `status`에 넣지 않아 목록·지도·캘린더 결과가 바뀌지 않는다.
- **모든 자산 구간의 `carKrw`가 null이면 자동차 줄을 빼고 총자산만으로 판정한다.** 시안 `Kind-Income`과 같다(`lh-2015122300021157`). 반대로 총자산만 null이면 확인 필요로 둔다.

## Review Focus

- 총자산은 기준 안이지만 자동차 가액을 모름 → 총자산 줄은 적합과 막대, 자동차 줄만 확인 필요 (Task 1 테스트).
- 총자산은 A 구간만, 자동차는 B 구간만 넘어 어느 구간에도 맞지 않음 → 전체는 부적합이고 부적합 줄이 하나 이상 있음 (Task 1 테스트).
- 희망 지역만 다른 공고 → 어두운 카드가 아니고 "N개 중 N개"에 지역이 없음 (Task 3 테스트).
- 기준과 내 값의 차이가 1만원보다 작음 → "0원 초과"가 아니라 "1만원 미만 초과" (Task 3 테스트).
- 조건 조회 실패 → 잠긴 카드가 아니라 지금의 오류 문장 (Task 4 브라우저).

---

### Task 1: 자산·소득 판정과 비교 숫자

**Files:**

- Modify: `entities/housing-notices/model/housingNotice.ts`, `entities/housing-notices/lib/assessHousingNotice.ts`, `entities/housing-notices/lib/formatHousingFacts.ts`
- Create: `entities/housing-notices/lib/assetClass.ts`
- Test: `entities/housing-notices/lib/assessHousingNotice.test.mjs`, `assetClass.test.mjs`, `formatHousingFacts.test.mjs`

**Interfaces:**

- Produces:

```ts
// housingNotice.ts
export type AssessmentKey =
  | 'region' | 'residence' | 'homeless' | 'income' | 'totalAssets' | 'car'
  | 'age' | 'marriage' | 'target' | 'subscription';        // 'assets'는 없어진다
export type MissingCondition = keyof HouseholdProfile | keyof HousingConditions;
export type AssessmentItem = {
  key: AssessmentKey; label: string; status: AssessmentStatus; reason: string;
  requirement?: string;                                     // 공고 기준
  mine?: string;                                            // 내 값
  /** 적용 구간이 확정된 적합·부적합일 때만 있다 */
  comparison?: { value: number; limit: number };
  /** 확인 필요의 이유가 입력하지 않은 조건이면 그 조건. 없으면 공고 쪽 이유다 */
  missing?: MissingCondition;
};
// formatHousingFacts.ts
formatManwon(value: number): string                         // 만원 아래를 버린다. 1만원 미만은 '1만원 미만'
// assetClass.ts
export const AssetClass = { STUDENT: '대학생', YOUTH: '청년', NEWLYWED: '신혼부부', SENIOR: '고령자' } as const;
labelClasses(label: string): AssetClass[]                   // 이름에 분명히 적힌 계층. '외'·'제외'가 있으면 []
```

`assessHousingNotice`의 인자는 그대로다. 항목 순서는 지역, 무주택, 소득, 총자산, 자동차, 나이, 혼인, 대상, 청약통장이다.

규칙:

- 요건 없음: 소득 또는 자산 목록이 비어 있지 않고, 모든 이름이 `기준 없음`으로 시작하며 값이 모두 null이면 항목을 뺀다. 목록이 `[]`이면 지금처럼 확인 필요다.
- 다른 계층: 내 계층이 확정되면 `labelClasses`가 비어 있지 않고 내 계층이 없는 자산 구간을 뺀다. 뺀 뒤 남는 구간이 없으면 빼지 않고 지금처럼 판정한다. 내 계층은 다음과 같이 정한다. 둘 이상이거나 null이면 확정하지 않는다.
  - `신혼부부`: 혼인 상태가 기혼이나 예비이고 `inTarget`의 신혼부부 또는 예비신혼부부가 true, 본인·배우자가 65세 미만.
  - `대학생`: 혼인 상태 `other`, 자녀 없음, `employmentStatus`가 학생.
  - `청년`: 혼인 상태 `other`, 자녀 없음, `employmentStatus`가 있고 학생이 아님, 청년 나이가 true.
  - `고령자`: 혼인 상태 `other`, 65세 이상이 true.
- 자산 전체 판정은 지금처럼 구간마다 총자산과 자동차를 함께 본다. 줄마다의 결과:
  - 값을 모르면 확인 필요(`missing`: `totalAssetsKrw`, `hasVehicle`이 비었으면 `hasVehicle`, 아니면 `vehicleValueKrw`).
  - 모든 구간의 한도 이하면 적합이고 `limit`은 가장 낮은 한도, 모든 구간의 한도를 넘으면 부적합이고 `limit`은 가장 높은 한도다.
  - 그 사이면 확인 필요이고 `comparison`이 없다. 한도가 일부 구간에만 있어도 확인 필요다.
  - 전체는 부적합인데 혼자 부적합인 줄이 없으면 총자산 줄을 부적합으로 두고 `comparison`은 넣지 않는다. 면제 가능성(`mayBeExempt`) 때문에 확인 필요가 되면 두 줄 모두 `comparison`을 뺀다.
- 소득의 `limit`: 적합이면 내게 적용되는 구간(맞벌이면 맞벌이 구간, 없으면 `certain`) 가운데 내 소득 이상인 가장 낮은 한도, 부적합이면 가장 높은 한도다.
- 면적별 소득: 모든 금액 구간의 이름에 `N㎡ 이하` 또는 `N㎡ 초과`가 있고 N이 한 가지면 면적별로 따로 본다. 모두 맞으면 적합, `reason`은 `모든 면적의 소득 기준에 맞아요`, `limit`은 면적별 한도 중 낮은 값이다. 일부만 맞으면 적합, `reason`은 `전용 60㎡ 초과의 소득 기준에 맞아요`다. 모두 넘으면 부적합이다. 하나라도 확인 필요이고 맞는 면적이 없으면 확인 필요다.

- [ ] **Step 1: 실패하는 테스트.** 기존 `status('assets', …)` 단언은 `totalAssets`·`car`로 옮기고, 바꾼 값마다 전체 `status`가 전과 같은지 함께 단언한다. 새 테스트:

```js
test('assets split into two rows but are judged together', () => {
  const rows = (conditions) =>
    assessHousingNotice(lh, couple({}, conditions), asOf).items.filter(({ key }) =>
      ['totalAssets', 'car'].includes(key),
    );
  const [total, car] = rows({ totalAssetsKrw: 210_000_000, hasVehicle: null });
  assert.equal(total.status, '적합');
  assert.deepEqual(total.comparison, { value: 210_000_000, limit: 345_000_000 });
  assert.equal(car.status, '확인 필요');
  assert.equal(car.missing, 'hasVehicle');
  assert.equal(car.comparison, undefined);
  assert.equal(rows({ totalAssetsKrw: 400_000_000 })[0].comparison, undefined);
});

test('exceeding a different limit in every tier is still a rejection', () => {
  const assets = [
    asset('자녀 없음', 300_000_000, 50_000_000),
    asset('자녀 있음', 400_000_000, 30_000_000),
  ];
  const mine = couple(
    {},
    { totalAssetsKrw: 350_000_000, hasVehicle: true, vehicleValueKrw: 40_000_000 },
  );
  const { status, items } = assessHousingNotice({ ...lh, assets }, mine, asOf);
  assert.equal(status, '부적합');
  assert.equal(items.find(({ key }) => key === 'totalAssets').status, '부적합');
});

test('the asset tiers of other groups are left out once the group is certain', () => {
  // sh-315316
  const assets = [
    asset('대학생', 108_000_000, null),
    asset('청년', 251_000_000, 45_420_000),
    asset('신혼부부·고령자', 345_000_000, 45_420_000),
  ];
  const mine = { totalAssetsKrw: 300_000_000, hasVehicle: false };
  const total = (profile) =>
    assessHousingNotice({ ...lh, assets }, profile, asOf).items.find(
      ({ key }) => key === 'totalAssets',
    );
  assert.equal(total(couple({}, mine)).status, '적합');
  assert.equal(total(couple({ marriage_registered_on: null }, mine)).status, '확인 필요');
});
```

이름만 적는 테스트: `기준 없음`뿐인 소득·자산은 항목이 없고 나머지가 맞으면 전체 적합 / 기준 없음과 다른 구간이 섞이면 전처럼 확인 필요 / `carKrw`가 모두 null이면 `car` 줄이 없고 총자산만으로 적합 / 총자산만 모두 null이면 `totalAssets` 확인 필요, `missing` 없음 / 소득 적합은 `{ value: 6_200_000, limit: 7_626_151 }`(맞벌이 구간만 맞벌이), 구간 미확정이면 `comparison` 없음 / 미리내집 4구간(60㎡ 이하 120%·맞벌이 180%, 초과 150%·맞벌이 200%)에서 맞벌이 620만원은 `모든 면적의 소득 기준에 맞아요`, `limit` 10,559,286 / 60㎡ 초과만 맞으면 그 문구 / `labelClasses('신혼부부·고령자')`는 둘, `labelClasses('신혼부부 외')`와 `labelClasses('그 외')`는 `[]` / `formatManwon(1_485_300)`은 `148만원`, `formatManwon(3_000)`은 `1만원 미만`.

- [ ] **Step 2:** `node --test entities/housing-notices/lib/*.test.mjs` → 새 테스트 FAIL.
- [ ] **Step 3:** 규칙대로 구현한다. `requirement`는 `월 762만원 이하`, `3억 4,500만원 이하`, `4,542만원 이하`, `mine`은 `월 620만원`, `2억 1,000만원`, 차가 없으면 `차 없음`이다. 구간 이름에 맞벌이가 있으면 `맞벌이 2인 월 1,231만원 이하`, 면적별이면 `60㎡ 이하 · 월 1,055만원 이하`로 쓴다.
- [ ] **Step 4:** 같은 명령 → PASS. `grep -rn "'assets'" app views widgets features entities --include='*.ts*'`에서 판정 키로 쓰는 곳이 없는지 본다.
- [ ] **Step 5:** `git commit -m "feat(housing): split asset checks and return compared amounts"` (승인된 설계 문서와 계획 문서 네 개도 함께 넣는다)

---

### Task 2: 나머지 항목의 기준·내 값·빠진 조건과 거주지

**Files:**

- Modify: `entities/housing-notices/lib/assessHousingNotice.ts`
- Create: `entities/housing-notices/lib/matchResidence.ts`
- Test: `entities/housing-notices/lib/assessHousingNotice.test.mjs`, `matchResidence.test.mjs`

**Interfaces:**

- Consumes: Task 1의 `AssessmentItem`
- Produces:

```ts
/** 비교할 지역이 없으면 null. 시도 없이 적힌 시군구는 공고 지역과 시도가 같을 때만 맞다고 본다 */
matchResidence(
  required: string[],
  home: { province: string | null; district: string | null },
  noticeSidos: string[],
): 'match' | 'differs' | 'missing' | null
```

문구:

| 항목     | `requirement`                             | `mine`                              | `missing`                                            |
| -------- | ----------------------------------------- | ----------------------------------- | ---------------------------------------------------- |
| 무주택   | `세대원 모두 무주택`                      | `무주택` / `주택 있음`              | `householdHomeOwnership`                             |
| 나이     | `만 19세 이상 만 39세 이하`               | `1993년생 · 1994년생`               | `applicantBirthYear` 또는 `partnerBirthYear`         |
| 혼인     | `7년 이내` / `미혼` / `예비신혼부부 가능` | `4년째`(지난 햇수 + 1) / `예비부부` | `marriage_status` 또는 `marriage_registered_on`      |
| 대상     | 앞 두 계층과 ` 외 N`                      | 맞은 계층                           | `inTarget`이 null인 이유가 빈 조건이면 그 조건       |
| 청약통장 | `6회 이상 납입` / `가입`                  | `24회` / `가입함` / `없음`          | `hasHousingSubscription` 또는 `subscriptionPayments` |
| 거주지   | 지역을 `·`로 이음, 셋째부터 ` 외 N곳`     | `서울 강동구`                       | `applicant_residence_province`                       |

소득은 `assessedHouseholdIncomeKrw`, `household_size`, 맞벌이 여부로 구간이 갈리면 `dualIncome`을 `missing`에 넣는다. 지역은 `desired_regions`다.

- [ ] **Step 1: 실패하는 테스트.**
  - `matchResidence(['부천시'], { province: '경기도', district: '부천시' }, ['경기도'])` → `match`. `['경기도 하남시']`와 경기도 하남시 → `match`. `['서울특별시']`와 서울 강동구 → `match`.
  - `['중구']`와 인천 중구, 공고 시도 `['서울특별시']` → `differs`. `['광주시']`와 광주광역시 거주 → `differs`. `[]`, `['전국']`, `['국내']` → `null`. 거주지 없음 → `missing`.
  - `residence`가 확인 필요여도 전체 `status`는 `residency: null`일 때와 같다. 다른 지역이면 `reason`은 `우선 조건일 수 있어요. 공고문에서 확인해 주세요`다.
  - 모든 확인 필요 항목은 `missing`이 있거나, 빈 조건을 모두 채운 뒤에도 확인 필요다(`unsettled` 공고와 `empty` 가구로 확인).
  - 2023-12-01 혼인신고, 기준일 2026-12-04 → `4년째`.
- [ ] **Step 2:** `node --test entities/housing-notices/lib/*.test.mjs` → FAIL.
- [ ] **Step 3:** 구현한다. 거주지 항목은 `소득` 앞이 아니라 `대상` 앞에 두고, 전체 `status` 계산에서 `residence`를 뺀다.
- [ ] **Step 4:** 같은 명령 → PASS. `features/housing-filters/ui/HousingNoticeList.tsx`의 `reasons`는 전체 `status`와 같은 항목만 보여주므로, 거주지만 확인 필요인 공고에서 문구가 비지 않는지 확인한다.
- [ ] **Step 5:** `git commit -m "feat(housing): explain each check with the requirement and my value"`

---

### Task 3: 결론·버튼·정렬

**Files:**

- Create: `widgets/housing-notice-details/lib/matchSummary.ts`, `features/household-profiles/lib/conditionStepOf.ts`
- Test: `widgets/housing-notice-details/lib/matchSummary.test.mjs`, `features/household-profiles/lib/conditionStepOf.test.mjs`

**Interfaces:**

- Consumes: `HousingAssessment`, `conditionQuestions`, `formatManwon`
- Produces:

```ts
export const MatchTone = { GOOD: 'good', CHECK: 'check', BLOCKED: 'blocked' } as const;
export const MatchAction = { ALERT: 'alert', INPUT: 'input', SOURCE: 'source', OTHERS: 'others' } as const;
export type MatchSummary = {
  tone: MatchTone; title: string; description: string;
  headline: string;                       // 머리의 내 조건 한 줄 (2단계)
  action: { kind: 'alert' | 'others' } | { kind: 'input' | 'source'; item: AssessmentItem } | null;
  items: AssessmentItem[];                // 지역을 뺀 항목. 부적합 → 확인 필요 → 소득·총자산 → 나머지
  region: AssessmentItem | null;
};
matchSummary(assessment: HousingAssessment, options: { upcoming: boolean }): MatchSummary
gapText({ value, limit }: { value: number; limit: number }): string     // '142만원 여유' | '148만원 초과'
regionText(item: AssessmentItem): string  // '희망 지역에 있는 집이에요.' | '희망 지역이 아니에요.' | reason
conditionStepOf(missing: MissingCondition): number | undefined           // conditionQuestions의 fields·housing에서 찾는다
```

문구(지역은 세지 않는다. N은 항목 수, M은 적합 수, K는 확인 필요 수):

| 상황                  | `title`                                                                          | `description`                                                                          | `headline`                          | `action`                                   |
| --------------------- | -------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | ----------------------------------- | ------------------------------------------ |
| 모두 적합             | `신청할 수 있어 보여요`                                                          | `N개 조건이 모두 맞아요.`                                                              | `내 조건 N개 모두 맞아요`           | `upcoming`이면 `alert`, 아니면 null        |
| 확인 필요가 절반 이하 | `신청할 수 있어 보여요`                                                          | `N개 중 M개가 맞아요.` K=1이면 ` {이름}만 확인하면 돼요.`을 붙인다                     | `내 조건 N개 중 M개 맞아요`         | 첫 `missing` 항목 `input`, 없으면 `source` |
| 확인 필요가 절반 초과 | `확인할 조건이 K개 있어요`                                                       | `N개 중 M개가 맞아요.`                                                                 | 위와 같음                           | 위와 같음                                  |
| 부적합 하나           | 소득·총자산·자동차는 `{이름} 기준을 넘어요`, 그 밖은 `{이름} 조건이 맞지 않아요` | `comparison`이 있으면 `기준보다 148만원 많아요.`(소득은 `월 148만원`), 없으면 `reason` | `내 조건과 맞지 않는 항목이 있어요` | `others`                                   |
| 부적합 둘 이상        | `맞지 않는 조건이 K개 있어요`(K는 부적합 수)                                     | 이름을 `·`로 이음                                                                      | 위와 같음                           | `others`                                   |
| 비교할 항목 없음(N=0) | `따로 확인할 요건이 없어요`                                                      | `소득·자산 요건이 없는 공고예요.`                                                      | `따로 확인할 요건이 없어요`         | null                                       |

- [ ] **Step 1: 실패하는 테스트.** 표의 여섯 줄을 하나씩 단언한다. 더해서: 지역만 부적합 → `tone`은 `good`이고 `items`에 지역이 없음 / 8개 중 4개 확인 필요는 `신청할 수 있어 보여요`, 5개면 `확인할 조건이 5개 있어요` / `missing` 없는 항목이 앞이고 뒤에 `missing`이 있으면 `input`은 뒤의 항목 / `gapText({ value: 7_003_000, limit: 7_000_000 })` → `1만원 미만 초과` / 값과 기준이 같으면 `기준과 같아요` / `conditionStepOf('vehicleValueKrw')`는 6, `'marriage_registered_on'`은 2, `'partner_residence_since'`는 8.
- [ ] **Step 2:** `node --test widgets/housing-notice-details/lib/*.test.mjs features/household-profiles/lib/*.test.mjs` → FAIL.
- [ ] **Step 3:** 구현한다. 같은 상태 안에서는 받은 순서를 지킨다.
- [ ] **Step 4:** 같은 명령 → PASS.
- [ ] **Step 5:** `git commit -m "feat(housing): summarize the match into one conclusion and action"`

---

### Task 4: 내 조건 카드

**Files:**

- Create: `widgets/housing-notice-details/ui/MatchLockedCard.tsx`, `MatchResultCard.tsx`, `ComparisonBar.tsx`
- Modify: `widgets/housing-notice-details/ui/HousingAssessmentPanel.tsx`, `app/housing/[slug]/page.tsx`, `features/saved-housing-notices/ui/SaveNoticeButton.tsx`

**Interfaces:**

- Consumes: Task 3 전부, `HousingSourceLink`, `SaveNoticeButton`, `housingConditionPath`, `loginPath`
- Produces:

```tsx
HousingAssessmentPanel({
  assessment: HousingAssessment | null;
  hasDetail: boolean;
  upcoming: boolean;
  supplier: string;
  conditionPath: string;            // notice가 붙은 주소. 항목별 입력은 여기에 &item={step}을 더한다
  loginHref: string | null;
  othersHref: string;               // 임대 '/housing?conditions=on', 분양 '/housing/sales'
  sources: Partial<Record<AssessmentKey, HousingSource>>;
  documents: HousingDocument[];
  alertControl?: ReactNode;
})
ComparisonBar({ comparison }: { comparison: { value: number; limit: number } })
```

- [ ] **Step 1: `ComparisonBar`.** 여유가 있으면 파란 막대의 폭이 `value / limit`이다. 넘으면 전체 폭이 `value`이고 붉은 막대 위 `limit / value` 자리에 기준선을 긋는다. 오른쪽에 `gapText`를 적는다. 막대는 `aria-hidden`이고 뜻은 글자로 전한다.
- [ ] **Step 2: 잠긴 카드.** 제목 `이 공고, 우리 집도 신청할 수 있을까요?`, 항목은 이름만(`무주택`·`혼인`·`소득`·`총자산`) 쓰고 값 자리는 `aria-hidden` 빈 막대다. 흐린 결과나 아이콘을 넣지 않는다.
  - 비로그인: `로그인하면 신청 자격을 항목별로 비교해 드려요.`, 버튼 `로그인하고 확인하기`(`loginHref`), `로그인 없이 조건만 입력하기`(`conditionPath`).
  - 로그인: `가구 조건을 한 번만 입력하면 모든 공고에서 바로 비교해 드려요.`, 버튼 `내 조건 입력하기`, 아래 `무주택 여부, 혼인, 소득, 자산만 있으면 돼요.`
- [ ] **Step 3: 결과 카드.** 결론 면은 `good`·`check`가 진한 파랑, `blocked`가 `hub-ink`다. 항목 줄은 이름, `requirement`, `mine`(확인 필요면 `missing`이 있을 때 `아직 몰라요`, 없으면 `공고 확인`), `ComparisonBar` 순서다. `requirement`가 없으면 `reason`을 쓴다. 상태는 아이콘과 `sr-only` 글자로 함께 준다. 버튼 문구:
  - `alert`: `신청일 알림 받기`, `input`: `{이름} 입력하기`, `source`: `공고문에서 {이름} 기준 보기`, `others`: `조건에 맞는 다른 공고 보기`.
  - 아래에 `regionText`, `{저장한|입력한} 조건으로 미리 본 결과예요. 최종 자격은 {supplier}가 판단해요.`(받침에 따라 이/가), `조건 수정`. 비로그인이면 지금의 저장 권유를 이 카드 안에 둔다: `지금 조건은 이 브라우저에만 있어요. 로그인하면 저장하고 새 공고 알림도 받을 수 있어요.`, `로그인하고 저장`.
- [ ] **Step 4: 상세가 없는 공고.** 조건이 있으면 지역 문장과 `소득과 자산은 공고문을 정리한 뒤에 비교할 수 있어요.`만 보여준다. 조건이 없으면 카드를 그리지 않는다.
- [ ] **Step 5: 알림 버튼.** 공고 알림은 관심 공고 저장이 보내므로, `SaveNoticeButton`에 `label?: { save: string; saved: string }`를 더해 `{ save: '신청일 알림 받기', saved: '신청일에 알려드려요' }`로 쓴다. 저장하면 지금처럼 `NOTICE_SAVED_EVENT`가 `AlertOffer`를 연다. 비로그인이면 기존 로그인 링크에 같은 문구를 쓴다.
- [ ] **Step 6: `page.tsx`.** `NoticeAssessment`에 `sections`의 근거를 넘긴다(소득·총자산·자동차 → `incomeAssets`, 없으면 `eligibility`, 나머지 → `eligibility`). `upcoming`은 `housingApplicationStatus`가 `접수 예정`일 때다. 불러오지 못했을 때의 오류 문장은 그대로 두고, `AssessmentLoading`의 높이를 잠긴 카드에 맞춘다.
- [ ] **Step 7:** 전체 점검 → PASS.
- [ ] **Step 8: 브라우저.** `pnpm dev`로 `/housing/rent-21681`에서 다섯 상태를 390px와 1440px로 본다. 자동차 가액만 비운 조건이면 버튼이 `/my-page/conditions?…&item=6`으로 가고, 저장하면 `#housing-match`로 돌아온다. `/housing/rent-21700`은 조건이 없으면 카드가 없다. 조건 조회를 잠시 실패하게 바꿔 오류 문장을 확인하고 되돌린다. `/housing`, `/map`, `/calendar`가 오류 없이 열린다.
- [ ] **Step 9:** `git commit -m "feat(housing): redesign the match card with bars and a locked state"`

---

### Task 5: 목록에 미치는 영향 확인

**Files:** 고치는 파일 없음. 확인용 스크립트는 스크래치 폴더에 두고 커밋하지 않는다.

- [ ] **Step 1:** `main`과 이 브랜치의 `assessHousingNotice`로 운영 DB의 상세 전체(`housing_notice_details`)와 예시 가구 세 개(조건을 모두 채운 신혼부부, 예비부부, 청년 1인)를 읽기 전용으로 비교해, 전체 `status`가 달라진 공고를 표로 뽑는다.
- [ ] **Step 2:** 달라진 이유가 모두 "요건 없음", "다른 계층 구간", "자동차 기준 없음", "면적별 소득" 중 하나인지 본다. 다른 이유가 있으면 Task 1로 돌아가 테스트를 더하고 고친다. 적합이나 확인 필요가 부적합으로 바뀐 공고는 하나도 없어야 한다.
- [ ] **Step 3:** 표를 사용자에게 보여주고 머지 여부를 묻는다.
