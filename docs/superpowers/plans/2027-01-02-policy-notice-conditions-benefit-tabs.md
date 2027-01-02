# 변경 공지·조건 입력 안내·혜택 탭 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 방침 변경을 30일 전에 알리고, 공지와 상관없는 조건 입력 안내와 혜택 탭을 먼저 배포한다.

**Architecture:** 공지는 상수 하나(날짜·바뀌는 내용)를 푸터와 방침·약관 화면이 함께 읽는다. 남은 공고 수는 `/housing`과 같은 순수 함수로 서버에서 세어 조건 저장 응답에 싣는다. 혜택 탭은 기존 두 주소를 잇는 링크다.

**Tech Stack:** Next.js 16, React 19, TypeScript, Tailwind 4, `node --test`

**Spec:** `docs/superpowers/specs/2027-01-02-guest-save-conditions-benefits-design.md`

## Global Constraints

- CLAUDE.md의 FSD 규칙: 역방향 의존 금지, `type` Props, `export default function`, `useMemo`/`useCallback` 금지, enum 대신 const 객체.
- `node --test`로 부르는 파일의 내부 import는 상대 경로와 `.ts` 확장자를 쓴다(기존 `lib` 방식).
- 누르는 곳은 44×44px 이상. 안내와 건수는 `role="status"`.
- 색·글꼴·카드 모양은 바꾸지 않는다.
- 이 계획에서는 비회원 조건을 혜택에 쓰지 않고, 방침·약관의 현재 본문도 바꾸지 않는다.
- 운영 DB(`.env.local`)에 쓰지 않는다. `localhost:3000`은 사용자의 서버이므로 끄지 않고 다른 포트를 쓴다.
- `main`에서 새 worktree를 만들어 작업한다. push와 배포는 매번 사용자에게 승인받는다.

## Review Focus

- 공고 목록을 못 불러온 상태에서 "다음"을 누름 → 답은 저장되고 건수 줄만 빈다 (Task 3).
- 부부였다가 상황을 "미혼"으로 바꿈 → 가구원 수 안내가 사라진다 (Task 2).
- 가구원 수 칸에 `1`이 아닌 `01`이나 빈 값 → `01`은 1명으로 보고, 빈 값에는 안내가 없다 (Task 2).
- 희망 지역 없이 0건 → "희망 지역을 넓혀 보세요"가 나오지 않는다 (Task 3).
- 공지 배포가 미뤄짐 → 시행일이 공지일보다 30일 이상 뒤가 아니면 테스트가 실패한다 (Task 1).

---

### Task 1: 방침·약관 변경 공지

**Files:**

- Create: `shared/lib/policyChange.ts`, `shared/lib/policyChange.test.mjs`
- Create: `views/legal-documents/ui/PolicyChangeNotice.tsx`
- Modify: `views/legal-documents/ui/LegalDocument.tsx`, `widgets/site-footers/ui/SiteFooter.tsx`, `app/page.tsx`

**Interfaces:**

- Produces: `policyChange: { announcedOn: string; effectiveOn: string; changes: readonly string[] }`, `policyEffectiveLabel(): string`

- [ ] **Step 1: 실패하는 테스트**

```js
test('announces the change at least 30 days before it takes effect', () => {
  const days =
    (Date.parse(policyChange.effectiveOn) - Date.parse(policyChange.announcedOn)) / 86_400_000;
  assert.ok(days >= 30);
});
test('writes the effective date the way the policy does', () => {
  assert.match(policyEffectiveLabel(), /^20\d\d년 \d{1,2}월 \d{1,2}일$/);
});
```

- [ ] **Step 2:** `node --test shared/lib/policyChange.test.mjs` → FAIL (모듈 없음)
- [ ] **Step 3:** `policyChange.ts` 구현. 처음 값은 `announcedOn: '2027-01-04'`, `effectiveOn: '2027-02-03'`. `changes`는 아래 세 문장 그대로.
  - "로그인하지 않고 저장한 공고의 번호와 저장한 시각을 이용자 브라우저의 쿠키에 90일 동안 담습니다."
  - "로그인하면 그 공고를 계정의 관심 공고로 자동으로 옮기고 쿠키를 지웁니다."
  - "로그인하지 않고 입력한 가구 조건을 공고의 신청 자격뿐 아니라 지원 혜택의 자격과 비교하는 데도 씁니다."
