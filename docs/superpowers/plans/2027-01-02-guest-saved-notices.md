# 비회원 저장·맞춤 혜택 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 비회원이 로그인 없이 공고를 저장하고 맞춤 혜택을 보며, 로그인하면 저장한 공고가 계정으로 옮겨진다.

**Architecture:** 쿠키에는 공고 키와 시각만 담고, 제목·지역은 읽을 때 공고 목록에서 채운다. 저장 여부만 필요한 화면은 회원·비회원을 고르는 조회 함수 하나를 쓴다. 로그인 콜백이 쿠키를 한 번에 계정에 넣는다.

**Tech Stack:** Next.js 16, React 19, TypeScript, Supabase, `node --test`

**Spec:** `docs/superpowers/specs/2027-01-02-guest-save-conditions-benefits-design.md`

## Global Constraints

- **시행일(`shared/lib/policyChange.ts`의 `effectiveOn`) 전에는 `main`에 합치지 않는다.** 앞 계획(`2027-01-02-policy-notice-conditions-benefit-tabs.md`)이 먼저 배포돼 있어야 한다.
- CLAUDE.md의 FSD 규칙과 기존 `lib` 테스트의 import 방식(상대 경로, `.ts`)을 따른다.
- 쿠키 이름 `zipalim-guest-saved`, 최대 50건, 90일. 옵션은 비회원 조건 쿠키와 같다.
- DB 구조는 바꾸지 않는다. `.env.local`은 운영 DB이므로 로그인·합치기는 가짜 Supabase로만 시험한다.
- 문구는 설계 문서의 것을 그대로 쓴다.
- push와 배포는 사용자에게 승인받는다.

## Review Focus

- 로그인이 만료된 회원이 저장을 누름 → 쿠키에 몰래 담지 않고 "다시 로그인해 주세요."를 보여준다 (Task 2).
- 공고 목록을 못 읽는 동안 로그인 → 저장한 공고를 "사라진 공고"로 버리지 않고 쿠키를 남긴다 (Task 4).
- 정정 공고가 나와 대표 공고가 바뀜 → 예전 키로 저장한 것도 저장 표시가 나오고 해제된다 (Task 2).
- 손으로 고친 쿠키나 깨진 쿠키 → 맞는 항목만 남고 화면은 열린다 (Task 1).
- 이미 계정에 저장한 공고를 비회원으로 또 저장 → 계정의 기존 기록(시각·원문 버전)이 유지된다 (Task 4).

---

### Task 1: 쿠키와 공고 채우기

**Files:**

- Create: `shared/lib/guestCookie.ts` (`encodeGuestValue`, `decodeGuestValue`, `guestCookieMaxAge`, `guestCookieOptions()`를 `entities/household-profiles`에서 옮김)
- Create: `entities/saved-housing-notices/lib/guestSaved.ts`, `.../lib/toSavedHousingNotice.ts`와 각 `.test.mjs`
- Modify: `entities/household-profiles/lib/guestConditions.ts`, `entities/household-profiles/api/writeGuestConditions.ts`, `features/saved-housing-notices/model/setNoticeSaved.ts`

**Interfaces:**

- Produces:
  - `type GuestSaved = { notice_slug: string; saved_at: string }`
  - `guestSavedCookie`, `GUEST_SAVED_LIMIT = 50`, `isNoticeSaveKey(value: unknown): value is string` (`setNoticeSaved`의 정규식을 옮김)
  - `readGuestSaved(cookie: string | undefined): GuestSaved[]`, `encodeGuestSaved(saved: GuestSaved[]): string | null`
  - `addGuestSaved(saved: GuestSaved[], slug: string, now: number): GuestSaved[] | null` — 꽉 찼으면 null
  - `removeGuestSaved(saved: GuestSaved[], keys: string[]): GuestSaved[]`
  - `toSavedHousingNotice(key: string, catalog: MyhomeCatalog, sales: SaleSnapshot): SavedHousingNotice | null`
  - `fillGuestSaved(saved: GuestSaved[], catalog: MyhomeCatalog, sales: SaleSnapshot): { notices: SavedHousingNotice[]; missing: number }`

- [ ] **Step 1: 실패하는 테스트**

