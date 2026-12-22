import { Bookmark, CircleAlert, FileExclamationPoint, House, MapPin, X } from 'lucide-react';
import Link from 'next/link';

import { AuthIssue } from '@/shared/lib/auth/loginPath';
import { accountPath } from '@/shared/lib/auth/returnPath';
import AppScreen from '@/shared/ui/AppScreen';
import Button from '@/shared/ui/Button';
import KakaoSymbol from '@/shared/ui/KakaoSymbol';
import NaverSymbol from '@/shared/ui/NaverSymbol';

const messages = {
  [AuthIssue.CANCELLED]: '로그인을 취소했어요. 언제든 다시 시도할 수 있어요.',
  [AuthIssue.LOGIN_FAILED]: '로그인에 실패했어요. 잠시 후 다시 시도해 주세요.',
  [AuthIssue.SIGN_OUT_FAILED]:
    '서버에서 로그아웃을 확인하지 못했어요. 마이페이지가 열리면 로그아웃을 다시 시도해 주세요.',
};

/** 화면에서 줄을 나눠 읽히는 제목. 한 줄씩 끊어 그린다. */
export const loginHeadline = ['내 조건에 맞는', '혜택과 주택 공고를', '한곳에서 챙겨요'] as const;

/** 로그인하면 실제로 되는 일. 없는 기능은 적지 않는다. */
export const loginPerks = [
  {
    icon: MapPin,
    title: '희망 지역·가구 조건 저장',
    description: '한 번 입력하면 맞춤 공고로 바로 걸러져요',
  },
  {
    icon: Bookmark,
    title: '관심 공고 모아보기',
    description: '저장한 공고의 접수 상태를 마이페이지에서 확인해요',
  },
  {
    icon: FileExclamationPoint,
    title: '공고문 정정 표시',
    description: '저장한 뒤 공고문이 바뀌면 알려 드려요',
  },
] as const;

type LoginViewProps = { next: string; issue?: string | string[] };

export default function LoginView({ next, issue }: LoginViewProps) {
  const message =
    typeof issue === 'string' && Object.hasOwn(messages, issue)
      ? messages[issue as keyof typeof messages]
      : null;
  const backPath = next === accountPath ? '/' : next;

  return (
    <AppScreen>
      <header className="-mx-4 flex h-14 items-center px-2">
        <Link
          href={backPath}
          aria-label={next === accountPath ? '홈으로 이동' : '둘러보던 화면으로 돌아가기'}
          className="text-hub-ink hover:bg-hub-filter-hover focus-visible:outline-ring grid size-11 place-items-center rounded-full focus-visible:outline-2"
        >
          <X aria-hidden="true" className="size-6" />
        </Link>
      </header>
      <section className="mx-auto w-full max-w-md pt-2">
        <div className="bg-hub-filter-blue-surface text-primary short:hidden grid size-14 place-items-center rounded-2xl">
          <House aria-hidden="true" className="size-7" />
        </div>
        <h1 className="short:mt-0 mt-5 px-1 text-[1.75rem] leading-[1.3] font-extrabold tracking-[-0.03em]">
          {loginHeadline.map((line) => (
            <span key={line} className="block">
              {line}
            </span>
          ))}
        </h1>
        <ul className="hub-card short:mt-4 short:gap-3.5 short:sm:p-5 mt-6 grid gap-5 p-5 sm:p-7">
          {loginPerks.map(({ icon: Icon, title, description }) => (
            <li key={title} className="grid grid-cols-[2.75rem_1fr] items-center gap-3.5">
              <span className="bg-hub-filter-blue-surface text-primary grid size-11 place-items-center rounded-[0.875rem]">
                <Icon aria-hidden="true" className="size-5.5" />
              </span>
              <span>
                <span className="block font-semibold">{title}</span>
                <span className="text-hub-muted block text-sm">{description}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>
      <div className="bg-hub-canvas short:pt-4 sticky bottom-0 mx-auto mt-auto grid w-full max-w-md gap-2 pt-6 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {message && (
          <p
            role="status"
            className="mb-1 flex gap-2.5 rounded-2xl bg-white px-4 py-3 text-sm leading-relaxed"
          >
            <CircleAlert aria-hidden="true" className="text-hub-muted mt-0.5 size-4 shrink-0" />
            {message}
          </p>
        )}
        <div className="grid gap-2">
          <form method="post" action="/auth/kakao">
            <input type="hidden" name="next" value={next} />
            <Button
              type="submit"
              className="flex min-h-[3.375rem] w-full cursor-pointer items-center justify-center gap-2 rounded-[0.875rem] bg-[#fee500] px-4 font-semibold text-black/85 hover:bg-[#f1d900]"
            >
              <KakaoSymbol className="size-[1.125rem]" />
              카카오 로그인
            </Button>
          </form>
          <form method="post" action="/auth/naver">
            <input type="hidden" name="next" value={next} />
            <Button
              type="submit"
              className="flex min-h-[3.375rem] w-full cursor-pointer items-center justify-center gap-2 rounded-[0.875rem] bg-[#03c75a] px-4 font-semibold text-white hover:bg-[#02b350]"
            >
              <NaverSymbol className="size-4" />
              네이버 로그인
            </Button>
          </form>
        </div>
        <Link
          href={backPath}
          className="text-hub-muted hover:text-hub-ink flex min-h-11 items-center justify-center text-sm font-medium"
        >
          로그인 없이 둘러보기
        </Link>
        <p className="text-hub-muted text-center text-xs leading-relaxed">
          로그인하면{' '}
          <Link href="/terms" className="hub-source-link">
            이용약관
          </Link>
          과{' '}
          <Link href="/privacy" className="hub-source-link">
            개인정보처리방침
          </Link>
          에 동의하게 돼요.
        </p>
      </div>
    </AppScreen>
  );
}
