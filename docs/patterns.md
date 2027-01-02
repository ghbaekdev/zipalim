# Implementation Patterns

## Entity API 패턴

```
entities/{domain}/api/     — server-only 순수 API 함수 (파일당 1함수)
entities/{domain}/lib/     — 응답 → 화면용 데이터 순수 변환
entities/{domain}/model/   — 타입, const 객체, 라벨
```

```typescript
// entities/benefits/api/getBenefits.ts
import { cacheLife, cacheTag } from 'next/cache';
import 'server-only';

import { createServerSupabase } from '@/shared/lib/supabase/serverClient';

export async function getBenefits(): Promise<Benefit[]> {
  'use cache'; // 서버 메모리
  cacheLife('days');
  cacheTag(BENEFITS_CACHE_TAG);
  return readSharedBenefits();
}

async function readSharedBenefits(): Promise<Benefit[]> {
  'use cache: remote'; // 서버끼리 함께 쓰는 캐시
  cacheLife('days');
  cacheTag(BENEFITS_CACHE_TAG);
  const { data, error } = await createServerSupabase().from('benefits').select(COLUMNS);
  if (error) throw new Error(`Supabase benefits: ${error.message}`);
  return data as unknown as Benefit[];
}
```

- Supabase에서 읽는 공개 데이터는 위처럼 두 단계로 캐시한다. 이유는 [State Management](state-management.md#캐시-규칙)에 있다.
- 캐시 태그는 `entities/{domain}/model/cacheTags.ts`에 상수로 두고, 새 태그는 `app/api/revalidate/route.ts`의 허용 목록에도 넣는다.
- 인자가 큰 객체면 캐시 키가 커지므로 주소·ID 같은 작은 값으로 받는 내부 함수에 `'use cache'`를 둔다. 예: `getHousingDetail`
- 사용자별 데이터(`cookies()`를 읽는 함수)는 캐시하지 않는다.

`entities`에는 React hook을 두지 않는다.

Canonical example: `entities/benefits/`

## 페이지 패턴

### 서버에서 데이터를 받는 페이지

```
entities/{domain}/api/get{Domain}.ts      — 데이터 조회
features/{domain}/model/use{Domain}Filters.ts — 필터 상태
features/{domain}/lib/filter{Domain}.ts   — 순수 필터 함수
widgets/{domain}/ui/{Domain}Card.tsx      — 읽기 전용 카드
views/{domain}/ui/{Domain}View.tsx        — 'use client' 조합
app/{route}/page.tsx                      — 조회 + <View data={...} />
```

Canonical example: `/benefits`

목록이 수백 줄이면 한 줄과 필터에 쓰는 값만 보내고(`toBenefitSummary`), 펼친 줄의 내용은 `/api/benefits/[serviceId]`에서 받는다. 화면 밖의 줄은 `content-visibility: auto`로 그리기를 미룬다. 줄마다 `shared/ui/Collapsible`을 쓰면 접혀 있어도 높이를 재서 화면이 멈추므로 `button aria-expanded`로 여닫는다.

### 클라이언트에서 다시 받는 페이지 (새로고침 버튼)

```
entities/{domain}/api/get{Domain}.ts      — 외부 API + `'use cache'`
app/api/{name}/route.ts                   — entity 호출, toErrorResponse로 에러 처리
features/{domain}/model/use{Domain}.ts    — fetch + reload + loading/error
views/{domain}/ui/{Domain}View.tsx        — 조합
app/{route}/page.tsx                      — <View />만 렌더
```

Canonical example: `/benefits/raw` (`/api/gov24/*`, `useGov24Request`)

### 로딩 화면

스켈레톤은 실제 화면과 같은 틀(폭, 제목, 탭, 행 높이)로 그려 로딩이 끝날 때 레이아웃이 밀리지 않게 한다.

```
views/{domain}/ui/{Domain}Loading.tsx     — 실제 View의 틀 + 불러올 부분만 Skeleton
app/{route}/loading.tsx                   — <{Domain}Loading />
app/{route}/page.tsx                      — 같은 컴포넌트를 Suspense fallback에도 쓴다
```

- 제목·설명·탭처럼 고정된 글자는 스켈레톤 대신 그대로 그린다. 설명 문구는 View 파일에서 상수로 export해 함께 쓴다.
- 검색에 내는 목록(홈·주택 공고·분양·지원 혜택)은 fallback에 필터하지 않은 목록의 앞부분(`LIST_PREVIEW_ROWS`줄)을 넣어 첫 HTML에 내용이 있게 한다. 불러오지 못했을 때만 스켈레톤을 그린다. 줄 모양은 본문과 같은 `*Overview` 컴포넌트를 쓴다. 주소에 필터가 있으면 `ListPreviewSwitch`가 그리기 전에 스켈레톤으로 바꾼다. 홈은 저장한 공고나 내 조건이 있던 브라우저를 `HomeMemory`(localStorage, 내용은 적지 않음)로 알아보고 같은 방법으로 바꾼다.
- 홈의 공고는 마감 임박·곧 시작·새 공고 버튼으로 하나씩 보여주고, 고르지 않은 묶음은 `hidden`으로 첫 HTML에 남긴다. 카드의 이름은 `shortNoticeTitle`, 금액은 `noticePrices`가 만들고, 캘린더 카드도 같은 값을 쓴다. 전세형과 월세형을 함께 모집하는 공고는 `payingRows`로 월세를 내는 집끼리 짝지어 없는 집의 금액이 나오지 않게 한다.
- 공용 조각: `shared/ui/Skeleton`(막대), `LoadingSkeleton`(목록·카탈로그 행), `PageLoading`(제목 + 본문)
- `loading.tsx`는 하위 경로까지 감싼다. 하위 경로의 모양이 다르면 route group으로 나눈다(예: `app/my-page/(overview)/loading.tsx`).
- 공고 상세(`/housing/[slug]`, `/housing/sales/[id]`)는 검색 로봇이 받는 첫 HTML에 본문이 있어야 하므로 로딩 화면을 두지 않고 `export const instant = false`로 기다린다. 상위인 `app/housing`에도 `loading.tsx`를 두지 않고, 목록의 로딩은 `page.tsx`의 Suspense fallback으로만 보여준다.
- 정리한 공고문이 없는 공고는 내용이 거의 없어 `noindex`로 내고 사이트맵에서 뺀다. 정리되면 다시 낸다. 정정 전에 정리한 적이 있는 공고는 신청이 끝나거나 취소되지 않았으면 다시 정리하는 동안에도 빼지 않는다. 두 곳 모두 임대는 `isThinNotice`, 청약홈 화면은 `saleIndexing`으로 판단한다. 공고문을 정리한 상세가 있는 청약홈 화면은 그 상세를 canonical로 가리키고 사이트맵에서 뺀다. 상세를 읽지 못했을 때는 빼지 않는다.
- 마이홈 공고 상세(`/housing/[slug]`)는 머리 → 탭 → 요약 → 집 찾기·내 조건 → 질문별 묶음 순서다. 공고문 섹션은 `questionGroups`로 묶고, 접는 섹션도 `<details>`로 서버에서 그려 첫 HTML에 남긴다. `OpenHashTarget`이 `#detail-*` 주소로 들어온 접힌 섹션을 연다.
- 공급 유형·소득 구간·납부 방식·보증금 비율처럼 고르는 버튼으로 바뀌는 내용은 모두 서버에서 그리고, 고르지 않은 것은 `hidden`으로 숨겨 첫 HTML에 남긴다.
- 분양 목록·지도·캘린더는 공고문을 정리한 상세(`brief`)가 있으면 `/housing/[slug]`를, 없으면 `/housing/sales/[id]`를 연다. 마감 뒤 경쟁 정보가 나온 공고는 청약홈 화면을 연다. 주소는 `saleNoticeHrefs`가 정한다.
- 조건에 따라 달라지는 부분(머리의 숫자와 내 조건 한 줄, 내 조건 카드, 집 찾기, 소득 구간별 금액)만 `Suspense`에 둔다. 내 조건 카드와 집 찾기는 조건이 있으면 카드가, 없으면 집 찾기가 먼저라 하나의 `Suspense`(`MatchAndFinder`)로 묶는다. 내 조건 카드가 없으면 `hub-notice-body`가 오른쪽 칸을 만들지 않는다.
- 버튼이 요청을 기다리는 동안은 `<Button pending>`으로 스피너를 띄운다. 저장 뒤 `router.push`·`router.refresh`는 `useTransition`으로 감싸 이동이 끝날 때까지 pending을 유지한다.

## 입력 폼 패턴

새 폼은 react-hook-form + zod + `shared/ui/Field`로 만든다. 기존 `useActionState` 폼은 고칠 이유가 있을 때 옮긴다.

```
entities/{domain}/model/{domain}Schema.ts      — 저장하는 값의 zod 스키마. 한도는 DB check와 맞춘다
entities/{domain}/api/create{Domain}.ts        — server-only 저장
features/{domain}-forms/model/*FormSchema.ts   — 엔티티 스키마에 동의처럼 폼에서만 쓰는 값을 extend
features/{domain}-forms/model/submit*.ts       — 서버 액션. unknown을 받아 같은 스키마로 다시 검증
features/{domain}-forms/model/use*Form.ts      — useForm, 제출·성공·실패 상태
features/{domain}-forms/ui/*Form.tsx           — Controller로 Field와 입력을 잇는다
```

- `form.formState`와 `form.watch`는 React Compiler가 캐시할 수 있으므로 `useFormState`와 `useWatch`로 읽는다.
- 버튼이 비활성으로 바뀌기 전의 연속 제출은 `useRef`로 막는다.
- 로그인 없이 받는 폼은 서버 액션에서 횟수를 제한하고, 입력값은 로그에 남기지 않는다.

Canonical example: `/contact` (`features/inquiry-forms`)

## Feature model / lib 분리

- `features/{domain}/model/`: 상태 훅, fetch 훅, 기능 전용 타입·상수
- `features/{domain}/lib/`: 순수 필터·정렬·집계 함수. `use*` hook을 두지 않는다

## 필터 상태 초기화

데이터가 바뀔 때 필터를 기본값으로 되돌려야 하면 `useEffect`로 setState하지 말고, 상태에 기준 키(`fetchedAt` 등)를 같이 저장해 렌더 중에 비교한다. 예: `features/gov24-services/model/useServiceFilters.ts`

## API Route 패턴

`app/api/[name]/route.ts`에서 `GET` 등을 export한다. 본문은 entity 함수 호출과 `Response.json()`만 두고, 에러는 `shared/lib/api/errorResponse.ts`의 `toErrorResponse(e)`로 돌려준다.