```js
test('reads back what was saved, newest first', () => {
  const one = addGuestSaved([], 'rent-1', Date.UTC(2027, 1, 3));
  const two = addGuestSaved(one, 'applyhome-2', Date.UTC(2027, 1, 4));
  assert.deepEqual(
    readGuestSaved(encodeGuestSaved(two)).map((s) => s.notice_slug),
    ['applyhome-2', 'rent-1'],
  );
});
test('saving twice keeps one entry and its first time', () => {
  const one = addGuestSaved([], 'rent-1', 1_000);
  assert.deepEqual(addGuestSaved(one, 'rent-1', 9_000), one);
});
test('refuses the 51st notice and fits 50 long keys in a cookie', () => {
  const full = Array.from({ length: 50 }, (_, i) => `gh-apply-12-${100000 + i}`).reduce(
    (saved, slug) => addGuestSaved(saved, slug, Date.now()),
    [],
  );
  assert.equal(full.length, 50);
  assert.notEqual(encodeGuestSaved(full), null);
  assert.equal(addGuestSaved(full, 'rent-1', Date.now()), null);
});
test('drops broken entries and survives a broken cookie', () => {
  assert.deepEqual(readGuestSaved('%%%'), []);
  const mixed = encodeGuestValue([['rent-1', 1], ['<script>', 1], ['rent-2', 'x'], null]);
  assert.deepEqual(
    readGuestSaved(mixed).map((s) => s.notice_slug),
    ['rent-1'],
  );
});
test('fills titles from the catalog and counts the missing', () => {
  const { notices, missing } = fillGuestSaved(
    [
      { notice_slug: catalogNotice.slug, saved_at },
      { notice_slug: 'rent-999999', saved_at },
    ],
    catalog,
    sales,
  );
  assert.equal(notices[0].title, catalogNotice.title);
  assert.equal(notices[0].saved_at, saved_at);
  assert.equal(missing, 1);
});
```

쿠키 값은 `[키, 저장 시각(초)]` 배열이다.

- [ ] **Step 2:** 테스트 → FAIL
- [ ] **Step 3:** 구현한다. `toSavedHousingNotice`는 `setNoticeSaved`가 만들던 값과 같아야 한다(청약홈은 `applyhome-` 키와 분양, 카탈로그는 확인된 공고일 때만 `recruitmentId`와 `official_snapshot`). 공고는 `indexHousingRecruitments`로 찾는다.
- [ ] **Step 4:** 새 테스트와 `guestConditions.test.mjs` → PASS. 커밋 `feat(saved): keep guest saved notices in a cookie`

### Task 2: 비회원 저장·해제

**Files:**

- Create: `entities/saved-housing-notices/api/getGuestSaved.ts`, `.../api/writeGuestSaved.ts`
- Modify: `features/saved-housing-notices/model/setNoticeSaved.ts`, `features/saved-housing-notices/ui/SaveNoticeButton.tsx`, `app/housing/[slug]/page.tsx`의 "신청일 알림 받기" 버튼

**Interfaces:**

- Consumes: Task 1
- Produces: `getGuestSaved(): Promise<GuestSaved[]>`, `writeGuestSaved(saved: GuestSaved[]): Promise<void>` (빈 목록이면 쿠키 삭제), `SaveNoticeButton`의 새 prop `needsAccount?: boolean`

- [ ] **Step 1:** 폼에 `guest` 값을 싣는다. `setNoticeSaved`는 계정이 있으면 계정에, 계정이 없고 `guest`면 쿠키에, 계정이 없는데 `guest`가 아니면 "다시 로그인해 주세요."를 돌려준다. 해제는 회원과 같은 `noticeRemovalKeys`를 쓴다.
- [ ] **Step 2:** 50건이 차면 "이 브라우저에는 50건까지 저장할 수 있어요. 로그인하면 더 저장할 수 있어요."를 돌려준다.
- [ ] **Step 3:** 버튼의 로그인 링크는 `needsAccount && !signedIn`일 때만 쓰고 "신청일 알림 받기"에만 준다. 비회원 저장 성공 문구는 "이 브라우저에 저장했어요. 로그인하면 다른 기기에서도 볼 수 있어요."이고 `trackEvent('guest_save')`를 보낸다. `NOTICE_SAVED_EVENT`는 회원일 때만 보낸다.
- [ ] **Step 4:** 기존 `noticeRemovalKeys` 테스트에 "예전 정정 공고 키로 저장한 비회원 기록도 지운다"를 더한다: `removeGuestSaved([{ notice_slug: oldSlug, saved_at }], noticeRemovalKeys(currentSlug, [], catalog))` → `[]`.
- [ ] **Step 5:** 로컬 비회원으로 저장·해제·새로고침을 확인하고 커밋 `feat(saved): save notices without signing in`

