# 청약 해설 1: 화면 틀과 첫 글 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `/articles` 목록과 `/articles/income-limits` 글을 실제 공고 표와 함께 연다. 나머지 13편은 등록만 하고 숨긴다.

**Architecture:** 글 정보는 `entities/housing-articles`의 상수, 본문은 글마다 TSX 파일 하나다. 공고 표의 줄은 순수 함수로 고르고, `app/articles/_lib`의 캐시 함수가 자료를 읽어 view에 props로 넘긴다.

**Tech Stack:** Next.js 16 Cache Components, React 19, Tailwind 4, `node --test`

**Spec:** `docs/superpowers/specs/2026-12-25-housing-articles-design.md`

## Global Constraints

- 새 패키지를 넣지 않는다. `app/housing/[slug]`, `views/housing-notices`, `widgets/housing-notice-details`를 고치지 않는다.
- 게시일(`publishedOn`)이 없는 글은 목록·사이트맵·홈에 없고 운영에서 404다. 개발 서버에서는 검토할 수 있게 연다.
- 글과 표가 모두 첫 HTML에 있다. 자료를 읽지 못하면 표만 빠진다.
- 본문 16px 이상, 줄 간격 1.625, 한 줄 최대 42rem, 터치 영역 44px, 이모지 없음. 상태는 글자로 적는다.
- 말투는 `-어요`. 공고 문구는 `접수`, `공고문`을 쓴다.
- `useMemo`·`useCallback`·`interface`·enum을 쓰지 않는다. 값 비교는 상수로 한다.

## Review Focus

- 맞벌이인지 이름에 적지 않은 구간만 있는 공고(`rent-21692`): 추측하지 않고 표에서 뺀다. (Task 2)
- "3인 이하" 금액만 저장된 분양(`sale-1539`): 2인에도 그 금액을 쓴다. (Task 2)
- 신혼부부 일반공급에 소득 기준이 없는 청년안심주택(`soco-6953`): 청년 금액이 아니라 "소득 기준 없음"이다. (Task 2)
- LH 본부 다섯 곳이 같은 기준으로 낸 공고: 한 줄만 나온다. (Task 3)
- 게시하지 않은 글이나 없는 주소: 운영 빌드에서 상태 코드가 404다. (Task 5)

---

### Task 1: 유형 묶음

**Files:**

- Create: `entities/housing-notices/lib/housingKindGroup.ts`
- Test: `entities/housing-notices/lib/housingKindGroup.test.mjs`

**Interfaces:**

- Produces: `HousingKindGroup`(const + type: HAPPY `행복주택`, PURCHASED `매입임대·특화 임대`, PUBLIC_RENTAL `국민·영구·공공임대`, LONG_TERM `장기전세·장기안심`, YOUTH_SAFE `청년안심주택`, PUBLIC_SALE `공공분양`, PRIVATE_SALE `민영분양`, OTHER `기타`), `housingKindGroup(notice: Pick<MyhomeCatalogItem, 'kind' | 'supplyType' | 'title'>): HousingKindGroup`

- [ ] **Step 1:** 테스트를 쓴다. 스펙의 29가지 이름을 `[kind, supplyType, 기대 묶음]` 표로 모두 확인하고, 제목 예외 넷을 더한다: 빈 이름의 `일반주택형 미리내집` → PURCHASED, `제9차 장기전세주택2(미리내집)` → LONG_TERM, `[토지임대부 사회주택] 옥류서원`(임대) → PURCHASED, 빈 이름의 `마곡 이음스테이(도전숙)` → OTHER.
- [ ] **Step 2:** `node --test entities/housing-notices/lib/housingKindGroup.test.mjs` → 모듈이 없어 FAIL
- [ ] **Step 3:** 구현한다. 분양은 `민영`만 PRIVATE_SALE이고 나머지는 PUBLIC_SALE이다.
- [ ] **Step 4:** 같은 명령 → PASS. 커밋 `feat(articles): group housing types for comparison`

### Task 2: 신혼부부의 2인 가구 소득 한도

**Files:**

- Create: `widgets/article-notices/lib/newlywedIncomeLimits.ts`
- Test: `widgets/article-notices/lib/newlywedIncomeLimits.test.mjs`

