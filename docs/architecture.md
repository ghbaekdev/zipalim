# FSD Architecture (Feature-Sliced Design)

## 디렉토리 구조

```
app/                    # Next.js App Router (page, layout, API route) — 라우팅과 데이터 조회만
├── api/[name]/route.ts # 클라이언트가 다시 받아야 하는 데이터 (새로고침 등)
└── [route]/page.tsx    # Server Component: entity API 호출 → view에 props 전달

views/                  # 페이지 뷰 조합 (특정 라우트 전용)
└── [view]/ui/

widgets/                # 화면 블록 (읽기 전용, props로만 그림)
└── [widget]/ui/

features/               # 사용자 기능 (필터, 새로고침, 상세 펼치기)
└── [feature]/
    ├── model/          # 상태 훅, 클라이언트 fetch 훅, 기능 전용 타입·상수
    ├── lib/            # 순수 함수 (필터, 정렬, 집계)
    └── ui/             # 기능 UI 컴포넌트

entities/               # 비즈니스 엔티티
└── [entity]/
    ├── api/            # server-only 순수 API 함수 (파일당 1개)
    ├── lib/            # 순수 변환 (응답 → 화면용 데이터)
    └── model/          # 타입, const 객체, 라벨

shared/                 # 도메인 무관 공용
├── lib/
│   ├── api/            # 공공데이터포털 인증키·에러, 보조금24 클라이언트, route 에러 응답
│   ├── auth/           # 로그인·돌아갈 주소 (loginPath, returnPath)
│   ├── supabase/       # 서버용 Supabase 클라이언트, 인증 사이트 주소
│   ├── kakao/          # 카카오 지도·공유 SDK 로더, 클러스터
│   └── geo/            # 좌표 영역 계산
└── ui/                 # 두 도메인 이상에서 쓰는 UI
```

## 레이어 의존성 규칙 (단방향)

```
app → views → widgets → features → entities → shared
```

- 상위 레이어는 하위 레이어만 참조한다
- 같은 레이어 간 참조는 책임이 분명할 때만 허용한다
- shared는 어디서든 참조한다
- 역방향 참조는 금지한다

| 레이어       | 역할                               | 예시                                |
| ------------ | ---------------------------------- | ----------------------------------- |
| **app**      | 라우팅, 레이아웃, 서버 데이터 조회 | `app/benefits/page.tsx`             |
| **views**    | 라우트 하나의 화면 조합            | `BenefitsView`                      |
| **widgets**  | 재사용 가능한 읽기 전용 블록       | `BenefitResults`, `HousingKindTabs` |
| **features** | 필터·새로고침 등 사용자 기능       | `useHousingMap`, `SaveNoticeButton` |
| **entities** | 순수 API, 타입, 변환               | `getBenefits`, `Benefit`            |
| **shared**   | 공통 유틸, UI                      | `parseSearchQuery`, `PageHeading`   |

## 클라이언트/서버 경계

- `entities/*/api/*`에는 `import 'server-only';`를 둔다 (import 정렬로 위치는 바뀌어도 된다). 클라이언트 컴포넌트는 여기서 **타입만** `import type`으로 가져온다.
- `entities/*/model/*`, `entities/*/lib/*`는 서버 전용 import(`node:fs`, Supabase 등)를 두지 않는다. 그래야 클라이언트에서도 상수·라벨을 쓸 수 있다.
- `'use client'`는 views와, 상태를 쓰는 features/widgets 컴포넌트에만 둔다.

## 현재 도메인 구조