### Task 3: 여섯 화면의 저장 표시

**Files:**

- Create: `entities/saved-housing-notices/api/getViewerSavedSlugs.ts`
- Modify: `app/housing/page.tsx`, `app/housing/[slug]/page.tsx`, `app/housing/sales/[id]/page.tsx`, `app/map/page.tsx`, `app/calendar/page.tsx`, `app/page.tsx`, `features/notice-calendar/ui/CalendarFilters.tsx`, `features/notice-calendar/ui/NoticeCalendar.tsx`, `features/notice-calendar/ui/SavedSchedule.tsx`

**Interfaces:**

- Produces: `getViewerSavedSlugs(accountId: string | undefined): Promise<{ notice_slug: string }[]>`

- [ ] **Step 1:** 저장 여부만 쓰는 다섯 화면(홈 제외)을 이 함수로 바꾼다. 상세 두 화면은 비회원이면 청약홈 연결을 읽지 않던 조건(`account ? … : [null, null]`)을 저장한 것이 있을 때로 바꾼다.
- [ ] **Step 2:** 홈의 `savedRows`는 비회원이면 `fillGuestSaved`의 `notices`를 `toSavedNoticeRows`에 넘긴다. 공고 목록이나 분양 목록이 null이면 카드를 그리지 않는다.
- [ ] **Step 3:** 캘린더의 관심 공고 필터와 저장 일정에서 로그인 갈래와 `loginHref`를 없앤다.
- [ ] **Step 4:** 임대 한 건과 청약홈 분양 한 건을 비회원으로 저장해 홈·목록·상세·분양 상세·지도·캘린더에 모두 표시되는지 확인한다. 커밋 `feat(saved): show guest saved notices everywhere`

### Task 4: 로그인할 때 합치기

**Files:**

- Create: `entities/saved-housing-notices/api/saveHousingNotices.ts`, `features/saved-housing-notices/model/importGuestSaved.ts`, `.../model/importGuestSaved.test.mjs`, `.../model/retryGuestImport.ts`
- Modify: `app/auth/callback/route.ts`, `features/saved-housing-notices/model/setNoticeSaved.ts`, `entities/saved-housing-notices/api/saveHousingNotice.ts`

**Interfaces:**

- Produces:
  - `saveHousingNotices(userId: string, notices: SavedHousingNotice[], client?): Promise<void>` — upsert 한 번, `ignoreDuplicates: true`. 기존 `saveHousingNotice`를 대신한다
  - `importGuestSaved(saved: GuestSaved[], deps: { loadCatalog, loadSales, save }): Promise<boolean>` — 쿠키를 지워도 되면 true
  - `retryGuestImport(): Promise<string>` — 서버 액션. 성공하면 빈 문자열

- [ ] **Step 1: 실패하는 테스트** (읽기·저장 함수를 넘겨받아 가짜로 시험한다)

```js
test('moves every notice with its original time', async () => {
  assert.equal(await importGuestSaved(saved, deps), true);
  assert.deepEqual(
    written.map((n) => n.saved_at),
    saved.map((s) => s.saved_at),
  );
});
test('keeps the cookie when the catalog or the write fails', async () => {
  assert.equal(await importGuestSaved(saved, { ...deps, loadCatalog: async () => null }), false);
  assert.equal(
    await importGuestSaved(saved, {
      ...deps,
      save: async () => {
        throw new Error();
      },
    }),
    false,
  );
});
test('drops only notices a loaded catalog no longer has', async () => {
  assert.equal(await importGuestSaved([{ notice_slug: 'rent-999999', saved_at }], deps), true);
  assert.equal(written.length, 0);
});
```