**Interfaces:**

- Produces: `type LimitRange = { min: number; max: number }`, `NO_INCOME_LIMIT = 'none'`, `type NewlywedLimits = { single: LimitRange; dual: LimitRange } | typeof NO_INCOME_LIMIT`, `newlywedIncomeLimits(facts: Pick<HousingFacts, 'tenure' | 'income' | 'targetGroups'>, tracks: Pick<SupplyTrack, 'requiresAny' | 'incomeLabels'>[]): NewlywedLimits | null`

규칙: 신혼부부가 대상이 아니면 null. 신혼부부 공급 유형의 `incomeLabels`에 있는 구간만 쓴다. 그런 유형이 없으면 이름에 `신혼`이 있는 구간을, 그것도 없으면 대상이 모두 신혼·신생아·한부모·수급자·기타인 공고의 모든 구간을 쓴다. `coverSmallHouseholds`를 먼저 적용하고, `hasOtherCondition`인 구간은 뺀다. `(2인 가구 등)`이라고 적은 구간이 있으면 같은 맞벌이 구분에서 그 구간만 쓴다. `joinsOtherGroup`인 맞벌이 구간은 양쪽에 넣는다. 금액 있는 구간이 없고 `percent`·`basis`가 모두 null이면 `'none'`. 한쪽이라도 비면 null.

- [ ] **Step 1:** 운영 값 그대로 테스트를 쓴다.

| 공고              | single           | dual              |
| ----------------- | ---------------- | ----------------- |
| `rent-21693`      | 6452897          | 7626151           |
| `rent-21698`      | 6452897          | 7626151           |
| 충북 매입임대Ⅰ    | 4693016          | 5866270           |
| `sh-315160`       | 7039524~8799405  | 10559286~11732540 |
| `sale-1539`       | 7533763~9793892  | 9040516~15067526  |
| `sale-2026000652` | 7533763~10547268 | 9040516~12054021  |
| `soco-6953`       | `'none'`         | `'none'`          |
| `rent-21692`      | null             | null              |
| `soco-6952`(청년) | null             | null              |

- [ ] **Step 2:** `node --test widgets/article-notices/lib/newlywedIncomeLimits.test.mjs` → FAIL
- [ ] **Step 3:** 구현한다.
- [ ] **Step 4:** PASS. 커밋 `feat(articles): read the couple income limits of a notice`

### Task 3: 표에 넣을 공고 고르기

**Files:**

- Create: `widgets/article-notices/lib/pickIncomeNotices.ts`
- Test: `widgets/article-notices/lib/pickIncomeNotices.test.mjs`

**Interfaces:**

- Consumes: Task 1, Task 2
- Produces: `type IncomeNotice = { slug: string; title: string; supplier: string; kindLabel: string; status: ApplicationStatus; opensOn: string | null; closesOn: string | null; limits: NewlywedLimits }`, `pickIncomeNotices({ notices, details, tracks, now }: { notices: MyhomeCatalogItem[]; details: HousingDetailRow[]; tracks: Pick<HousingMatchBriefRow, 'notice_slug' | 'document_version' | 'supplyTracks'>[]; now: number }): IncomeNotice[]`

규칙: 중복 공고, 취소·정정 중 공고, 지금 원문의 상세가 없는 공고, 한도가 null인 공고는 뺀다. 접수 중·예정을 마감이 빠른 순으로, 모자라면 공고일이 6개월(183일) 안인 끝난 공고를 최신순으로 채운다. 묶음마다 2건, 모두 8건까지다. 공급기관·묶음·한도가 모두 같은 공고는 하나만 넣는다.

- [ ] **Step 1:** 테스트: 진행 중 우선과 마감순, 묶음마다 2건, 같은 한도의 LH 매입임대 셋은 한 줄, 183일이 지난 공고 제외, 원문이 바뀐 상세 제외, 빈 입력은 `[]`.
- [ ] **Step 2:** `node --test widgets/article-notices/lib/pickIncomeNotices.test.mjs` → FAIL
- [ ] **Step 3:** 구현한다. → PASS. 커밋 `feat(articles): pick the notices an article shows`

