/** 숫자가 원문 글자에 있는지 찾는다. 게시를 막지 않고 품질 보고에만 쓴다. */

const costLabels = {
  depositMinKrw: '최소 보증금',
  depositMaxKrw: '최대 보증금',
  monthlyRentMinKrw: '최소 월세',
  monthlyRentMaxKrw: '최대 월세',
  salePriceMinKrw: '최소 분양가',
  salePriceMaxKrw: '최대 분양가',
};

const exactly = (digits) => new RegExp(`(?<!\\d|\\d\\.)${digits}(?!\\d|\\.\\d)`);

function amountPatterns(value) {
  const patterns = [exactly(value)];
  if (value % 1_000 === 0) patterns.push(exactly(value / 1_000));
  if (value % 10_000 === 0) patterns.push(exactly(value / 10_000));
  // 작은 숫자는 우연히 같기 쉬워 백만원 단위는 1억원부터 본다.
  if (value % 1_000_000 === 0 && value >= 100_000_000) {
    const bare = exactly(value / 1_000_000);
    patterns.push(
      new RegExp(`${bare.source}\\s*백만\\s*원`),
      // 단위 없는 숫자는 그 쪽의 표가 백만원 단위일 때만
      { test: (plain) => bare.test(plain) && tableUnits(plain).includes('백만') },
    );
  }
  const hundredMillions = Math.floor(value / 100_000_000);
  const rest = value % 100_000_000;
  if (hundredMillions && rest === 0) patterns.push(new RegExp(`(?<!\\d)${hundredMillions}억`));
  if (hundredMillions && rest && rest % 10_000 === 0)
    patterns.push(new RegExp(`(?<!\\d)${hundredMillions}억\\s*${rest / 10_000}(?!\\d)`));
  return patterns;
}

function areaPatterns(value) {
  const [whole, decimals = ''] = String(value).split('.');
  return [
    new RegExp(`(?<![\\d.])${whole}${decimals ? `\\.${decimals}` : '(?:\\.0+)?'}0*(?!\\d|\\.\\d)`),
  ];
}

function find(documents, patterns) {
  return documents.flatMap(({ documentHash, pages }) =>
    pages
      .filter(({ text }) => {
        const plain = text.replace(/(?<=\d),(?=\d)/g, '');
        return patterns.some((pattern) => pattern.test(plain));
      })
      .map(({ number, sheet }) => ({ documentHash, page: number ?? sheet })),
  );
}

export function checkFactNumbers(facts, documents) {
  const results = [];
  function check(where, value, patterns, source) {
    const places = find(documents, patterns);
    const cited =
      !source ||
      places.some(
        ({ documentHash, page }) =>
          documentHash === source.documentHash && page === (source.page ?? source.sheet),
      );
    results.push({
      where,
      value,
      status: !places.length ? 'missing' : cited ? 'found' : 'other_page',
      pages: places.map(({ page }) => page),
    });
  }

  for (const { label, monthlyLimitKrwByHouseholdSize: limits, source } of facts.income)
    for (const [size, value] of Object.entries(limits ?? {}))
      check(`소득 ${label} ${size}인`, value, amountPatterns(value), source);
  for (const { label, totalAssetsKrw, carKrw, source } of facts.assets) {
    if (totalAssetsKrw)
      check(`자산 ${label} 총자산`, totalAssetsKrw, amountPatterns(totalAssetsKrw), source);
    if (carKrw) check(`자산 ${label} 자동차`, carKrw, amountPatterns(carKrw), source);
  }
  for (const [key, label] of Object.entries(costLabels))
    if (facts.costs[key]) check(label, facts.costs[key], amountPatterns(facts.costs[key]));
  for (const [key, label] of [
    ['min', '최소 면적'],
    ['max', '최대 면적'],
  ]) {
    const value = facts.exclusiveAreaM2[key];
    if (value) check(label, value, areaPatterns(value));
  }
  return results;
}

