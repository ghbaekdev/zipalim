import Link from 'next/link';

import { daysBetween } from '@/shared/lib/calendarDate';
import { cn } from '@/shared/lib/cn';
import Badge from '@/shared/ui/Badge';

import { highlightDateLabel } from '../lib/highlightDateLabel';
import { HighlightSection, type HomeHighlight } from '../model/types';

type Props = {
  section: HighlightSection;
  item: HomeHighlight;
  /** 묶음의 첫 공고. 넓은 화면에서 작은 카드 네 장과 나란히 놓인다. */
  lead?: boolean;
};

/** 이 날 수 안이면 날짜를 붉게 보여준다. */
const URGENT_DAYS = 3;

const cardClass =
  'hub-card hover:bg-hub-card-hover flex h-full flex-col focus-visible:-outline-offset-2 motion-safe:transition-colors';

const monthDay = (date: string) => date.slice(5).replace('-', '.');

/** 공고 한 건의 동네, 이름, 금액. 모르는 값은 줄을 뺀다. */
export default function HighlightCard({ section, item, lead }: Props) {
  const size = [item.area, item.units && `${item.units} 모집`];
  return (
    <Link
      href={item.href}
      prefetch={false}
      className={cn(cardClass, lead ? 'gap-4 p-5 sm:gap-6 sm:p-8' : 'gap-2.5 px-4 py-4.5 sm:p-5')}
    >
      <span className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
        <DateChip section={section} item={item} />
        <span className="text-hub-muted text-[0.8125rem] font-semibold">{item.typeLabel}</span>
      </span>
      <span className="grid gap-0.5">
        <span
          className={cn(
            'leading-tight font-extrabold tracking-tight',
            lead ? 'text-[1.75rem] sm:text-[2.5rem]' : 'text-[1.0625rem] sm:text-lg',
          )}
        >
          {item.location || '지역 확인 필요'}
        </span>
        <span
          className={cn(
            'text-hub-muted line-clamp-2 leading-snug',
            lead ? 'text-base sm:text-lg' : 'text-sm',
          )}
        >
          {item.title}
        </span>
      </span>
      <Prices item={item} lead={lead} />
      {lead ? (
        <>
          <span className="flex flex-wrap gap-1.5">
            {item.desiredRegion && <Badge tone="blue">희망 지역</Badge>}
            {[item.target, ...size].map((text) => text && <Badge key={text}>{text}</Badge>)}
          </span>
          <Period section={section} item={item} />
        </>
      ) : (
        <span className="text-hub-subtle text-[0.8125rem] leading-normal">
          {[item.desiredRegion && '희망 지역', item.target, item.area, item.units]
            .filter(Boolean)
            .join(' · ')}
        </span>
      )}
    </Link>
  );
}

function Prices({ item, lead }: Pick<Props, 'item' | 'lead'>) {
  if (!item.prices.length) {
    return <span className="text-hub-subtle text-sm">금액은 공고에서 확인해 주세요</span>;
  }
  return (
    <span className="grid gap-0.5">
      {item.prices.map(({ label, amount }) => (
        <span key={label} className="flex flex-wrap items-baseline gap-x-1.5">
          <span className="text-hub-subtle text-[0.8125rem]">{label}</span>
          <span
            className={cn(
              'font-bold tracking-tight tabular-nums',
              lead ? 'text-[1.375rem] sm:text-3xl' : 'text-[0.9375rem] sm:text-base',
            )}
          >
            {amount}
          </span>
        </span>
      ))}
    </span>
  );
}

/** 접수 기간. 마감 임박이면 얼마나 지났는지 막대로 보여준다. */
function Period({ section, item: { opensOn, closesOn, days } }: Omit<Props, 'lead'>) {
  if (!opensOn || !closesOn) return null;
  const length = daysBetween(opensOn, closesOn);
  const passed = length > 0 ? Math.min(1, Math.max(0, (length - days) / length)) : 1;
  return (
    <span className="mt-auto grid gap-1.5">
      {section === HighlightSection.CLOSING && (
        <span aria-hidden="true" className="bg-hub-canvas block h-2 overflow-hidden rounded-full">
          <span
            className={cn(
              'block h-full rounded-full',
              days <= URGENT_DAYS ? 'bg-hub-urgent' : 'bg-primary',
            )}
            style={{ width: `${Math.round(passed * 100)}%` }}
          />
        </span>
      )}
      <span className="text-hub-subtle flex justify-between gap-3 text-[0.8125rem] tabular-nums">
        <span>{monthDay(opensOn)} 접수 시작</span>
        <span>{monthDay(closesOn)} 마감</span>
      </span>
    </span>
  );
}

/** 마감이 코앞이면 붉게, 그 밖의 마감은 파랗게, 시작과 공고일은 회색으로 둔다. */
function dateTone(section: HighlightSection, days: number) {
  if (section !== HighlightSection.CLOSING) return 'bg-hub-canvas text-hub-muted';
  return days <= URGENT_DAYS
    ? 'bg-hub-urgent-surface text-hub-urgent-ink'
    : 'bg-hub-filter-blue-surface text-hub-blue-ink';
}

function DateChip({ section, item: { days, date } }: Omit<Props, 'lead'>) {
  const { text, countdown } = highlightDateLabel(section, days, date);
  return (
    <span
      className={cn(
        'rounded-lg px-2 py-1 text-[0.8125rem] font-bold whitespace-nowrap tabular-nums',
        dateTone(section, days),
      )}
    >
      <time dateTime={date} aria-hidden={countdown}>
        {text}
      </time>
      {countdown && <span className="sr-only">{days}일 뒤 마감</span>}
    </span>
  );
}
