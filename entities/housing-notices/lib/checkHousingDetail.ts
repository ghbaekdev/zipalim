import regions from '../../../data/regions.json' with { type: 'json' };
import { DAY_MS } from '../../../shared/lib/calendarDate.ts';
import {
  ApplicationMethod,
  HousingBlockType,
  HousingSectionId,
  HousingTarget,
  HousingTenure,
  IncomeBasis,
} from '../model/housingDetail.ts';
import { checkHousingBrief } from './checkHousingBrief.ts';
import { currentSido } from './currentSido.ts';
import {
  isCount,
  isDate,
  isHouseholdSize,
  isLater,
  isMonthlyIncome,
  isRecord,
  isText,
  isWon,
  record,
} from './housingDetailValues.ts';
import type { Json } from './housingDetailValues.ts';
import type { HousingDocument } from './housingDocuments';
import { internalTerms } from './internalTerms.ts';

type Notice = { slug: string; announceDate: string | null; documents: HousingDocument[] };
type Options = {
  /**
   * 이미 게시된 결과를 다시 검사할 때. 이 규격이 생기기 전 결과에는 brief가 없고,
   * 문장에 섞인 규격의 이름과 마이너스옵션 최저가도 그때는 막지 않았다.
   */
  alreadyPublished?: boolean;
};

const sectionOrder: unknown[] = Object.values(HousingSectionId);
const requiredSections = [
  HousingSectionId.OVERVIEW,
  HousingSectionId.ELIGIBILITY,
  HousingSectionId.SCHEDULE,
  HousingSectionId.HOW_TO_APPLY,
  HousingSectionId.CONTACT,
];
const tenures: unknown[] = Object.values(HousingTenure);
const targets: unknown[] = Object.values(HousingTarget);
const methods: unknown[] = Object.values(ApplicationMethod);
const bases: unknown[] = Object.values(IncomeBasis);
const costRanges = [
  ['depositMinKrw', 'depositMaxKrw'],
  ['monthlyRentMinKrw', 'monthlyRentMaxKrw'],
  ['salePriceMinKrw', 'salePriceMaxKrw'],
] as const;
const sidos = Object.keys(regions);

const isTextList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.length > 0 && value.every(isText);
const isOptionalText = (value: unknown) => value == null || typeof value === 'string';
const isFlag = (value: unknown) => value === null || typeof value === 'boolean';

