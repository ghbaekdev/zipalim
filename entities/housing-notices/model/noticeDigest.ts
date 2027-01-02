import type { NoticePrice } from '../lib/noticePrices';

/** 남은 날 배지. '특별공급 마감 D-3'에서 label은 '특별공급 마감', text는 'D-3' */
export type NoticeCountdown = {
  text: string;
  label?: string;
  /** 마감이 3일 안으로 다가왔는지 */
  urgent: boolean;
};

/** 지도와 캘린더의 공고 한 건에 쓰는, 상세와 같은 값 */
export type NoticeDigest = {
  /** '보증금 5,000만원부터 · 월 25만원부터'. 모르면 null */
  price: string | null;
  /** 카드에 나눠 적는 금액. 만원 아래는 버린다. 모르면 비운다. */
  prices: NoticePrice[];
  countdown: NoticeCountdown | null;
  /** 상세 머리의 신청 기간. '2027.01.11(월) 10:00 ~ 01.13(수) 17:00' */
  period: string;
  /** 지금 받는 유형이 없어 '접수 중' 대신 쓰는 말. '다음 접수 01.04(월)' */
  statusText: string | null;
  /** 마감일 없이 선착순으로 받는지 */
  rolling: boolean;
  /** 공고 전체와 접수 시작일이 다른 공급 유형. on은 YYYY-MM-DD */
  trackStarts: { label: string; on: string }[];
  /** AI 요약의 첫 문장. 요약이 없으면 null */
  lead: string | null;
};
