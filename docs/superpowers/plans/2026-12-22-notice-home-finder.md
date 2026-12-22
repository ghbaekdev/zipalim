# 내게 맞는 집 찾기 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 단지가 5곳 이상인 임대 공고 상세에서 예산·면적·지역·공급 유형으로 그 공고 안의 집을 좁혀 준다.

**Architecture:** 서버 컴포넌트가 상세와 주소 사전으로 집 목록을 만들어 클라이언트 카드에 넘긴다. 거르기·그래프·제안은 `features/home-finder/lib`의 순수 함수가 하고, 훅은 입력 상태만 갖는다. 전환 계산기와는 `window` 이벤트로 잇는다.

**Tech Stack:** Next.js 16, React Compiler, Tailwind, 기존 `shared/ui`, `node --test`. 새 패키지 없음.

**Spec:** `docs/superpowers/specs/2026-12-22-notice-home-finder-design.md`
**시안:** https://claude.ai/artifact/Q53MRf8NYWGd7WMJvYTFqa 의 "A+ 막대그래프 추가", "A+ 데스크톱", "A 결과가 없을 때"

## Global Constraints

- `main`(af98022 이후)에서 `feat/home-finder` 브랜치를 만들어 시작한다.
- 단지가 5곳 미만이거나 분양이거나 `locations`가 없는 상세는 전과 똑같이 열린다. Muse 규격과 DB는 바꾸지 않는다.
- 예산은 저장하지 않고 서버·주소·GA4로 보내지 않는다. GA4에는 조건 종류(`budget`, `area`, `region`, `supply`)만 보낸다.
- 처음에는 아무 조건도 고르지 않은 상태다.
- 모르는 호수·면적·금액을 추정하지 않는다. 호수는 공급 유형끼리 더하지 않는다.
- `useMemo`·`useCallback`·`interface`·`enum` 금지, 값 비교는 const로 한다. 테스트가 읽는 파일은 상대 경로와 `.ts` 확장자로 가져온다.
- 터치 영역 44px 이상, 입력칸마다 보이는 이름표. 색과 모서리는 기존 `hub-*` 토큰만 쓴다.

## Review Focus

- 예산에 `3,5`, `.`, `억`, 빈칸, `0` 입력 → `3,5`는 3.5억, `.`과 글자는 오류 표시와 제한 없음, 빈칸과 0은 제한 없음. `NaN`이 보이지 않음 (Task 2 테스트).
- 예산이 어떤 집의 금액과 정확히 같음 → 그 집이 나오고 그래프와 결과 수가 어긋나지 않음 (Task 2, 3 테스트).
- 모든 집의 금액이 같거나 두세 가지뿐인 공고 → 막대 1개, 빠른 선택 중복 없음, 0으로 나누지 않음 (Task 3 테스트).
- 이름이 같은 단지가 주소만 다르거나 한 단지에 같은 금액의 주택형이 여럿 → 목록 key가 겹치지 않고 전환기는 금액이 같은 집을 고름 (Task 1, 6 테스트).
- 주소 사전을 읽지 못함 → 카드는 그대로 나오고 역 정보와 "역 가까운 순"만 빠짐 (Task 1 테스트, Task 5 브라우저).

---

### Task 1: 집 목록 만들기

**Files:**

- Create: `features/home-finder/model/homeFinder.ts`
- Create: `features/home-finder/lib/isHomeFinderTarget.ts`, `features/home-finder/lib/toFinderHomes.ts`
- Test: `features/home-finder/lib/toFinderHomes.test.mjs`

**Interfaces:**

- Consumes: `toMapPlace(place, entry)` (`features/housing-map/lib/toMapPlace.ts`), `normalizeAddress`, `HousingDetail`, `GeocodedAddress`
- Produces:

```ts
export const HOME_FINDER_SECTION = { id: 'home-finder', title: '내게 맞는 집 찾기' } as const;
export const PriceBasis = { DEPOSIT: 'deposit', RENT: 'rent' } as const;
export type PriceBasis = (typeof PriceBasis)[keyof typeof PriceBasis];

export type FinderHome = {
  /** 목록 안에서 겹치지 않는다. */
  key: string;
  name: string;
  /** '강서구'. 같은 이름이 다른 시도에도 있으면 '서울특별시 중구' */
  region: string;
  exclusiveAreaM2: number | null;
  depositKrw: number | null;
  monthlyRentKrw: number | null;
  station: { name: string; distanceM: number } | null;
  /** 공고문 이름 그대로. 호수를 모르면 null */
  supplies: { type: string; count: number | null }[];
};

isHomeFinderTarget(detail: Pick<HousingDetail, 'facts' | 'locations'>): boolean
priceBasis(tenure: HousingTenure): PriceBasis            // model/homeFinder.ts. 전세 → DEPOSIT, 그 밖 → RENT
homePrice(home: Pick<FinderHome, 'depositKrw' | 'monthlyRentKrw'>, basis: PriceBasis): number | null
toFinderHomes(locations: HousingLocation[], geocoded: GeocodedAddress[]): FinderHome[]
```

