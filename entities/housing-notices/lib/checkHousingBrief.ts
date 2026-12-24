import {
  BriefPointLabel,
  HomeSelection,
  HousingTenure,
  PaymentWhen,
  TrackRequirement,
} from '../model/housingDetail.ts';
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

type Report = {
  fail: (where: string, message: string) => void;
  warn: (where: string, message: string) => void;
  checkSource: (where: string, source: unknown) => void;
  /** 화면에 그대로 나오는 문장에 규격의 이름이 섞였는지 본다. */
  checkReaderText: (where: string, text: string) => void;
};

/** 규격의 모든 키와, 빠졌을 때 알려줄 적는 법 */
const briefKeys = {
  lead: '1~2문장으로 적어 주세요.',
  points: '2~4개를 적어 주세요.',
  questions: '없으면 []로 적어 주세요.',
  selfChecks: '없으면 []로 적어 주세요.',
  contractDepositPercent: '해당하지 않으면 null로 적어 주세요.',
  priceTiers: '해당하지 않으면 []로 적어 주세요.',
  supplyTracks: '해당하지 않으면 []로 적어 주세요.',
  paymentPlans: '해당하지 않으면 []로 적어 주세요.',
  depositOptions: '해당하지 않으면 []로 적어 주세요.',
  homeSelection: '분명하지 않으면 null로 적어 주세요.',
  support: '해당하지 않으면 []로 적어 주세요.',
};
const pointLabels: unknown[] = Object.values(BriefPointLabel);
const requirements: unknown[] = Object.values(TrackRequirement);
const paymentTimes: unknown[] = Object.values(PaymentWhen);
const homeSelections: unknown[] = Object.values(HomeSelection);

/** 글자 수. 프롬프트에 적은 상한을 조금 넘은 것은 경고만 하고 max부터 거절한다. */
const LEAD_LENGTH = { prompt: 150, max: 200 };
const POINT_LENGTH = { prompt: 80, max: 120 };
const POINT_COUNT = { min: 2, max: 4 };
const NOTE_COUNT_MAX = 3;

/** 개수의 상한. 넘은 값에도 무엇이 틀렸는지 보이게 오류에 함께 적는다. */
const COUNT_MAX = {
  units: 1_000_000,
  maxMarriageYears: 50,
  months: 1_000,
  payments: 1_000,
  times: 1_000,
};
const NO_UNITS =
  '이 공고는 locations의 units가 비어 있어요. 가리킬 이름이 없으니 []로 적어 주세요.';
const WON_OR_NULL = '원 단위 정수 또는 null이에요.';

const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const isPercent = (value: unknown) => typeof value === 'number' && value > 0 && value <= 100;
const isHomeSelection = (value: unknown) => value === null || homeSelections.includes(value);
// 객체를 템플릿 문자열에 바로 넣으면 toString 값에 따라 예외가 난다.
const quote = (value: unknown) =>
  typeof value === 'string' ? `'${value}'` : JSON.stringify(value);

