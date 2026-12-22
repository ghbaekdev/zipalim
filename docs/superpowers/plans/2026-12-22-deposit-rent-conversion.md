# 보증금·월세 전환 계산기 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 임대 공고 상세에서 그 공고의 전환 이율과 한도로 보증금을 움직여 월세와 대출이자를 비교한다.

**Architecture:** 전환 조건은 상세 결과(`facts.conversion`, 주택형별 한도)에 선택 필드로 담는다. 계산은 entity와 feature의 순수 함수가 하고, 클라이언트 카드는 상태와 화면만 맡는다. `HousingNoticeCatalogView`가 카드를 "임대조건" 섹션 뒤 자리에 넣는다.

**Tech Stack:** Next.js 16, React Compiler, Tailwind, 기존 `shared/ui`, `node --test`. 새 패키지 없음.

**Spec:** `docs/superpowers/specs/2026-12-22-deposit-rent-conversion-design.md`
**시안:** https://claude.ai/artifact/Ea3EmW7chpBSKXCrW9AwBN 의 A 슬라이더형, A 데스크톱, 공고별 상태

## Global Constraints

- `HOUSING_DETAIL_SCHEMA`는 2 그대로 둔다. 새 필드가 없는 상세는 전과 똑같이 열린다.
- 이율·한도를 추정하거나 상수로 두지 않는다. 주택형별 한도가 있으면 비율로 계산한 값보다 먼저 쓴다.
- 월세는 10원 미만 버림, 이자는 원 단위 반올림, 단위가 없으면 1,000,000원.
- 월세 공고(`HousingTenure.MONTHLY`)에서만 보인다. 현금과 금리는 서버로 보내거나 저장하지 않는다.
- `useMemo`·`useCallback`·`interface`·`enum` 금지. 테스트가 읽는 파일은 상대 경로와 `.ts` 확장자로 가져온다.
- 터치 영역 44px 이상, 입력칸마다 보이는 이름표.
- 운영 DB 쓰기(Task 6의 `--apply`)는 사용자가 값 목록을 확인한 뒤에만 한다.

## Review Focus

- 같은 공급 유형·주택형·금액이 200줄 넘게 반복되는 LH 공고 → 단지별로 고르고 같은 줄은 하나 (Task 3 테스트).
- 금리를 `3,5`나 빈칸, `.`으로 입력 → `3,5`는 3.5%, 나머지는 월세만 비교하고 `NaN`이 보이지 않음 (Task 3 테스트).
- 주택형을 바꿨는데 전 주택형의 보증금이 새 범위 밖 → 기본 보증금으로 돌아감 (Task 4 브라우저).
- 내 현금이 보증금보다 많음 → 이자 0원, 음수가 되지 않음 (Task 3 테스트).
- 이율은 있지만 어느 방향도 한도를 모름 → 슬라이더 대신 한도 확인 안내 (Task 2 테스트, Task 4 브라우저).

---

### Task 1: 전환 조건 규격과 검사

**Files:**

- Modify: `entities/housing-notices/model/housingDetail.ts`
- Modify: `entities/housing-notices/lib/checkHousingDetail.ts`
- Modify: `entities/housing-notices/data/muse-task.md`
- Test: `entities/housing-notices/lib/checkHousingDetail.test.mjs`

**Interfaces:**

- Produces: `HousingConversion` 타입. `HousingFacts.conversion?: HousingConversion | null`, `HousingLocationUnit.minDepositKrw?: number | null`, `maxDepositKrw?: number | null`

```ts
export type HousingConversion = {
  allowed: boolean;
  increase: { ratePercent: number; maxRentShare: number | null } | null;
  decrease: { ratePercent: number; maxDepositShare: number | null } | null;
  stepKrw: number | null;
  notes: string[];
  source: HousingSource;
};
```

- [ ] **Step 1: 실패하는 테스트.** 정상 예는 `validResult`를 월세 공고로 바꾸고 아래 값을 넣는다. `errors`가 빈 배열이어야 한다.

```js
const conversion = {
  allowed: true,
  increase: { ratePercent: 6, maxRentShare: 0.6 },
  decrease: { ratePercent: 3.5, maxDepositShare: null },
  stepKrw: 1000000,
  notes: ['전환은 연 1회만 할 수 있어요.'],
  source,
};
// units[0]: depositKrw 50000000, minDepositKrw 10000000, maxDepositKrw 70000000
```