| 도메인                                                             | entities | features | widgets | views | 라우트                                                             |
| ------------------------------------------------------------------ | -------- | -------- | ------- | ----- | ------------------------------------------------------------------ |
| `benefits` (청년·신혼 정규화 혜택)                                 | ✓        | ✓        | ✓       | ✓     | `/benefits`, `/api/benefits/[serviceId]`                           |
| `gov24-services` (보조금24 원본)                                   | ✓        | ✓        | ✓       | ✓     | `/benefits/raw`, `/api/gov24/*`                                    |
| `housing-notices` (마이홈·SH·GH·LH·청년안심 카탈로그)              | ✓        | ✓        | ✓       | ✓     | `/housing`, `/housing/[slug]`, `/api/housing/muse/*`               |
| `sale-notices` (청약홈 분양)                                       | ✓        | ✓        | ✓       | ✓     | `/housing/sales`, `/housing/sales/[id]`                            |
| `home-highlights` (첫 화면의 임대·분양 공고)                       |          |          | ✓       |       | `/`                                                                |
| `housing-map` (임대·분양 공고 지도)                                | —        | ✓        | ✓       | ✓     | `/map`                                                             |
| `geocoded-addresses` (주소 좌표 사전)                              | ✓        | —        | —       | —     | (`/map`, `/api/housing/muse/results`)                              |
| `saved-housing-notices` (관심 공고)                                | ✓        | ✓        | —       | —     | `/my-page`, `/housing`, `/housing/sales/[id]`, `/map`, `/calendar` |
| `notice-sharing` (공고 공유)                                       | —        | ✓        | —       | —     | `/housing/[slug]`, `/housing/sales/[id]`, `/map`                   |
| `home-finder` (공고 안에서 내게 맞는 집 찾기)                      | —        | ✓        | —       | —     | `/housing/[slug]`                                                  |
| `similar-notices` (끝난 공고에서 권하는 비슷한 공고)               | —        | ✓        | —       | —     | `/housing/[slug]`                                                  |
| `rent-conversions` (보증금·월세 전환 계산기)                       | —        | ✓        | —       | —     | `/housing/[slug]`                                                  |
| `notice-calendar` (공고 캘린더)                                    | —        | ✓        | —       | ✓     | `/calendar`                                                        |
| `calendar-feeds` (캘린더 연결)                                     | ✓        | ✓        | —       | —     | `/my-page`, `/api/calendar/*`                                      |
| `push-alerts` (공고 알림)                                          | ✓        | ✓        | —       | —     | `/my-page`, `/api/alerts/*` (저장 뒤 권유는 모든 화면)             |
| `personalized-benefits` (맞춤 혜택)                                | —        | ✓        | ✓       | ✓     | `/benefits/personalized`, `/housing/[slug]`                        |
| `accounts`·`account-sessions` (로그인)                             | ✓        | ✓        | —       | ✓     | `/login`, `/auth/*`                                                |
| `account-withdrawals` (탈퇴)                                       | ✓        | ✓        | —       | ✓     | `/my-page/withdrawal/*`                                            |
| `legal-documents`·`site-footers` (약관·방침, 공통 푸터)            | —        | —        | ✓       | ✓     | `/terms`, `/privacy`                                               |
| `inquiries` (문의하기)                                             | ✓        | ✓        | —       | ✓     | `/contact`                                                         |
| `housing-articles`·`article-notices` (청약 해설 글, 글 속 공고 표) | ✓        | —        | ✓       | ✓     | `/articles`, `/articles/[slug]`, `/`                               |
| `service-guides`·`feature-samples` (소개·이용 가이드)              | —        | —        | ✓       | ✓     | `/about`, `/guide`                                                 |

## Important Paths