/** `brief`의 형식과, `facts`·`locations`를 가리키는 이름을 검사한다. 내용은 보지 않는다. */
export function checkHousingBrief(
  brief: unknown,
  result: { facts: unknown; locations: unknown },
  { fail, warn, checkSource, checkReaderText }: Report,
) {
  if (!isRecord(brief))
    return fail('brief', '객체가 아니에요. 규격의 11개 키를 모두 담은 객체로 적어 주세요.');

  const facts = record(result.facts);
  const units = list(result.locations).flatMap((location) =>
    list(record(location).units).map(record),
  );
  const supplyTypes = units.map(({ supplyType }) => supplyType);
  // locations가 빠졌거나 틀리면 그 오류만 알린다. 맞게 적은 목록까지 지우게 하지 않는다.
  const hasNoUnits =
    Array.isArray(result.locations) &&
    result.locations.every((location) => {
      const { units } = record(location);
      return Array.isArray(units) && !units.length;
    });

  function checkText(where: string, value: unknown) {
    if (!isText(value)) return fail(where, '비어 있지 않은 문자열이 필요해요.');
    checkReaderText(where, value);
  }

  function checkCount(where: string, value: unknown, max: number) {
    if (!isCount(value, max))
      fail(where, `0 이상 ${max.toLocaleString('ko-KR')} 이하의 정수 또는 null이에요.`);
  }

  function checkLength(where: string, value: unknown, { prompt, max }: typeof LEAD_LENGTH) {
    checkText(where, value);
    if (!isText(value)) return;
    const { length } = value;
    if (length > max) fail(where, `${length}자예요. ${prompt}자 이내로 줄여 주세요.`);
    else if (length > prompt) warn(where, `${length}자예요. ${prompt}자 이내가 좋아요.`);
  }

  function checkName(where: string, value: unknown, names: unknown[], place: string) {
    if (!names.includes(value))
      fail(where, `${quote(value)}가 ${place}에 없어요. 글자까지 그대로 옮겨 주세요.`);
  }

  /** 배열이면 항목마다 검사한다. */
  function checkList(
    where: string,
    value: unknown,
    checkItem: (where: string, item: unknown) => void,
  ) {
    if (!Array.isArray(value)) return fail(where, '배열이어야 해요(없으면 []).');
    value.forEach((item: unknown, index) => checkItem(`${where}[${index}]`, item));
  }

  /** 객체 배열이면 항목마다 근거까지 검사한다. */
  function checkEntries(
    where: string,
    value: unknown,
    checkEntry: (where: string, entry: Json) => void,
  ) {
    checkList(where, value, (at, item) => {
      if (!isRecord(item)) return fail(at, '객체여야 해요.');
      checkEntry(at, item);
      checkSource(`${at}.source`, item.source);
    });
  }

  function checkNoteCount(where: string, value: unknown) {
    const { length } = list(value);
    if (length > NOTE_COUNT_MAX)
      fail(where, `${length}개예요. 최대 ${NOTE_COUNT_MAX}개까지 적어 주세요.`);
  }

  function checkPoints(where: string, value: unknown) {
    const { length } = list(value);
    if (Array.isArray(value) && (length < POINT_COUNT.min || length > POINT_COUNT.max))
      fail(where, `${length}개예요. ${POINT_COUNT.min}~${POINT_COUNT.max}개를 적어 주세요.`);
    checkEntries(where, value, (at, point) => {
      if (!pointLabels.includes(point.label))
        fail(`${at}.label`, `${pointLabels.join('/')} 중 하나여야 해요.`);
      checkLength(`${at}.text`, point.text, POINT_LENGTH);
    });
  }

  function checkQuestions(where: string, value: unknown) {
    checkNoteCount(where, value);
    checkEntries(where, value, (at, { question, answer }) => {
      checkText(`${at}.question`, question);
      checkText(`${at}.answer`, answer);
    });
  }

  function checkSelfChecks(where: string, value: unknown) {
    checkNoteCount(where, value);
    checkEntries(where, value, (at, { title, text }) => {
      checkText(`${at}.title`, title);
      checkText(`${at}.text`, text);
    });
  }

  function checkContractDeposit(where: string, value: unknown) {
    if (value === null) return;
    if (!isRecord(value)) return fail(where, 'value와 source를 담은 객체 또는 null이에요.');
    if (!isPercent(value.value))
      fail(`${where}.value`, '0 초과 100 이하 숫자예요. 10%면 10이에요.');
    checkSource(`${where}.source`, value.source);
  }

  function checkIncomeLimits(where: string, value: unknown) {
    if (value === null) return;
    if (!isRecord(value))
      return fail(where, '가구원 수별 금액 객체 또는 null이에요. 예: { "2": 4693016 }');
    if (!Object.keys(value).length)
      return fail(where, '금액이 하나도 없어요. 적을 금액이 없으면 {} 대신 null로 적어 주세요.');
    for (const [size, limit] of Object.entries(value)) {
      if (!isHouseholdSize(size))
        fail(where, `가구원 수 키 ${quote(size)}는 쓸 수 없어요. "1"~"9"로 적어 주세요.`);
      if (!isMonthlyIncome(limit))
        fail(
          where,
          `${quote(size)}의 금액(${quote(limit)})이 월 소득 범위(50만~4,000만원)를 벗어나요. 원 단위 정수로 적어 주세요.`,
        );
    }
  }

  function checkPriceTiers(where: string, value: unknown) {
    if (hasNoUnits && list(value).length) return fail(where, NO_UNITS);
    checkEntries(where, value, (at, tier) => {
      checkName(
        `${at}.supplyType`,
        tier.supplyType,
        supplyTypes,
        'locations[].units[]의 supplyType',
      );
      checkText(`${at}.label`, tier.label);
      const { incomeOverKrwByHouseholdSize: over, incomeUpToKrwByHouseholdSize: upTo } = tier;
      checkIncomeLimits(`${at}.incomeOverKrwByHouseholdSize`, over);
      checkIncomeLimits(`${at}.incomeUpToKrwByHouseholdSize`, upTo);
      const hasLimits = (value: unknown) => Object.keys(record(value)).length > 0;
      if (hasLimits(over) && hasLimits(upTo))
        fail(
          at,
          'incomeOverKrwByHouseholdSize와 incomeUpToKrwByHouseholdSize를 함께 적을 수 없어요. 신청 자격의 소득 상한은 빼고 금액을 가르는 쪽만 적어 주세요. 예: "소득 50% 초과 70% 이하"에서 70%가 자격 상한이면 incomeOverKrwByHouseholdSize에 50% 금액을 적고 incomeUpToKrwByHouseholdSize는 null이에요. 가운데 구간이라 양쪽이 모두 금액을 가르면 둘 다 null로 두고 label에 구간을 적어 주세요.',
        );
    });
  }

  function checkTrackDates(at: string, { opensAt, closesAt }: Json) {
    for (const [key, date] of Object.entries({ opensAt, closesAt }))
      if (date !== null && !isDate(date))
        fail(`${at}.${key}`, 'YYYY-MM-DD 또는 YYYY-MM-DDTHH:mm, 모르면 null이에요.');
    if (isDate(opensAt) && isDate(closesAt) && isLater(opensAt, closesAt))
      return fail(at, `opensAt(${opensAt})이 closesAt(${closesAt})보다 늦어요.`);
    const application = record(facts.application);
    const first = isDate(application.opensAt) ? application.opensAt : null;
    const last = isDate(application.closesAt) ? application.closesAt : null;
    const dates = [opensAt, closesAt].filter(isDate);
    if (dates.some((date) => (first && isLater(first, date)) || (last && isLater(date, last))))
      warn(at, `접수일이 facts.application(${first ?? '?'}~${last ?? '?'}) 밖이에요.`);
  }

  function checkSubscription(where: string, value: unknown) {
    if (value === null) return;
    if (!isRecord(value)) return fail(where, 'months와 payments를 담은 객체 또는 null이에요.');
    for (const key of ['months', 'payments'] as const)
      checkCount(`${where}.${key}`, value[key], COUNT_MAX[key]);
  }

  function checkLabels(where: string, value: unknown, key: 'income' | 'assets') {
    const labels = list(facts[key]).map((item) => record(item).label);
    checkList(where, value, (_, label) => checkName(where, label, labels, `facts.${key}의 label`));
  }

  function checkSupplyTracks(where: string, value: unknown) {
    checkEntries(where, value, (at, track) => {
      checkText(`${at}.name`, track.name);
      checkCount(`${at}.units`, track.units, COUNT_MAX.units);
      checkTrackDates(at, track);
      checkList(`${at}.requiresAny`, track.requiresAny, (_, requirement) => {
        if (!requirements.includes(requirement))
          fail(
            `${at}.requiresAny`,
            `${quote(requirement)}는 쓸 수 없어요. ${requirements.join('/')}만 쓰고, 다른 조건은 selfChecks에 적어 주세요.`,
          );
      });
      checkCount(`${at}.maxMarriageYears`, track.maxMarriageYears, COUNT_MAX.maxMarriageYears);
      checkSubscription(`${at}.subscription`, track.subscription);
      checkLabels(`${at}.incomeLabels`, track.incomeLabels, 'income');
      checkLabels(`${at}.assetLabels`, track.assetLabels, 'assets');
      checkList(`${at}.selfChecks`, track.selfChecks, (_, text) =>
        checkText(`${at}.selfChecks`, text),
      );
    });
  }

  function checkPaymentPlans(where: string, value: unknown) {
    const { tenure } = facts;
    const planned = list(value).length > 0;
    if (planned && (tenure === HousingTenure.MONTHLY || tenure === HousingTenure.JEONSE))
      return fail(where, '분양 공고에만 적어요. 임대 공고는 []예요.');
    if (Array.isArray(value) && !planned && tenure === HousingTenure.SALE)
      warn(where, '분양인데 언제 얼마를 내는지가 비었어요.');
    checkEntries(where, value, (at, plan) => {
      checkText(`${at}.name`, plan.name);
      checkText(`${at}.example`, plan.example);
      if (Array.isArray(plan.steps) && !plan.steps.length)
        fail(`${at}.steps`, '내는 돈을 하나 이상 적어 주세요.');
      checkList(`${at}.steps`, plan.steps, (stepAt, item) => {
        if (!isRecord(item)) return fail(stepAt, '객체여야 해요.');
        if (!paymentTimes.includes(item.when))
          fail(`${stepAt}.when`, `${paymentTimes.join('/')} 중 하나여야 해요.`);
        checkText(`${stepAt}.label`, item.label);
        if (!isWon(item.amountKrw)) fail(`${stepAt}.amountKrw`, WON_OR_NULL);
        checkCount(`${stepAt}.times`, item.times, COUNT_MAX.times);
        if (typeof item.note === 'string') checkReaderText(`${stepAt}.note`, item.note);
        else if (item.note !== null) fail(`${stepAt}.note`, '문자열 또는 null이에요.');
      });
    });
  }

  function checkDepositOptions(where: string, value: unknown) {
    if (hasNoUnits && list(value).length) return fail(where, NO_UNITS);
    checkEntries(where, value, (at, option) => {
      const { supplyType, houseType } = option;
      checkName(`${at}.supplyType`, supplyType, supplyTypes, 'locations[].units[]의 supplyType');
      if (supplyTypes.includes(supplyType))
        checkName(
          `${at}.houseType`,
          houseType,
          units.filter((unit) => unit.supplyType === supplyType).map((unit) => unit.houseType),
          `supplyType이 ${quote(supplyType)}인 units의 houseType`,
        );
      if (!isPercent(option.percent))
        fail(`${at}.percent`, '0 초과 100 이하 숫자예요. 50%면 50이에요.');
      for (const key of ['depositKrw', 'monthlyRentKrw'])
        if (option[key] === null || !isWon(option[key]))
          fail(`${at}.${key}`, '원 단위 정수예요. 금액이 표에 없으면 이 항목을 빼 주세요.');
    });
  }

  function checkHomeSelection(where: string, value: unknown) {
    if (!isHomeSelection(value))
      fail(where, `${homeSelections.join('/')} 중 하나 또는 null이에요.`);
    if (
      value === HomeSelection.LISTED &&
      Array.isArray(result.locations) &&
      !result.locations.length
    )
      warn(where, 'listed인데 locations가 비었어요.');
  }

  function checkSupport(where: string, value: unknown, homeSelection: unknown) {
    // homeSelection이 빠졌거나 틀리면 그 오류만 알린다. 맞게 적은 support까지 지우게 하지 않는다.
    if (
      list(value).length &&
      isHomeSelection(homeSelection) &&
      homeSelection !== HomeSelection.FIND_OWN
    )
      return fail(
        where,
        'homeSelection이 findOwn일 때만 적어요. 신청자가 집을 직접 구하는 공고가 아니면 []예요.',
      );
    checkEntries(where, value, (at, { ratePercent, maxKrw, note }) => {
      if (ratePercent !== null && !isPercent(ratePercent))
        fail(`${at}.ratePercent`, '0 초과 100 이하 숫자 또는 null이에요. 40%면 40이에요.');
      if (!isWon(maxKrw)) fail(`${at}.maxKrw`, WON_OR_NULL);
      checkText(`${at}.note`, note);
    });
  }

  const checks: Record<keyof typeof briefKeys, (where: string, value: unknown) => void> = {
    lead: (where, value) => checkLength(where, value, LEAD_LENGTH),
    points: checkPoints,
    questions: checkQuestions,
    selfChecks: checkSelfChecks,
    contractDepositPercent: checkContractDeposit,
    priceTiers: checkPriceTiers,
    supplyTracks: checkSupplyTracks,
    paymentPlans: checkPaymentPlans,
    depositOptions: checkDepositOptions,
    homeSelection: checkHomeSelection,
    support: (where, value) => checkSupport(where, value, brief.homeSelection),
  };
  for (const key of Object.keys(briefKeys) as (keyof typeof briefKeys)[])
    if (brief[key] === undefined) fail(`brief.${key}`, `키가 없어요. ${briefKeys[key]}`);
    else checks[key](`brief.${key}`, brief[key]);
}