`broken` 표에 한 줄씩 더한다: `ratePercent: 0`, `ratePercent: 21`, `maxRentShare: 60`(비율이 아니라 %), `maxDepositShare: 0`, `stepKrw: 0`, `notes: [1]`, `source` 없음, `allowed: false`인데 `increase`가 있음, `maxDepositKrw`가 `depositKrw`보다 작음, `minDepositKrw`가 `depositKrw`보다 큼. 별도 테스트로 `conversion: null`과 필드가 아예 없는 결과가 오류 없이 통과하는지 본다.

- [ ] **Step 2:** `node --test entities/housing-notices/lib/checkHousingDetail.test.mjs` → 새 `broken` 줄이 FAIL.
- [ ] **Step 3: 구현.** `checkConversion(value: unknown)`을 `checkFacts`에서 부르고, 주택형 한도는 `checkLocations`의 주택형 반복문에서 본다. `depositKrw`가 null이면 한도와 비교하지 않는다.
- [ ] **Step 4: `muse-task.md`.** `facts` 예시에 `conversion`, `locations` 예시에 두 한도를 넣고 규칙을 적는다:
  - 비율은 0~1(60% → `0.6`), 이율은 % 숫자(6% → `6`).
  - 전환이 안 된다고 적혀 있으면 `allowed: false`, 두 방향 `null`.
  - 전환은 되는데 이율이 없거나 계약 때 정하면 `allowed: true`, 두 방향 `null`.
  - 전환 언급이 없으면 `conversion: null`. 전세·분양도 `null`.
  - 한쪽 방향만 된다고 적혀 있으면 다른 방향은 `null`이고 그 사실을 `notes`에 적는다.
  - 표에 최대·최소 전환 보증금이 있으면 주택형마다 `maxDepositKrw`·`minDepositKrw`에 원 단위로 적는다. 비율로 계산해 채우지 않는다.
  - 횟수, 첫 증액 금액, 일부 주택만 다른 한도, 월세 몇 개월분 하한은 `notes`에 한 문장씩.
- [ ] **Step 5:** 같은 테스트 PASS, `npx tsc --noEmit` 통과.
- [ ] **Step 6: Commit** `feat(housing): accept deposit and rent conversion terms in notice details`

### Task 2: 전환 계산

**Files:**

- Create: `entities/housing-notices/lib/convertRent.ts`
- Test: `entities/housing-notices/lib/convertRent.test.mjs`

**Interfaces:**

- Consumes: `HousingConversion` (Task 1)
- Produces:

```ts
export type ConvertibleUnit = {
  depositKrw: number;
  monthlyRentKrw: number;
  minDepositKrw: number | null;
  maxDepositKrw: number | null;
};
export type ConversionTerms = Pick<HousingConversion, 'increase' | 'decrease' | 'stepKrw'>;
/** 움직일 수 없는 방향의 끝은 기본 보증금과 같다. */
export function depositRange(
  unit: ConvertibleUnit,
  terms: ConversionTerms,
): { minKrw: number; maxKrw: number; stepKrw: number };
export function convertedRent(
  unit: ConvertibleUnit,
  terms: ConversionTerms,
  depositKrw: number,
): number;
```

- [ ] **Step 1: 실패하는 테스트.** 6% / 3.5%, 단위 100만원.

| 보증금      | 월세    | 증액 | 전환 월세 | 감액 | 전환 월세 |
| ----------- | ------- | ---- | --------- | ---- | --------- |
| 26,856,000  | 111,900 | 10M  | 61,900    | 22M  | 176,060   |
| 101,988,000 | 424,950 | 50M  | 174,950   | 85M  | 672,860   |
| 122,860,000 | 511,910 | 61M  | 206,910   | 103M | 812,320   |
| 24,918,000  | 103,820 | 8M   | 63,820    | 20M  | 162,150   |

부천 표의 나머지 12줄도 `rent-21656`의 `costs` 표에서 옮겨 32개 값을 모두 검사한다. 범위 테스트:

- 첫 줄에 `maxDepositKrw: 36856000`, `maxRentShare: 0.6` → `maxKrw` 36,856,000 (비율로는 39,856,000)
- 보증금 69,624,000·월세 290,100, 한도 없이 `maxRentShare: 0.6` → `maxKrw` 103,624,000
- 보증금 10,000,000, `maxDepositShare: 0.9`, 단위 100,000 → `minKrw` 1,000,000
- `decrease: null`이고 `minDepositKrw`가 있음 → `minKrw`는 기본 보증금
- 한도와 비율이 모두 없음 → `minKrw`와 `maxKrw`가 기본 보증금
- `stepKrw: null` → 1,000,000

