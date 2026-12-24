import Link from 'next/link';
import { Fragment } from 'react';

import Button from '@/shared/ui/Button';
import DetailCard from '@/shared/ui/DetailCard';

import type { SimilarNotice } from '../model/similarNotice';

type Props = {
  /** 비어 있거나 목록을 읽지 못했으면 카드 대신 목록 링크만 둔다. */
  notices: SimilarNotice[];
  listHref: string;
};

/** 신청할 수 없는 공고에서 권하는 비슷한 공고 */
export default function SimilarNoticeList({ notices, listHref }: Props) {
  if (!notices.length) return <AllNoticesLink href={listHref} className="bg-white" />;
  return (
    <DetailCard id="similar-notices" title="지금 신청할 수 있는 비슷한 공고">
      <ul className="my-3.5 grid gap-2">
        {notices.map(({ href, title, meta, price, badge }) => (
          <li key={href}>
            <Link
              href={href}
              prefetch={false}
              className="bg-hub-canvas hover:bg-hub-filter-hover flex items-center justify-between gap-3 rounded-[0.875rem] px-4 py-3.5 tabular-nums motion-safe:transition-colors"
            >
              <span className="grid min-w-0 gap-0.5">
                <strong className="leading-snug">{title}</strong>
                <span className="text-hub-muted text-sm">{meta}</span>
                {price && (
                  <span className="text-hub-muted text-sm">
                    {/* 금액 가운데서 줄이 바뀌지 않게 한다. */}
                    {price.split(' · ').map((amount, index) => (
                      <Fragment key={amount}>
                        {index > 0 && ' · '}
                        <span className="inline-block">{amount}</span>
                      </Fragment>
                    ))}
                  </span>
                )}
              </span>
              {badge && (
                <strong className="text-hub-blue-ink text-[0.9375rem] whitespace-nowrap">
                  {badge}
                </strong>
              )}
            </Link>
          </li>
        ))}
      </ul>
      <AllNoticesLink href={listHref} className="bg-hub-filter-blue-surface" />
    </DetailCard>
  );
}

function AllNoticesLink({ href, className }: { href: string; className: string }) {
  return (
    <Button
      asChild
      className={`text-hub-blue-ink hover:bg-hub-filter-blue-hover flex min-h-13 items-center justify-center rounded-[0.875rem] px-4 text-center font-bold ${className}`}
    >
      <Link href={href}>신청할 수 있는 공고 모두 보기</Link>
    </Button>
  );
}
