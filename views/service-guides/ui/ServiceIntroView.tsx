import { ArrowRight, Check } from 'lucide-react';
import Link from 'next/link';
import { Fragment } from 'react';

import CalendarSample from '@/widgets/feature-samples/ui/CalendarSample';
import ConditionMatchSample from '@/widgets/feature-samples/ui/ConditionMatchSample';
import MapSample from '@/widgets/feature-samples/ui/MapSample';
import NoticeListSample from '@/widgets/feature-samples/ui/NoticeListSample';

import { brand } from '@/shared/lib/brand';

const noticePoints = [
  '수도권 공공임대와 전국 민영·공공분양을 한곳에서',
  '이번 주에 마감하거나 접수를 시작하는 공고는 첫 화면에',
  '자격, 일정, 임대 조건을 공고마다 같은 순서로',
] as const;

const steps = [
  {
    title: '공고 둘러보기',
    description: '로그인하지 않아도 임대·분양 공고를 모두 볼 수 있어요.',
  },
  {
    title: '내 조건 등록하기',
    description: '희망 지역과 가구 조건을 입력해요. 로그인하면 계정에 저장돼요.',
  },
  {
    title: '비교하고 신청하기',
    description: '요건을 비교해 본 뒤, 공고에 안내된 공식 접수처에서 신청해요.',
  },
] as const;

const headingClass = 'text-[1.375rem] leading-tight font-bold tracking-[-0.03em] sm:text-3xl';
const bodyClass = 'text-hub-muted mt-3 leading-relaxed sm:text-[1.0625rem]';
const splitClass =
  'hub-card grid items-center p-5 sm:p-10 gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-12';

