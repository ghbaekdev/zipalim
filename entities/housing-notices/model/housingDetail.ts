/** Muse가 공고문을 읽고 제출하는 결과의 규격. 작업 지시문은 ../data/muse-task.md */

/** 선언한 순서가 화면과 검사에서 쓰는 섹션 순서다. */
export const HousingSectionId = {
  OVERVIEW: 'overview',
  UNITS: 'units',
  COSTS: 'costs',
  ELIGIBILITY: 'eligibility',
  INCOME_ASSETS: 'incomeAssets',
  SELECTION: 'selection',
  PITFALLS: 'pitfalls',
  SCHEDULE: 'schedule',
  HOW_TO_APPLY: 'howToApply',
  DOCUMENTS: 'documents',
  MOVE_IN: 'moveIn',
  RESIDENCE_PERIOD: 'residencePeriod',
  NOTES: 'notes',
  CONTACT: 'contact',
} as const;
export type HousingSectionId = (typeof HousingSectionId)[keyof typeof HousingSectionId];

export const HousingTenure = { MONTHLY: '월세', JEONSE: '전세', SALE: '분양' } as const;
export type HousingTenure = (typeof HousingTenure)[keyof typeof HousingTenure];

export const HousingTarget = {
  GENERAL: '일반',
  YOUTH: '청년',
  STUDENT: '대학생',
  NEWLYWED: '신혼부부',
  NEWBORN: '신생아가구',
  ENGAGED: '예비신혼부부',
  SINGLE_PARENT: '한부모가족',
  MULTI_CHILD: '다자녀',
  SENIOR: '고령자',
  DISABLED: '장애인',
  LOW_INCOME: '수급자·차상위',
  CARE_LEAVER: '자립준비청년',
  OTHER: '기타',
} as const;
export type HousingTarget = (typeof HousingTarget)[keyof typeof HousingTarget];

export const ApplicationMethod = { ONLINE: '온라인', VISIT: '방문', MAIL: '우편' } as const;
export type ApplicationMethod = (typeof ApplicationMethod)[keyof typeof ApplicationMethod];

export const IncomeBasis = {
  URBAN_WORKER: '도시근로자 월평균소득',
  MEDIAN: '기준 중위소득',
} as const;
export type IncomeBasis = (typeof IncomeBasis)[keyof typeof IncomeBasis];

export const HousingBlockType = {
  TEXT: 'text',
  LIST: 'list',
  TABLE: 'table',
  STEPS: 'steps',
} as const;

/** PDF는 물리적 쪽 번호(첫 장이 1), 엑셀은 시트 이름으로 근거를 가리킨다. */
export type HousingSource = { documentHash: string; page?: number; sheet?: string };

export type HousingBlock = { source?: HousingSource } & (
  | { type: typeof HousingBlockType.TEXT; text: string }
  | { type: typeof HousingBlockType.LIST; items: string[] }
  | {
      type: typeof HousingBlockType.TABLE;
      caption?: string | null;
      headers: string[];
      rows: string[][];
    }
  | {
      type: typeof HousingBlockType.STEPS;
      items: { label: string; when: string; how?: string | null }[];
    }
);

export type HousingSection = {
  id: HousingSectionId;
  title: string;
  source: HousingSource;
  blocks: HousingBlock[];
};

/** 보증금과 월세를 서로 바꾸는 조건. 비율은 0~1, 이율은 연 %다. */
export type HousingConversion = {
  allowed: boolean;
  /**
   * 보증금을 올려 월세를 낮춘다. 안 되거나 이율을 모르면 null
   * minAddedKrw는 한 번에 올려야 하는 가장 적은 금액. 공고문에 없거나 예전 상세면 없다.
   */
  increase: {
    ratePercent: number;
    maxRentShare: number | null;
    minAddedKrw?: number | null;
  } | null;
  /** 보증금을 낮춰 월세를 올린다. 안 되거나 이율을 모르면 null */
  decrease: { ratePercent: number; maxDepositShare: number | null } | null;
  stepKrw: number | null;
  /** 숫자로 담지 못하는 조건. 화면에 그대로 보여준다. */
  notes: string[];
  source: HousingSource;
};