- [ ] **Step 1: 실패하는 테스트.** `toRentConversion.test.mjs`처럼 `home(fields)`와 `place(name, address, units)` 도우미를 둔다.
  - `합치기`: 같은 단지·주소·면적·보증금·월세이고 유형이 `일반`(4호)과 `주거약자`(null)인 두 줄 → 집 1개, `supplies`는 `[{ type: '일반', count: 4 }, { type: '주거약자', count: null }]`.
  - `주택형만 다름`: 같은 유형의 `36A` 3호와 `36B` 2호 → `count: 5`. 하나가 null이면 `count: null`.
  - `나누기`: 이름이 같고 주소가 다르면 2개이고 `key`가 다르다. 월세만 달라도 2개다.
  - `지역`: `서울특별시 강서구 …` → `강서구`. `서울특별시 중구`와 `인천광역시 중구`가 함께 있으면 두 곳 모두 시도를 붙인다. `경기도 안산시 단원구 …` → `안산시`.
  - `역`: 정확한 좌표만 `station`을 갖고, 대략적인 좌표와 `geocoded: []`는 `null`이다.
  - `표시 조건`: 월세·전세 5곳은 `true`, 4곳·분양·`locations: undefined`·기준 금액이 모두 null은 `false`.
- [ ] **Step 2:** `node --test features/home-finder/lib/toFinderHomes.test.mjs` → 모듈이 없어 FAIL.
- [ ] **Step 3:** 위 시그니처대로 구현한다.
- [ ] **Step 4:** 같은 명령 → PASS.
- [ ] **Step 5:** `git commit -m "feat(home-finder): build the homes a notice offers"` (승인된 설계 문서와 이 계획도 함께 넣는다)

---

### Task 2: 거르기·정렬·면적 구간·예산 입력

**Files:**

- Create: `features/home-finder/lib/filterHomes.ts`, `areaBands.ts`, `parseBudget.ts`
- Modify: `features/home-finder/model/homeFinder.ts`
- Test: `features/home-finder/lib/filterHomes.test.mjs`, `parseBudget.test.mjs`

**Interfaces:**

- Consumes: `FinderHome`, `PriceBasis`, `homePrice`
- Produces:

```ts
export type AreaBand = { id: string; label: string; min: number; max: number }; // min 이상 max 미만
export type HomeFilters = {
  maxKrw: number | null;
  area: AreaBand | null;
  regions: string[];
  supplies: string[];
};
export const HomeSort = { PRICE: 'price', DEPOSIT: 'deposit', STATION: 'station', AREA: 'area' } as const;

filterHomes(homes: FinderHome[], filters: HomeFilters, basis: PriceBasis): FinderHome[]
sortHomes(homes: FinderHome[], sort: HomeSort, basis: PriceBasis): FinderHome[]
sortOptions(homes: FinderHome[], basis: PriceBasis): { value: HomeSort; label: string }[]
areaBands(homes: FinderHome[]): AreaBand[]                // 조건을 뺄 때는 []
parseBudget(text: string, basis: PriceBasis): { maxKrw: number | null; invalid: boolean }
```

