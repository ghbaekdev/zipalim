import { NoticeState } from '../../../entities/housing-notices/lib/noticeState.ts';

export type NoticeLink = {
  href: string;
  label: string;
  /** 기관 사이트나 PDF처럼 새 탭에서 여는 주소 */
  external: boolean;
};

type Input = {
  state: NoticeState;
  officialUrl: string | null;
  /** 기관이 HWP로만 올려 우리가 바꾼 사본이면 converted */
  pdf: { url: string; converted?: boolean } | null;
  /** 지금 온라인으로 신청할 수 있는지 */
  online: boolean;
  /** 이 공고가 속한 목록 */
  listPath: string;
};

type NoticeLinks = {
  /** 공식 공고. 보는 사람에 따라 큰 버튼을 바꿀 때 함께 둔다. */
  official: NoticeLink | null;
  /** 머리 옆의 큰 버튼 */
  main: NoticeLink | null;
  /** 큰 버튼이 공식 공고가 아닐 때 함께 두는 공식 공고 */
  side: NoticeLink | null;
  /** 좁은 화면의 하단 막대 */
  bar: NoticeLink | null;
  /** 하단 막대가 공고문 PDF를 여는지. 아니면 머리 옆의 원문 버튼이 좁은 화면에도 있어야 한다. */
  originalInBar: boolean;
};

/** 공고 상태에 맞는 버튼. 끝난 공고에서는 신청을 권하지 않는다. */
export function noticeLinks({ state, officialUrl, pdf, online, listPath }: Input): NoticeLinks {
  const official = officialUrl
    ? { href: officialUrl, label: '공식 공고 보기', external: true }
    : null;
  const open = { href: listPath, label: '지금 신청할 수 있는 공고', external: false };
  const elsewhere = { official, originalInBar: false };
  switch (state) {
    case NoticeState.CLOSED:
      return { ...elsewhere, main: open, side: official, bar: open };
    case NoticeState.LIKELY_CLOSED:
      return { ...elsewhere, main: official ?? open, side: null, bar: official ?? open };
    case NoticeState.CANCELLED:
      return {
        ...elsewhere,
        main: official,
        side: null,
        bar: { ...open, label: '다른 공고 보기' },
      };
    default: {
      const main = official ? { ...official, ...(online && { label: '온라인 신청' }) } : null;
      const original = pdf && {
        href: pdf.url,
        label: pdf.converted ? 'PDF 변환본 보기' : '원문 보기',
        external: true,
      };
      return {
        official,
        main,
        side: null,
        bar: original ?? main,
        originalInBar: original !== null,
      };
    }
  }
}