- [ ] **Step 2:** FAIL 확인 → 구현 → PASS. 분양 목록을 못 읽은 것은 `applyhome-` 키가 있을 때만 실패로 본다.
- [ ] **Step 3:** 콜백: 탈퇴 대기 확인 뒤, 조건을 묻는 화면으로 보내기 전에 콜백의 `supabase` 클라이언트로 합친다. true면 응답에서 쿠키를 지운다. false여도 로그인은 그대로 끝낸다.
- [ ] **Step 4:** `setNoticeSaved`는 회원이고 쿠키가 남아 있으면 먼저 합친 뒤 누른 동작을 적용한다. 합치기가 실패해도 누른 동작은 적용한다. 해제할 때는 쿠키에서도 같은 키를 지운다.
- [ ] **Step 5:** 가짜 Supabase로 콜백 전체(합치기 성공·실패·탈퇴 대기)를 확인하고 커밋 `feat(saved): move guest saved notices into the account on login`

### Task 5: 비회원 마이페이지와 메뉴

**Files:**

- Create: `views/my-pages/ui/GuestLoginCard.tsx`, `views/my-pages/ui/GuestImportRetry.tsx`
- Modify: `app/my-page/(overview)/page.tsx`, `views/my-pages/ui/MyPageView.tsx`, `features/household-profiles/ui/DiscardConditionDraft.tsx`, `widgets/household-conditions/ui/AppliedConditionGroups.tsx`, `widgets/site-navigation/ui/SiteNavigation.tsx`, `features/household-profiles/lib/conditionsOrigin.ts`, `app/my-page/conditions/page.tsx`

**Interfaces:**

- Consumes: `fillGuestSaved`, `getGuestSaved`, `retryGuestImport`, `getGuestConditions`
- Produces: `MyPageView`의 `provider: AuthProvider | null`(null이면 비회원), `missingSaved: number`, `unimportedSaved: number`; `ConditionsOrigin.MY_PAGE = 'my-page'`

- [ ] **Step 1:** 비회원이면 로그인으로 보내지 않고 쿠키의 조건·초안·저장 공고로 화면을 연다. 계정 줄 대신 로그인 카드("이 브라우저에만 저장돼 있어요" / "로그인하면 다른 기기에서도 볼 수 있어요")를 두고 "계정" 카드는 뺀다.
- [ ] **Step 2:** 알림 탭은 "로그인하면 관심 공고의 접수 시작과 마감 3일 전에 알려드려요.", 캘린더 탭은 "로그인하면 관심 공고 일정을 쓰던 캘린더에서 볼 수 있어요."와 로그인 버튼. 돌아올 주소는 각각 `/my-page?tab=alerts`, `/my-page?tab=calendar`.
- [ ] **Step 3:** 관심 공고 탭에 `missingSaved`가 있으면 "지금은 찾을 수 없는 공고 N건이 있어요", 회원이고 쿠키가 남아 있으면 "로그인 전에 저장한 공고 N건을 옮기지 못했어요"와 "다시 시도" 버튼(`retryGuestImport`, 누르는 동안 비활성)을 둔다. 공고 목록을 못 읽었으면 기존 오류 문구를 쓴다.
- [ ] **Step 4:** 마이페이지의 조건 링크에 `from=my-page`를 붙이고, 비회원도 마치거나 나가면 `/my-page#household-conditions`로 돌아오게 한다. `DiscardConditionDraft`에 `guest` prop을 더해 `updateConditionDraft`에 넘긴다.
- [ ] **Step 5:** 메뉴는 비회원이라도 저장한 공고나 적용한 조건이 있으면 "마이페이지"를 보여준다.
- [ ] **Step 6:** 비회원(저장 있음·없음), 가짜 회원(쿠키 남음)을 375px·1440px에서 확인하고 커밋 `feat(my-page): open my page to guests`

### Task 6: 비회원 맞춤 혜택

**Files:**

