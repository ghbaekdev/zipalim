export const SaleKind = {
  PRIVATE: '민영',
  PUBLIC: '공공분양',
  NEWLYWED_TOWN: '신혼희망타운',
} as const;
export type SaleKind = (typeof SaleKind)[keyof typeof SaleKind];

/** 같은 시·군, 경기도의 다른 시·군, 그 밖의 지역 */
export const ResidenceArea = {
  LOCAL: '해당지역',
  GYEONGGI: '기타경기',
  OTHER: '기타지역',
} as const;
export type ResidenceArea = (typeof ResidenceArea)[keyof typeof ResidenceArea];

/** YYYY-MM-DD */
export type SalePeriod = { startsOn: string; endsOn: string };
export type SaleRankPeriod = SalePeriod & { area: ResidenceArea };

export type SaleHouseType = {
  name: string;
  supplyAreaM2: number | null;
  topPriceManwon: number | null;
  generalUnits: number;
  specialUnits: number;
  newlywedUnits: number;
  newbornUnits: number;
};

export type SpecialDemand = { units: number; applicants: number };
/** 경쟁률, 또는 모자란 세대수 */
export type SaleRate = { ratio: number } | { shortBy: number };

export type SaleCompetition = {
  newlywed: SpecialDemand | null;
  newborn: SpecialDemand | null;
  /** 일반공급 1순위 */
  general: { houseType: string; area: ResidenceArea; rate: SaleRate }[];
  /** 당첨가점 */
  scores: {
    houseType: string;
    area: ResidenceArea;
    min: number | null;
    average: number | null;
    max: number | null;
  }[];
};

/** 청약홈 APT 공고 한 건 */
export type SaleNotice = {
  id: string;
  title: string;
  kind: SaleKind;
  /** '시도|시군구' 또는 '시도' */
  region: string;
  /** '경북 영주시 가흥동' */
  location: string;
  address: string;
  totalUnits: number;
  announceDate: string;
  application: SalePeriod;
  special: SalePeriod | null;
  firstRank: SaleRankPeriod[];
  secondRank: SaleRankPeriod[];
  winnersOn: string | null;
  contract: SalePeriod | null;
  /** YYYY-MM */
  moveInMonth: string | null;
  houseTypes: SaleHouseType[];
  competition: SaleCompetition | null;
  developer: string;
  builder: string | null;
  phone: string | null;
  regulations: string[];
  url: string;
  /** 같은 공고인 카탈로그 공고. 첫 번째가 대표다. */
  catalogSlugs: string[];
};

export type SaleSnapshot = { fetchedAt: string; notices: SaleNotice[] };

/** 청약홈 응답 한 줄 */
export type ApplyhomeRow = Record<string, string | number | null>;

export const SaleStatus = {
  UPCOMING: '접수 예정',
  OPEN: '접수 중',
  CLOSED: '마감',
  UNKNOWN: '접수 일정 확인 필요',
} as const;
export type SaleStatus = (typeof SaleStatus)[keyof typeof SaleStatus];

export const SaleRegionMark = { DESIRED: '희망 지역', RESIDENCE: '거주 지역 공고' } as const;
export type SaleRegionMark = (typeof SaleRegionMark)[keyof typeof SaleRegionMark];

/** 분양 목록의 한 줄. 청약홈 공고이거나, 청약홈에 없는 카탈로그 분양 공고다. */
export type SaleListItem = {
  href: string;
  /** 원래 공고: 청약홈 공고 id 또는 카탈로그 공고 slug */
  source: { applyhomeId: string } | { catalogSlug: string };
  title: string;
  kind: SaleKind;
  /** '시도|시군구' 또는 '시도' */
  regions: string[];
  location: string;
  status: SaleStatus;
  /** 접수 기간 안이지만 지금 받는 유형이 없을 때 '접수 중' 대신 쓰는 말. '다음 접수 01.04(월)' */
  nextOpening?: string;
  /** 접수 시작일 YYYY-MM-DD */
  opensOn: string | null;
  closesOn: string | null;
  announceDate: string | null;
  /** 공고일이 최근 7일 안이고 아직 마감하지 않았다 */
  isNew: boolean;
  totalUnits: number | null;
  minPriceManwon: number | null;
  /** 신혼 물량 문구. 카탈로그 공고는 세대수를 몰라 null */
  newlywed: string | null;
  hasNewlywedUnits: boolean;
  schedule: string[];
  marks: SaleRegionMark[];
};
