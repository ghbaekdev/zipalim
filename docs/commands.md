# Commands

## 환경 설정

`.env.example`을 `.env.local`로 복사해 채운다.

| 변수                                                               | 용도                                                                    |
| ------------------------------------------------------------------ | ----------------------------------------------------------------------- |
| `DATA_GO_KR_SERVICE_KEY`                                           | 공공데이터포털 인증키 (보조금24·청약홈·마이홈)                          |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | 혜택 조회                                                               |
| `SUPABASE_SECRET_KEY`                                              | 적재 스크립트와 Muse 결과 게시 (서버 전용)                              |
| `HOUSING_MUSE_TOKEN`                                               | Muse 예약이 쓰는 토큰                                                   |
| `GITHUB_ACTIONS_TOKEN`                                             | Muse 하루 작업이 공고 수집을 띄울 때. 이 저장소의 Actions 읽기·쓰기만   |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`                            | 웹 푸시 키 한 쌍. 바꾸면 켜 둔 알림이 모두 끊긴다                       |
| `SITE_URL`                                                         | 운영 주소 `https://zipalim.app`. canonical·sitemap·robots와 캐시 비우기 |
| `CACHE_REVALIDATE_TOKEN`                                           | 적재 뒤 운영 화면 캐시 비우기 (`/api/revalidate`)                       |
| `AUTH_SITE_URL`                                                    | 로그인·탈퇴 재인증 콜백 origin (운영 `https://zipalim.app`)             |
| `KAKAO_REAUTH_CLIENT_ID`, `KAKAO_REAUTH_CLIENT_SECRET`             | 회원 탈퇴 재인증                                                        |
| `NAVER_REAUTH_CLIENT_ID`, `NAVER_REAUTH_CLIENT_SECRET`             | 네이버 회원 탈퇴 재인증 (Supabase `custom:naver`와 같은 앱)             |
| `SUPABASE_WITHDRAWAL_SECRET_KEY`                                   | 탈퇴 접수·상태 조회 (서버 전용)                                         |
| `KAKAO_RESTAPI_KEY`                                                | 주소 좌표·가까운 역 조회 (서버·스크립트 전용)                           |
| `KAKAO_JAVASCRIPT_KEY`                                             | 지도 표시·카카오톡 공유 (카카오 콘솔에 사이트 도메인과 제품 링크 등록)  |
| `VWORLD_API_KEY`                                                   | 선택. 카카오가 못 찾은 주소의 보조 조회                                 |
| `HOUSING_DAILY_LIMIT`                                              | 선택. Muse 대기 목록의 하루 공고 수 (기본 30)                           |

## 개발 / 빌드

```bash
pnpm dev
pnpm build
pnpm start
```

Dependabot 브랜치는 `vercel.json`에서 미리보기 배포를 끈다. Vercel 미리보기에는 Supabase 환경 변수가 없어 빌드가 실패한다.

## 코드 품질

```bash
pnpm lint          # ESLint
pnpm lint:fix      # 린트 자동 수정
pnpm format        # Prettier 포맷팅 + import 정렬
pnpm format:check  # 포맷팅 검사
```

## 데이터 적재

```bash
node --env-file=.env.local scripts/load-benefits.mjs
```

`load-benefits.mjs`는 적재 전에 정규화 파일을 `validateNormalized`로 검증하고, 오류가 있으면 종료 코드 1로 멈춘다.

### 청년 혜택 추가

순서를 지킨다.

1. 운영 DB에 마이그레이션 `20261215000000`을 SQL Editor로 적용한다.
2. 새 코드를 배포한다.
3. 수집 → 정규화 → 병합.
   ```bash
   node --env-file=.env.local scripts/benefits/collect.mjs        # 후보를 data/benefits.sources.json에 합치고 .cache/benefits/youth-candidates.json에 ID 목록을 쓴다
   # 정규화: scripts/benefits/normalize-task.md 지시로 배치별 결과를 .cache/benefits/normalized/batch-N.json에 만든다
   node scripts/benefits/merge.mjs .cache/benefits/normalized/*.json  # data/benefits.normalized.json 갱신 + 검증 + 건수 출력
   ```
4. `load-benefits.mjs`로 적재한다.

- 후보가 600건을 넘으면 `collect.mjs`가 파일을 쓰지 않고 종료 코드 2로 멈춘다. 후보 조건을 확인한 뒤 진행한다.
- 기존 `benefits.sources.json` 항목은 다시 쓰지 않는다. 원문이 달라진 기존 ID는 실행 끝에 목록으로 나온다.
- 기존 정규화 행은 `youth_relevance`와 `eligibility.youth`만 덮어쓴다.
- 테스트: `node --test scripts/benefits/*.test.mjs`