### Task 4: 글 목록과 등록

**Files:**

- Create: `entities/housing-articles/model/articles.ts`, `entities/housing-articles/lib/listArticles.ts`
- Test: `entities/housing-articles/lib/listArticles.test.mjs`

**Interfaces:**

- Produces: `ArticleGroup`(QUESTION `궁금한 것부터`, KIND `주택 유형부터`), `type HousingArticle = { slug: string; title: string; summary: string; topic: string; group: ArticleGroup; publishedOn: string | null; checkedOn: string | null }`, `housingArticles: HousingArticle[]`(스펙의 제목 14개, 시안 목록 A의 순서와 설명), `visibleArticles(includeDrafts: boolean, articles?): HousingArticle[]`, `findArticle(slug, includeDrafts, articles?): HousingArticle | null`, `recentArticles(count, articles?): HousingArticle[]`(게시일 최신순, 초안 제외)

- [ ] **Step 1:** 테스트: 주소 14개가 겹치지 않고 묶음마다 7편, 초안은 `includeDrafts`일 때만 나옴, 최근 글은 게시일 순이고 초안이 없음.
- [ ] **Step 2:** FAIL 확인 → 구현 → PASS. 모든 글의 `publishedOn`은 null로 둔다. 커밋 `feat(articles): register the fourteen articles`

### Task 5: 화면과 주소

**Files:**

- Create: `views/housing-articles/ui/ArticleListView.tsx`, `ArticleView.tsx`, `ArticleTypeTable.tsx`, `IncomeLimitsArticle.tsx`, `widgets/article-notices/ui/IncomeNoticeTable.tsx`, `app/articles/page.tsx`, `app/articles/[slug]/page.tsx`, `app/articles/_lib/incomeNotices.ts`
- Modify: `app/_lib/seo.ts`(`/articles` 주소, `articlePath`, `articleJsonLd`), `app/sitemap.ts`, `widgets/site-footers/ui/SiteFooter.tsx`

**Interfaces:**

- Consumes: Task 3, Task 4
- Produces: `ArticleView({ article, answer, toc, sources, related, children })`, `incomeNotices(): Promise<IncomeNotice[]>`(`'use cache'`, `cacheLife('hours')`, 카탈로그·상세 태그, 실패하면 `[]`과 `cacheLife('minutes')`)

- [ ] **Step 1:** 시안 A의 순서로 화면을 만든다. 표는 `table` 하나를 쓰고 640px보다 좁으면 줄마다 "이름 아래 값"으로 바꾼다.
- [ ] **Step 2:** `income-limits` 본문을 쓴다. 제도 설명은 법령·마이홈 자료로 확인하고 주소를 출처에 넣는다. 금액 표에는 확인한 날짜를 적는다.
- [ ] **Step 3:** 게시한 글이 있을 때만 푸터 링크와 `/articles` 사이트맵 항목을 낸다. 글의 `lastModified`는 `checkedOn`이다.
- [ ] **Step 4:** `pnpm lint && pnpm exec tsc --noEmit && pnpm build` → 통과. `next start`에서 게시하지 않은 글과 없는 주소가 404인지, 임시로 게시일을 넣은 빌드에서 `curl` HTML에 표의 공고명이 있는지 본다.
- [ ] **Step 5:** 375·768·1024·1440px 화면을 찍어 시안과 견준다. 커밋 `feat(articles): open the article list and the income limits article`

### Task 6: 홈과 문서

**Files:**

- Create: `views/support-hubs/ui/RecentArticlesCard.tsx`
- Modify: `views/support-hubs/ui/SupportHubView.tsx`(`ChannelFollowCard` 바로 위), `docs/architecture.md`(도메인 표)

- [ ] **Step 1:** 최근 글 3편을 `SectionCard`로 보인다. 게시한 글이 없으면 그리지 않는다.
- [ ] **Step 2:** lint·tsc·전체 테스트를 돌리고 커밋한다. `feat(articles): show recent articles on the home screen`
- [ ] **Step 3:** 개발 서버를 3000이 아닌 포트로 띄워 사용자에게 `income-limits` 글을 검토받는다. 승인 전에는 게시일을 넣지 않는다.