- [ ] **Step 1: 실패하는 테스트.**
  - `filterHomes`: 금액이 예산과 같으면 남는다. 금액을 모르는 집은 `maxKrw: null`일 때만, 면적을 모르는 집은 `area: null`일 때만 남는다. 지역 두 곳은 합집합, 지역과 유형은 교집합이다. 유형이 여럿인 집은 하나만 맞아도 남는다.
  - `sortHomes`: 금액 낮은 순, 넓은 순, 역 가까운 순에서 값이 없는 집은 맨 뒤, 같으면 단지 이름순. 받은 배열을 바꾸지 않는다.
  - `sortOptions`: 전세는 `전세금 낮은 순·역 가까운 순·넓은 순`, 월세는 `월세 낮은 순·보증금 낮은 순·역 가까운 순·넓은 순`. 역을 아는 집이 없으면 `역 가까운 순`이 없다.
  - `areaBands`: 최대 59.34㎡ → 경계 20·30·40, 최대 84.99㎡ → 경계 40·60·85. 라벨은 `40㎡ 미만`, `40~60㎡`, `60~85㎡`, `85㎡ 이상`. 정확히 60㎡인 집은 `60~85㎡`. 빈 구간은 빠지고, 남은 구간이 하나면 `[]`.
  - `parseBudget`: 전세 `3.5`와 `3,5` → 350,000,000. 월세 `25` → 250,000, 월세 `1,000` → 10,000,000. 빈칸과 `0` → `{ maxKrw: null, invalid: false }`. `.`, `억`, `-1` → `{ maxKrw: null, invalid: true }`.
- [ ] **Step 2:** `node --test features/home-finder/lib/*.test.mjs` → FAIL.
- [ ] **Step 3:** 구현한다. 쉼표는 전세에서 소수점, 월세에서 천 단위 구분이다.
- [ ] **Step 4:** 같은 명령 → PASS.
- [ ] **Step 5:** `git commit -m "feat(home-finder): filter and sort homes by budget, size and area"`

---

### Task 3: 막대그래프·빠른 선택·제안

**Files:**

- Create: `features/home-finder/lib/priceBars.ts`, `quickPrices.ts`, `suggestChanges.ts`
- Modify: `features/home-finder/model/homeFinder.ts` (금액 규칙)
- Test: `features/home-finder/lib/priceBars.test.mjs`, `suggestChanges.test.mjs`

**Interfaces:**

- Consumes: Task 2의 `HomeFilters`, `filterHomes`
- Produces:

```ts
export const PRICE_RULES: Record<PriceBasis, {
  barSteps: number[]; quickSteps: number[]; raiseKrw: number; emptyRaiseKrw: number;
}>;
// DEPOSIT: 막대 1천만·2천만·5천만·1억·2억, 빠른 선택 1억·5천만·1천만, 올리기 5천만, 0개일 때 1억
// RENT:    막대 1만·2만·5만·10만·20만,     빠른 선택 10만·5만·1만,     올리기 5만,   0개일 때 10만

export type PriceAxis = { startKrw: number; stepKrw: number; size: number; maxKrw: number; overflow: boolean };
priceAxis(homes: FinderHome[], basis: PriceBasis): PriceAxis   // 공고 전체 집으로 한 번 정한다
priceBars(axis: PriceAxis, homes: FinderHome[], basis: PriceBasis, budgetKrw: number | null):
  { count: number; filledPercent: number }[]
quickPrices(homes: FinderHome[], basis: PriceBasis): number[]

export const ChangeKind = { REGION: 'region', AREA: 'area', SUPPLY: 'supply', BUDGET: 'budget' } as const;
export type HomeChange = { kind: ChangeKind; label: string; count: number; filters: HomeFilters };
suggestChanges(homes: FinderHome[], filters: HomeFilters, basis: PriceBasis): HomeChange[]
raiseBudget(homes: FinderHome[], filters: HomeFilters, basis: PriceBasis): { maxKrw: number; added: number } | null
```

규칙: 값은 오름차순, p 지점은 `values[Math.floor((n - 1) * p)]`. 시작은 최솟값을 단위로 내림한다. 단위는 `(85% 지점 − 시작) / 단위`의 올림이 13 이하인 첫 후보이고, 없으면 가장 큰 후보다. `size`는 최댓값까지 필요한 막대 수와 13 중 작은 값이다. 넘침 막대의 채움 비율은 막대 시작부터 `maxKrw`까지를 기준으로 하고, 예산이 `maxKrw` 이상이면 100이다. 다른 막대의 폭은 `stepKrw`다.