/** 게시를 막는 오류와, 게시하되 확인할 경고를 나눈다. 원문 내용과의 대조는 하지 않는다. */
export function checkHousingDetail(
  result: unknown,
  notice: Notice,
  { alreadyPublished = false }: Options = {},
) {
  const errors: string[] = [];
  const warnings: string[] = [];
  const fail = (where: string, message: string) => {
    errors.push(`${where}: ${message}`);
  };
  const warn = (where: string, message: string) => {
    warnings.push(`${where}: ${message}`);
  };
  if (!isRecord(result)) return { errors: ['결과가 JSON 객체가 아니에요.'], warnings };

  const documents = new Map(notice.documents.map((item) => [item.documentHash, item]));

  function checkSource(where: string, source: unknown) {
    if (!isRecord(source)) return fail(where, 'source가 없어요.');
    const document = documents.get(source.documentHash as string);
    if (!document) return fail(where, '모르는 documentHash예요.');
    if (document.format === 'xlsx') {
      if (!isText(source.sheet)) fail(where, '엑셀 근거에는 sheet가 필요해요.');
      return;
    }
    const { page } = source;
    const last = document.pageCount ?? Number.MAX_SAFE_INTEGER;
    if (typeof page !== 'number' || !Number.isInteger(page) || page < 1 || page > last)
      fail(
        where,
        `page ${JSON.stringify(page)}가 문서 범위(1~${document.pageCount ?? '마지막 쪽'}) 밖이에요.`,
      );
  }

  /** 신청하려는 사람이 화면에서 읽는 문장에 규격의 이름이 섞이면 거절한다. */
  function checkReaderText(where: string, text: unknown) {
    if (alreadyPublished || !isText(text)) return;
    const terms = internalTerms(text);
    const advice = where.startsWith('unresolved')
      ? '값을 어디에 넣었는지는 쓰지 말고 공고에서 확인하지 못한 것만 적어 주세요.'
      : '값을 어디에 넣었는지는 쓰지 마세요.';
    if (terms.length)
      fail(
        where,
        `${terms.map((term) => `'${term}'`).join(', ')}은 규격에서 쓰는 이름이에요. 신청하려는 사람이 읽는 문장이에요. 쉬운 말로 바꿔 주세요. ${advice}`,
      );
  }

  function checkReaderTexts(where: string, texts: unknown) {
    if (Array.isArray(texts))
      texts.forEach((text: unknown, index) => checkReaderText(`${where}[${index}]`, text));
  }

  function checkBlock(where: string, block: unknown) {
    if (!isRecord(block)) return fail(where, '블록이 객체가 아니에요.');
    if (block.source != null) checkSource(where, block.source);
    switch (block.type) {
      case HousingBlockType.TEXT:
        if (!isText(block.text)) fail(where, 'text가 없어요.');
        return;
      case HousingBlockType.LIST:
        if (!isTextList(block.items)) fail(where, 'items가 비었어요.');
        return;
      case HousingBlockType.TABLE: {
        const { headers, rows } = block;
        if (!isOptionalText(block.caption)) fail(where, 'caption은 문자열이에요.');
        if (!isTextList(headers)) return fail(where, 'headers가 없어요.');
        if (!Array.isArray(rows) || !rows.length) return fail(where, 'rows가 없어요.');
        rows.forEach((row: unknown, index) => {
          if (!Array.isArray(row) || row.length !== headers.length)
            fail(`${where}.rows[${index}]`, `칸 수가 headers(${headers.length})와 달라요.`);
          else if (!row.every((cell) => typeof cell === 'string'))
            fail(`${where}.rows[${index}]`, '칸은 문자열이어야 해요.');
        });
        return;
      }
      case HousingBlockType.STEPS:
        if (!Array.isArray(block.items) || !block.items.length)
          return fail(where, 'items가 비었어요.');
        block.items.forEach((item: unknown, index) => {
          const step = record(item);
          if (!isText(step.label) || !isText(step.when))
            fail(`${where}.items[${index}]`, 'label과 when이 필요해요.');
          if (!isOptionalText(step.how)) fail(`${where}.items[${index}]`, 'how는 문자열이에요.');
        });
        return;
      default:
        fail(where, `모르는 type(${block.type})이에요.`);
    }
  }

  function checkSections(value: unknown) {
    if (!Array.isArray(value) || !value.length) return fail('sections', '섹션이 없어요.');
    const ids = value.map((section) => record(section).id);
    for (const id of requiredSections)
      if (!ids.includes(id)) fail('sections', `${id} 섹션이 없어요.`);
    if (new Set(ids).size !== ids.length) fail('sections', '같은 id가 두 번 나와요.');
    const order = ids.map((id) => sectionOrder.indexOf(id));
    if (order.some((position, index) => index > 0 && position < order[index - 1]))
      fail('sections', '정해진 순서가 아니에요.');
    value.forEach((item: unknown, index) => {
      const section = record(item);
      const where = `sections[${index}:${section.id}]`;
      if (!sectionOrder.includes(section.id)) return fail(where, '모르는 id예요.');
      if (!isText(section.title)) fail(where, 'title이 없어요.');
      checkSource(where, section.source);
      if (!Array.isArray(section.blocks) || !section.blocks.length)
        return fail(where, 'blocks가 없어요.');
      section.blocks.forEach((block: unknown, position) =>
        checkBlock(`${where}.blocks[${position}]`, block),
      );
    });
  }

  function checkApplication(value: unknown) {
    const where = 'facts.application';
    if (!isRecord(value)) return fail(where, '없어요.');
    const { opensAt, closesAt } = value;
    for (const key of ['opensAt', 'closesAt'])
      if (value[key] !== null && !isDate(value[key]))
        fail(`${where}.${key}`, 'YYYY-MM-DD 또는 YYYY-MM-DDTHH:mm, 모르면 null이에요.');
    if (!Array.isArray(value.methods) || value.methods.some((method) => !methods.includes(method)))
      fail(`${where}.methods`, `${methods.join('/')}만 쓸 수 있어요.`);
    if (isDate(opensAt) && notice.announceDate) {
      const days = (Date.parse(opensAt) - Date.parse(notice.announceDate)) / DAY_MS;
      if (days < -1 || days > 365)
        warn(where, `공고일(${notice.announceDate})과 접수 시작이 어긋나 보여요.`);
    }
    // 연도를 잘못 적으면 접수가 끝난 공고로 보여 목록에서 사라진다.
    if (isDate(closesAt) && notice.announceDate && closesAt.slice(0, 10) < notice.announceDate)
      fail(`${where}.closesAt`, `공고일(${notice.announceDate})보다 빨라요. 연도를 확인하세요.`);
    if (!isDate(opensAt) || !isDate(closesAt)) return;
    // 시각이 없는 마감일은 그날 끝까지다.
    if (isLater(opensAt, closesAt)) fail(where, '시작이 마감보다 늦어요.');
    const days = (Date.parse(closesAt) - Date.parse(opensAt)) / DAY_MS;
    if (days > 120) warn(where, `접수 기간이 ${Math.round(days)}일이에요.`);
  }

  function checkIncome(value: unknown) {
    if (!Array.isArray(value)) return fail('facts.income', '배열이어야 해요(없으면 []).');
    value.forEach((item: unknown, index) => {
      const where = `facts.income[${index}]`;
      const row = record(item);
      if (!isText(row.label)) fail(where, 'label이 없어요.');
      checkSource(where, row.source);
      const limits = row.monthlyLimitKrwByHouseholdSize;
      // 소득 기준이 없는 공급 유형은 셋 다 null이다.
      const open = limits === null;
      if (
        !(open && row.percent === null) &&
        !(typeof row.percent === 'number' && row.percent > 0 && row.percent <= 300)
      )
        fail(where, 'percent는 0~300 사이 숫자예요.');
      if (!(open && row.basis === null) && !bases.includes(row.basis))
        fail(where, `basis는 ${bases.join('/')} 중 하나예요.`);
      if (limits === null) return;
      if (!isRecord(limits))
        return fail(where, 'monthlyLimitKrwByHouseholdSize는 객체 또는 null이에요.');
      let smaller = 0;
      for (const size of Object.keys(limits).sort((a, b) => Number(a) - Number(b))) {
        const limit = limits[size];
        if (!isHouseholdSize(size)) fail(where, `가구원 수 키(${size})가 이상해요.`);
        if (!isMonthlyIncome(limit)) {
          fail(where, `${size}인 금액(${limit})이 월 소득 범위를 벗어나요. 원 단위로 적어 주세요.`);
          continue;
        }
        if (limit < smaller) fail(where, `${size}인 금액이 더 작은 가구보다 적어요.`);
        smaller = limit;
      }
    });
  }

  function checkAssets(value: unknown) {
    if (!Array.isArray(value)) return fail('facts.assets', '배열이어야 해요(없으면 []).');
    value.forEach((item: unknown, index) => {
      const where = `facts.assets[${index}]`;
      const row = record(item);
      if (!isText(row.label)) fail(where, 'label이 없어요.');
      for (const key of ['totalAssetsKrw', 'carKrw'])
        if (!isWon(row[key])) fail(`${where}.${key}`, '원 단위 정수 또는 null이에요.');
      const { totalAssetsKrw: total, carKrw: car } = row;
      // 저장한 총자산(예금 포함)을 부동산만의 한도와 비교하면 신청할 수 있는 사람을 거른다.
      if (
        total !== null &&
        isText(row.label) &&
        /부동산|토지/.test(row.label) &&
        !/총\s*자산/.test(row.label)
      )
        fail(`${where}.totalAssetsKrw`, '부동산만의 한도면 null로 두고 섹션에 적어 주세요.');
      if (typeof total === 'number' && total < 10_000_000)
        warn(where, '총자산 한도가 1천만원 미만이에요. 단위(만원/천원)를 확인하세요.');
      if (typeof car === 'number' && (car < 5_000_000 || car > 100_000_000))
        warn(where, '자동차 한도가 흔한 범위를 벗어나요. 단위를 확인하세요.');
      checkSource(where, row.source);
    });
  }

  function checkCosts(costs: unknown, tenure: unknown) {
    const where = 'facts.costs';
    if (!isRecord(costs)) return fail(where, '없어요.');
    for (const [low, high] of costRanges) {
      for (const key of [low, high])
        if (!isWon(costs[key])) fail(`${where}.${key}`, '원 단위 정수 또는 null이에요.');
      const [min, max] = [costs[low], costs[high]];
      if (typeof min === 'number' && typeof max === 'number' && min > max)
        fail(`${where}.${low}`, '최소가 최대보다 커요.');
    }
    if (typeof costs.monthlyRentMaxKrw === 'number' && costs.monthlyRentMaxKrw > 5_000_000)
      warn(where, '월세가 500만원을 넘어요. 단위를 확인하세요.');
    if (tenure === HousingTenure.SALE && costs.salePriceMinKrw === null)
      warn(where, '분양인데 분양가가 비었어요.');
    if (tenure !== HousingTenure.SALE && costs.depositMinKrw === null)
      warn(where, '임대인데 보증금이 비었어요.');
  }

  function checkRequirements(facts: Json) {
    const { ageRange, marriage, residency } = facts;
    if (ageRange !== null) {
      const { min, max } = record(ageRange);
      if (!isRecord(ageRange) || !isCount(min, 120) || !isCount(max, 120))
        fail(
          'facts.ageRange',
          'min·max는 정수 또는 null이고, 요건이 없으면 ageRange가 null이에요.',
        );
      else if (typeof min === 'number' && typeof max === 'number' && min > max)
        fail('facts.ageRange', '최소가 최대보다 커요.');
    }
    if (marriage !== null) {
      const { maxYears, includesEngaged, unmarriedRequired } = record(marriage);
      if (
        !isRecord(marriage) ||
        !isCount(maxYears, 50) ||
        !isFlag(includesEngaged) ||
        !isFlag(unmarriedRequired ?? null)
      )
        fail(
          'facts.marriage',
          'maxYears는 정수 또는 null, includesEngaged·unmarriedRequired는 true/false/null이고, 요건이 없으면 marriage가 null이에요.',
        );
      else if (unmarriedRequired === undefined)
        warn('facts.marriage', 'unmarriedRequired가 없어 확인하지 못한 값으로 다뤄요.');
    }
    if (residency !== null) {
      const { regions, note } = record(residency);
      if (
        !isRecord(residency) ||
        !Array.isArray(regions) ||
        !regions.every(isText) ||
        !isOptionalText(note)
      )
        fail('facts.residency', 'regions 목록과 note 문자열, 요건이 없으면 null이에요.');
      checkReaderText('facts.residency.note', note);
    }
  }

  function checkConversion(value: unknown) {
    const where = 'facts.conversion';
    if (value == null) return;
    if (!isRecord(value)) return fail(where, '객체 또는 null이에요.');
    if (typeof value.allowed !== 'boolean') fail(`${where}.allowed`, 'true/false예요.');
    for (const [key, shareKey] of [
      ['increase', 'maxRentShare'],
      ['decrease', 'maxDepositShare'],
    ]) {
      const direction = value[key];
      if (direction === null) continue;
      if (!isRecord(direction)) {
        fail(`${where}.${key}`, '객체 또는 null이에요.');
        continue;
      }
      const { ratePercent: rate, [shareKey]: share } = direction;
      if (!(typeof rate === 'number' && rate > 0 && rate <= 20))
        fail(`${where}.${key}.ratePercent`, '0 초과 20 이하 숫자예요. 연 6%면 6이에요.');
      if (share !== null && !(typeof share === 'number' && share > 0 && share <= 1))
        fail(`${where}.${key}.${shareKey}`, '0 초과 1 이하 숫자 또는 null이에요. 60%면 0.6이에요.');
    }
    const minAdded = record(value.increase).minAddedKrw ?? null;
    if (!isWon(minAdded) || minAdded === 0)
      fail(`${where}.increase.minAddedKrw`, '원 단위 양의 정수 또는 null이에요.');
    if (value.allowed === false && (value.increase || value.decrease))
      fail(where, '전환할 수 없으면 increase와 decrease가 모두 null이에요.');
    if (!isWon(value.stepKrw) || value.stepKrw === 0)
      fail(`${where}.stepKrw`, '원 단위 양의 정수 또는 null이에요.');
    if (!Array.isArray(value.notes) || !value.notes.every(isText))
      fail(`${where}.notes`, '문자열 배열이에요(없으면 []).');
    checkReaderTexts(`${where}.notes`, value.notes);
    checkSource(where, value.source);
  }

  function checkFacts(facts: unknown) {
    if (!isRecord(facts)) return fail('facts', '없어요.');
    if (!tenures.includes(facts.tenure))
      fail('facts.tenure', `${tenures.join('/')} 중 하나여야 해요.`);
    if (!Array.isArray(facts.regions) || !facts.regions.length) fail('facts.regions', '비었어요.');
    else
      facts.regions.forEach((item: unknown, index) => {
        const { sido, sigungu } = record(item);
        const where = `facts.regions[${index}]`;
        if (!isText(sido)) fail(where, 'sido가 필요해요.');
        else if (!(currentSido(sido) in regions)) warn(where, `시·도 표기를 확인하세요(${sido}).`);
        if (sigungu !== null && !isText(sigungu)) fail(where, 'sigungu는 문자열 또는 null이에요.');
      });
    if (!Array.isArray(facts.targetGroups) || !facts.targetGroups.length)
      fail('facts.targetGroups', '비었어요.');
    else
      for (const target of facts.targetGroups)
        if (!targets.includes(target)) fail('facts.targetGroups', `모르는 값(${target})이에요.`);

    checkApplication(facts.application);
    if (!isCount(facts.recruitUnits, 1_000_000) || facts.recruitUnits === 0)
      fail('facts.recruitUnits', '양의 정수 또는 null이에요.');
    if (!isFlag(facts.homelessRequired)) fail('facts.homelessRequired', 'true/false/null이에요.');
    const account = facts.subscriptionAccount;
    if (!isRecord(account) || !isFlag(account.required) || !isCount(account.minPayments, 1_000))
      fail(
        'facts.subscriptionAccount',
        'required는 true/false/null, minPayments는 정수 또는 null이에요.',
      );
    checkIncome(facts.income);
    checkAssets(facts.assets);
    checkCosts(facts.costs, facts.tenure);
    checkRequirements(facts);
    checkConversion(facts.conversion);

    const area = record(facts.exclusiveAreaM2);
    for (const key of ['min', 'max']) {
      const value = area[key];
      if (value !== null && !(typeof value === 'number' && value > 5 && value < 300))
        fail(`facts.exclusiveAreaM2.${key}`, '5~300 사이 숫자 또는 null이에요.');
    }
    if (typeof area.min === 'number' && typeof area.max === 'number' && area.min > area.max)
      fail('facts.exclusiveAreaM2', '최소가 최대보다 커요.');
  }

  function checkLocations(value: unknown, facts: unknown, unresolved: unknown) {
    if (!Array.isArray(value)) return fail('locations', '배열이어야 해요(없으면 []).');
    const { tenure, regions: placed, recruitUnits } = record(facts);
    // 비워 두기 쉬운 항목이라, 비우려면 이유를 남기게 한다. 분양은 단지가 늘 정해져 있다.
    if (value.length === 0) {
      if (tenure === HousingTenure.SALE)
        return fail(
          'locations',
          '분양 공고는 단지 주소를 적어요. 공고문의 공급 위치를 확인해 주세요.',
        );
      if (!isTextList(unresolved) || unresolved.length === 0)
        return fail(
          'locations',
          '주택이 있는 주소를 모두 적어요. 위치가 정해지지 않은 유형(전세임대 등)이면 그 이유를 unresolved에 한 줄 적어요.',
        );
      return;
    }
    const seen = new Set<string>();
    const duplicated = new Set<string>();
    const unknownPlaces = new Set<string>();
    let total = 0;
    let counted = false;
    value.forEach((item: unknown, index) => {
      const where = `locations[${index}]`;
      const location = record(item);
      const { address } = location;
      if (!isText(location.name)) fail(`${where}.name`, '이름이 없어요.');
      const sido = isText(address) ? sidos.find((name) => address.startsWith(name)) : undefined;
      if (!sido) fail(`${where}.address`, '시도 이름으로 시작하는 주소가 필요해요.');
      else {
        if (seen.has(address as string)) duplicated.add(address as string);
        seen.add(address as string);
        const rest = (address as string).slice(sido.length);
        const known = Array.isArray(placed)
          ? placed.some((place: unknown) => {
              const { sido: placeSido, sigungu } = record(place);
              return placeSido === sido && (!isText(sigungu) || rest.includes(sigungu));
            })
          : true;
        if (!known) unknownPlaces.add(address as string);
      }
      checkSource(where, location.source);
      if (!Array.isArray(location.units)) return fail(`${where}.units`, '배열이어야 해요.');
      location.units.forEach((entry: unknown, position) => {
        const unitWhere = `${where}.units[${position}]`;
        const unit = record(entry);
        if (!isText(unit.supplyType)) fail(`${unitWhere}.supplyType`, '공급 유형이 없어요.');
        if (!isText(unit.houseType)) fail(`${unitWhere}.houseType`, '주택형이 없어요.');
        const area = unit.exclusiveAreaM2;
        if (area !== null && !(typeof area === 'number' && area > 0 && area <= 500))
          fail(`${unitWhere}.exclusiveAreaM2`, '0 초과 500 이하 숫자 또는 null이에요.');
        if (!isCount(unit.count, 100_000)) fail(`${unitWhere}.count`, '정수 또는 null이에요.');
        for (const key of ['depositKrw', 'monthlyRentKrw', 'salePriceKrw'])
          if (!isWon(unit[key])) fail(`${unitWhere}.${key}`, '원 단위 정수 또는 null이에요.');
        const { depositKrw: deposit } = unit;
        for (const [key, side] of [
          ['minDepositKrw', 1],
          ['maxDepositKrw', -1],
        ] as const) {
          const limit = unit[key] ?? null;
          if (!isWon(limit)) fail(`${unitWhere}.${key}`, '원 단위 정수 또는 null이에요.');
          else if (
            typeof limit === 'number' &&
            typeof deposit === 'number' &&
            (limit - deposit) * side > 0
          )
            fail(`${unitWhere}.${key}`, `기본 보증금(${deposit})과 앞뒤가 맞지 않아요.`);
        }
        if (tenure !== HousingTenure.SALE && unit.salePriceKrw != null)
          fail(`${unitWhere}.salePriceKrw`, '분양이 아닌 공고에는 분양가가 없어요.');
        // 지어내게 하지 않도록 경고만 한다. 지도는 전세 공고의 빈 월세를 0으로 읽는다.
        if (tenure === HousingTenure.JEONSE && unit.monthlyRentKrw === null)
          warn(
            `${unitWhere}.monthlyRentKrw`,
            '월세가 없는 전세면 0으로, 월세도 받는 전세형이면 원문 금액으로 적어요.',
          );
        if (typeof unit.count === 'number') {
          total += unit.count;
          counted = true;
        }
      });
    });
    if (counted && typeof recruitUnits === 'number' && total !== recruitUnits)
      warn('locations', `호수 합(${total})이 facts.recruitUnits(${recruitUnits})와 달라요.`);
    for (const address of unknownPlaces)
      warn('locations', `${address}의 지역이 facts.regions에 없어요.`);
    for (const address of duplicated) warn('locations', `같은 주소가 중복돼요(${address}).`);
  }

  /** 마이너스옵션을 고른 금액을 최저 분양가로 적으면 실제보다 싸게 보인다. */
  function checkLowestSalePrice(facts: Json, locations: unknown) {
    if (alreadyPublished || facts.tenure !== HousingTenure.SALE || !Array.isArray(locations))
      return;
    const prices = locations.flatMap((location: unknown) => {
      const { units } = record(location);
      return Array.isArray(units) ? units.map((unit: unknown) => record(unit).salePriceKrw) : [];
    });
    if (!prices.length || !prices.every((price) => typeof price === 'number')) return;
    const { salePriceMinKrw } = record(facts.costs);
    const lowest = prices.reduce((low, price) => Math.min(low, price));
    if (typeof salePriceMinKrw === 'number' && salePriceMinKrw < lowest)
      fail(
        'facts.costs.salePriceMinKrw',
        `${salePriceMinKrw}이 locations에서 가장 낮은 salePriceKrw(${lowest})보다 낮아요. 마이너스옵션 금액이면 기본형 최저가로 바꾸고, 기본형 금액이 맞으면 locations의 salePriceKrw를 그 주택형의 기본형 최저가로 고쳐 주세요. summary나 brief에 같은 금액을 최저가로 적었으면 그 문장도 고쳐 주세요.`,
      );
  }

  if (result.slug !== notice.slug) fail('slug', `${notice.slug}여야 해요.`);
  if (result.documentHash !== notice.documents.find(({ main }) => main)?.documentHash)
    fail('documentHash', '본문 해시와 달라요.');
  for (const key of ['startedAt', 'finishedAt'])
    if (!isText(result[key]) || Number.isNaN(Date.parse(result[key])))
      fail(key, 'ISO 시각이 아니에요.');
  if (!isTextList(result.summary) || result.summary.length < 2 || result.summary.length > 4)
    fail('summary', '2~4개의 문장이어야 해요.');
  checkReaderTexts('summary', result.summary);
  checkSections(result.sections);
  checkFacts(result.facts);
  checkLocations(result.locations, result.facts, result.unresolved);
  checkLowestSalePrice(record(result.facts), result.locations);
  if (!Array.isArray(result.unresolved) || !result.unresolved.every(isText))
    fail('unresolved', '문자열 배열이어야 해요(없으면 []).');
  checkReaderTexts('unresolved', result.unresolved);
  if (!alreadyPublished || result.brief != null)
    checkHousingBrief(
      result.brief,
      { facts: result.facts, locations: result.locations },
      { fail, warn, checkSource, checkReaderText },
    );
  return { errors, warnings };
}