- [ ] **Step 4:** 테스트 → PASS
- [ ] **Step 5:** `PolicyChangeNotice`(props 없음, `id="policy-change"`인 `hub-card`)를 만든다. 제목 "{시행일}부터 개인정보처리방침과 이용약관이 바뀌어요", 본문은 `changes` 목록과 "시행일 전까지는 아래의 지금 내용이 적용돼요." `LegalDocument`의 머리와 본문 카드 사이에 둔다.
- [ ] **Step 6:** 푸터의 서비스 안내 링크 위와 홈 본문 맨 위에 `/privacy#policy-change` 링크 한 줄 "{시행일}부터 개인정보처리방침이 바뀌어요"를 둔다. 홈은 최소 높이 44px, 회색 글자. 닫기 버튼은 없다.
- [ ] **Step 7:** 375px·1440px에서 `/`, `/privacy`, `/terms`를 확인하고 커밋 `feat(legal): announce the February policy change 30 days ahead`
- [ ] **Step 8: 배포 관문.** 배포하는 날로 `announcedOn`을, 그 30일 뒤로 `effectiveOn`을 맞추고 테스트를 다시 돌린 뒤 배포 승인을 묻는다. 나머지 Task보다 먼저 배포한다.

### Task 2: 가구원 수 안내

**Files:**

- Create: `features/household-profiles/lib/householdSizeNote.ts`, `features/household-profiles/lib/householdSizeNote.test.mjs`
- Modify: `features/household-profiles/ui/ConditionQuestionFields.tsx`, `features/household-profiles/ui/ConditionReview.tsx`

**Interfaces:**

- Produces: `householdSizeNote(status: HouseholdProfile['marriage_status'] | null | undefined, size: number | null): string | null`

- [ ] **Step 1: 실패하는 테스트**

```js
test('asks couples with a household of one to check the number', () => {
  assert.equal(
    householdSizeNote('married', 1),
    '배우자를 포함한 수인지 확인해 주세요. 1명으로 두면 소득 기준은 비교하지 않아요.',
  );
  assert.equal(
    householdSizeNote('prospective', 1),
    '결혼할 사람을 포함한 수인지 확인해 주세요. 1명으로 두면 소득 기준은 비교하지 않아요.',
  );
});
test('stays quiet for singles, larger households and empty answers', () => {
  for (const [status, size] of [
    ['other', 1],
    [null, 1],
    ['married', 2],
    ['married', null],
  ])
    assert.equal(householdSizeNote(status, size), null);
});
```

`'married'` 같은 값은 `MarriageStatus` 상수로 바꿔 쓴다.

- [ ] **Step 2:** `node --test features/household-profiles/lib/householdSizeNote.test.mjs` → FAIL
- [ ] **Step 3:** 함수 구현(`hasPartner` 사용) → 테스트 PASS
- [ ] **Step 4:** `ConditionQuestionFields`: 처음 값과 `onBlur` 때의 값(`/^\d+$/`이면 `Number`, 아니면 null)을 상태로 두고, 입력칸 아래 `role="status"` 자리에 안내를 그린다. 값을 고치는 중(`onChange`)에는 안내를 지운다. 상황은 이미 있는 `marriageStatus` 상태를 쓴다.
- [ ] **Step 5:** `ConditionReview`: 가구원 질문이 든 묶음 아래에 `profile` 값으로 같은 안내를 둔다.
- [ ] **Step 6:** 부부+1, 부부+01, 부부→미혼, 빈 값을 화면에서 확인하고 "다음"이 막히지 않는지 본다. 커밋 `feat(conditions): point out a couple counted as one person`

### Task 3: 남은 공고 수

**Files:**

- Create: `entities/housing-notices/lib/assessRentalNotices.ts`, `entities/housing-notices/lib/assessRentalNotices.test.mjs`
- Create: `features/household-profiles/lib/remainingRentalsText.ts`, `features/household-profiles/lib/remainingRentalsText.test.mjs`
- Create: `features/household-profiles/model/countRemainingRentals.ts`
- Modify: `app/housing/page.tsx`, `features/household-profiles/model/updateConditionDraft.ts`, `app/my-page/conditions/page.tsx`, `features/household-profiles/ui/HouseholdProfileForm.tsx`

**Interfaces:**

- Produces:
  - `assessRentalNotices(notices: MyhomeCatalogItem[], details: DetailRow[], household: HouseholdProfile | null | undefined, now: number): HousingNoticeSummary[]` — 각 요약에 `assessment`를 붙인다
  - `countRemainingRentals(profile: HouseholdProfile | null): Promise<number | null>` — server-only. 조건이 없거나 목록을 못 읽으면 null
  - `remainingRentalsText(count: number | null, hasRegions: boolean): string | null`
  - `updateConditionDraft` 성공 결과와 `HouseholdProfileForm` props에 `remaining: number | null`

- [ ] **Step 1: 실패하는 테스트**

```js
test('leaves out only the notices the answers rule out', () => {
  // 서울 공고와 부산 공고(상세 없음), 희망 지역 서울
  const rows = assessRentalNotices(
    [seoul, busan],
    [],
    { ...married, desired_regions: ['서울특별시'] },
    now,
  );
  const { visible } = filterHousingNotices(rows, { ...noFilters, hideIneligible: true });
  assert.deepEqual(
    visible.map(({ slug }) => slug),
    [seoul.slug],
  );
});
test('does not judge without conditions', () => {
  assert.equal(assessRentalNotices([seoul], [], null, now)[0].assessment, undefined);
});
```

