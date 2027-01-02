# State Management

## 서버 데이터

| 경우                                    | 방법                                                                                               |
| --------------------------------------- | -------------------------------------------------------------------------------------------------- |
| 페이지 진입 시 한 번 받으면 되는 데이터 | `page.tsx`(Server Component)에서 entity API 호출 → view에 props                                    |
| 자주 안 바뀌는 데이터                   | entity API에 `'use cache'` + `cacheLife` + `cacheTag` (`next.config.ts`의 `cacheComponents: true`) |
| 사용자가 새로 받기를 누르는 데이터      | `app/api/*/route.ts` + `features/{domain}/model/use*.ts`의 `fetch`                                 |

### 캐시 규칙

| 데이터                                            | 캐시                                                                                                                                                                                                                                                                                                                                     |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 누구에게나 같은 데이터 (공고, 혜택 등)            | entity API에 `'use cache'` 안에서 `'use cache: remote'`를 부르는 두 단계 + `cacheLife` + `cacheTag`. 태그는 `entities/{domain}/model/cacheTags.ts`                                                                                                                                                                                       |
| 로그인 사용자별 데이터 (계정, 저장, 조건)         | 캐시하지 않는다. 바뀌면 서버 액션에서 `revalidatePath`                                                                                                                                                                                                                                                                                   |
| 로그인 전에 입력한 조건과 초안                    | DB에 쓰지 않고 httpOnly 쿠키(`zipalim-guest-profile`·`zipalim-guest-draft`, 90일)에 담는다. `getViewerHouseholdProfile`이 계정 또는 쿠키에서 읽고, 로그인 콜백은 쿠키를 옮기지 않고 `/my-page/conditions/import`로 보내며, 본인이 고르면 `resolveGuestConditions`가 계정에 저장하거나 지운다(계정에 조건이 있으면 어느 쪽을 쓸지 고른다) |
| 쓰기 직전 최신 값이 필요한 경로 (Muse, 알림 발송) | 같은 entity API의 `fresh` 인자로 캐시를 건너뛴다                                                                                                                                                                                                                                                                                         |

- 데이터를 게시한 곳에서 태그를 비운다. 앱 안(route handler)에서는 `revalidateTag(tag, { expire: 0 })`, 적재 스크립트에서는 `scripts/revalidate-cache.mjs`가 `POST /api/revalidate`를 호출한다.
- 게시할 때마다 태그를 비우므로 공개 데이터는 `cacheLife('days')`로 둔다. 짧게 두면 바뀌지 않은 데이터를 Supabase에서 다시 받아 전송량만 늘어난다.
- `'use cache'`는 `cache-handlers/memory.mjs`(서버 메모리, 최대 10분), `'use cache: remote'`는 Vercel Runtime Cache에 담긴다. Vercel에서는 Next.js 기본 메모리 캐시가 요청 사이에 남지 않아 요청마다 Supabase를 다시 읽었고, 2026-12에 무료 전송량 5GB를 넘겼다.
- 공고 상세의 `result`는 한 건이 평균 40KB라, 여러 공고를 읽는 조회에서는 쓰지 않는다. DB가 `result`에서 꺼내 둔 생성 열(`facts`·`brief`·`locations`·`unresolved`·`mentions_rolling`·`birth_blocks`)을 읽는다. 본문이 필요한 상세 한 건만 `result`를 읽는다.
- Runtime Cache는 읽은 양(8KB 단위)만큼 요금이 나오므로 `'use cache: remote'`만 쓰지 않고 메모리 캐시를 앞에 둔다. 한 항목은 2MB를 넘을 수 없다. 넘으면 오류 없이 저장만 거절되고(로그의 `Failed to set … 413`) 매번 Supabase를 다시 읽으므로, 공고별 위치(`getHousingLocations`)는 20건씩 나눠 담는다.
- 홈 카드의 금액·면적은 `getNoticeCardFacts`가 집별 금액에서 뽑아 따로 캐시한다(2027-01-02 기준 22KB). 홈을 열 때마다 `getHousingLocations` 전체를 읽지 않는다.
- 공고 상세 본문은 공고마다 `housingDetailTag(slug)`를 단다. Muse가 한 건을 게시하면 목록용 `housing-details`와 그 공고의 태그만 비운다. 본문 전체를 고친 스크립트만 `housing-detail-bodies`를 함께 비운다.
- `revalidateTag(tag, 'max')`는 쓰지 않는다. 이전 값을 한 번 더 주는데, 메모리 캐시가 그 값을 다시 10분 담는다.
- 태그를 비워도 다른 서버의 메모리에는 이전 값이 최대 10분 남는다.
- 목록 화면(홈·주택 공고·분양·지도·캘린더)은 `await requestTime()` 다음에 캐시한 데이터를 읽는다. `Promise.all`로 함께 읽으면 미리 렌더링할 때 읽은 값이 페이지 캐시에 들어가고, 그때 이전 값을 읽었으면 다음에 태그를 비우거나 하루가 지날 때까지 남는다.
- 홈·주택 공고·분양의 Suspense fallback에 넣는 공고는 예외다. 페이지 파일의 `preview*` 함수가 요청을 기다리지 않고 읽어 첫 HTML에 넣고, `cacheLife('listPreview')`(`next.config.ts`, 10분마다 갱신, 최대 1시간)로 굳지 않게 한다. 뒤이어 오는 본문은 요청 시각으로 다시 계산한다.
- 비우지 못해도 `cacheLife`가 끝나면 다시 받는다. 게시본을 못 읽고 로컬 사본을 돌려줄 때처럼 불완전한 결과는 짧게 둔다.
- 브라우저는 `next.config.ts`의 `experimental.staleTimes.dynamic`(60초) 동안 동적 페이지도 다시 쓴다. 탭을 오갈 때 서버에 다시 요청하지 않는다.

