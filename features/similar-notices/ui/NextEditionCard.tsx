import Link from 'next/link';

import Badge from '@/shared/ui/Badge';
import Button from '@/shared/ui/Button';

import type { NextEdition } from '../model/similarNotice';

/** 회차만 다른 새 공고로 보내는 카드 */
export default function NextEditionCard({ notice, period, label }: NextEdition) {
  return (
    <section aria-labelledby="next-edition-heading" className="hub-card hub-card-body tabular-nums">
      <Badge tone="blue">새 공고가 나왔어요</Badge>
      <h2
        id="next-edition-heading"
        className="mt-3.5 text-lg leading-snug font-bold tracking-tight sm:text-xl"
      >
        {notice.title}
      </h2>
      <p className="text-hub-muted mt-1 text-[0.9375rem] leading-relaxed">
        {[notice.meta, notice.price].filter(Boolean).join(' · ')}
      </p>
      {period && <p className="text-[0.9375rem] leading-relaxed font-bold">{period} 신청</p>}
      <Button
        asChild
        className="bg-hub-filter-blue-surface text-hub-blue-ink hover:bg-hub-filter-blue-hover mt-4 inline-flex min-h-13 items-center justify-center rounded-[0.875rem] px-6 font-bold max-sm:w-full"
      >
        <Link href={notice.href}>{label}</Link>
      </Button>
    </section>
  );
}
