# 공고 목록 주택 유형 필터 Implementation Plan

**Goal:** `/housing`에서 공고를 주택 유형 묶음 하나로 거른다.

**Architecture:** 기존 `housingKindGroup`을 그대로 쓰고, 주소 파라미터 `type`과 드롭다운 하나를 더한다.

**Spec:** [2027-01-01-housing-kind-filter-design.md](../specs/2027-01-01-housing-kind-filter-design.md)

## Review Focus

- 예전 링크의 `supplyType=행복주택`, `kind=임대`는 전처럼 버린다.
- `type=공공분양`처럼 임대 목록에 없는 유형은 버린다.
- 공고가 없는 유형의 링크는 결과 0건과 함께 고른 유형을 보여준다.

## Task 1: 주택 유형 필터

**Files:** `features/housing-filters/lib/{housingSearchParams,filterHousingNotices}.ts`와 각 테스트, `features/housing-filters/ui/HousingNoticeList.tsx`

- [x] 주소 테스트: `type`의 임대 유형은 남고 분양·모르는 유형은 빠진다.
- [x] 필터 테스트: 이름이 달라도 같은 묶음이면 남고, 빈 값이면 모두 남는다.
- [x] `rentalKinds: string[]`(분양 두 유형을 뺀 `HousingKindGroup`)와 `Filters.type: string`을 더한다.
- [x] 목록 화면에 거래 형태 앞 `주택 유형` 드롭다운을 더한다. 공고가 있는 유형만 보여준다.
- [x] 테스트, 타입, 린트, 포맷을 확인하고 360·390·1280px 화면에서 고르기·초기화·줄바꿈을 본다.