- [ ] **Step 2:** `node --test entities/housing-notices/lib/convertRent.test.mjs` → FAIL (모듈 없음).
- [ ] **Step 3: 구현.** 비율 한도는 `floor(월세 × 비율 × 1200 ÷ 이율 ÷ 단위) × 단위`, 감액은 `floor(보증금 × 비율 ÷ 단위) × 단위`. 부동소수점 때문에 한 칸 모자라지 않도록 버리기 전에 `1e-6`을 더한다. 월세는 0 아래로 내려가지 않는다.
- [ ] **Step 4:** 같은 명령 PASS.
- [ ] **Step 5: Commit** `feat(housing): convert deposit and rent by notice terms`

### Task 3: 선택지·비교·입력 해석

**Files:**

- Create: `features/rent-conversions/model/rentConversion.ts` (타입과 상수)
- Create: `features/rent-conversions/lib/toRentConversion.ts`, `compareRent.ts`, `parseLoanInput.ts`
- Test: 세 lib 파일 옆의 `*.test.mjs`

**Interfaces:**

- Consumes: `ConvertibleUnit`, `ConversionTerms`, `convertedRent` (Task 2), `formatKrw`
- Produces:

```ts
export const RentConversionKind = {
  CALCULATOR: 'calculator',
  MANUAL: 'manual',
  BLOCKED: 'blocked',
} as const;
export type RentConversionKind = (typeof RentConversionKind)[keyof typeof RentConversionKind];
export const RENT_CONVERSION_SECTION = {
  id: 'rent-conversion',
  title: '보증금·월세 바꿔보기',
} as const;

export type RentUnitOption = ConvertibleUnit & { key: string; label: string };
export type RentPlace = { name: string; units: RentUnitOption[] };
export type RentConversion =
  | { kind: typeof RentConversionKind.BLOCKED; notes: string[] }
  | {
      kind: typeof RentConversionKind.CALCULATOR | typeof RentConversionKind.MANUAL;
      terms: ConversionTerms;
      places: RentPlace[];
      notes: string[];
    };

export function toRentConversion(
  detail: Pick<HousingDetail, 'facts' | 'locations'>,
): RentConversion | null;
/** 직접 입력한 이율. 월세가 0원이 되기 전까지만 올린다. */
export function manualTerms(ratePercent: number): ConversionTerms;
export type Loan = { cashKrw: number; ratePercent: number };
export type MonthlyCost = { rentKrw: number; interestKrw: number; totalKrw: number };
export function compareRent(
  unit: ConvertibleUnit,
  terms: ConversionTerms,
  depositKrw: number,
  loan: Loan | null,
): { base: MonthlyCost; changed: MonthlyCost; headline: string };
export function parseManwon(text: string): number | null; // 원 단위
export function parseRate(text: string): number | null; // 0~20
```

- [ ] **Step 1: 실패하는 테스트.**
  - `toRentConversion`: 전세이거나 `conversion`이 없거나 null → `null`. `allowed: false` → `blocked`. 두 방향 null → `manual`. 보증금 또는 월세가 null·0인 주택형은 빼고, 남은 게 없으면 `null`. 같은 단지에서 공급 유형·주택형·금액·한도가 같은 줄은 하나. 이름이 같은 단지는 합친다. `label`은 `신혼부부·한부모가족 36A`이고, 라벨이 같은데 금액이 다르면 뒤에 ` · 보증금 1억원 / 월 40만원`을 붙인다. `key`는 단지 안에서 겹치지 않는다.
  - `compareRent`: 101,988,000 / 424,950, 6%, 보증금 121,988,000, 현금 50,000,000, 금리 3 → `base` 424,950 + 129,970 = 554,920, `changed` 324,950 + 179,970 = 504,920, `headline` `매달 내는 돈이 5만원 줄어요`.
  - `loan: null` → 이자 0, `월세가 10만원 줄어요`. 감액이면 `늘어요`. 기본 보증금 → `보증금을 움직여 비교해 보세요`. 차이 0 → `매달 내는 돈이 같아요`.
  - 현금 200,000,000 → 두 이자 모두 0. 금리 0 → 이자 0.
  - `manualTerms(6)`: `decrease` null, 월세 300,000이면 `depositRange` 상한이 기본보다 60,000,000 위.
  - `parseManwon('5,000')` → 50,000,000, `''` → null, `'0'` → 0. `parseRate('3,5')`와 `'3.5'` → 3.5, `'0'` → 0, `''`·`'.'`·`'21'`·`'-1'` → null.
