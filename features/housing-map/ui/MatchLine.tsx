import { Check, CircleHelp, MapPin, X } from 'lucide-react';

import { MatchTone } from '@/entities/housing-notices/model/noticeMatch';

import { cn } from '@/shared/lib/cn';

import type { MapNotice } from '../model/types';

const tones = {
  [MatchTone.GOOD]: { Icon: Check, className: 'text-hub-filter-blue' },
  [MatchTone.CHECK]: { Icon: CircleHelp, className: 'text-hub-ink' },
  [MatchTone.BLOCKED]: { Icon: X, className: 'text-hub-muted' },
};
const region = { Icon: MapPin, className: 'text-hub-muted' };

type Props = { notice: Pick<MapNotice, 'match' | 'regionLabel'>; className?: string };

/** 상세와 같은 조건 결과 한 줄. 결과가 없는 분양은 희망 지역인지만 알린다. */
export default function MatchLine({ notice: { match, regionLabel }, className }: Props) {
  const text = match?.headline ?? regionLabel;
  if (!text) return null;
  const { Icon, className: tone } = match ? tones[match.tone] : region;
  return (
    <span
      className={cn(
        'flex items-start gap-1.5 text-sm leading-relaxed font-semibold',
        tone,
        className,
      )}
    >
      <Icon aria-hidden="true" className="mt-[0.1875rem] size-4 shrink-0" />
      {text}
    </span>
  );
}
