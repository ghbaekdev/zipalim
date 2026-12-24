import type { ApplicationStatus } from '@/entities/housing-notices/model/applicationStatus';

export type SimilarNotice = {
  href: string;
  title: string;
  /** 기관 · 지역 */
  meta: string;
  /** 금액을 하나도 모르면 null */
  price: string | null;
  status: ApplicationStatus;
  /** 접수 전이면 시작일, 접수 중이면 마감일까지 남은 날 */
  badge: string | null;
};

/** 회차만 다른 새 공고 */
export type NextEdition = {
  notice: SimilarNotice;
  /** 신청 기간 */
  period: string | null;
  /** '9차 공고 보기' */
  label: string;
};
