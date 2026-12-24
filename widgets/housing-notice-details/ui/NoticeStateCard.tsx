import Link from 'next/link';

import { NoticeState } from '@/entities/housing-notices/lib/noticeState';

import Button from '@/shared/ui/Button';
import DetailCard from '@/shared/ui/DetailCard';

const CHECK_OFFICIAL = '금액, 신청 자격, 필요한 서류는 공식 공고문에서 확인해 주세요.';
const ENDED = { title: '공고 상세', body: '자세한 내용은 공식 공고문에서 확인해 주세요.' };

/** 상세가 있어야 하는 ACTIVE를 뺀 상태별 안내 */
const messages: Record<
  Exclude<NoticeState, typeof NoticeState.ACTIVE>,
  { title: string; body: string }
> = {
  [NoticeState.PREPARING]: { title: '공고문을 정리하고 있어요', body: CHECK_OFFICIAL },
  [NoticeState.NOT_COVERED]: {
    title: '이 지역 임대 공고는 요약을 제공하지 않아요',
    body: CHECK_OFFICIAL,
  },
  [NoticeState.CANCELLED]: { title: '취소된 공고예요', body: '신청을 받지 않아요.' },
  [NoticeState.CORRECTING]: {
    title: '공고가 바뀌었어요',
    body: '최신 내용은 공식 공고에서 확인해 주세요.',
  },
  [NoticeState.LOAD_FAILED]: {
    title: '공고 상세를 불러오지 못했어요',
    body: '새로고침해 주세요.',
  },
  [NoticeState.CLOSED]: ENDED,
  [NoticeState.LIKELY_CLOSED]: ENDED,
};

const buttonClass =
  'bg-hub-filter-blue-surface text-hub-blue-ink hover:bg-hub-filter-blue-hover mt-4 inline-flex min-h-13 items-center justify-center rounded-[0.875rem] px-6 font-bold max-sm:w-full';

type Props = {
  state: keyof typeof messages;
  /** 공식 공고 주소. 없으면 버튼을 뺀다. */
  officialUrl: string | null;
  /** 취소된 공고에서 보내는 목록 */
  listPath: '/housing' | '/housing/sales';
};

/** 상세가 없는 공고에서 요약과 본문을 대신하는 안내 */
export default function NoticeStateCard({ state, officialUrl, listPath }: Props) {
  const { title, body } = messages[state];
  const cancelled = state === NoticeState.CANCELLED;
  const ended = state === NoticeState.CLOSED || state === NoticeState.LIKELY_CLOSED;
  return (
    <DetailCard id="detail-pending" title={title}>
      <p className="text-hub-muted mt-2 leading-relaxed">{body}</p>
      {cancelled && (
        <Button asChild className={buttonClass}>
          <Link href={listPath}>다른 공고 보기</Link>
        </Button>
      )}
      {!cancelled && !ended && officialUrl && (
        <Button asChild className={buttonClass}>
          <a href={officialUrl} target="_blank" rel="noreferrer">
            공식 공고 보기
          </a>
        </Button>
      )}
    </DetailCard>
  );
}
