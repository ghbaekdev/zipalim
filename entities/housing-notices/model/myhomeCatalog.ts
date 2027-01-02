import type { MyhomeKind } from './types';

export const MyhomePdfStatus = {
  PENDING: 'pending',
  PARSED: 'parsed',
  FAILED: 'failed',
  MANUAL: 'manual',
  NO_TEXT: 'no_text',
  /** 주소와 크기는 확인했지만 파일을 받지 못했다. pdfHash는 주소·크기로 만든다. */
  LINKED: 'linked',
  UNAVAILABLE: 'unavailable',
  CORRECTION_PENDING: 'correction_pending',
  CANCELLED: 'cancelled',
} as const;

export type MyhomePdfStatus = (typeof MyhomePdfStatus)[keyof typeof MyhomePdfStatus];

export const myhomePdfLabels = {
  [MyhomePdfStatus.PENDING]: '공고문 확인 대기',
  [MyhomePdfStatus.PARSED]: 'PDF 확인',
  [MyhomePdfStatus.FAILED]: 'PDF 재확인 예정',
  [MyhomePdfStatus.MANUAL]: '공급기관 원문 확인',
  [MyhomePdfStatus.NO_TEXT]: '이미지 PDF · 원문 확인',
  [MyhomePdfStatus.LINKED]: '공고문 링크 확인',
  [MyhomePdfStatus.UNAVAILABLE]: 'PDF 첨부 확인 필요',
  [MyhomePdfStatus.CORRECTION_PENDING]: '정정공고 확인 중',
  [MyhomePdfStatus.CANCELLED]: '취소공고',
} satisfies Record<MyhomePdfStatus, string>;

export const HousingCostContract = {
  RENTAL: 'rental',
  PUBLIC_RENTAL: 'public_rental',
  REGISTERED_RENTAL: 'registered_rental',
  SALE: 'sale',
} as const;
export type HousingCostContract = (typeof HousingCostContract)[keyof typeof HousingCostContract];

export type HousingCostOption = {
  id: string;
  region: string;
  label: string;
  kind: HousingCostContract;
  depositKrw?: number;
};

export type MyhomeCatalogItem = {
  slug: string;
  duplicateOf?: string;
  recruitmentId?: string;
  aliases?: { slug: string; officialUrl: string | null }[];
  documentRevision?: string;
  kind: MyhomeKind;
  title: string;
  supplier: string;
  supplyType: string;
  noticeStatus: string;
  regions: string[];
  announceDate: string | null;
  startsOn: string | null;
  endsOn: string | null;
  officialUrl: string | null;
  pdfStatus: MyhomePdfStatus;
  resolvedOfficialUrl?: string;
  pdfUrl?: string | null;
  pdfHash?: string | null;
  pdfPageCount?: number | null;
  /** HWP 공고문만 있어 PDF로 바꿔 둔 사본이면 true. pdfUrl과 별첨이 변환본을 가리킨다. */
  pdfConverted?: boolean;
  pdfAnnexes?: {
    title?: string;
    pdfUrl: string;
    pdfHash: string;
    format?: string;
    pageCount?: number | null;
  }[];
  /** 문서 해시별 Storage 사본 주소. 공식 주소에서 파일을 받지 못하는 Muse에게만 준다. */
  pdfCopies?: Record<string, string>;
  pdfAnnexPending?: boolean;
  pdfOriginalPending?: boolean;
  /** 이 정정공고와 따로 올라온 원공고의 마이홈 주소. 정정 전 공고문을 여기서 찾는다. */
  correctedNoticeUrl?: string;
  /** 공고문을 마지막으로 확인한 시각. 정정본은 확인하기 전까지 없다. */
  checkedAt?: string;
  /** 공고문을 확보하지 못한 이유 */
  documentIssue?: string;
  housingCostOptions?: HousingCostOption[];
};

export type MyhomeCatalog = {
  fetchedAt: string;
  verificationUnavailable?: boolean;
  notices: MyhomeCatalogItem[];
};
