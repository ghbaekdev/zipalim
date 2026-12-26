import Link from 'next/link';

import Badge from '@/shared/ui/Badge';

import { formatLimit } from '../lib/formatLimit';
import { NO_INCOME_LIMIT } from '../lib/newlywedIncomeLimits';
import type { IncomeNotice } from '../lib/pickIncomeNotices';
import LimitTable from './LimitTable';

type Props = { notices: IncomeNotice[] };

const NONE = '소득 기준 없음';
/** '2026-12-28' → '12. 28' */
const shortDate = (date: string) => `${Number(date.slice(5, 7))}. ${Number(date.slice(8, 10))}`;

function periodText({ opensOn, closesOn }: IncomeNotice) {
  if (opensOn && closesOn) return `${shortDate(opensOn)} ~ ${shortDate(closesOn)}`;
  return closesOn ? `~ ${shortDate(closesOn)}` : null;
}

/** 실제 공고의 신혼부부 소득 한도(2인 가구). 공고 이름은 정리한 상세로 잇는다. */
export default function IncomeNoticeTable({ notices }: Props) {
  return (
    <LimitTable
      caption="실제 공고의 2인 가구 월 소득 한도"
      nameHeading="공고"
      rows={notices.map((notice) => {
        const { slug, title, supplier, kindLabel, status, limits } = notice;
        const hasLimit = limits !== NO_INCOME_LIMIT;
        return {
          key: slug,
          name: (
            <Link
              href={`/housing/${encodeURIComponent(slug)}`}
              prefetch={false}
              className="hover:text-hub-blue-ink inline-block py-1 underline-offset-4 hover:underline"
            >
              {title}
            </Link>
          ),
          note: (
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <Badge>{status}</Badge>
              {[periodText(notice), supplier, kindLabel].filter(Boolean).join(' · ')}
            </span>
          ),
          single: hasLimit ? formatLimit(limits.single) : NONE,
          dual: hasLimit ? formatLimit(limits.dual) : NONE,
        };
      })}
    />
  );
}