- [ ] **Step 2:** `node --test features/rent-conversions/lib/*.test.mjs` → FAIL.
- [ ] **Step 3: 구현.** `manualTerms`는 `maxRentShare: 1`, `stepKrw: null`을 쓴다.
- [ ] **Step 4:** 같은 명령 PASS.
- [ ] **Step 5: Commit** `feat(rent-conversion): build options and compare monthly cost`

### Task 4: 계산기 카드

**Files:**

- Create: `features/rent-conversions/model/useRentConversion.ts`
- Create: `features/rent-conversions/ui/RentConversionCard.tsx`, `DepositSlider.tsx`, `LoanFields.tsx`, `MonthlyCostTable.tsx`

**Interfaces:**

- Consumes: Task 2·3 전부, `DetailCard`, `Select`, `Input`, `Field`, `Checkbox`, `Button`, `Table`
- Produces: `RentConversionCard({ conversion, source }: { conversion: RentConversion; source?: ReactNode })`

- [ ] **Step 1: 훅.** 상태는 단지, 주택형 `key`, 보증금, 대출 켬, 현금 글자, 금리 글자, 직접 입력 이율 글자. 처음에는 기본 보증금, 대출 꺼짐, 입력칸은 비어 있다. 단지·주택형·직접 이율이 바뀌면 보증금을 기본으로 되돌린다. 현금과 금리가 모두 유효할 때만 `loan`을 넘긴다.
- [ ] **Step 2: 화면.** 시안 A를 따른다. `DetailCard`의 `id`와 `title`은 `RENT_CONVERSION_SECTION`, `aside`는 `source`.
  - 단지가 하나면 이름만, 여럿이면 `Select`.
  - `DepositSlider`: 44px −/+ 버튼, `input type="range"`(`aria-valuetext`는 `formatKrw`), 최소·기본·최대. 움직일 수 없는 방향의 버튼은 `disabled`.
  - `MonthlyCostTable`: 기본 조건과 바꾼 조건의 월세·대출이자·합계. 대출을 계산하지 않으면 월세 줄만 보인다.
  - `lg`에서는 왼쪽에 주택형·보증금, 오른쪽에 대출·결과의 두 칸.
  - 결과 문장은 `aria-live="polite"`.
- [ ] **Step 3: 문구.**
  - 불가: `이 공고는 보증금과 월세를 서로 바꿀 수 없어요.`
  - 직접 입력: `공고문에 전환 이율이 없어요. 공급 기관에 확인한 이율을 넣으면 계산할 수 있어요.` 결과 옆 `참고용`, 아래 `한도는 공급 기관에 확인해 주세요.`
  - 한도를 모르는 방향: `보증금을 올릴 수 있는 한도를 공고문에서 확인해 주세요.` / `낮출 수 있는`. 두 방향 모두면 슬라이더 대신 이 안내만 보인다.
  - 방향이 null: `이 공고에서는 보증금을 낮추는 전환을 계산할 수 없어요.` / `올리는`
  - 공통: `관리비 별도 · 증액 연 6%, 감액 연 3.5%, 100만원 단위 (공고문 기준)` (값은 공고에서), `계약 시점에 임대조건이 바뀔 수 있어요. 대출 가능 여부와 한도는 은행에서 확인해 주세요.` 그 아래 `notes` 목록.
  - 금리 오류: `0~20 사이로 입력해 주세요.`
- [ ] **Step 4:** `npm run lint`, `npx tsc --noEmit` 통과. 화면 확인은 Task 5에서 한다.
- [ ] **Step 5: Commit** `feat(rent-conversion): add the deposit slider card`

### Task 5: 공고 상세에 넣기

**Files:**

- Create: `entities/housing-notices/lib/housingSourceLink.ts` (`housingSourceLink(source, documents): { href: string; label: string; title?: string } | null`)
- Modify: `widgets/housing-notice-details/ui/HousingDetailSections.tsx` (`SourceLink`를 `HousingSourceLink.tsx`로 옮기고 위 함수를 쓴다. `rentConversion?: ReactNode` 추가)
- Modify: `widgets/housing-notice-details/lib/housingDetailToc.ts`, `middleAdIndex.ts`
- Modify: `views/housing-notices/ui/HousingNoticeCatalogView.tsx`, `docs/architecture.md`
- Test: `housingDetailToc.test.mjs`, `middleAdIndex.test.mjs`, `housingSourceLink.test.mjs`

**Interfaces:**

- Consumes: `toRentConversion`, `RENT_CONVERSION_SECTION`, `RentConversionCard`
- Produces: `housingDetailToc(detail, hasRentConversion = false)`, `middleAdIndex(sections, hasRentConversion = false)`