- [ ] **Step 1: 실패하는 테스트.** 부천시 행복주택의 실제 월세 16개를 고정값으로 쓴다: `103820, 109930, 111900, 118480, 172530, 182680, 198270, 209940, 264030, 279570, 284250, 290100, 363100, 382450, 424950, 511910`
  - `priceAxis`: 시작 100,000, 단위 50,000, `size` 9, `overflow` false. `priceBars`의 `count`는 `[4, 3, 1, 4, 0, 2, 1, 0, 1]`.
  - `quickPrices`: `[110000, 200000]`이고 그 금액 이하는 2집, 7집이다.
  - 전세금 1.5억~8억을 5천만원 간격으로 하나씩과 12억 한 집 → `size` 13, `overflow` true, 마지막 막대에 7.5억 이상이 모인다. 단위는 5천만원이다.
  - 예산 3.25억이면 3억 막대의 `filledPercent`는 50, 앞 막대는 100, 뒤는 0. 예산 null이면 모두 100. 예산이 최고가면 마지막 막대도 100이다.
  - 모든 집이 60만원으로 같으면 막대 1개, `count`는 집 수와 같고 빠른 선택은 1개 이하이며 `NaN`이 없다.
  - `raiseBudget`: 3억 이하 1집, 3.4억 1집 → `{ maxKrw: 350000000, added: 1 }`. 예산 없음, 결과 0개, 늘지 않음은 null.
  - `suggestChanges`: 지역만 풀면 5집, 예산을 1억 올리면 2집, 면적을 풀어도 0집 → `REGION`(5), `BUDGET`(2) 순서. 라벨은 `지역을 전체로 넓히기`, `면적을 전체로 넓히기`, `공급 유형을 전체로 넓히기`, 전세 `전세금 1억원 올리기`, 월세 `월세 10만원 올리기`. 결과가 있으면 `[]`.
- [ ] **Step 2:** `node --test features/home-finder/lib/*.test.mjs` → FAIL.
- [ ] **Step 3:** 구현한다.
- [ ] **Step 4:** 같은 명령 → PASS.
- [ ] **Step 5:** `git commit -m "feat(home-finder): chart prices and suggest the next change"`

---

### Task 4: 카드 화면

**Files:**

- Create: `features/home-finder/model/useHomeFinder.ts`
- Create: `features/home-finder/ui/HomeFinderCard.tsx`, `BudgetField.tsx`, `PriceChart.tsx`, `ChipGroup.tsx`, `CollapsedChoices.tsx`, `HomeList.tsx`

**Interfaces:**

- Consumes: Task 1~3의 함수, `formatKrw`(`entities/housing-notices/lib/formatHousingFacts`), `formatDistance`(`features/housing-map/lib/describeMapNotice`), `StationLine`, `DetailCard`, `trackEvent`
- Produces: `HomeFinderCard({ homes, basis, onConvert }: { homes: FinderHome[]; basis: PriceBasis; onConvert?: (home: FinderHome) => void })`. `onConvert`는 Task 6에서 쓰고, 없으면 버튼을 그리지 않는다.

- [ ] **Step 1: `useHomeFinder(homes, basis)`.** 상태는 예산 글자, 면적 구간 id, 지역, 공급 유형, 정렬, 보이는 개수다. 보이는 개수는 5로 시작해 10씩 늘고, 조건이나 정렬이 바뀌면 5로 돌아간다. "조건 초기화"는 정렬을 뺀 모든 조건을 비운다. 조건을 처음 바꿀 때 `trackEvent('home_finder_use', { filter: ChangeKind 값 })`를 한 번만 보낸다. 막대 높이는 예산만 뺀 조건으로 거른 집으로 센다.
- [ ] **Step 2: 카드.** 순서는 설계의 "화면" 절을 따른다. `lg` 이상은 왼쪽 조건, 오른쪽 결과다. 고정 문구:
  - 소개: `이 공고의 집 {n}개 중에서 골라 드려요.`
  - 이름표: `전세금은 얼마까지 괜찮으세요?` / `월세는 얼마까지 괜찮으세요?`, 단위 `억원 이하` / `만원 이하`, placeholder `제한 없음`
  - 입력 오류: `숫자로 입력해 주세요.`
  - 올리기: `{5천만원|5만원} 더 올리면` · `{n}개 더 보여요`
  - 결과: `{n}개 찾았어요` / `조건에 맞는 집이 없어요`
  - 제안: 제목 `조건을 하나만 바꾸면 볼 수 있어요`, 버튼 오른쪽 `{n}개 보기`, 제안이 없으면 `하나만 바꿔서는 맞는 집이 없어요. 조건을 초기화해 보세요.`
  - 더 보기: `{n}개 더 보기` (n은 남은 집 수)
  - 안내: `단지·면적·금액이 같은 집은 하나로 합쳤어요. 공급 유형마다 신청 자격이 달라요. 최종 내용은 공고문에서 확인해 주세요.`