클라이언트 fetch 훅은 `{ data, error, isLoading, reload }`를 돌려준다. 언마운트·재요청 시 이전 응답을 버리도록 `cancelled` 플래그를 둔다.

## 클라이언트 상태

- 필터·탭 같은 화면 상태는 `useState`로 `features/{domain}/model/use*Filters.ts`에 모은다.
- 지원 혜택 목록의 필터와 정렬은 주소의 검색 파라미터(`benefitSearchParams`)에 두고 `window.history.replaceState`로 바꾼다. 나이·혼인 경과 년수·주택 보유는 개인 사정이라 주소에 남기지 않고 `useState`로만 둔다.
- 파생 값(필터 결과, 집계)은 상태로 두지 않고 렌더 중에 `features/{domain}/lib`의 순수 함수로 계산한다. `useMemo`는 쓰지 않는다 (React Compiler).

### 지도 화면 (`/map`)

- `readMapNotices`가 공고·상세·위치·분양·주소 사전을 `toMapNotices`로 합치고, `app/map/page.tsx`는 접수 중·예정 공고만 `toMapListNotice`로 줄여 넘긴다. 필터와 범위 계산은 클라이언트에서 한다.
- 주택형별 금액(`units`)은 공고 하나에 수백~수천 줄이라 처음에 보내지 않는다. 핀 글자와 목록 요약은 서버에서 만들고, 면적·분양가 필터에는 `homes`를 쓴다. 공고를 고르면 `useMapUnits`가 `/api/housing/map/units/[key]`에서 받아 붙인다.
- 접수 종료 공고는 필터로 고르거나 주소가 가리킬 때 `useClosedMapNotices`가 `/api/housing/map/closed`에서 받는다. 처음 연 주소에 `status=접수 종료`나 종료된 `notice`가 있으면 서버가 처음부터 넣는다.
- 마감한 공고도 기한 없이 '접수 종료'로 남긴다. 접수 상태를 고르지 않으면 `filterMapNotices`가 숨기고, `notice`로 직접 연 공고는 필터와 상관없이 보인다. 청약홈 분양은 `scripts/applyhome/sync.mjs`가 120일 수집 범위 밖의 이전 공고를 이어 붙여 남긴다.
- 상태는 `features/housing-map/model/useHousingMap.ts` 한 곳에 둔다.

| 상태                                                | 위치                                                                                               |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| 필터, 고른 공고(`notice`)와 주소(`place`)           | 주소의 검색 파라미터(`mapSearchParams`/`toMapSearch`). 처음 값은 view가 `useSearchParams`로 읽는다 |
| 정렬, 마우스를 올린 공고, 모바일 시트 펼침          | `useState`만                                                                                       |
| 지도 범위, "이 지역에서 다시 찾기"로 정한 목록 범위 | `useState`만 (주소에 적지 않는다)                                                                  |

- 필터·선택을 바꾸면 `window.history.replaceState`로 주소만 바꾼다. Next.js의 `useSearchParams`와 함께 동작하고, `router.replace`와 달리 서버 컴포넌트(공고 전체)를 다시 받지 않는다.
- 목록 범위는 지도를 처음 맞춘 범위로 시작하고, 지도를 움직이면 "이 지역에서 다시 찾기"를 누를 때까지 바꾸지 않는다. 지역 필터를 바꾸면 그 지역으로 지도와 목록 범위를 함께 옮긴다. 지도를 불러오지 못하면 목록은 범위 없이 필터에만 맞춘다.

### 공고 캘린더 (`/calendar`)

- 끝난 공고가 대부분이라 `noticesForMonth`로 이번 달부터의 일정과 고른 지난달의 일정만 넘긴다. 달을 넘기면 서버 컴포넌트를 다시 받으므로 따로 API를 두지 않는다. 받는 동안은 `coversMonth`로 알아보고 목록 자리에 스켈레톤을 그린다.
- `app/calendar/page.tsx`가 임대·분양 공고와 저장 목록을 받아 `toCalendarNotices`로 합친 목록을 넘긴다. 날짜 계산과 필터는 클라이언트에서 한다.
- 달·날짜·종류·지역·저장·내 조건 필터는 주소의 검색 파라미터(`calendarSearchParams`)에 둔다. 바꿀 때마다 `useOptimistic`으로 화면을 먼저 바꾸고 `router.replace(..., { scroll: false })`로 주소를 바꾸므로, 지도와 달리 매번 서버 컴포넌트를 다시 요청한다. 주소를 바꾸는 것이라 공고 상세에서 뒤로 가면 보던 달과 날짜로 돌아온다. 캘린더 UI는 `react-day-picker`를 쓴다.

## 나중에 도입할 때

agent-builder-web과 같은 방식으로 들인다.

- 클라이언트 서버 상태가 여러 화면에서 공유되면 → React Query + `@lukemorales/query-key-factory` (`features/{domain}/config/queries.ts`, `features/{domain}/api/use*.ts`)
- 필터를 URL로 공유해야 하면 → nuqs `useQueryStates`
- 도메인 간 전역 상태가 필요하면 → Zustand (`shared/store/` 또는 `features/{domain}/model/`)