```js
assert.equal(remainingRentalsText(32, true), '지금까지 답으로 남은 임대 공고 32건');
assert.equal(
  remainingRentalsText(0, true),
  '지금까지 답으로 남은 임대 공고가 없어요. 희망 지역을 넓혀 보세요.',
);
assert.equal(remainingRentalsText(0, false), '지금까지 답으로 남은 임대 공고가 없어요.');
assert.equal(remainingRentalsText(null, true), null);
```

공고 예시는 `entities/housing-notices/lib/listRentalNotices`를 시험하는 기존 테스트의 예시를 따른다.

- [ ] **Step 2:** 두 테스트 → FAIL
- [ ] **Step 3:** 두 순수 함수를 구현하고 `/housing`의 판정 부분을 `assessRentalNotices`로 바꾼다 → PASS
- [ ] **Step 4:** `countRemainingRentals`: `getMyhomeCatalog`·`getHousingDetails`(실패하면 `[]`)를 읽어 `INELIGIBLE`이 아닌 수를 센다. 모든 예외는 null.
- [ ] **Step 5:** `updateConditionDraft`는 NEXT·SKIP·REVIEW와 이미 처리한 요청(`current.version === requestId`)의 응답에서 적용한 조건에 초안을 얹은 값으로 센다. 나머지 동작은 `remaining: null`. 세기는 저장이 끝난 뒤에 한다.
- [ ] **Step 6:** 조건 화면의 첫 값은 `ConditionsPage`가 세어 넘긴다. 폼은 하단 버튼 위에 높이를 잡아 둔 `role="status"` 한 줄로 보여주고, `item`이 있으면 그리지 않는다.
- [ ] **Step 7:** 같은 조건으로 저장한 뒤 `/housing?conditions=on`의 건수와 같은지 화면에서 확인한다. 목록 조회를 실패시켜도 "다음"이 되는지 본다. 커밋 `feat(conditions): show how many rentals the answers leave`

### Task 4: 혜택 탭

**Files:**

- Create: `widgets/benefit-navigation/ui/BenefitTabs.tsx`
- Modify: `views/benefits/ui/BenefitsView.tsx`, `views/benefits/ui/BenefitsCatalog.tsx`, `views/personalized-benefits/ui/PersonalizedBenefitsView.tsx`, `views/personalized-benefits/ui/PersonalizedBenefitsLoading.tsx`, `docs/architecture.md`

**Interfaces:**

- Produces: `BenefitTab = { ALL: 'all', PERSONAL: 'personal' } as const`, `<BenefitTabs current={BenefitTab} />`

- [ ] **Step 1: 시안 관문.** 375px·1440px 시안을 2~3개 만들어 보여주고 사용자가 고르게 한다. 고르기 전에는 아래를 시작하지 않는다.
- [ ] **Step 2:** `BenefitTabs`: `HousingKindTabs`와 같은 마크업. `aria-label="지원 혜택 종류"`, "전체 혜택" → `/benefits`, "우리 집 맞춤" → `personalizedBenefitsPath`(`prefetch={false}`).
- [ ] **Step 3:** 두 화면과 맞춤 로딩 화면의 제목을 "지원 혜택"으로 하고 탭을 넣는다. `/benefits`의 기존 버튼·원본 링크와 맞춤 화면의 뒤로 가기 링크를 뺀다. `metadata`는 그대로 둔다.
- [ ] **Step 4:** 전체 목록 카드의 맨 아래(결과가 0건이어도)에 "찾는 혜택이 없나요?"와 `/benefits/raw` 링크 "보조금24 원본에서 찾기"를 둔다.
- [ ] **Step 5:** 키보드 초점, `aria-current`, 375px 가로 스크롤, 맞춤 탭의 로딩 모양을 확인한다. 커밋 `feat(benefits): join all and personal benefits with tabs`

### Task 5: 전체 확인

- [ ] **Step 1:** 빌드로 생성 타입을 새로 만든 뒤(`pnpm build`) 독립된 검사인 `npx tsc --noEmit`, `pnpm lint`, `pnpm format:check`, 테스트 3묶음(`entities`, `widgets`+`features`, 나머지)을 동시에 돌린다. Expected: 모두 통과. 기존 타입 오류 3건(`listPreview`)이 사라졌는지도 본다.
- [ ] **Step 2:** 결과를 보고하고 Task 2~4의 배포 승인을 묻는다.

`perf/lighter-pages` worktree가 `app/benefits/page.tsx` 등을 고치고 있다. 이 계획은 그 파일을 건드리지 않지만, 먼저 합쳐진 쪽 위로 다시 맞춘 뒤 검사한다.