- [ ] **Step 3: 집 한 줄.** 전세는 보증금을 크게 적고 월세가 0보다 크면 `월 {금액}`을 작게 붙인다. 월세는 `월 {금액}`을 크게, `보증금 {금액}`을 작게 적는다. 금액을 모르면 `금액은 공고문 확인`. 공급 유형은 `{유형} {n}호`, 모르면 `{유형} · 호수는 공고문 확인`.
- [ ] **Step 4: 접근성.** 결과 수는 `aria-live="polite"`, 칩은 `aria-pressed`, 접는 버튼은 `aria-expanded`, 그래프는 `role="img"`와 `aria-label="{전세금|월세}별 집 수 그래프. 지금 예산 안에 {n}개"`.
- [ ] **Step 5:** `pnpm lint && pnpm exec tsc --noEmit` → 오류 없음.
- [ ] **Step 6:** `git commit -m "feat(home-finder): add the home finder card"`

---

### Task 5: 공고 상세에 넣기

**Files:**

- Create: `widgets/housing-notice-details/lib/detailExtras.ts`
- Modify: `widgets/housing-notice-details/lib/housingDetailToc.ts`, `middleAdIndex.ts`, `ui/HousingDetailSections.tsx`
- Modify: `views/housing-notices/ui/HousingNoticeCatalogView.tsx`, `app/housing/[slug]/page.tsx`, `docs/architecture.md`
- Test: `widgets/housing-notice-details/lib/housingDetailToc.test.mjs`, `middleAdIndex.test.mjs`

**Interfaces:**

- Consumes: `isHomeFinderTarget`, `toFinderHomes`, `priceBasis`, `HomeFinderCard`, `HOME_FINDER_SECTION`, `RENT_CONVERSION_SECTION`
- Produces:

```ts
export type DetailExtras = { homeFinder: boolean; rentConversion: boolean };
/** 섹션 사이에 끼우는 카드의 자리. 집 찾기는 units 뒤, 전환기는 costs 뒤, 그 섹션이 없으면 lead(섹션들 앞) */
placeExtras(sections: { id: HousingSectionId }[], extras: DetailExtras):
  { lead: DetailExtra[]; after: Partial<Record<HousingSectionId, DetailExtra>> }
export type DetailExtra = typeof HOME_FINDER_SECTION | typeof RENT_CONVERSION_SECTION;

housingDetailToc(detail, extras?: Partial<DetailExtras>)   // 두 번째 인자가 boolean에서 바뀐다
middleAdIndex(sections, extras?: Partial<DetailExtras>)    // 같다
```

- [ ] **Step 1: 실패하는 테스트.** 기존 테스트의 `true`를 `{ rentConversion: true }`로 바꾸고 더한다.
  - 목차: `units`와 `costs`가 있고 둘 다 켜면 `detail-units, home-finder, detail-costs, rent-conversion` 순서이고 섹션 번호는 그대로다. 두 섹션이 모두 없으면 `housing-match` 뒤에 `home-finder, rent-conversion` 순서다.
  - 광고: `overview, costs, units, eligibility, notes`에 `{ homeFinder: true }`면 `units`(2)를 건너뛰어 3이다.
- [ ] **Step 2:** `node --test widgets/housing-notice-details/lib/*.test.mjs` → FAIL.
- [ ] **Step 3:** `placeExtras`를 만들고 목차, 모바일 목차, 본문, 광고 자리가 모두 이것을 쓰게 한다. `HousingDetailSections`와 view에 `homeFinder?: ReactNode`를 더한다.
- [ ] **Step 4:** `page.tsx`에 서버 컴포넌트 `NoticeHomeFinder({ detail })`를 둔다. `getGeocodedAddresses().catch(() => [])`로 읽어 `HomeFinderCard`를 그린다. `isHomeFinderTarget(detail)`일 때만 `Suspense`로 감싸 넘기고, fallback은 같은 id의 `DetailCard`와 `LoadingSkeleton`이다.
- [ ] **Step 5:** `docs/architecture.md`의 도메인 표에 `home-finder` 줄을 더한다.
- [ ] **Step 6:** `node --test widgets/housing-notice-details/lib/*.test.mjs && pnpm lint && pnpm exec tsc --noEmit` → PASS.
- [ ] **Step 7: 브라우저.** `/housing/sh-315155`에서 277개, 3억 9개, 3.5억 23개, 빠른 선택 3억·4억·5억, 막대 시작 1억 5천만원을 확인한다. 3억·40~60㎡·강서구·마포구는 0개이고 제안은 지역 5개, 전세금 2개다. `/housing/rent-21658`은 월세 기준이고 공급 유형 조건이 있다. 단지가 5곳 미만인 `/housing/gh-65449`에는 카드와 목차 항목이 없다. 주소 사전 조회를 잠시 실패하게 바꿔 역 없이 나오는지 보고 되돌린다.
- [ ] **Step 8:** `git commit -m "feat(housing): show the home finder on notices with many homes"`