const units = { 천원: 1_000, 만원: 10_000 };

/** 표에 옮긴 금액이 원문에 그대로 있는지 본다. 근거 쪽은 따지지 않는다. */
export function checkTableNumbers(sections, documents) {
  return sections.flatMap(({ title, blocks }) => {
    const cells = blocks.flatMap((block) => (block.type === 'table' ? block.rows.flat() : []));
    const amounts = new Map();
    for (const cell of cells)
      for (const [, digits, unit] of cell.matchAll(
        /(?<![\d,.])(\d{1,3}(?:,\d{3})+)(?![\d,])\s*(천원|만원)?/g,
      )) {
        const value = Number(digits.replaceAll(',', ''));
        const patterns = amounts.get(value) ?? [exactly(value)];
        // 별첨 엑셀은 원 단위인데 표에는 만원으로 적기도 한다.
        if (unit) patterns.push(exactly(value * units[unit]));
        amounts.set(value, patterns);
      }
    return [...amounts].map(([value, patterns]) => {
      const pages = find(documents, patterns).map(({ page }) => page);
      return { where: `표 ${title}`, value, status: pages.length ? 'found' : 'missing', pages };
    });
  });
}

const NUMBER = String.raw`\d+(?:\.\d+)?`;
const wonByUnit = { 억: 100_000_000, 백만: 1_000_000, 만: 10_000, 천: 1_000 };
/** '3천5백'이나 '8,761'처럼 만 앞이나 원 앞에 오는 숫자 */
const DIGITS = String.raw`(?:${NUMBER}\s*[천백십]\s*){0,3}(?:${NUMBER}\s*)?`;
/** '1억 8,761만원'처럼 한글 단위를 붙인 금액. 단위 없는 숫자는 '원'이 붙어야 읽는다. */
const writtenAmount = new RegExp(
  String.raw`(?<![\d.])(?=\d)(?:(${NUMBER})\s*억\s*)?(?:(${DIGITS})만\s*)?(?:(${DIGITS})(?=원))?`,
  'g',
);
/** 앞뒤로 더 이어지지 않는 숫자. 긴 숫자를 여러 갈래로 나눠 보지 않게 한다. */
const WHOLE = String.raw`(?<!\d)${NUMBER}(?!\d)`;
/** '300~500만원'처럼 앞 금액의 단위나 '원'을 줄인 범위 */
const amountRange = new RegExp(
  String.raw`(${WHOLE})\s*(억|[천백]?만|천|백)?(\s*[~∼～–-]\s*)(?=(${WHOLE})\s*((?:억|[천백]?만|천|백)?)((?:\s*${WHOLE}\s*(?:[천백]?만|천|백))*(?:\s*${WHOLE})?)\s*원)`,
  'g',
);

const withoutCommas = (text) => text.replace(/(?<=\d),(?=\d)/g, '');
const bareNumbers = (text) => [...text.matchAll(/(?<![\d.])\d+(?:\.\d+)?(?!\d|\.\d)/g)].map(Number);

/** '3천5백' → 3500 */
const readDigits = (digits) =>
  [...digits.matchAll(new RegExp(`(${NUMBER})\\s*([천백십])?`, 'g'))].reduce(
    (sum, [, number, place]) => sum + number * ({ 천: 1_000, 백: 100, 십: 10 }[place] ?? 1),
    0,
  );

function writtenAmounts(text) {
  return [...text.matchAll(writtenAmount)].flatMap((match) => {
    const [found, hundredMillions = 0, tenThousands = '', rest = ''] = match;
    const value =
      hundredMillions * wonByUnit.억 + readDigits(tenThousands) * wonByUnit.만 + readDigits(rest);
    const isMoney = /^\s*원/.test(text.slice(match.index + found.length));
    return value ? [{ value: Math.round(value), isMoney }] : [];
  });
}