export default function ServiceIntroView() {
  return (
    <main className="hub-page">
      <div className="hub-container hub-page-content grid gap-3 sm:gap-4">
        <section aria-labelledby="about-heading">
          <div className="px-1 sm:pt-4 sm:text-center">
            <h1
              id="about-heading"
              className="text-[2rem] leading-[1.2] font-extrabold tracking-[-0.04em] sm:text-[3.5rem]"
            >
              <span className="block">나에게 맞는 집,</span>
              <span className="text-primary block">놓치지 않도록.</span>
            </h1>
            <p className="text-hub-muted mt-3 text-base leading-relaxed sm:text-xl">
              임대·분양 공고를 한곳에 모으고, 우리 집 조건과 맞는지 비교해 드려요.
            </p>
            <div className="mt-6 grid gap-x-5 gap-y-1 sm:flex sm:items-center sm:justify-center">
              <NoticesLink />
              <Link
                href="/guide"
                className="text-hub-muted hover:text-hub-ink inline-flex min-h-11 items-center justify-center font-semibold"
              >
                이용 가이드 보기
              </Link>
            </div>
          </div>
          <div className="mt-6 sm:mt-10">
            <ConditionMatchSample />
          </div>
        </section>

        <section aria-labelledby="about-notices" className={splitClass}>
          <div>
            <h2 id="about-notices" className={headingClass}>
              흩어진 공고를 한 목록에서
            </h2>
            <p className={bodyClass}>
              임대 공고는 마이홈·청년안심주택 누리집과 SH·GH·LH, 분양 공고는 청약홈에 따로 올라와요.{' '}
              {brand.name}은 이 공고들을 모아 읽기 쉽게 정리해요.
            </p>
            <ul className="mt-5 grid gap-2.5">
              {noticePoints.map((point) => (
                <li key={point} className="grid grid-cols-[1.25rem_1fr] gap-2.5 leading-relaxed">
                  <Check aria-hidden="true" className="text-primary mt-1 size-4.5" />
                  {point}
                </li>
              ))}
            </ul>
          </div>
          <NoticeListSample />
        </section>

        <section aria-labelledby="about-map" className={splitClass}>
          <div className="lg:order-last">
            <h2 id="about-map" className={headingClass}>
              어디에 있는 집인지 지도에서
            </h2>
            <p className={bodyClass}>
              공고에 나온 주소를 지도에 표시해요. 살고 싶은 동네를 중심으로 공고를 찾고, 가까운 역도
              함께 확인할 수 있어요.
            </p>
            <Link
              href="/map"
              className="text-hub-blue-ink mt-3 inline-flex min-h-11 items-center font-bold hover:underline"
            >
              주택 지도 열기
            </Link>
          </div>
          <MapSample />
        </section>

        <section aria-labelledby="about-calendar" className={splitClass}>
          <div>
            <h2 id="about-calendar" className={headingClass}>
              언제 신청하는지 캘린더에서
            </h2>
            <p className={bodyClass}>
              지금 접수 중인 공고를 마감이 빠른 순으로 보여주고, 앞으로 시작하는 공고는 날짜별로
              모아 드려요. 관심 공고로 저장한 공고에는 별을 붙여요.
            </p>
            <Link
              href="/calendar"
              className="text-hub-blue-ink mt-3 inline-flex min-h-11 items-center font-bold hover:underline"
            >
              캘린더 열기
            </Link>
          </div>
          <CalendarSample />
        </section>

        <section aria-labelledby="about-start" className="hub-card p-5 sm:p-10">
          <h2 id="about-start" className={headingClass}>
            이렇게 시작해요
          </h2>
          <ol className="mt-4 mb-3 grid gap-2 md:mt-6 md:grid-cols-3 md:gap-3">
            {steps.map(({ title, description }, index) => (
              <li key={title} className="bg-hub-canvas rounded-2xl p-5">
                <span className="text-primary text-2xl font-bold tabular-nums">{index + 1}</span>
                <h3 className="mt-1 text-lg font-bold tracking-tight">{title}</h3>
                <p className="text-hub-muted mt-1.5 leading-relaxed">{description}</p>
              </li>
            ))}
          </ol>
          <Link
            href="/guide"
            className="text-hub-blue-ink inline-flex min-h-11 items-center font-bold hover:underline"
          >
            이용 가이드에서 자세히 보기
          </Link>
        </section>

        <section
          aria-labelledby="about-operator"
          className="hub-card grid gap-2 p-5 sm:p-10 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-12"
        >
          <h2 id="about-operator" className="text-xl font-bold tracking-tight sm:text-2xl">
            운영 정보
          </h2>
          <dl className="[&_dd]:text-hub-muted [&>div]:border-hub-canvas leading-relaxed [&_dt]:font-semibold [&>div]:grid [&>div]:gap-x-4 [&>div]:gap-y-1 [&>div]:border-b [&>div]:py-4 [&>div]:last:border-b-0 sm:[&>div]:grid-cols-[7rem_1fr]">
            <div>
              <dt>운영</dt>
              <dd>
                개인이 운영하는 독립 서비스예요. 주택 공급기관이나 청약 접수기관이 아니에요. 운영에
                필요한 비용을 위해 광고가 표시될 수 있어요.
              </dd>
            </div>
            <div>
              <dt>정보 출처</dt>
              <dd>
                임대 공고는 마이홈·청년안심주택 누리집과 SH·GH·LH, 분양 공고는 청약홈과 공급기관,
                지원 혜택은 보조금24의 공개 자료를 정리해요. 내용이 다를 때는 공고 원문이 우선해요.
              </dd>
            </div>
            <div>
              <dt>문의</dt>
              <dd>
                공고 정보 오류나 제안은{' '}
                <Link href="/contact" className="hub-source-link">
                  문의하기
                </Link>
                로 보내 주세요.
              </dd>
            </div>
            <div>
              <dt>소식 채널</dt>
              <dd>
                새 공고와 서비스 소식은{' '}
                {brand.channels.map(({ name, url }, index) => (
                  <Fragment key={url}>
                    {index > 0 && ', '}
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hub-source-link"
                    >
                      {name}
                    </a>
                  </Fragment>
                ))}
                에서도 전해요.
              </dd>
            </div>
          </dl>
        </section>

        <section
          aria-labelledby="about-closing"
          className="bg-hub-filter-blue-surface flex flex-wrap items-center justify-between gap-x-8 gap-y-5 rounded-[1.25rem] p-6 sm:rounded-3xl sm:p-10"
        >
          <h2
            id="about-closing"
            className="text-xl leading-snug font-bold tracking-tight sm:text-2xl"
          >
            지금 접수 중인 공고부터 확인해 보세요
          </h2>
          <NoticesLink />
        </section>
      </div>
    </main>
  );
}

function NoticesLink() {
  return (
    <Link
      href="/housing"
      className="bg-primary hover:bg-primary-hover inline-flex min-h-13 items-center justify-center gap-2 rounded-[0.875rem] px-6 text-[1.0625rem] font-bold text-white motion-safe:transition-colors max-sm:w-full"
    >
      주택 공고 보기
      <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
    </Link>
  );
}