- [ ] **Step 1: 실패하는 테스트.**
  - 목차: `true`면 `detail-costs` 바로 뒤에 `{ id: 'rent-conversion', label: '보증금·월세 바꿔보기' }`(번호 없음). `costs`가 없으면 첫 공고 섹션 앞. 인자가 없으면 결과가 전과 같다.
  - 광고: `['overview','units','costs','eligibility','notes']`에 `true` → 3. 계산기 바로 아래에 광고를 두지 않는다.
  - 근거 링크: PDF `…#page=4`와 `원문 p.4`, 별첨 엑셀은 `별첨 목록`, 모르는 문서는 `null`.
- [ ] **Step 2:** `node --test widgets/housing-notice-details/lib/*.test.mjs entities/housing-notices/lib/housingSourceLink.test.mjs` → FAIL.
- [ ] **Step 3: 구현.** 카드는 `costs` 섹션 뒤, `costs`가 없으면 섹션들 앞에 그린다. 좁은 화면의 목차에도 같은 자리에 넣는다. `toRentConversion`이 `null`이면 카드도 목차 항목도 없다. `docs/architecture.md` 도메인 표에 `rent-conversions` 줄을 더한다.
- [ ] **Step 4:** 같은 명령 PASS, `npm run lint`, `npx tsc --noEmit`, `npm run build` 통과.
- [ ] **Step 5: 브라우저 확인.** 로컬에서만 `getHousingDetail` 결과에 시험 값을 끼워 본다(커밋하지 않는다). 390px와 1280px에서 계산기, 한 방향만, 한도 없음, 직접 입력, 불가, 필드 없음을 열고 키보드(Tab, 화살표)로 움직인다. 주택형을 바꾸면 기본 보증금으로 돌아가는지, 콘솔 오류와 가로 스크롤이 없는지 본다.
- [ ] **Step 6:** 시험 값을 지우고 `git diff`로 확인한 뒤 **Commit** `feat(housing): show the conversion calculator on rental notices`

### Task 6: 게시된 공고 값 채우기

**Files:**

- Create: `scripts/myhome/rent-conversions.mjs`, `scripts/myhome/rent-conversions.json`
- Test: `scripts/myhome/rent-conversions.test.mjs`
- Modify: `docs/commands.md`

**Interfaces:**

- Consumes: `checkHousingDetail`, `housingDocuments`, `createPublicationClient`, `revalidateCache`
- Produces: `applyConversion(result, entry): HousingDetail`. `entry`는 `{ slug, documentVersion, conversion, unitLimits: { place, supplyType, houseType, depositKrw, minDepositKrw, maxDepositKrw }[] }`

- [ ] **Step 1: 실패하는 테스트.** `applyConversion`은 원본을 바꾸지 않고 `facts.conversion`과 맞는 주택형의 한도만 채운다. 맞는 주택형이 없는 `unitLimits` 줄이 있으면 던진다.
- [ ] **Step 2:** `node --test scripts/myhome/rent-conversions.test.mjs` → FAIL, 구현 뒤 PASS.
- [ ] **Step 3: 스크립트.** 기본은 읽기 전용으로 공고별 이율·한도·단위·`notes`와 검사 오류를 표로 출력한다. `--apply`일 때만 `result` 열을 갱신한다. DB의 `document_version`이 `entry`와 다르거나 검사 오류가 있으면 그 공고는 쓰지 않고 이유를 출력한다. 쓰기 전 `result`를 `--backup <경로>`에 저장하고, 경로가 없으면 `--apply`를 거부한다. 끝나면 `revalidateCache(['housing-details'])`.
- [ ] **Step 4: 값 정리.** 실행하는 날 아직 마감하지 않은 월세 공고를 모두 찾아 **공식 공고문 PDF**와 대조해 JSON에 적는다. 정리된 본문만 보고 옮기지 않는다. 최대전환 월세가 표에 있으면 `convertedRent` 결과와 같은지 확인한다.
- [ ] **Step 5: Commit** `feat(housing): add a reviewed backfill for conversion terms`
- [ ] **Step 6: 사용자 확인.** 표를 보여주고 멈춘다. 승인하면, 카드가 배포된 뒤 `node --env-file=.env.local scripts/myhome/rent-conversions.mjs --apply --backup <경로>`를 실행하고 운영 화면에서 두 공고를 열어 본다.

## 마지막 확인

- [ ] `node --test entities/housing-notices/lib/*.test.mjs features/rent-conversions/lib/*.test.mjs widgets/housing-notice-details/lib/*.test.mjs scripts/myhome/*.test.mjs`
- [ ] `npm run lint && npm run format:check && npx tsc --noEmit && npm run build`
