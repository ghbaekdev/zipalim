import Link from 'next/link';

import { personalizedBenefitsPath } from '@/features/personalized-benefits/lib/benefitPaths';

export const BenefitTab = { ALL: 'all', PERSONAL: 'personal' } as const;
export type BenefitTab = (typeof BenefitTab)[keyof typeof BenefitTab];

type Props = { current: BenefitTab };

const tabs = [
  { tab: BenefitTab.ALL, label: '전체 혜택', href: '/benefits', prefetch: undefined },
  {
    tab: BenefitTab.PERSONAL,
    label: '우리 집 맞춤',
    href: personalizedBenefitsPath,
    prefetch: false,
  },
] as const;

/** 지원 혜택의 전체 목록과 맞춤 목록을 오간다. */
export default function BenefitTabs({ current }: Props) {
  return (
    <nav
      aria-label="지원 혜택 종류"
      className="bg-hub-line grid w-full grid-cols-2 gap-1 rounded-[0.875rem] p-1 max-sm:-mx-1 max-sm:w-[calc(100%+0.5rem)] sm:w-72"
    >
      {tabs.map(({ tab, label, href, prefetch }) => (
        <Link
          key={tab}
          href={href}
          prefetch={prefetch}
          aria-current={tab === current ? 'page' : undefined}
          className="text-hub-muted hover:text-hub-ink aria-[current]:text-hub-ink flex min-h-11 items-center justify-center rounded-[0.625rem] font-semibold focus-visible:-outline-offset-2 aria-[current]:bg-white aria-[current]:font-bold"
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