---

### Task 6: 전환기로 넘기기

**Files:**

- Create: `features/rent-conversions/model/rentUnitRequest.ts`, `features/rent-conversions/lib/findRentUnit.ts`
- Modify: `features/rent-conversions/model/useRentConversion.ts`, `app/housing/[slug]/page.tsx`
- Create: `features/home-finder/ui/ConvertibleHomeFinder.tsx`
- Test: `features/rent-conversions/lib/findRentUnit.test.mjs`

**Interfaces:**

- Consumes: `RentPlace`, `RENT_CONVERSION_SECTION`, `toRentConversion`, `HomeFinderCard`의 `onConvert`
- Produces:

```ts
export const RENT_UNIT_REQUEST_EVENT = 'zipalim:rent-unit-request';
export type RentUnitRequest = { placeName: string; depositKrw: number; monthlyRentKrw: number };
requestRentUnit(request: RentUnitRequest): void            // CustomEvent를 window에 보낸다
findRentUnit(places: RentPlace[], request: RentUnitRequest): { placeName: string; unitKey: string } | null
```

- [ ] **Step 1: 실패하는 테스트.** 단지 이름·보증금·월세가 모두 같은 첫 주택형의 `key`를 준다. 금액이 같은 주택형이 둘이면 첫 번째다. 단지 이름이나 금액이 다르면 null이다.
- [ ] **Step 2:** `node --test features/rent-conversions/lib/findRentUnit.test.mjs` → FAIL.
- [ ] **Step 3:** 구현한다. `useRentConversion`은 `useEffect`로 이벤트를 듣고 맞는 집이 있으면 단지와 주택형을 고르고 보증금 단계를 0으로 돌린다. 맞는 집이 없으면 선택을 바꾸지 않는다. 두 경우 모두 `rent-conversion` 카드로 스크롤하고 `rent-conversion-heading`에 `tabIndex = -1`을 준 뒤 포커스를 옮긴다.
- [ ] **Step 4:** `ConvertibleHomeFinder`는 `'use client'`로 `onConvert`에 `requestRentUnit`을 연결한다. `page.tsx`는 `toRentConversion(detail)`이 null이나 `BLOCKED`가 아닐 때 이것을, 아니면 `HomeFinderCard`를 그린다. 버튼 이름은 `보증금 바꿔보기`이고, 보증금이나 월세가 없거나 0원인 집에는 그리지 않는다.
- [ ] **Step 5:** `node --test features/rent-conversions/lib/*.test.mjs features/home-finder/lib/*.test.mjs && pnpm lint && pnpm exec tsc --noEmit` → PASS.
- [ ] **Step 6: 브라우저.** 전환 조건이 채워진 월세 공고(`/housing/rent-21656`)에서 버튼을 눌러 같은 단지와 금액이 선택되고 포커스가 옮겨지는지 본다. 운영 자료에 전환 조건이 아직 없으면 버튼이 없는 것을 확인하고, 연결은 로컬에서 그 상세에 조건을 임시로 넣어 본 뒤 되돌린다. 운영 DB에는 쓰지 않는다.
- [ ] **Step 7:** `git commit -m "feat(home-finder): open the converter with the chosen home"`

---

### Task 7: 마무리 확인

- [ ] **Step 1:** `node --test $(git ls-files '*.test.mjs')`, `pnpm lint`, `pnpm format:check`, `pnpm build` → 모두 통과.
- [ ] **Step 2: 브라우저.** 390px과 1280px에서 52차·경기북부·부천 공고를 시안과 비교한다. 가로 스크롤이 없고, 탭 키만으로 조건 선택, 0개 제안, 더 보기를 쓸 수 있으며, 포커스 테두리가 보인다.
- [ ] **Step 3:** 네트워크 탭에서 예산을 바꿔도 요청이 없고, `home_finder_use`에 금액과 지역 이름이 없는지 본다.
- [ ] **Step 4:** 고친 것이 있으면 커밋한다. 푸시와 머지는 사용자에게 묻는다.