function sentenceAmounts(text) {
  const full = withoutCommas(text).replace(
    amountRange,
    (_, from, ownUnit, dash, to, toUnit, toRest) => {
      const unit = ownUnit ?? (Number(from) <= Number(to) ? toUnit : '');
      // '3천~5천만원', '3천~4천5백만원'의 앞 금액도 만원 단위다.
      const omitsMan =
        /^[천백]$/.test(unit) && /^[천백]/.test(toUnit) && /만$/.test(toUnit + toRest);
      return `${from}${unit}${omitsMan ? '만' : ''}원${dash}`;
    },
  );
  const amounts = writtenAmounts(full).filter(({ isMoney }) => isMoney);
  return [...new Set(amounts.map(({ value }) => value))];
}

/** 숫자에 붙지 않은 '(천원)', '단위 : 만 원', '단위 : 백만원'은 표의 단위다. '3백만원'은 아니다. */
const tableUnits = (text) =>
  ['천', '만', '백만'].filter((unit) =>
    new RegExp(`(?<![\\d수백천십]\\s*)${unit}\\s*원`).test(text),
  );

/** 표의 단위로 읽은 금액. 백만원 표에서 100보다 작은 숫자는 쪽 번호나 호수와 가릴 수 없어 뺀다. */
const inUnit = (numbers, unit) =>
  numbers
    .filter((number) => unit !== '백만' || number >= 100)
    .map((number) => Math.round(number * wonByUnit[unit]));

/** 글자에 적힌 금액. 단위를 알 수 없는 숫자는 문서에 나온 표의 단위로 모두 읽어 둔다. */
function listedAmounts(plain, units) {
  const numbers = bareNumbers(plain);
  return [
    ...writtenAmounts(plain).map(({ value }) => value),
    ...numbers,
    ...units.flatMap((unit) => inUnit(numbers, unit)),
  ];
}

/** 나란히 적힌 둘 이상의 금액을 더한 값 */
function runSums(amounts) {
  return amounts.flatMap((first, start) => {
    let sum = first;
    return amounts.slice(start + 1).map((amount) => (sum += amount));
  });
}

/** 한 줄에 나란히 적힌 금액의 합. 면적·호수·월세처럼 value에 견주어 아주 작은 숫자는 뺀다. */
const rowSums = (plain, units, value) =>
  plain.split('\n').flatMap((row) => {
    const numbers = bareNumbers(row);
    return [numbers, ...units.map((unit) => inUnit(numbers, unit))].flatMap((amounts) =>
      runSums(amounts.filter((amount) => amount >= value / 50)),
    );
  });

const statedPercents = (text) =>
  [...text.matchAll(new RegExp(`(${NUMBER})\\s*%`, 'g'))].map(([, percent]) => Number(percent));

const hasText = (plain) => /[가-힣A-Za-z]{2,}|\d{4,}/.test(plain);

const stepNames = /^(?:\d{1,2}\s*(?:차|회차?)\s*)?(계약금|중도금|잔금|분납금|할부금)/;

/** '중도금 6회'나 '1차 중도금 … 6차 중도금'처럼 원문에 적힌 납부 횟수 */
function statedCounts(name, plain, nextPlain) {
  const matches = (pattern, text) => [...text.matchAll(new RegExp(pattern, 'g'))];
  const numbersIn = (text) => [
    ...matches(`(\\d{1,2})\\s*(?:차|회차?)\\s*${name}`, text).map(([, number]) => number),
    ...matches(`${name}[^\\d\\n]{0,6}((?:\\d{1,2}\\s*(?:차|회차?)\\s*){2,})`, text).flatMap(
      ([, list]) => list.match(/\d+/g),
    ),
  ];
  const numbered = new Set(numbersIn(plain).map(Number));
  let last = 0;
  while (numbered.has(last + 1)) last += 1;
  const continues = numbersIn(nextPlain)
    .map(Number)
    .includes(last + 1);
  // '2회 이상 연체하면'은 내는 횟수가 아니다.
  const written = matches(
    `${name}\\s*\\(?\\s*(?:총\\s*)?(\\d{1,2})\\s*회(?!\\s*(?:차|이상|초과|연속|연체|미납|\\d))`,
    plain,
  ).map(([, count]) => Number(count));
  return new Set([...written, ...(last > 1 && !continues ? [last] : [])]);
}

