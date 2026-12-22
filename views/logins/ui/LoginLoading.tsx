import AppScreen from '@/shared/ui/AppScreen';
import Skeleton from '@/shared/ui/Skeleton';

import { loginHeadline, loginPerks } from './LoginView';

/** LoginView와 같은 틀. 문구는 그대로 두고 버튼 자리만 비운다. */
export default function LoginLoading() {
  return (
    <AppScreen>
      <div aria-busy="true" className="contents">
        <div className="h-14" />
        <section className="mx-auto w-full max-w-md pt-2">
          <Skeleton className="bg-hub-filter-blue-surface short:hidden size-14 rounded-2xl" />
          <h1 className="short:mt-0 mt-5 px-1 text-[1.75rem] leading-[1.3] font-extrabold tracking-[-0.03em]">
            {loginHeadline.map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </h1>
          <ul className="hub-card short:mt-4 short:gap-3.5 short:sm:p-5 mt-6 grid gap-5 p-5 sm:p-7">
            {loginPerks.map(({ title, description }) => (
              <li key={title} className="grid grid-cols-[2.75rem_1fr] items-center gap-3.5">
                <Skeleton className="bg-hub-filter-blue-surface size-11 rounded-[0.875rem]" />
                <span>
                  <span className="block font-semibold">{title}</span>
                  <span className="text-hub-muted block text-sm">{description}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
        <p role="status" className="sr-only">
          로그인 정보를 확인하는 중이에요.
        </p>
        <div className="short:pt-4 mx-auto mt-auto grid w-full max-w-md gap-2 pt-6 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div className="grid gap-2">
            <Skeleton className="h-[3.375rem] w-full rounded-[0.875rem]" />
            <Skeleton className="h-[3.375rem] w-full rounded-[0.875rem]" />
          </div>
          <div className="flex min-h-11 items-center justify-center">
            <Skeleton className="h-4 w-32" />
          </div>
        </div>
      </div>
    </AppScreen>
  );
}
