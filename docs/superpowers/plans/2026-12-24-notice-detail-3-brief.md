# 공고 상세 개선 3단계: brief 규격과 Muse Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Muse가 화면용 요약 `brief`를 함께 보내게 하고, 접수가 끝나지 않은 기존 공고도 다시 정리받아 요약 카드에 근거 쪽과 질문을 보여준다.

**Architecture:** `brief` 타입과 검사를 `entities/housing-notices`에 더하고, 게시된 상세의 `brief` 유무를 대기 목록 판정에 넣는다. 화면은 `brief`가 없으면 `summary`를 쓴다. 규격·검사·대기 목록·프롬프트를 한 번에 배포한다.

**Tech Stack:** Next.js 16, Supabase, `node --test`. 새 패키지와 마이그레이션 없음(`result` jsonb 안에 들어간다).

**Spec:** `docs/superpowers/specs/2026-12-24-notice-detail-redesign-design.md`의 "AI 요약", "Muse 예약과 프롬프트"

## Global Constraints

[1단계의 Global Constraints](2026-12-24-notice-detail-1-match.md#global-constraints)를 그대로 따른다. 더해서:

- Task 1~4는 한 브랜치(`feat/notice-brief`)로 한 번에 배포한다. 14:00(한국 시각) 작업이 도는 시간은 피한다. 중간 커밋을 따로 배포하지 않는다.
- `HOUSING_DETAIL_SCHEMA`는 2로 둔다. Muse 예약과 `muse-daily.md`는 바꾸지 않는다.
- 새로 받는 결과에는 `brief`가 필수이고, 읽을 때는 없어도 된다.
- 운영 DB에 직접 쓰지 않는다. 배포와 Muse 채팅 문장 보내기는 사용자가 한다.

### 스펙에 없어서 더한 것

- `scripts/myhome/sync.mjs`도 같은 판정(`pendingHousingNotices`)으로 마이홈 PDF 사본을 만든다. `brief` 유무를 함께 읽지 않으면 다시 정리할 공고의 사본이 준비되지 않을 수 있다.
- `scripts/myhome/rent-conversions.mjs`는 이미 게시된 결과를 `checkHousingDetail`로 다시 검사한다. `brief`를 필수로 하면 옛 상세를 고칠 수 없으므로 이 스크립트만 필수 검사를 끈다.
- 거절 횟수는 원문 버전별로 센다. 전에 한두 번 거절된 뒤 게시된 공고(2026-12-24 기준 `rent-21693` 등 6건)는 다시 정리할 기회가 줄어든다. 현재 상세를 게시한 뒤의 거절만 센다.

## Review Focus

- `brief` 없는 상세를 다시 보냄 → "이미 게시됨"이 아니라 저장됨 (Task 3 테스트).
- 예전에 두 번 거절된 뒤 게시된 공고 → 재정리에서 다시 세 번까지 보낼 수 있음 (Task 3 테스트).
- `brief` 열을 읽지 않는 호출 → 정리된 공고를 대기 목록에 다시 올리지 않음 (Task 3 테스트).
- `incomeLabels`가 `facts.income`과 띄어쓰기 하나 다름 → 어느 이름이 틀렸는지 적힌 오류로 거절 (Task 2 테스트).
- 옛 상세나 규격이 어긋난 `brief`를 화면이 읽음 → 오류 없이 `summary`를 보여줌 (Task 1 테스트).

---

### Task 1: `brief` 타입과 읽기

**Files:**

- Modify: `entities/housing-notices/model/housingDetail.ts`
- Create: `entities/housing-notices/lib/noticeBrief.ts`
- Test: `entities/housing-notices/lib/noticeBrief.test.mjs`

**Interfaces:**

- Produces: 스펙 "AI 요약"의 타입을 다음 이름으로 나눠 내보낸다. 필드 이름과 null 여부는 스펙과 글자까지 같다.

```ts
export const BriefPointLabel = { COST: '비용', LIVING: '거주', CAUTION: '주의' } as const;
export const PaymentWhen = {
  CONTRACT: 'contract', CONSTRUCTION: 'construction', MOVE_IN: 'moveIn', MONTHLY: 'monthly', LATER: 'later',
} as const;
export const HomeSelection = { LISTED: 'listed', FIND_OWN: 'findOwn', ASSIGNED_LATER: 'assignedLater' } as const;
export const TrackRequirement = {
  NEWLYWED: '신혼부부', ENGAGED: '예비신혼부부', SINGLE_PARENT: '한부모가족', CHILD_UNDER_7: '6세 이하 자녀',
  CHILD_UNDER_2: '2세 미만 자녀', TWO_MINORS: '미성년 자녀 2명 이상', MARRIED: '혼인 중', UNMARRIED_CHILD: '미혼 자녀',
  SINGLE_YOUTH: '미혼 청년', SENIOR: '고령자', SUPPORTS_PARENTS: '부모 부양', REFERRAL: '기관 추천',
} as const;
export type PriceTier; export type SupplyTrack; export type PaymentPlan; export type DepositOption; export type HousingSupport;
export type HousingBrief;                 // 스펙의 brief 객체
HousingDetail에 brief?: HousingBrief | null 추가
/** 없거나 lead·points가 규격과 다르면 null. 목록 키가 빠졌으면 []로 채운다 */
noticeBrief(detail: Pick<HousingDetail, 'brief'>): HousingBrief | null
```

- [ ] **Step 1: 실패하는 테스트.** `brief`가 없음·null·`{}`·`points`가 배열이 아님 → `null`. `priceTiers` 키만 빠진 `brief` → `priceTiers: []`이고 나머지는 그대로. 온전한 `brief` → 같은 값.
- [ ] **Step 2:** `node --test entities/housing-notices/lib/noticeBrief.test.mjs` → FAIL. 구현한 뒤 PASS.
- [ ] **Step 3:** `git commit -m "feat(housing): define the notice brief"`

---

### Task 2: `brief` 검사

**Files:**

- Create: `entities/housing-notices/lib/checkHousingBrief.ts`
- Modify: `entities/housing-notices/lib/checkHousingDetail.ts`, `scripts/myhome/rent-conversions.mjs`
- Test: `entities/housing-notices/lib/checkHousingBrief.test.mjs`, `checkHousingDetail.test.mjs`

**Interfaces:**

- Consumes: Task 1의 상수, `checkHousingDetail` 안의 `checkSource`·`isDate`·`isWon`
- Produces:

```ts
type Report = {
  fail: (where: string, message: string) => void;
  warn: (where: string, message: string) => void;
  checkSource: (where: string, source: unknown) => void;
};
checkHousingBrief(brief: unknown, result: { facts: unknown; locations: unknown }, report: Report): void
checkHousingDetail(result, notice, options?: { requireBrief?: boolean })   // 기본 true
```

오류로 거절:

- `brief`가 객체가 아님(`requireBrief: false`면 없거나 null인 것은 통과), 스펙의 11개 키 중 빠진 키가 있음.
- `lead`가 비었거나 200자 초과, `points`가 2~4개가 아니거나 `label`이 상수에 없거나 `text`가 120자 초과, `questions`·`selfChecks`가 3개 초과, 필요한 문자열이 빔.
- `contractDepositPercent.value`와 `support.ratePercent`가 0 초과 100 이하가 아님. `depositOptions.percent`도 같다.
- `source`가 필요한 항목에 없거나 쪽 번호가 범위 밖.
- `priceTiers`·`depositOptions`의 `supplyType`이 `locations[].units[].supplyType`에 없음. `depositOptions`의 `houseType`은 같은 `supplyType` 줄에 있어야 한다.
- `incomeLabels`·`assetLabels`가 `facts`의 `label`에 없음, `requiresAny`·`when`·`homeSelection`이 상수에 없음.
- `priceTiers`의 가구원 수 키가 `1`~`9`가 아니거나 금액이 50만~4,000만원 정수가 아님, `Over`와 `UpTo`가 둘 다 값이 있음.
- 날짜가 형식에 맞지 않거나 `opensAt`이 `closesAt`보다 늦음. 금액·횟수·세대수가 0 이상의 정수나 null이 아님.
- 임대 공고인데 `paymentPlans`가 있음. `homeSelection`이 `findOwn`이 아닌데 `support`가 있음.

경고만: `lead` 150자 초과, `points.text` 80자 초과, `supplyTracks`의 접수일이 `facts.application` 범위 밖, 분양인데 `paymentPlans`가 `[]`, `homeSelection`이 `listed`인데 `locations`가 `[]`. 글자 수는 프롬프트의 상한에서 오류가 되지 않게 여유를 둔다.

- [ ] **Step 1: 실패하는 테스트.** `validResult()`에 통과하는 최소 `brief`를 더하고, 위 오류마다 값 하나만 바꿔 `errors`에 그 자리가 나오는지 단언한다. 예:

```js
test('a new result needs a brief but an old one can still be rechecked', () => {
  const old = validResult((result) => delete result.brief);
  assert.match(checkHousingDetail(old, notice).errors.join(), /brief/);
  assert.deepEqual(checkHousingDetail(old, notice, { requireBrief: false }).errors, []);
});

test('a track must point at labels that exist in facts', () => {
  const { errors } = checkHousingDetail(
    validResult(({ brief }) => {
      brief.supplyTracks = [{ ...track, incomeLabels: ['100%이하'] }];
    }),
    notice,
  );
  assert.deepEqual(errors, [
    "brief.supplyTracks[0].incomeLabels: '100%이하'가 facts.income의 label에 없어요. 글자까지 그대로 옮겨 주세요.",
  ]);
});
```

- [ ] **Step 2:** `node --test entities/housing-notices/lib/check*.test.mjs` → FAIL. 구현한 뒤 PASS. 규격이 어긋난 어떤 값에도 예외를 던지지 않는다(`brief`를 `[]`, `'x'`, `1`로 바꿔 단언).
- [ ] **Step 3:** `rent-conversions.mjs`의 호출에 `{ requireBrief: false }`를 넘긴다. `node --test scripts/myhome/*.test.mjs` → PASS.
- [ ] **Step 4:** `git commit -m "feat(housing): check the notice brief against facts and homes"`

---

### Task 3: 대기 목록

**Files:**

- Modify: `entities/housing-notices/lib/selectHousingQueue.ts`, `entities/housing-notices/api/getHousingDetails.ts`, `entities/housing-notices/api/getHousingSubmissions.ts`, `app/api/housing/muse/results/route.ts`, `scripts/myhome/sync.mjs`, `scripts/myhome/quality-report.mjs`
- Test: `entities/housing-notices/lib/selectHousingQueue.test.mjs`

**Interfaces:**

- Produces:

```ts
DocumentRow에 brief_lead?: unknown; organized_at?: string; submitted_at?: string 추가
/** 상세를 넘기면 그 상세를 게시한 뒤의 거절만 센다. 시각을 모르는 행은 센다 */
countRejections(notice: MyhomeCatalogItem, rejections: DocumentRow[], detail?: DocumentRow): number
```

`brief_lead`는 `result->brief->lead`로 읽는다. 읽지 않았으면(`undefined`) 판단하지 않고, `null`이면 `brief`가 없는 것이다. 상세 전체를 옮기지 않으려고 문장 하나만 읽는다.

- [ ] **Step 1: 실패하는 테스트.**

```js
test('a published detail without a brief goes back behind notices without a detail', () => {
  const a = notice('a', { endsOn: '2026-12-15' });
  const b = notice('b', { endsOn: '2026-12-30' });
  const old = { ...schemaRow(a, 2), brief_lead: null };
  assert.deepEqual(slugs({ notices: [a, b], details: [old] }), ['b', 'a']);
  const version = housingDocumentVersion(a);
  assert.equal(submissionOutcome(input({ notices: [a], details: [old] }), 'a', version), 'accept');
  const done = { ...old, brief_lead: '수원당수에 짓는 집이에요.' };
  assert.equal(
    submissionOutcome(input({ notices: [a], details: [done] }), 'a', version),
    'published',
  );
  assert.deepEqual(slugs({ notices: [a], details: [schemaRow(a, 2)] }), []);
});

test('rejections before the published detail do not use up new attempts', () => {
  const a = notice('gh-1');
  const detail = { ...schemaRow(a, 2), brief_lead: null, organized_at: '2026-12-10T05:00:00Z' };
  const rejected = (submitted_at) => ({ ...schemaRow(a, 2), submitted_at });
  const before = Array(3).fill(rejected('2026-12-10T04:00:00Z'));
  assert.equal(countRejections(a, before, detail), 0);
  assert.equal(countRejections(a, [...before, rejected('2026-12-11T04:00:00Z')], detail), 1);
  assert.equal(countRejections(a, before), 3);
});
```

- [ ] **Step 2:** `node --test entities/housing-notices/lib/selectHousingQueue.test.mjs` → FAIL.
- [ ] **Step 3:** `findCurrent`에 `brief_lead === null`이면 지금 규격이 아닌 것으로 보는 조건을 더한다. `pendingHousingNotices`와 `results/route.ts`는 `findDetail`의 상세를 `countRejections`에 넘긴다(`findDetail`을 내보낸다).
- [ ] **Step 4:** `getHousingDetails(true)`와 `sync.mjs`의 `readDetailVersions`에 `brief_lead:result->brief->lead`를, `sync.mjs`에는 `organized_at`도 더한다. `getHousingSubmissions`(열이 없는 DB용 대체 조회 포함)와 `quality-report.mjs`의 거절 조회에 `submitted_at`을 더하고, 품질 보고서도 현재 상세를 넘긴다. 화면이 쓰는 캐시된 조회에는 더하지 않는다.
- [ ] **Step 5:** `node --test 'entities/**/*.test.mjs' 'scripts/**/*.test.mjs'` → PASS. 스크래치 스크립트로 운영 DB를 읽기만 해 `selectHousingQueue`를 돌리고, 접수 중·예정이며 상세가 있는 공고(2026-12-24 기준 17건)가 상세 없는 공고 뒤에 나오는지 본다.
- [ ] **Step 6:** `git commit -m "feat(muse): queue open notices again until they have a brief"`

---

### Task 4: Muse 프롬프트와 문서

**Files:**

- Modify: `entities/housing-notices/data/muse-task.md`, `docs/commands.md`
- Test: `entities/housing-notices/lib/museTask.test.mjs`

- [ ] **Step 1: 실패하는 테스트.** `muse-task.md`를 읽어 다음을 단언한다.
  - `### 화면용 요약 \`brief\``가 한 번 있고 `### 주택 위치 \`locations\`` 뒤에 온다.
  - 그 절의 `jsonc` 예시에서 끝 쉼표와 주석을 떼고 읽은 `brief`가, 이름과 해시를 맞춘 결과에 넣었을 때 `checkHousingDetail`을 오류 없이 통과한다. 본문 안의 한 줄 예시 세 가지(`priceTiers`, `paymentPlans` 두 개, `support`)도 `{ … }` 자리에 근거를 넣으면 통과한다.
  - `TrackRequirement`, `PaymentWhen`, `HomeSelection`, `BriefPointLabel`의 모든 값과 `HousingBrief`의 11개 키가 본문에 나온다.
- [ ] **Step 2:** `node --test entities/housing-notices/lib/museTask.test.mjs` → FAIL.
- [ ] **Step 3:** 스펙의 "`muse-task.md`에 넣을 문구" 세 가지를 글자 그대로 넣는다. (1) "순서" 4번 바꾸기, (2) 예시의 `"unresolved": [],` 바로 위에 `brief` 줄 넣기, (3) 파일 끝에 `### 화면용 요약 \`brief\`` 전체 붙이기. 스펙의 문구가 Task 2의 검사와 어긋나면 문구가 아니라 검사를 고친다.
- [ ] **Step 4:** `pnpm exec prettier --check entities/housing-notices/data/muse-task.md docs/commands.md`를 통과시키되, 바뀐 뒤에도 문구가 스펙과 같은지 diff로 본다.
- [ ] **Step 5:** `docs/commands.md`의 Muse 절에 더한다: `brief`가 없는 접수 중·예정 공고는 상세 없는 공고 뒤에 다시 줄을 선다, 옛 상세는 새 결과가 통과할 때까지 화면과 지도에 남는다, 세 번 거절되면 `summary`를 계속 쓴다, 마감된 공고는 다시 정리하지 않는다, 바로 돌리려면 보낼 문장(스펙의 "Muse 채팅에 보낼 문장").
- [ ] **Step 6:** 테스트 → PASS. `git commit -m "feat(muse): ask for a brief of every notice"`

---

### Task 5: 요약 카드와 직접 확인할 조건

**Files:**

- Modify: `widgets/housing-notice-details/ui/NoticeSummaryCard.tsx`, `MatchResultCard.tsx`, `HousingAssessmentPanel.tsx`, `features/home-finder/ui/HomeList.tsx`, `app/housing/[slug]/page.tsx`
- Create: `widgets/housing-notice-details/ui/SelfCheckList.tsx`, `entities/housing-notices/lib/contractDeposit.ts`
- Test: `entities/housing-notices/lib/contractDeposit.test.mjs`

**Interfaces:**

- Consumes: `noticeBrief`, `HousingSourceLink`
- Produces: `contractDeposit(priceKrw: number | null, percent: HousingBrief['contractDepositPercent']): string | null` → `계약금 약 2,551만원`(만원에서 반올림), `SelfCheckList({ items, documents })`

- [ ] **Step 1:** `contractDeposit` 테스트: 255,060,000원의 10% → `계약금 약 2,551만원`, 금액이나 비율이 null → `null`, 결과가 1만원 미만 → `null`. FAIL → 구현 → PASS.
- [ ] **Step 2: 요약 카드.** `brief`가 있으면 `lead`, `points`(이름표·문장·쪽 링크), `이런 점이 궁금하다면`과 `questions`(`details`로 접되 HTML에 둔다), `AI가 공고문을 읽고 정리했어요. 쪽 번호를 누르면 원문이 열려요.`를 보여준다. 쪽 링크의 이름은 `p.3`, 접근성 이름은 `원문 3쪽 열기`다. 질문이 없으면 제목도 뺀다. `brief`가 없으면 2단계 화면 그대로다.
- [ ] **Step 3: 내 조건 카드.** `selfChecks`가 있으면 항목 아래 `이 조건은 직접 확인해 주세요`에 제목·설명·쪽 링크를 최대 3개 적는다. "N개 중 N개"에는 넣지 않는다. 부적합이면 보여주지 않는다. `selfChecks`가 있으면 모두 적합일 때의 설명을 `N개 조건이 맞아요. 직접 확인할 조건이 남아 있어요.`로 바꾼다.
- [ ] **Step 4: 집 찾기.** 전세와 월세의 보증금 아래에 `contractDeposit`을 적는다.
- [ ] **Step 5:** 로컬에서 `brief`를 넣은 상세를 임시로 읽게 해 390px와 1440px로 본 뒤 되돌린다. `brief` 없는 `rent-21681`이 전과 같다. 전체 점검과 `pnpm build` → PASS.
- [ ] **Step 6:** `git commit -m "feat(housing): show sourced points and questions in the summary"`

---

### Task 6: 배포와 확인

- [ ] **Step 1:** 사용자에게 배포 시각을 묻는다(14:00 전후를 피한다). 배포는 사용자가 승인한 뒤에 한다.
- [ ] **Step 2:** 배포한 뒤 `GET /api/housing/muse/queue`의 `instructions`에 `화면용 요약 \`brief\``가 있고 `notices`에 `brief` 없는 기존 공고가 있는지 본다. 토큰은 출력하지 않는다.
- [ ] **Step 3:** 그날 바로 정리하고 싶으면 스펙의 "Muse 채팅에 보낼 문장"을 사용자에게 건넨다. 보내지 않으면 다음 14:00에 적용된다.
- [ ] **Step 4:** 첫 실행 뒤 `housing_detail_submissions`에서 게시·거절과 오류를 본다. 같은 오류가 두 공고 이상에서 되풀이되면 프롬프트를 고친다.
- [ ] **Step 5:** `sale-1539`와 접수 중인 공고 두 건의 `brief`에서 금액·날짜·쪽 번호를 원문과 대조하고, 틀린 것을 사용자에게 알린다. 4단계는 이 확인이 끝난 뒤 시작한다.