- Modify: `app/benefits/personalized/page.tsx`, `views/personalized-benefits/ui/PersonalizedBenefitsView.tsx`, `features/personalized-benefits/model/assessBenefit.ts`, `features/personalized-benefits/lib/toBenefitViewer.ts`와 테스트, `features/personalized-benefits/model/benefitViewer.ts`, `app/housing/[slug]/page.tsx`의 혜택 영역, `widgets/benefit-results/ui/HousingBenefitResults.tsx`, `features/household-profiles/lib/conditionsOrigin.ts`, `app/my-page/conditions/page.tsx`

**Interfaces:**

- Produces: `ConditionsOrigin.BENEFITS = 'benefits'`, `toBenefitViewer({ withdrawalPending, profile })` (`signedIn`과 `BenefitViewer.GUEST`는 없앤다)

- [ ] **Step 1: 실패하는 테스트**

```js
test('treats guests by their conditions, not their login', () => {
  assert.equal(toBenefitViewer({ withdrawalPending: false, profile: {} }), BenefitViewer.READY);
  assert.equal(
    toBenefitViewer({ withdrawalPending: false, profile: null }),
    BenefitViewer.NEEDS_PROFILE,
  );
  assert.equal(
    toBenefitViewer({ withdrawalPending: false, profile: undefined }),
    BenefitViewer.PROFILE_ERROR,
  );
  assert.equal(
    toBenefitViewer({ withdrawalPending: true, profile: {} }),
    BenefitViewer.UNAVAILABLE,
  );
});
```

- [ ] **Step 2:** FAIL 확인 → 구현 → PASS. 맞춤 화면도 이 상태를 함께 쓰고 `BenefitAccountState`를 없앤다.
- [ ] **Step 3:** 맞춤 화면·공고 상세의 혜택·`assessBenefit`이 `getViewerHouseholdProfile(account?.id)`를 쓴다. 탈퇴 처리 중이면 지금처럼 판정하지 않는다.
- [ ] **Step 4:** 조건이 없으면 전국 후보와 "조건을 입력하면 우리 지역 혜택도 볼 수 있어요", 버튼 "내 조건 입력"을 보여준다. 링크는 `/my-page/conditions?from=benefits`이고 마치거나 나가면 `/benefits/personalized`로 돌아온다. 공고 상세에서는 기존 `from=housing&notice=`를 쓴다.
- [ ] **Step 5:** 비회원 조건 있음·없음, 이사할 지역, 혜택 한 건 판정을 화면에서 확인하고 커밋 `feat(benefits): match benefits with guest conditions`

### Task 7: 방침·약관·가이드와 전체 확인

**Files:**

- Modify: `views/legal-documents/ui/PrivacyPolicyView.tsx`, `views/legal-documents/ui/TermsView.tsx`, `views/service-guides/ui/UsageGuideView.tsx`, `docs/architecture.md`, `docs/state-management.md`
- Delete: `shared/lib/policyChange.ts`와 테스트, `views/legal-documents/ui/PolicyChangeNotice.tsx`, 이들을 쓰는 푸터·홈·`LegalDocument`의 줄

- [ ] **Step 1:** 방침의 비회원 조건 항목, 필수 쿠키 설명, 시행일(13항과 머리)을 공지한 네 문장과 같은 뜻으로 고친다. 약관의 회원 정의·관심 공고 저장 항목과 시행일, 가이드의 로그인 안내와 "관심 공고 저장하기"도 고친다. 시행일은 `policyChange.effectiveOn`에 적힌 날이다.
- [ ] **Step 2:** 공지 문장과 바뀐 본문을 나란히 놓고 공지하지 않은 변경이 없는지 확인한다.
- [ ] **Step 3:** `pnpm build` 뒤 `npx tsc --noEmit`, `pnpm lint`, `pnpm format:check`, 테스트 3묶음을 동시에 돌린다. Expected: 모두 통과.
- [ ] **Step 4:** 커밋하고 시행일에 배포 승인을 묻는다. 배포 뒤 실제 카카오·네이버 로그인으로 합치기를 확인해 달라고 사용자에게 부탁한다.

`perf/lighter-pages` worktree가 `app/map/page.tsx`, `app/calendar/page.tsx`와 지도 코드를 고치고 있다. Task 3은 그 작업이 합쳐진 뒤의 `main`에서 시작한다.
