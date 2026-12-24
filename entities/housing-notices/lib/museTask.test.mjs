import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

import {
  BriefPointLabel,
  HomeSelection,
  PaymentWhen,
  TrackRequirement,
} from '../model/housingDetail.ts';
import { checkHousingDetail } from './checkHousingDetail.ts';

/** Muse가 받는 지시문이 서버 검사와 어긋나지 않는지 본다. 지시문대로 적은 예시는 검사를 통과해야 한다. */
const task = await readFile(new URL('../data/muse-task.md', import.meta.url), 'utf8');
const HEADING = '### 화면용 요약 `brief`';
const section = task.slice(task.indexOf(HEADING));

/** 문구의 원본. 인용문(`> `)과 네 겹 코드 블록이 지시문에 넣을 글이다. */
const spec = await readFile(
  new URL(
    '../../../docs/superpowers/specs/2026-12-24-notice-detail-redesign-design.md',
    import.meta.url,
  ),
  'utf8',
);

const documentHash = 'a'.repeat(64);
const source = { documentHash, page: 1 };
const notice = {
  slug: 'sale-1',
  announceDate: '2026-12-10',
  documents: [
    {
      title: '공고',
      main: true,
      format: 'pdf',
      url: 'https://x',
      documentHash,
      pageCount: 20,
    },
  ],
};

/** 예시의 주석과 끝 쉼표를 떼고, 줄여 쓴 근거를 채워 읽는다. */
function readExample(text) {
  return JSON.parse(
    text
      .replace(/\/\/.*$/gm, '')
      .replace(/,(\s*[}\]])/g, '$1')
      .replaceAll('"source": { … }', `"source": ${JSON.stringify(source)}`)
      .replaceAll('"documentHash": "…"', `"documentHash": "${documentHash}"`),
  );
}

function briefExample() {
  const [, code] = section.match(/```jsonc\n([\s\S]*?)```/) ?? [];
  assert.ok(code, 'brief 예시가 없어요.');
  return readExample(`{${code}}`).brief;
}

/** 본문에서 `{ "키": …` 로 시작하는 한 줄 예시 */
function inlineExamples(key) {
  return [...section.matchAll(/`(\{ [^`]*\})`/g)]
    .map(([, code]) => code)
    .filter((code) => code.startsWith(`{ "${key}":`))
    .map(readExample);
}

const income = (label) => ({
  label,
  percent: 100,
  basis: '도시근로자 월평균소득',
  monthlyLimitKrwByHouseholdSize: null,
  source,
});
const unit = (supplyType) => ({
  supplyType,
  houseType: '59A',
  exclusiveAreaM2: 59.9,
  count: null,
  depositKrw: null,
  monthlyRentKrw: null,
  salePriceKrw: 467620000,
});

/** 예시가 가리키는 이름을 담은 분양 공고 */
function saleResult(brief) {
  return {
    slug: notice.slug,
    documentHash,
    startedAt: '2026-12-12T14:00:00+09:00',
    finishedAt: '2026-12-12T14:06:30+09:00',
    summary: ['수원당수에 짓는 아파트예요.', '무주택 가구가 신청해요.'],
    sections: ['overview', 'eligibility', 'schedule', 'howToApply', 'contact'].map((id) => ({
      id,
      title: id,
      source,
      blocks: [{ type: 'text', text: '내용이에요.' }],
    })),
    facts: {
      tenure: '분양',
      regions: [{ sido: '경기도', sigungu: '수원시' }],
      targetGroups: ['일반', '신혼부부'],
      application: {
        opensAt: '2026-12-28T10:00',
        closesAt: '2026-12-30T17:00',
        methods: ['온라인'],
      },
      recruitUnits: 394,
      homelessRequired: true,
      subscriptionAccount: { required: true, minPayments: 6 },
      income: [income('신혼부부 특별공급 우선공급'), income('신혼부부 특별공급 우선공급 맞벌이')],
      assets: [],
      ageRange: null,
      marriage: null,
      residency: null,
      costs: {
        depositMinKrw: null,
        depositMaxKrw: null,
        monthlyRentMinKrw: null,
        monthlyRentMaxKrw: null,
        salePriceMinKrw: 467620000,
        salePriceMaxKrw: 725160000,
      },
      exclusiveAreaM2: { min: 59.9, max: 84.9 },
      conversion: null,
    },
    locations: [
      {
        name: '수원당수',
        address: '경기도 수원시 권선구 당수동 1',
        units: [unit('신혼부부 특별공급'), unit('소득 80% 초과 · 시중시세 80%')],
        source,
      },
    ],
    unresolved: [],
    brief,
  };
}

/** 신청자가 집을 직접 구하는 전세 공고. 지원금은 이런 공고에만 적는다. */
function findOwnResult(brief) {
  const result = saleResult(brief);
  return {
    ...result,
    facts: {
      ...result.facts,
      tenure: '전세',
      costs: { ...result.facts.costs, salePriceMinKrw: null, salePriceMaxKrw: null },
    },
    locations: [],
    unresolved: ['신청자가 집을 직접 구하는 공고라 주소가 없어요.'],
  };
}

const errorsOf = (result) => checkHousingDetail(result, notice).errors;

/** 조각들이 이 순서로 한 번씩 나오는지 본다. */
function assertInOrder(text, parts) {
  let last = -1;
  for (const part of parts) {
    assert.equal(text.split(part).length, 2, `한 번 나와야 해요: ${part}`);
    const position = text.indexOf(part);
    assert.ok(position > last, `순서가 달라요: ${part}`);
    last = position;
  }
}

test('the brief section follows the locations section', () => {
  assertInOrder(task, ['\n### 주택 위치 `locations`\n', `\n${HEADING}\n`]);
  assertInOrder(task, ['  "brief": { "…": "아래 참고" },\n  "unresolved": [],']);
});

test('the brief example passes the check', () => {
  assert.deepEqual(errorsOf(saleResult(briefExample())), []);
});

test('the price tier example passes the check', () => {
  const priceTiers = inlineExamples('supplyType');
  assert.equal(priceTiers.length, 1);
  assert.deepEqual(errorsOf(saleResult({ ...briefExample(), priceTiers })), []);
});

test('the payment examples pass the check', () => {
  const steps = inlineExamples('when');
  assert.equal(steps.length, 2);
  const paymentPlans = [{ name: '지분적립형', example: '59A 1층', steps, source }];
  assert.deepEqual(errorsOf(saleResult({ ...briefExample(), paymentPlans })), []);
});

test('the support example passes the check', () => {
  const support = inlineExamples('ratePercent');
  assert.equal(support.length, 1);
  const brief = {
    ...briefExample(),
    supplyTracks: [],
    homeSelection: HomeSelection.FIND_OWN,
    support,
  };
  assert.deepEqual(errorsOf(findOwnResult(brief)), []);
});

test('every key of the brief is explained outside the example', () => {
  const keys = Object.keys(briefExample());
  assert.equal(keys.length, 11);
  const prose = section.replace(/```[\s\S]*?```/g, '');
  for (const key of keys) assert.ok(prose.includes(`\`${key}\``), key);
});