/** 조건 검색용 값. 금액은 원 단위이고, 공고문에서 분명하지 않으면 null이다. */
export type HousingFacts = {
  tenure: HousingTenure;
  regions: { sido: string; sigungu: string | null }[];
  targetGroups: HousingTarget[];
  /** 한국 시각 YYYY-MM-DD 또는 YYYY-MM-DDTHH:mm */
  application: { opensAt: string | null; closesAt: string | null; methods: ApplicationMethod[] };
  recruitUnits: number | null;
  homelessRequired: boolean | null;
  subscriptionAccount: { required: boolean | null; minPayments: number | null };
  income: {
    label: string;
    /** 소득 기준이 없는 공급 유형이면 percent·basis·금액이 모두 null */
    percent: number | null;
    basis: IncomeBasis | null;
    monthlyLimitKrwByHouseholdSize: Record<string, number> | null;
    source: HousingSource;
  }[];
  assets: {
    label: string;
    totalAssetsKrw: number | null;
    carKrw: number | null;
    source: HousingSource;
  }[];
  /** 아래 세 값은 요건이 없으면 null, 요건은 있지만 확정하지 못하면 안쪽 값이 null이다. */
  ageRange: { min: number | null; max: number | null } | null;
  marriage: {
    maxYears: number | null;
    includesEngaged: boolean | null;
    unmarriedRequired?: boolean | null;
  } | null;
  residency: { regions: string[]; note: string | null } | null;
  costs: {
    depositMinKrw: number | null;
    depositMaxKrw: number | null;
    monthlyRentMinKrw: number | null;
    monthlyRentMaxKrw: number | null;
    salePriceMinKrw: number | null;
    salePriceMaxKrw: number | null;
  };
  exclusiveAreaM2: { min: number | null; max: number | null };
  /** 없거나 null이면 공고문에서 전환 조건을 확인하지 못했다. */
  conversion?: HousingConversion | null;
  /** 출생 자녀가 있으면 소득 기준을 올리는 공고인지. 게시한 자료에는 없고 읽을 때 본문에서 구한다. */
  raisesIncomeForBirths?: boolean;
};

/** 이 규격 버전보다 낮은 상세는 `locations`가 없어 다시 정리한다. */
export const HOUSING_DETAIL_SCHEMA = 2;

export type HousingLocationUnit = {
  /** 공고문의 공급 유형 이름 그대로. 구분이 없으면 '일반' */
  supplyType: string;
  /** 공고문의 주택형 이름 그대로. '20A', '59B' */
  houseType: string;
  exclusiveAreaM2: number | null;
  /** 이 주소·공급 유형·주택형의 모집 호수 */
  count: number | null;
  depositKrw: number | null;
  /** 공고 표에 적힌 전환 한도. 없으면 null이거나 키가 없다. */
  minDepositKrw?: number | null;
  maxDepositKrw?: number | null;
  monthlyRentKrw: number | null;
  salePriceKrw: number | null;
};

export type HousingLocation = {
  /** 단지·건물 이름. 이름이 없으면 주소의 동·번지 */
  name: string;
  /** 시도부터 적은 주소 */
  address: string;
  units: HousingLocationUnit[];
  source: HousingSource;
};

export const BriefPointLabel = { COST: '비용', LIVING: '거주', CAUTION: '주의' } as const;
export type BriefPointLabel = (typeof BriefPointLabel)[keyof typeof BriefPointLabel];

export const PaymentWhen = {
  CONTRACT: 'contract',
  CONSTRUCTION: 'construction',
  MOVE_IN: 'moveIn',
  MONTHLY: 'monthly',
  LATER: 'later',
} as const;
export type PaymentWhen = (typeof PaymentWhen)[keyof typeof PaymentWhen];

/** 집을 고르는 방식. 공고에 적힌 집, 직접 구하는 집, 선정된 뒤에 알려주는 집 */
export const HomeSelection = {
  LISTED: 'listed',
  FIND_OWN: 'findOwn',
  ASSIGNED_LATER: 'assignedLater',
} as const;
export type HomeSelection = (typeof HomeSelection)[keyof typeof HomeSelection];

