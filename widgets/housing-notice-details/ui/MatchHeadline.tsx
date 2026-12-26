import { Check, ChevronRight, CircleHelp, LockKeyhole, X } from 'lucide-react';

import { MatchTone, type NoticeMatch } from '@/entities/housing-notices/model/noticeMatch';

import { cn } from '@/shared/lib/cn';

const tones = {
  [MatchTone.GOOD]: { Icon: Check, className: 'bg-hub-filter-blue text-white' },
  [MatchTone.CHECK]: { Icon: CircleHelp, className: 'bg-hub-filter-blue text-white' },
  [MatchTone.BLOCKED]: { Icon: X, className: 'bg-hub-ink text-white' },
};
const locked = { Icon: LockKeyhole, className: 'bg-hub-filter-blue-surface text-hub-blue-ink' };

type Props = {
  /** 저장하거나 입력한 조건이 없으면 null */
  match: NoticeMatch | null;
};

/** 좁은 화면의 머리에서 내 조건 카드로 보내는 한 줄. 넓은 화면은 카드가 바로 옆에 있다. */
export default function MatchHeadline({ match }: Props) {
  const { Icon, className } = match ? tones[match.tone] : locked;
  return (
    <a
      href="#housing-match"
      className={cn(
        'flex min-h-13 items-center gap-2.5 rounded-[0.875rem] px-3.5 py-2 text-[0.9375rem] font-bold lg:hidden',
        className,
      )}
    >
      <Icon aria-hidden="true" className="size-5 shrink-0" />
      <span className="min-w-0 flex-1">
        {match?.headline ?? '우리 집도 신청할 수 있는지 확인하기'}
      </span>
      <ChevronRight aria-hidden="true" className="size-4.5 shrink-0" />
    </a>
  );
}
