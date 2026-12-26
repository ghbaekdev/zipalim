import Link from 'next/link';

import Badge from '@/shared/ui/Badge';

import type { ArticleNotice } from '../lib/pickArticleNotices';
import ComparisonTable from './ComparisonTable';

type Props<Value> = {
  caption: string;
  /** 값 두 열의 제목 */
  headings: [string, string];
  notices: ArticleNotice<Value>[];
  /** 한 공고의 두 값을 글자로 바꾼다. */
  format: (value: Value) => [string, string];
};

/** '2026-12-28' → '12. 28' */
const shortDate = (date: string) => `${Number(date.slice(5, 7))}. ${Number(date.slice(8, 10))}`;

function periodText({ opensOn, closesOn }: ArticleNotice<unknown>) {
  if (opensOn && closesOn) return `${shortDate(opensOn)} ~ ${shortDate(closesOn)}`;
  return closesOn ? `~ ${shortDate(closesOn)}` : null;
}

/** 글에서 설명한 값을 실제 공고로 보여주는 표. 공고 이름은 정리한 상세로 잇는다. */
export default function ArticleNoticeTable<Value>({
  caption,
  headings,
  notices,
  format,
}: Props<Value>) {
  return (
    <ComparisonTable
      caption={caption}
      headings={['공고', ...headings]}
      rows={notices.map((notice) => ({
        key: notice.slug,
        name: (
          <Link
            href={`/housing/${encodeURIComponent(notice.slug)}`}
            prefetch={false}
            className="hover:text-hub-blue-ink inline-block py-1 underline-offset-4 hover:underline"
          >
            {notice.title}
          </Link>
        ),
        note: (
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <Badge>{notice.status}</Badge>
            {[periodText(notice), notice.supplier, notice.kindLabel].filter(Boolean).join(' · ')}
          </span>
        ),
        values: format(notice.value),
      }))}
    />
  );
}