export const TrackRequirement = {
  NEWLYWED: '신혼부부',
  ENGAGED: '예비신혼부부',
  SINGLE_PARENT: '한부모가족',
  CHILD_UNDER_7: '6세 이하 자녀',
  CHILD_UNDER_2: '2세 미만 자녀',
  TWO_MINORS: '미성년 자녀 2명 이상',
  MARRIED: '혼인 중',
  UNMARRIED_CHILD: '미혼 자녀',
  SINGLE_YOUTH: '미혼 청년',
  SENIOR: '고령자',
  SUPPORTS_PARENTS: '부모 부양',
  REFERRAL: '기관 추천',
} as const;
export type TrackRequirement = (typeof TrackRequirement)[keyof typeof TrackRequirement];

/** 같은 집의 금액이 소득에 따라 다를 때, 금액을 가르는 월 소득 */
export type PriceTier = {
  /** locations[].units[].supplyType 그대로 */
  supplyType: string;
  label: string;
  /** 이 금액 초과 */
  incomeOverKrwByHouseholdSize: Record<string, number> | null;
  /** 이 금액 이하 */
  incomeUpToKrwByHouseholdSize: Record<string, number> | null;
  source: HousingSource;
};

/** 공급 유형마다 다른 자격과 접수일 */
export type SupplyTrack = {
  name: string;
  units: number | null;
  opensAt: string | null;
  closesAt: string | null;
  /** 하나라도 해당하면 된다. 가구 조건이 없으면 [] */
  requiresAny: TrackRequirement[];
  maxMarriageYears: number | null;
  subscription: { months: number | null; payments: number | null } | null;
  /** facts.income[].label 그대로, 먼저 뽑는 단계부터 */
  incomeLabels: string[];
  /** facts.assets[].label 그대로 */
  assetLabels: string[];
  selfChecks: string[];
  source: HousingSource;
};

/** 분양에서 언제 얼마를 내는지 */
export type PaymentPlan = {
  name: string;
  /** 예시로 쓴 주택형과 층 */
  example: string;
  steps: {
    when: PaymentWhen;
    label: string;
    /** 한 번에 내는 금액 */
    amountKrw: number | null;
    times: number | null;
    note: string | null;
  }[];
  source: HousingSource;
};

/** 공고 표에서 고를 수 있는 보증금 비율과 그때의 금액 */
export type DepositOption = {
  supplyType: string;
  houseType: string;
  percent: number;
  depositKrw: number;
  monthlyRentKrw: number;
  source: HousingSource;
};

/** 집을 직접 구하는 공고의 보증금 지원 */
export type HousingSupport = {
  ratePercent: number | null;
  maxKrw: number | null;
  note: string;
  source: HousingSource;
};

/** 화면 맨 위 요약과 유형별 안내. 해당하지 않으면 [] 또는 null이다. */
export type HousingBrief = {
  /** 어디의 어떤 집, 누가, 언제 */
  lead: string;
  /** 2~4개 */
  points: { label: BriefPointLabel; text: string; source: HousingSource }[];
  /** 0~3개 */
  questions: { question: string; answer: string; source: HousingSource }[];
  /** 0~3개 */
  selfChecks: { title: string; text: string; source: HousingSource }[];
  contractDepositPercent: { value: number; source: HousingSource } | null;
  priceTiers: PriceTier[];
  supplyTracks: SupplyTrack[];
  paymentPlans: PaymentPlan[];
  depositOptions: DepositOption[];
  homeSelection: HomeSelection | null;
  support: HousingSupport[];
};

export type HousingDetail = {
  slug: string;
  documentHash: string;
  startedAt: string;
  finishedAt: string;
  summary: string[];
  sections: HousingSection[];
  facts: HousingFacts;
  locations: HousingLocation[];
  unresolved: string[];
  /** 새 결과에는 꼭 있다. 이 규격이 생기기 전에 게시한 상세에는 없다. */
  brief?: HousingBrief | null;
};