| 용도                             | 경로                                                                                                          |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| 환경변수                         | `.env.local` (예시: `.env.example`)                                                                           |
| Supabase 서버 클라이언트         | `shared/lib/supabase/serverClient.ts`                                                                         |
| 공공데이터포털 인증키·에러       | `shared/lib/api/dataGoKr.ts`                                                                                  |
| 보조금24 클라이언트              | `shared/lib/api/gov24Client.ts`                                                                               |
| Entity API                       | `entities/[entity]/api/`                                                                                      |
| Entity 타입·라벨                 | `entities/[entity]/model/types.ts`                                                                            |
| 정적 데이터                      | `data/regions.json`, `data/benefits.*.json`                                                                   |
| DB 스키마                        | `supabase/migrations/`                                                                                        |
| 적재 스크립트                    | `scripts/load-benefits.mjs`                                                                                   |
| 청년 혜택 수집·검증·병합         | `scripts/benefits/`                                                                                           |
| 주택 공고 수집·품질 보고         | `scripts/myhome/`                                                                                             |
| Muse 작업 지시문                 | `entities/housing-notices/data/muse-task.md`                                                                  |
| 청약홈 분양 수집                 | `scripts/applyhome/sync.mjs`                                                                                  |
| 지도 화면 상태·필터·공고 패널    | `features/housing-map/` (`ui/MapNoticePanel.tsx`)                                                             |
| 지원 혜택 필터 상태·순수 필터    | `features/benefit-filters/model/useBenefitFilters.ts`, `lib/filterBenefits.ts`                                |
| 지원 혜택 목록 조합·한 줄        | `views/benefits/ui/BenefitsCatalog.tsx`, `widgets/benefit-results/ui/BenefitRow.tsx`                          |
| 전체·맞춤 혜택 탭                | `widgets/benefit-navigation/ui/BenefitTabs.tsx`                                                               |
| 맞춤 혜택의 조건 한 줄           | `views/personalized-benefits/ui/BenefitConditionStrip.tsx`                                                    |
| 맞춤 혜택의 지역 선택            | `features/personalized-benefits/ui/BenefitRegionSelect.tsx`                                                   |
| 공고 상세 "내 조건과 비교"       | `widgets/housing-notice-details/ui/HousingAssessmentPanel.tsx`                                                |
| 공고 상세의 3문항 카드           | `widgets/housing-notice-details/ui/QuickMatchCard.tsx`, `lib/judgeQuickMatch.ts`, `model/answerQuickMatch.ts` |
| 공고 상세 배치                   | `views/housing-notices/ui/HousingNoticeCatalogView.tsx`                                                       |
| 공고 상세의 질문별 묶음          | `widgets/housing-notice-details/lib/questionGroups.ts`                                                        |
| 공고 상태별 화면 구분            | `entities/housing-notices/lib/noticeState.ts`                                                                 |
| 공급 유형별 판정·비교            | `entities/housing-notices/lib/assessSupplyTracks.ts`, `trackRequirements.ts`                                  |
| 공급 유형 고르기·접수일          | `widgets/housing-notice-details/ui/TrackMatchCard.tsx`, `lib/trackSchedule.ts`                                |
| 소득 구간별 금액·내 구간         | `entities/housing-notices/lib/myPriceTier.ts`, `viewerPriceTier.ts`                                           |
| 분양 납부 일정                   | `widgets/housing-notice-details/lib/paymentTimeline.ts`, `ui/PaymentPlanCard.tsx`                             |
| 보증금 비율 고르기               | `widgets/housing-notice-details/lib/depositChoices.ts`, `ui/DepositChoices.tsx`                               |
| 집을 고르는 방식 안내·지원 내용  | `widgets/housing-notice-details/lib/homeSelectionNote.ts`, `ui/SupportCard.tsx`                               |
| 청약홈 공고 → 정리된 상세 주소   | `entities/sale-notices/lib/saleNoticeHref.ts`, `housing-notices/api/getHousingBriefs.ts`                      |
| 본문 위 탭·현재 섹션             | `shared/ui/PageTabs.tsx`, `shared/lib/useCurrentSection.ts`                                                   |
| 로그인 전 조건(쿠키) 읽기·검증   | `entities/household-profiles/lib/guestConditions.ts`, `api/getViewerHouseholdProfile.ts`                      |
| 임대 목록 공고·저장 slug 변환    | `entities/housing-notices/lib/listRentalNotices.ts`, `toCurrentSavedSlugs.ts`                                 |
| 캘린더 날짜별 공고·주소 파라미터 | `features/notice-calendar/lib/toCalendarNotices.ts`, `lib/calendarSearchParams.ts`                            |
| 상세 화면의 캘린더 링크 경로     | `features/notice-calendar/lib/housingCalendarPath.ts`                                                         |
| 보낼 알림 계산·문구              | `features/push-alerts/lib/planAlerts.ts`, `lib/alertMessage.ts`                                               |
| 알림 발송                        | `features/push-alerts/model/sendAlerts.ts`, `app/api/alerts/send/route.ts`                                    |
| 서비스 워커(푸시 전용)           | `public/sw.js`                                                                                                |
| Muse 하루 작업 순서              | `entities/housing-notices/data/muse-daily.md`                                                                 |
| 공고 공유 버튼·카카오톡 카드     | `features/notice-sharing/ui/ShareNoticeButton.tsx`, `lib/kakaoNoticeCard.ts`                                  |
| 분양 공고 저장 키                | `entities/sale-notices/lib/saleSaveKey.ts`, `saleSaveLinks.ts`                                                |
| 마이페이지 저장 공고 줄          | `entities/saved-housing-notices/lib/toSavedNoticeRows.ts`                                                     |
| Muse 대기 목록 입력·지시문       | `entities/housing-notices/api/getHousingQueueInput.ts`, `getMuseTaskInstructions.ts`                          |
| Muse 주소 좌표 저장              | `entities/geocoded-addresses/api/geocodeAndSaveAddresses.ts`                                                  |
| 로그인·돌아갈 주소               | `shared/lib/auth/loginPath.ts`, `shared/lib/auth/returnPath.ts`                                               |
| 인증 사이트 주소(서버)           | `shared/lib/supabase/authSiteUrl.ts`                                                                          |
| 카카오 지도 컴포넌트             | `shared/ui/KakaoMap.tsx`, `shared/lib/kakao/`                                                                 |
| 날짜 계산 공용(하루 ms·요일)     | `shared/lib/calendarDate.ts`                                                                                  |
| 페이지 요청 시각                 | `app/_lib/requestTime.ts`                                                                                     |
| 광고 자리(슬롯·크기)·광고 칸     | `shared/lib/adPlacements.ts`, `shared/ui/AdSlot.tsx`                                                          |