test('the values Muse may use are the values the check accepts', () => {
  const [, requirements] = section.match(/신청할 수 있다는 뜻이다: ([^.]+)\./) ?? [];
  assert.deepEqual(requirements?.split(', '), Object.values(TrackRequirement));
  const [, labels] = section.match(/`label`은 ([^.]+) 중 하나다/) ?? [];
  assert.deepEqual(labels?.split(', '), Object.values(BriefPointLabel));
  const [, times] = section.match(/`when`은 (.+) 중 하나다/) ?? [];
  assert.deepEqual(
    [...(times ?? '').matchAll(/`(\w+)`/g)].map(([, value]) => value),
    Object.values(PaymentWhen),
  );
  for (const value of Object.values(HomeSelection)) assert.ok(section.includes(`\`${value}\``));
});

test('the wording is the same as in the spec', () => {
  const added = spec.slice(
    spec.indexOf('## Muse 예약과 프롬프트'),
    spec.indexOf('## 내 조건과 비교'),
  );
  const quotes = [...added.matchAll(/^> (.+)$/gm)].map(([, quote]) => quote);
  assert.equal(quotes.length, 8);
  for (const quote of quotes) assert.ok(task.includes(quote), quote);

  // 나중에 더한 문구를 빼면 brief 절은 스펙의 블록과 같다.
  const [, block] = added.match(/````markdown\n([\s\S]*?)````/) ?? [];
  const original = quotes.reduceRight(
    (text, quote) =>
      text.replaceAll(`${quote}\n\n`, '').replaceAll(` ${quote}`, '').replace(`${quote}\n`, ''),
    section,
  );
  assert.equal(original, block);
});

test('later additions are attached to the lines they belong to', () => {
  const lineOf = (start) => task.split('\n').find((line) => line.startsWith(start)) ?? '';
  const noUnits = ' `units`가 `[]`인 공고는 `[]`이다.';
  for (const [start, end] of [
    ['- `supplyType`은 `locations`의 `units`에 적은 이름과', noUnits],
    ['- 공고 표에 "보증금 50%·60·70%"처럼', noUnits],
    ['- 공급 유형 이름이 "소득 50% 초과', '둘 다 `null`로 두고 `label`에 구간을 적는다.'],
    ['- 금액은 `facts`와 같이 원 단위', '가장 낮은 기본형 금액을 적는다.'],
  ])
    assert.ok(lineOf(start).endsWith(end), start);
  assertInOrder(section, [
    '\n모든 키를 적는다.',
    '\n`brief`에서 이름이 `Krw`로 끝나는 금액은',
    '**누구나 읽는 요약**',
  ]);
});

test('the rules found in stage 2 are where they belong', () => {
  assertInOrder(task, [
    '- 확신할 수 없는 내용은 본문에 넣지 말고 `unresolved`에',
    '- `summary`, `brief`, `unresolved`, `conversion`의 `notes`, `residency`의 `note`는 신청하려는 사람이 화면에서 그대로 읽는 문장이다.',
    '- 모든 섹션에 근거 위치(`source`)를 단다.',
    '`costs`의 분양가는 기본형 금액이다. 마이너스옵션을 고른 금액은',
    '`conversion`은 보증금과 월세를 서로 바꾸는 조건이다.',
  ]);
  assertInOrder(section, [
    '- 금액을 가르는 월 소득이 공고문 표에 있으면',
    '- 공급 유형 이름이 "소득 50% 초과 70% 이하"처럼 양쪽을 다 말하면',
    '- 예: `{ "supplyType":',
  ]);
});
