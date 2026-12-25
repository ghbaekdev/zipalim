import { Check, ChevronRight, CircleHelp, LockKeyhole, X } from 'lucide-react';
import Link from 'next/link';

import { MatchTone } from '@/entities/housing-notices/model/noticeMatch';

import { cn } from '@/shared/lib/cn';

import type { MapNotice } from '../model/types';
import MatchLine from './MatchLine';

const tones = {
  [MatchTone.GOOD]: { Icon: Check, className: 'bg-hub-filter-blue text-white' },
  [MatchTone.CHECK]: { Icon: CircleHelp, className: 'bg-hub-filter-blue text-white' },
  [MatchTone.BLOCKED]: { Icon: X, className: 'bg-hub-ink text-white' },
};
const locked = { Icon: LockKeyhole, className: 'bg-hub-filter-blue-surface text-hub-blue-ink' };

type Props = {
  notice: Pick<MapNotice, 'href' | 'match' | 'regionLabel'>;
  /** 저장하거나 입력한 조건이 없을 때 조건 입력으로 가는 주소 */
  conditionsHref: string | null;
};

/** 고른 공고의 조건 결과. 누르면 상세의 내 조건 카드로, 조건이 없으면 조건 입력으로 간다. */
export default function MapMatchLink({ notice, conditionsHref }: Props) {
  const { match, href } = notice;
  if (!match && !conditionsHref) return <MatchLine notice={notice} />;
  const { Icon, className } = match ? tones[match.tone] : locked;
  return (
    <Link
      href={match || !conditionsHref ? `${href}#housing-match` : conditionsHref}
      prefetch={false}
      className={cn(
        'focus-visible:outline-ring flex min-h-12 items-center gap-2.5 rounded-[0.875rem] px-3.5 py-2 text-[0.9375rem] font-bold focus-visible:outline-2 focus-visible:outline-offset-2',
        className,
      )}
    >
      <Icon aria-hidden="true" className="size-5 shrink-0" />
      <span className="min-w-0 flex-1">
        {match?.headline ?? '우리 집도 신청할 수 있는지 확인하기'}
      </span>
      <ChevronRight aria-hidden="true" className="size-4.5 shrink-0" />
    </Link>
  );
}
