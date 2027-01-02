import { CalendarDays, FileText, HandCoins, House, Map as MapIcon, UserRound } from 'lucide-react';
import Link from 'next/link';
import { Suspense } from 'react';

import LoginLink from '@/features/account-sessions/ui/LoginLink';

import { getCurrentAccount } from '@/entities/accounts/api/getCurrentAccount';

import { accountPath } from '@/shared/lib/auth/returnPath';
import BrandLogo from '@/shared/ui/BrandLogo';

import NavigationLink from './NavigationLink';

const links = [
  { href: '/', label: '홈', shortLabel: '홈', Icon: House },
  { href: '/housing', label: '주택 공고', shortLabel: '공고', Icon: FileText },
  { href: '/map', label: '주택 지도', shortLabel: '지도', Icon: MapIcon },
  { href: '/calendar', label: '캘린더', shortLabel: '캘린더', Icon: CalendarDays },
  { href: '/benefits', label: '지원 혜택', shortLabel: '혜택', Icon: HandCoins },
] as const;

const baseClass =
  'flex items-center whitespace-nowrap sm:min-h-11 sm:rounded-[0.625rem] sm:text-[0.9375rem]';

/** 현재 위치는 진한 글자로 알린다. 넓은 화면에서는 회색 알약 배경이 함께 붙는다. */
const linkClass = `${baseClass} text-hub-muted aria-[current]:text-hub-ink sm:hover:bg-hub-canvas sm:aria-[current]:bg-hub-canvas font-medium aria-[current]:font-bold sm:px-3.5`;

/** 좁은 화면의 하단 탭. 지금 있는 탭은 아이콘 안쪽이 채워진다. */
const tabClass = `${linkClass} group max-sm:not-aria-[current]:text-hub-subtle max-sm:h-14.5 max-sm:flex-col max-sm:justify-center max-sm:gap-0.75 max-sm:text-[0.6875rem] max-sm:focus-visible:-outline-offset-3`;

/** 좁은 화면에서는 사람 아이콘만 남는다. */
const iconClass = 'group max-sm:-mr-2.5 max-sm:size-11 max-sm:justify-center max-sm:rounded-full';

const accountClass = `${linkClass} ${iconClass}`;

const loginClass = `${baseClass} ${iconClass} max-sm:text-hub-muted sm:bg-hub-filter-blue-surface sm:text-hub-blue-ink sm:hover:bg-hub-filter-blue-hover font-bold sm:px-4`;

/** 좁은 화면에서는 로고 줄만 위에 남고 메뉴는 화면 아래 탭으로 붙는다. 공고 상세에서는 탭 대신 NoticeActionBar가 붙는다. 탭 높이는 globals.css의 --hub-tab-bar와 맞춘다. */
export default function SiteNavigation() {
  return (
    <header className="border-hub-line text-hub-ink max-sm:bg-hub-canvas border-b bg-white max-sm:border-transparent">
      <div className="hub-container flex items-center gap-x-9 max-sm:px-5 sm:min-h-16">
        <Link href="/" className="flex min-h-13 items-center">
          <BrandLogo preload className="sm:h-7" />
        </Link>
        <nav
          aria-label="공통 내비게이션"
          className="max-sm:action-bar:hidden flex gap-1 max-sm:fixed max-sm:inset-x-0 max-sm:bottom-0 max-sm:z-30 max-sm:grid max-sm:grid-cols-5 max-sm:gap-0 max-sm:rounded-t-[1.25rem] max-sm:bg-white max-sm:pb-[env(safe-area-inset-bottom)] max-sm:shadow-[0_-1px_0_var(--color-hub-line)]"
        >
          {links.map(({ href, label, shortLabel, Icon }) => {
            const content = (
              <>
                <Icon
                  aria-hidden="true"
                  strokeWidth={2}
                  className="group-aria-[current]:fill-hub-line size-6 sm:hidden"
                />
                <span className="sm:hidden">{shortLabel}</span>
                <span className="max-sm:hidden">{label}</span>
              </>
            );
            return (
              <Suspense
                key={href}
                fallback={
                  <Link href={href} className={tabClass}>
                    {content}
                  </Link>
                }
              >
                <NavigationLink href={href} className={tabClass}>
                  {content}
                </NavigationLink>
              </Suspense>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center">
          <Suspense fallback={<span aria-hidden="true" className="h-11 w-8.5 sm:w-20" />}>
            <AccountNavigation />
          </Suspense>
        </div>
      </div>
    </header>
  );
}

async function AccountNavigation() {
  const account = await getCurrentAccount();
  return account ? (
    <NavigationLink href={accountPath} className={accountClass} prefetch={false}>
      <AccountLabel>마이페이지</AccountLabel>
    </NavigationLink>
  ) : (
    <LoginLink className={loginClass}>
      <AccountLabel>로그인</AccountLabel>
    </LoginLink>
  );
}

type AccountLabelProps = { children: string };

/** 좁은 화면에서는 아이콘만 보이고 글자는 낭독기에만 읽힌다. */
function AccountLabel({ children }: AccountLabelProps) {
  return (
    <>
      <UserRound
        aria-hidden="true"
        strokeWidth={2}
        className="group-aria-[current]:fill-hub-line size-6 sm:hidden"
      />
      <span className="max-sm:sr-only">{children}</span>
    </>
  );
}