/**
 * AI 요약의 문장과 표에 쓰는 숫자가 원문에 있는지 본다.
 * 근거로 적은 쪽이 긴 표의 첫 쪽일 수 있어, 금액과 비율은 다른 쪽에 있어도 찾은 것으로 본다.
 * 납부 횟수는 근거로 적은 쪽에서만 본다. 원문에서 확인할 수 없으면 'unchecked'다.
 */
export function checkBriefNumbers(brief, documents) {
  const pages = documents.flatMap(({ documentHash, pages: list }) => {
    const plains = list.map(({ text }) => withoutCommas(text));
    const units = tableUnits(plains.join('\n'));
    return list.map(({ number, sheet }, index) => ({
      documentHash,
      page: number ?? sheet,
      plain: plains[index],
      units,
      amounts: new Set(listedAmounts(plains[index], units)),
    }));
  });
  const allAmounts = [...new Set(pages.flatMap(({ amounts }) => [...amounts]))];
  const hasScan = documents.some(({ documentHash }) =>
    pages.every((page) => page.documentHash !== documentHash || !hasText(page.plain)),
  );
  const isCited = (source) => (page) =>
    page.documentHash === source?.documentHash && page.page === (source.page ?? source.sheet);

  const pagesWith = (isSame) =>
    pages.filter(({ amounts }) => [...amounts].some(isSame)).map(({ page }) => page);

  const results = [];
  function report(where, value, source, foundPages, isCalculated = false) {
    const cited = pages.find(isCited(source));
    const status =
      foundPages.length || isCalculated
        ? 'found'
        : hasScan || (cited && !hasText(cited.plain))
          ? 'unchecked'
          : 'missing';
    results.push({ where, value, status, pages: foundPages });
  }

  /** beside: 같은 문장이나 납부 방식에 함께 적힌 금액 */
  function checkAmount(where, value, source, { cut = false, percents = [], beside = [] } = {}) {
    if (!value) return;
    // 문장의 금액이 만원 단위로 떨어지면 만원 아래를 버린 값일 수 있다.
    const matches = (written) => {
      const cutsTo = cut && written % 10_000 === 0 ? 10_000 : 1;
      return (amount) => Math.floor(amount / cutsTo) * cutsTo === written;
    };
    const isSame = matches(value);
    const found = pagesWith(isSame);
    const isCalculated = () => {
      const cited = pages.find(isCited(source));
      const sums = [
        ...(cited ? rowSums(cited.plain, cited.units, value) : []),
        ...runSums(beside.filter((amount) => pagesWith(matches(amount)).length)),
      ];
      // 비율로 구한 금액은 천원 아래를 버리고 적기도 한다.
      const shares = percents.flatMap((percent) =>
        allAmounts.map((amount) => Math.round(amount * percent) / 100),
      );
      return (
        sums.some(isSame) ||
        shares.some((share) => isSame(share) || Math.floor(share / 1_000) * 1_000 === value)
      );
    };
    report(where, value, source, found, !found.length && isCalculated());
  }

  function checkPercent(where, percent, source) {
    const isStated = ({ plain }) => statedPercents(plain).includes(percent);
    report(
      where,
      percent,
      source,
      pages.filter(isStated).map(({ page }) => page),
    );
  }

  /** 근거로 적은 쪽에 그 돈을 몇 번 내는지 하나로 적혀 있을 때만 틀렸다고 본다. */
  function checkTimes(where, { label, times }, { steps, source }) {
    if (!times) return;
    const nameOf = (text) => text.match(stepNames)?.[1];
    const name = nameOf(label);
    const index = pages.findIndex(isCited(source));
    const next = pages[index + 1];
    const counts =
      name && index >= 0
        ? statedCounts(
            name,
            pages[index].plain,
            next?.documentHash === source.documentHash ? next.plain : '',
          )
        : new Set();
    const sameName = steps.filter((step) => nameOf(step.label) === name);
    const total = sameName.reduce((sum, step) => sum + (step.times ?? NaN), 0);
    const samePage = brief.paymentPlans.filter((plan) => isCited(plan.source)(pages[index] ?? {}));
    const [count, ...others] = [...counts].filter((number) => number > 1);
    const isClear =
      count &&
      !others.length &&
      sameName.length === 1 &&
      samePage.length === 1 &&
      !/\d\s*(?:차|회)/.test(label);
    const isFound = counts.has(total);
    results.push({
      where,
      value: times,
      status: isFound ? 'found' : isClear ? 'missing' : 'unchecked',
      pages: isFound ? [pages[index].page] : [],
    });
  }

  function checkText(where, text, source) {
    const amounts = sentenceAmounts(text);
    const percents = [
      ...statedPercents(text),
      ...(/계약금/.test(text) && brief.contractDepositPercent
        ? [brief.contractDepositPercent.value]
        : []),
    ];
    for (const value of amounts)
      checkAmount(where, value, source, { cut: true, percents, beside: amounts });
  }

  checkText('요약 첫 문장', brief.lead);
  brief.points.forEach(({ text, source }, index) =>
    checkText(`요약 요점 ${index + 1}`, text, source),
  );
  brief.questions.forEach(({ question, answer, source }, index) =>
    checkText(`요약 질문 ${index + 1}`, `${question} ${answer}`, source),
  );
  brief.selfChecks.forEach(({ title, text, source }, index) =>
    checkText(`요약 직접 확인 ${index + 1}`, `${title} ${text}`, source),
  );

  for (const tier of brief.priceTiers)
    for (const [limits, side] of [
      [tier.incomeOverKrwByHouseholdSize, '초과'],
      [tier.incomeUpToKrwByHouseholdSize, '이하'],
    ])
      for (const [size, value] of Object.entries(limits ?? {}))
        checkAmount(`소득 구간 ${tier.label} ${size}인 ${side}`, value, tier.source, {
          percents: statedPercents(tier.label),
        });

  const contractPercent = brief.contractDepositPercent?.value;
  for (const plan of brief.paymentPlans) {
    const { name, steps, source } = plan;
    for (const step of steps) {
      const { label, amountKrw, note } = step;
      const stated = statedPercents(label);
      const percents =
        stated.length || !contractPercent
          ? stated
          : /계약금/.test(label)
            ? [contractPercent]
            : /잔금/.test(label)
              ? [100 - contractPercent]
              : [];
      checkAmount(`납부 ${name} ${label}`, amountKrw, source, { percents });
      checkTimes(`납부 ${name} ${label} 횟수`, step, plan);
      if (note) checkText(`납부 ${name} ${label}`, note, source);
    }
  }

  // 같은 비율은 한 번만 본다.
  for (const { percent, source } of new Map(
    brief.depositOptions.map((option) => [option.percent, option]),
  ).values())
    checkPercent(`보증금 ${percent}% 비율`, percent, source);
  for (const { supplyType, houseType, percent, ...option } of brief.depositOptions) {
    const where = `보증금 비율 ${supplyType} ${houseType} ${percent}%`;
    checkAmount(`${where} 보증금`, option.depositKrw, option.source, { percents: [percent] });
    checkAmount(`${where} 월세`, option.monthlyRentKrw, option.source);
  }

  brief.support.forEach(({ ratePercent, maxKrw, note, source }, index) => {
    const where = `지원 ${index + 1}`;
    if (ratePercent !== null) checkPercent(`${where} 비율`, ratePercent, source);
    checkAmount(`${where} 한도`, maxKrw, source);
    checkText(where, note, source);
  });
  return results;
}