보조금24 원본 목록(`/benefits/raw`)은 `getNewlywedServices`가 한 시간 단위로 캐시한다. 화면의 "다시 불러오기"는 캐시된 목록을 다시 받는다. 바로 새로 받으려면 `gov24-services` 태그를 비운다. 상세는 이 목록에 있는 ID만 조회한다.

## 마이홈 주택 공고 동기화

`/housing`은 마이홈과 SH·GH·LH의 전국 공공임대, 서울시 청년안심주택 목록을 보여준다. 같은 카탈로그의 분양 공고는 `/housing/sales`에 청약홈 공고와 함께 나온다. 수집은 화면 요청과 독립적으로 실행한다.

```bash
python3 -m venv .cache/myhome-venv
.cache/myhome-venv/bin/pip install -r scripts/myhome/requirements.txt
MYHOME_PYTHON=.cache/myhome-venv/bin/python node --env-file=.env.local scripts/myhome/sync.mjs
```

- 최근 6개월 조회의 모든 페이지를 수집하고, 이전에 저장한 공고를 유지한다.
- SH는 서울주거포털의 SH 임대·분양 목록과 SH 홈페이지 공고 게시판의 최근 60일, GH는 공식 분양·임대 게시판과 GH 청약센터, LH는 공공데이터포털의 분양임대공고문 조회 서비스(15058530)를 사용한다. 마이홈과 LH 서비스는 같은 인증키에 각각 활용 승인이 필요하다.
- 서울주거포털은 SH 공고를 늦게 싣거나 빠뜨려 SH 홈페이지 목록으로 보완한다. 두 곳은 글 번호가 같고, 겹치면 모집 상태가 있는 포털 것을 쓴다. 한쪽이 실패하면 경고를 남기고 다른 쪽만 쓴다. SH가 글을 내리고 같은 날 같은 제목으로 다시 올리면 새 글 한 건만 표시한다.
- 청년안심주택(`soco-<id>`)은 [청년안심주택 누리집](https://soco.seoul.go.kr/youth/bbs/BMSR00015/list.do?menuNo=400008)의 모집공고 게시판이 쓰는 JSON 목록에서 최근 6개월을 읽는다. 문서화된 API가 아니라 예고 없이 바뀔 수 있다. 접수 기간은 본문의 "청약신청" 줄에서 읽고, 못 읽으면 목록의 청약 시작일 하루로 둔다. 같은 단지의 추가모집은 공고마다 따로 둔다. SH가 내는 공공임대는 SH 게시판에 같은 회차("2026년 2차 청년안심주택")가 있으면 SH 공고 한 건만 표시한다.
- 마이홈과 같은 공고는 목록에 기관 공식 데이터 한 건을 표시한다. 같은 원문을 여러 단지나 모집 범위가 공유하면 개별 공고를 유지한다. 중복으로 숨긴 공고도 기존 상세 주소에서 열 수 있다. SH·GH·LH·청년안심주택 출처가 일시적으로 실패하면 해당 출처의 이전 공고를 유지한다.
- LH 정정공고는 공식 상세 페이지에 게시된 연결로 확인한다. 원공고와 정정본이 같은 모집 건이면 목록에 최신본만 표시한다. 이 확인은 PDF 처리 한도와 별도로 실행한다.
- 접수 중·예정인 전국 임대와 분양 공고 가운데 오늘 확인하지 않은 원문을 최대 10건 확인한다. 정정공고와 처음 확인하는 공고를 먼저, 그다음 마감이 빠른 공고를 확인한다. Muse 대기 목록은 상세가 없는 공고부터 마감이 빠른 순이다. 최근 여섯 달 공고만 조회하지만, 그보다 오래된 공고도 접수 중이면 원문을 확인한다. 마이홈에 정정공고가 따로 올라오면 원공고를 정정공고로 잇는다. GitHub Actions는 `MYHOME_PARSE_LIMIT=100`으로 실행한다. `MYHOME_PARSE_LIMIT=0`은 원문 확인 없이 목록과 게시판 접수 일정을 갱신한다. `--notice=rent-21590`처럼 ID를 지정하면 해당 공고의 원문을 바로 다시 확인한다.
- 세 기관의 공식 공고에서 본문 PDF와 공급주택목록·임대조건 PDF/XLSX 별첨을 찾아 주소, 해시, 쪽수를 카탈로그에 적는다. 내용 정리는 Muse가 한다. 원문을 확보하지 못해도 목록과 공식 공고 링크는 표시하고, 확보하지 못한 이유는 실행 기록의 표에 나온다.
- GH 게시글에 파일명이 서로 다른 공고문 PDF가 여러 개면(단지별 공고문) 첫 파일이 본문, 나머지가 별첨이다. 모두 정정본이어도 같다. 정정본 여러 개와 정정 전 공고문이 섞여 있으면 짝을 알 수 없어 원문 없이 남긴다.
- 기관이 공고문을 HWP로만 올린 공고는 HWP를 LibreOffice(H2Orestart 확장)로 PDF로 바꿔 Supabase Storage의 `housing-documents` 버킷에 올리고, 그 주소를 원문으로 쓴다(`pdfConverted: true`). 공고문이 여러 개면 첫 파일이 본문, 나머지가 별첨이다. 변환본 이름은 HWP의 SHA-256이라 같은 HWP는 한 번만 바꾼다. 변환본에서 한글이 절반 이상의 쪽에서 읽히지 않으면(확장·한글 글꼴 누락) 올리지 않고 `HWP 공고문을 PDF로 바꾸지 못했어요.`로 남긴다. PDF가 있는 공고는 바꾸지 않는다. `--publish`로 실행할 때만 동작하고, 로컬에서는 `soffice`가 PATH에 있거나 `MYHOME_SOFFICE`로 경로를 지정해야 한다.
- Muse는 마이홈 파일을 직접 받지 못한다. `--publish` 실행은 아직 정리하지 않은 접수 중·예정 공고의 마이홈 PDF를 같은 버킷에 원본 SHA-256 이름으로 복사하고, 주소를 카탈로그의 `pdfCopies`에 적는다. 이 주소는 Muse 대기 목록에만 쓰고 화면은 공식 주소를 쓴다. 복사하지 못하면 다음 실행에 다시 시도한다.
- 운영 DB에 `20261214000200_housing_documents_bucket.sql`을 SQL Editor로 적용한다. 적용 전이면 변환본을 올리지 못해 HWP 공고가 원문 없이 남는다.
- 같은 SHA-256의 원본과 쪽별 글자(`text.json`)는 한 번만 저장하고 재사용한다. 이 글자는 숫자 대조에만 쓴다. 정정공고 링크를 따라가고 실패한 원문 확인은 재시도 대상에 남긴다.
- 운영 DB에 `20261122000100_myhome_catalog.sql`과 `20261206000000_housing_detail_publication.sql`을 적용한다. `--publish`는 기존 카탈로그와 로컬 목록을 이어받아 화면용 목록을 Supabase에 게시한다.
- SH·GH·LH 신규 상세 주소의 관심 공고 저장을 위해 운영 DB에 `20261129000000_saved_housing_notice_sources.sql`을, 청년안심주택 공고 저장을 위해 `20261218000000_saved_youth_safe_notices.sql`을 적용한다.
- GitHub 저장소의 **Settings → Secrets and variables → Actions**에 `DATA_GO_KR_SERVICE_KEY`, `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `HOUSING_MUSE_TOKEN`을 저장소 시크릿으로 등록한다. 게시 직후 화면에 반영하려면 `SITE_URL`과 `CACHE_REVALIDATE_TOKEN`(Vercel 환경 변수와 같은 값)도 등록한다. 없으면 캐시가 몇 시간 안에 만료될 때 반영된다. Supabase 설정은 Vercel 운영 배포가 조회하는 프로젝트와 일치해야 한다.
- 마이홈은 GitHub Actions의 해외 서버에서 열리지 않는 것으로 보여, Actions는 `MYHOME_RELAY_URL`(`/api/housing/muse/myhome`, 서울 리전)로 공고문과 마이홈·LH 공고 목록(`apis.data.go.kr`)을 받는다. 목록을 받을 때 Actions는 서비스 키를 보내지 않고 사이트가 Vercel의 `DATA_GO_KR_SERVICE_KEY`를 붙인다. 이 값이 없는 로컬에서는 바로 접속한다. `curl`은 한국에서도 응답을 받지 못하므로 접속 확인에 쓰지 않는다.
- 기본 브랜치의 **Sync Myhome notices** 작업은 매일 14:00 Muse 하루 작업이 띄운다. 오후 4시 7분(한국 시간) 예약은 예비로 남겨 두었다. 첫 목록 게시와 전체 갱신은 **Actions → Sync Myhome notices → Run workflow**에서 실행한다. 원문은 하루에 한 번만 확인하므로, 당일 특정 공고의 정정이나 HWP 변환을 다시 확인할 때는 **Run workflow**의 `notices`에 공고 ID를 쉼표로 적어 실행한다(예: `gh-65449,sale-1513`). 운영 환경에서 `node --env-file=.env.local scripts/myhome/sync.mjs --publish --notice=공고ID`로도 할 수 있다.
- GitHub 러너에서 원본과 글자는 실행 중에만 보관한다. 별도 작업자에서 파일을 보관하려면 영속 디스크를 `MYHOME_DATA_DIR`로 지정한다.
- 강제 종료로 `sync.lock`이 남으면 실행 중인 동기화 작업이 없는 것을 확인한 다음 해당 빈 디렉터리를 제거한다.

## 청약홈 분양 공고 동기화

`/housing/sales`는 청약홈 APT 공고(민영·공공분양·신혼희망타운)를 원본으로, 청약홈에 없는 카탈로그 분양 공고를 더해 보여준다.

```bash
node --env-file=.env.local scripts/applyhome/sync.mjs            # .cache/myhome/applyhome.json에만 쓴다
node --env-file=.env.local scripts/applyhome/sync.mjs --publish  # Supabase applyhome_sales에 게시
```

- 모집공고일 기준 최근 120일의 공고와 공고별 주택형·특별공급 신청·경쟁률·당첨가점을 매번 모두 다시 받는다(약 130건, 15초 안팎). 분양전환 가능임대는 뺀다.
- 국민·신혼희망타운 공고는 모집공고일과 제목의 지구·블록 표기가 같은 카탈로그 분양 공고와 묶는다. 정정 표시만 다른 공고는 하나로 보고, 후보가 둘 이상이면 묶지 않는다. 실행 끝에 유형별 묶인 건수와 묶지 못한 LH 공고를 출력한다.
- 민영 분양은 `scripts/myhome/sync.mjs`가 지난 스냅샷에서 접수가 끝나지 않은 공고를 골라 `sale-<청약홈 번호>`로 카탈로그에 넣고, 청약홈 화면의 "모집공고문 보기" PDF를 확인한다. Muse가 정리하면 청약홈 공고가 그 상세를 연다. 환경 변수 `APPLYHOME_NOTICES`에 청약홈 번호를 쉼표로 적으면 그 공고만 넣고, 없으면 전체를 넣는다. 새 공고는 스냅샷에 오른 다음 수집부터 들어간다.
- 하나라도 받지 못하면 실패하고 이전 스냅샷을 그대로 둔다. 청약홈이 정상 응답으로 빈 목록을 줄 때가 있어(2026-12-21·22), 전체 건수(`totalCount`)가 0이거나 분양 공고·주택형이 0건이면 오류로 보고 다시 시도한다. `--publish`는 게시된 `myhome_catalog`와 묶는다. 게시된 카탈로그가 없으면 묶지 않고 청약홈 공고만 게시한다.
- 운영 DB에 `20261213000300_applyhome_sales.sql`을 SQL Editor로 적용한다. 적용 전이거나 게시 전이면 화면은 로컬 수집 결과를, 그것도 없으면 카탈로그 분양만 보여준다.
- **Sync Myhome notices** 작업이 카탈로그 게시 다음 단계로 실행한다. 카탈로그 수집이 실패해도 이전 카탈로그와 묶어 실행한다.

## 주소 좌표 동기화

`/map`은 공고 주소를 주소 사전(`geocoded_addresses`)의 좌표로 찍는다. 사전은 두 곳에서 채운다.

```bash
node --env-file=.env.local scripts/geocode/sync.mjs            # 조회해 사전에 저장
node --env-file=.env.local scripts/geocode/sync.mjs --dry-run  # 조회만 하고 저장하지 않는다
```

- 대상은 게시된 임대 상세 가운데 현재 형식(`schema_version`)의 `locations` 주소와 장소 이름, 청약홈 분양 스냅샷의 `address`(이름은 공고 제목)다. 주소는 앞뒤·연속 공백만 정리해 키로 쓴다.
- 사전에 없는 주소와 `not_found`이면서 시도가 5회 미만인 주소만 조회한다. HTTP 오류·쿼터 초과로 실패한 주소는 저장하지 않고 다음 실행에 다시 본다. 실행 끝에 found·approximate·not_found·failed 건수와 못 찾은 주소, 실패 이유를 표로 출력한다. 한 건도 조회하지 못하면 종료 코드 1이다.
- 요청 사이에 100ms를 두고 두 건씩 조회한다. `KAKAO_RESTAPI_KEY`가 없으면 안내만 하고 끝낸다.
- Muse 결과가 게시되면 `POST /api/housing/muse/results`가 응답 뒤에 그 공고의 주소를 최대 50개 조회한다. 실패해도 응답은 바뀌지 않고 서버 로그에만 남는다.
- **Sync Myhome notices** 작업이 청약홈 분양 게시 다음 단계로 실행하고, 캐시 비우기 단계에서 `geocoded-addresses` 태그를 비운다. GitHub 저장소 시크릿에 `KAKAO_RESTAPI_KEY`(선택으로 `VWORLD_API_KEY`)를 등록한다.
- 운영 DB에 `20261214000100_geocoded_addresses.sql`을 SQL Editor로 적용한다. 적용 전이면 지도에 핀이 없고 스크립트의 저장이 실패한다. 처음 배포할 때는 아래 순서를 지킨다.
- 카카오 개발자 콘솔(**내 애플리케이션 → 앱 설정 → 플랫폼 → Web**)에 운영·로컬 사이트 도메인을 등록해야 지도 JavaScript 키가 동작한다. 같은 앱의 **카카오맵** 사용 설정을 켜야 로컬 API가 403(`disabled OPEN_MAP_AND_LOCAL service`)을 주지 않는다.
- 일일 쿼터와 사용량은 카카오 개발자 콘솔의 **내 애플리케이션 → 앱 설정 → 쿼터**에서 확인한다. 공고 하나가 주소마다 주소·역 검색 두 번(못 찾으면 키워드 검색 몇 번)을 쓴다.

### 지도 기능 처음 배포하는 순서

`publishHousingDetail`과 `recordHousingSubmission`은 `schema_version` 열에 쓴다. 열이 없는 DB에 코드를 먼저 배포하면 Muse 결과 게시가 모두 500으로 실패하고, 거절 횟수 상한도 꺼진다. 두 마이그레이션은 Supabase 대시보드의 SQL Editor에서 파일 하나씩 실행한다. `supabase db push`는 쓰지 않는다.

1. 배포가 연결하는 Supabase 프로젝트에 `20261214000000_housing_detail_schema_version.sql`을 적용한 뒤 `20261214000100_geocoded_addresses.sql`을 적용한다.
2. 환경 변수를 등록한다.
   - Vercel(운영): `KAKAO_RESTAPI_KEY`, `KAKAO_JAVASCRIPT_KEY`, 선택으로 `VWORLD_API_KEY`. 재정리 기간에 하루 처리량을 늘리려면 `HOUSING_DAILY_LIMIT`(기본 30)도 넣는다.
   - GitHub 저장소 시크릿: `KAKAO_RESTAPI_KEY`, 선택으로 `VWORLD_API_KEY`.
3. 카카오 개발자 콘솔에서 같은 앱의 **카카오맵** 사용 설정을 켜고, **앱 설정 → 플랫폼 → Web**에 운영·로컬 사이트 도메인을 JavaScript SDK 도메인으로 등록한다.
4. 코드를 배포한다. 배포하면 이전 형식(`schema_version` 1)의 상세가 Muse 대기 목록에 다시 들어간다.
5. `node --env-file=.env.local scripts/geocode/sync.mjs`를 한 번 실행해 청약홈 분양과 이미 게시된 주소를 사전에 채운다(먼저 `--dry-run`으로 확인해도 된다). 이후에는 **Sync Myhome notices**가 매일 실행한다.
6. Muse 재정리를 지켜본다. `housing_detail_submissions`의 게시·거절과 실행 요약의 대조 결과를 보고, 카카오 쿼터 사용량을 확인한다. 재정리가 끝나면 `HOUSING_DAILY_LIMIT`을 원래 값으로 돌린다.

## 공고 상세 읽기 전용 열 배포 순서

목록·지도·캘린더·Muse 대기 목록과 수집 스크립트가 `result` 대신 생성 열을 읽는다. 열이 없는 DB에 코드를 먼저 배포하면 공고 상세 조회가 모두 실패한다. Supabase 대시보드의 SQL Editor에서 `supabase/migrations/20270102000000_housing_detail_read_columns.sql`을 적용한 뒤 배포한다. `supabase db push`는 쓰지 않는다. 이전 코드는 새 열을 읽지 않아 적용한 뒤에도 그대로 동작하므로, 되돌릴 때는 코드만 되돌리면 된다.

## 분양 공고 저장·캘린더 배포 순서

분양 공고(`applyhome-<id>`)를 관심 공고로 저장하려면 `saved_housing_notices`의 `notice_slug` 제약이 넓어져야 한다. 순서가 바뀌면 분양 저장이 제약 조건에 걸려 실패한다. Supabase 대시보드의 SQL Editor에서 `supabase/migrations/20261215000300_saved_sale_notices.sql`을 적용한 뒤 배포한다. `supabase db push`는 쓰지 않는다. 분양 공고가 저장된 뒤 코드를 이전 버전으로 되돌리면 그 공고는 마이페이지에 `확인 필요`로 남고, 새 코드를 다시 배포할 때까지 해제할 수 없다.

## Muse 예약으로 공고 상세 정리

GitHub Actions가 원문 주소와 해시를 카탈로그에 올리면, Muse 예약이 사이트의 대기 목록을 읽고 공고를 정리해 다시 보낸다. 사이트는 형식과 상식만 검사해 바로 게시한다.

| 주소                                | 하는 일                                                                             |
| ----------------------------------- | ----------------------------------------------------------------------------------- |
| `GET /api/housing/muse/daily`       | 하루 작업 순서와 부를 주소를 돌려준다                                               |
| `POST`·`GET /api/housing/muse/sync` | 공고 수집을 시작하고, 상태를 돌려준다                                               |
| `GET /api/housing/muse/queue`       | 작업 지시문과 정리할 공고(하루 30건까지)를 돌려준다                                 |
| `POST /api/housing/muse/results`    | 결과 한 건을 검사해 게시한다. 떨어지면 오류를 돌려주고 같은 원문에 세 번까지 받는다 |

처음 한 번 준비한다.

1. 운영 DB에 `20261212000000_housing_notice_details.sql`을 적용한다.
2. `openssl rand -hex 32`로 토큰을 만들어 사이트 환경변수 `HOUSING_MUSE_TOKEN`에 넣는다. 게시에 쓰는 `SUPABASE_SECRET_KEY`도 사이트 환경변수에 등록한다. 두 값은 서버에서만 읽는다.
3. 배포한 뒤 주소를 확인한다.

```bash
curl -H "Authorization: Bearer <토큰>" https://<사이트 주소>/api/housing/muse/queue
```

4. 배포한 사이트의 `GET /api/housing/muse/daily`가 같은 토큰으로 응답하는지 확인한 뒤, Muse 채팅에 아래 문장을 보내 예약을 건다. Muse가 보안 입력 창(맞춤 커넥터의 API 키)을 띄우면 토큰을 넣는다. 토큰은 채팅에 적지 않는다.

```
매일 14:00(한국 시각)에 https://zipalim.app/api/housing/muse/daily 를 GET으로 읽고, 응답의 instructions에 적힌 단계를 처음부터 끝까지 순서대로 수행해 줘. 단계마다 부를 주소는 같은 응답에 들어 있어. 모든 요청의 Authorization 헤더에 Bearer 토큰이 필요하니 보안 입력으로 받아 줘. 토큰은 zipalim.app에만 보내고 채팅이나 결과에는 적지 마. 예전에 걸어 둔 https://zipalim.app/api/housing/muse/queue 예약은 이 예약으로 바꾸고 지워 줘.
```

하루 작업은 수집 → 정리 → 알림 발송 순서다. GitHub Actions의 예약 실행은 몇 시간씩 늦게 시작하므로(2026년 12월 초 기록에서 5~13시간), Muse가 `/api/housing/muse/sync`로 수집을 수동 실행으로 띄우고 끝나기를 기다린다. 수집은 보통 1~7분 걸린다. 순서는 `entities/housing-notices/data/muse-daily.md`를 고쳐 배포하면 다음 실행부터 바뀐다.

공고가 한꺼번에 밀렸으면 `https://zipalim.app/api/housing/muse/queue?all=1`을 GET으로 읽고 응답의 `instructions`를 지금 한 번만 수행해 달라고 보낸다. 하루 상한 없이 대기 중인 공고를 모두 돌려준다. 이미 게시된 공고는 빠지므로 중간에 끊겨도 다시 보내면 이어서 처리한다.

규격이나 문구는 `entities/housing-notices/data/muse-task.md`를 고쳐 배포하면 다음 실행부터 적용된다. 예약은 그대로 둔다.

화면용 요약 `brief`가 없는 상세는 다시 정리한다.

- 접수 중·예정 공고만 다시 대기 목록에 들어가고, 상세가 아예 없는 공고 뒤에 선다. 마감된 공고는 다시 정리하지 않는다.
- 옛 상세는 새 결과가 검사를 통과할 때까지 화면과 지도에 그대로 남는다.
- 새 결과가 세 번 거절되면 더 받지 않고, 옛 상세의 `summary`를 계속 보여준다.
- 결과에 `brief` 키가 아예 없으면 409를 돌려주고 거절로 세지 않는다. 정리하는 도중에 배포되어 옛 지시문으로 쓴 결과라는 뜻이다. 그 공고는 다음 대기 목록에 다시 나온다.
- 배포는 14:00 전이나 그날 마지막 제출이 들어온 뒤에 한다. 한 번 실행이 몇 시간씩 걸리기도 한다(17:22에 끝난 날도 있다).
- 보내지 않아도 다음 14:00에 적용된다. 배포한 날 바로 돌리려면 Muse 채팅에 아래 문장을 보낸다. 하루 상한 없이 대기 중인 공고를 모두 처리하고, 알림은 보내지 않는다. 이때 게시한 공고도 그날 상한에 들어가므로 14:00 실행이 끝난 뒤에 보낸다. 먼저 보내면 14:00 실행은 남은 수만큼만 받는다.

```text
https://zipalim.app/api/housing/muse/queue?all=1 을 GET으로 읽고, 응답의 instructions에 적힌 지시를 notices의 모든 공고에 지금 한 번만 수행해 줘. 지시문이 바뀌었으니 예전에 읽은 내용을 쓰지 말고 이번 응답의 instructions를 처음부터 끝까지 다시 읽어 줘. Authorization 헤더의 Bearer 토큰은 저장해 둔 보안 입력을 쓰고, zipalim.app에만 보내고 채팅이나 결과에는 적지 마. 매일 14:00 예약은 바꾸거나 지우지 말고 그대로 둬. 끝나면 공고별로 게시 여부, 거절된 이유, 건너뛴 이유를 짧게 알려 줘.
```

세 번 거절된 공고는 원문이 바뀌거나 90일이 지나야 대기 목록에 돌아온다. 원인이 우리 지시문이나 검사였으면 먼저 고쳐 배포한 뒤, 잘못된 배포 뒤에 쌓인 거절 기록을 Supabase SQL Editor에서 지운다. 사이트가 쓰는 서비스 키로는 이 표의 행을 지울 수 없다.

```sql
-- 먼저 지울 행을 확인한다.
select id, notice_slug, submitted_at, errors
from public.housing_detail_submissions
where accepted = false
  and notice_slug in ('<slug 1>', '<slug 2>')
  and submitted_at >= '<잘못된 배포 시각, 예: 2026-12-25 12:00+09>'
order by submitted_at;

-- 위 결과가 맞으면 같은 조건으로 지운다.
delete from public.housing_detail_submissions
where accepted = false
  and notice_slug in ('<slug 1>', '<slug 2>')
  and submitted_at >= '<잘못된 배포 시각, 예: 2026-12-25 12:00+09>';
```

- 예약이 끝났는지는 Supabase의 `housing_detail_submissions`에서 본다. 게시·거절, 오류, 제출 시각이 남는다.
- 새 상세의 검색용 숫자, 본문 표의 금액, AI 요약의 숫자를 원문과 대조한 결과와 세 번 거절된 공고는 다음 날 **Sync Myhome notices** 실행 요약에 나온다. 바로 보려면 `node --env-file=.env.local scripts/myhome/quality-report.mjs`를 실행한다(결과를 운영 DB에 기록한다).
- 토큰이 새면 `HOUSING_MUSE_TOKEN`을 바꿔 배포하고 Muse 커넥터의 토큰도 바꾼다. 잘못 올라간 상세는 `housing_notice_details`에서 해당 행을 지운다. 공고가 아직 접수 중이면 다음 대기 목록에 다시 들어간다.

## 문의하기

`/contact`로 들어온 문의는 `inquiries` 테이블에 저장만 한다. 알림은 없으므로 Supabase 대시보드의 Table Editor에서 확인하고, 답변한 문의는 `handled_at`을 채운다.

- 배포하기 전에 운영 DB에 `20261215000200_inquiries.sql`을 SQL Editor로 적용한다. 적용 전이면 화면은 열리지만 문의를 보낼 수 없다. Vercel에 `SUPABASE_SECRET_KEY`가 있어야 한다.
- 같은 이메일은 1시간에 5건, 전체는 1시간에 60건까지 받는다. 접수 1년이 지난 문의는 `pg_cron` 작업 `zipalim-inquiry-retention`이 매일 지운다.

## 저장한 주택 매칭 조건

- 소득과 주택 소유는 사람별이 아니라 세대 값 하나(`assessedHouseholdIncomeKrw`, `householdHomeOwnership`)만 저장한다. 이 구조로 바꾸는 배포는 아래 순서를 지킨다. 두 마이그레이션은 Supabase 대시보드의 SQL Editor에서 파일 하나씩 실행한다. `supabase db push`는 남은 파일을 모두 적용하므로 쓰지 않는다. 배포 전에 두 번째 파일이 적용되면 운영 중인 이전 코드가 조건을 읽지 못한다.
  1. 배포가 연결하는 Supabase 프로젝트에 `20261213000000`까지의 마이그레이션이 모두 적용됐는지 확인한다.
  2. `20261213000100_backfill_household_conditions.sql`을 적용한다. 사람별 값을 세대 값으로 옮기며, 이전 코드도 그대로 동작한다.
  3. 코드를 바로 이어서 배포한다.
  4. `20261213000200_drop_person_conditions.sql`을 적용한다. 작성 중인 초안을 비우고 사람별 컬럼을 지운다. 적용한 뒤에는 이전 코드로 되돌릴 수 없다.
  - 주의: 사용자가 청년 답(`currentHousing`·`employmentStatus`·`smeEmployee`·`applicantBirthYear` 등)을 저장하기 시작한 뒤에는 코드를 이전 버전으로 롤백하면 안 된다. 이전 `parseHousingConditions`는 모르는 키가 있으면 거부해 `housing_conditions`를 빈 값으로 읽고, 이전 마법사가 저장된 조건을 그 빈 값으로 덮어쓴다. 롤백이 필요하면 먼저 저장된 `housing_conditions`를 백업한다.
- 기존 가구 조건 저장 액션의 `housing_conditions`는 선택 입력이다. 입력한 경우 [HousingConditions](../entities/household-profiles/model/types.ts)의 JSON 객체를 폼에 넣는다. 필드를 생략하면 기존 값을 유지하고, JSON `null`은 주택 매칭 조건을 지운다.
- `assessedHouseholdIncomeKrw`는 공고가 요구하는 세대 범위로 사용자가 확인한 월평균소득이다. 소득·자산은 원 단위이며 0원을 지원한다. 저장한 금액은 서버에서만 비교하고 링크에 넣지 않는다. 보증금·월세 상한은 더 받지 않으며, 이전에 저장한 값은 읽을 때 버린다.
- 청년 답 3개를 더 저장한다. `currentHousing`(`monthly_rent`·`jeonse`·`parents`·`other`), `employmentStatus`(`employed`·`job_seeking`·`student`·`founder`·`other`), `smeEmployee`(중소기업 재직 여부, boolean). 혼인 상태가 미혼(`other`)이고 신청자 출생연도를 모르거나(출생연도 미상은 청년으로 본다) 올해 만 39세 이하일 수 있는 가구에게만 묻는다. 혼인 상태를 아직 답하지 않았으면 묻지 않는다. 혼인·결혼 예정으로 바꾸거나 출생연도가 상한을 넘으면 저장된 청년 답을 버린다. `employmentStatus`가 `employed`가 아니게 되면 `smeEmployee`도 버린다. `employmentStatus`가 `student`이면 대학생 공급 판단에 쓴다.

## 공고 알림(웹 푸시)

`POST /api/alerts/send`가 켠 사람마다 보낼 알림을 계산해 보낸다. Muse 하루 작업의 마지막 단계가 부른다. 발송 기록(`alert_deliveries`)이 있어 여러 번 불러도 같은 알림은 한 번만 나간다. 한국 시각 08:00~21:00 밖에 부르면 `skippedReason: quiet_hours`만 돌려준다.

처음 배포하는 순서:

1. SQL Editor에서 `20261216000000_push_alerts.sql`을 적용한다.
2. `pnpm exec web-push generate-vapid-keys`로 키를 만들고, Vercel에 `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `GITHUB_ACTIONS_TOKEN`을 등록한다.
3. 배포한다.
4. 위 "Muse 예약으로 공고 상세 정리"의 새 문장을 Muse에 보낸다.

- 응답의 `sent`는 보낸 알림, `skipped`는 다른 실행이 이미 보낸 알림, `failed`는 어느 기기에도 닿지 않아 다음 실행이 다시 보낼 알림, `failedUsers`는 처리하다 오류가 난 사람 수다.
- 아이폰은 홈 화면에 추가한 앱에서만 알림을 켤 수 있다.

## 게시된 공고에 전환 조건 채우기

새 공고의 보증금·월세 전환 조건은 Muse가 상세를 정리할 때 함께 적는다. 이미 게시된 공고는 공고문 PDF와 대조한 값을 `scripts/myhome/rent-conversions.json`에 적고 아래 스크립트로 채운다.

```bash
node --env-file=.env.local scripts/myhome/rent-conversions.mjs
node --env-file=.env.local scripts/myhome/rent-conversions.mjs --apply --backup <경로>
```

- 첫 명령은 표만 출력한다. 표를 확인한 뒤에만 `--apply`를 쓰고, 전환 계산기가 배포된 뒤에 실행한다.
- `--slug <공고>`를 붙이면 그 공고만 다룬다.
- 원문이 정정됐거나 검사 오류가 있는 공고는 쓰지 않고 이유를 표에 적는다. 쓰기 전 상세는 `--backup` 파일에 남는다.
