import { ArrowRight, ChevronDown } from 'lucide-react';
import Link from 'next/link';
import { Fragment } from 'react';
import type { ReactNode } from 'react';

import CalendarSample from '@/widgets/feature-samples/ui/CalendarSample';
import ConditionMatchSample from '@/widgets/feature-samples/ui/ConditionMatchSample';
import MapSample from '@/widgets/feature-samples/ui/MapSample';
import NoticeDetailSample from '@/widgets/feature-samples/ui/NoticeDetailSample';
import NoticeListSample from '@/widgets/feature-samples/ui/NoticeListSample';

import InstallGuide from '@/features/push-alerts/ui/InstallGuide';

import { AssessmentStatus } from '@/entities/housing-notices/model/housingNotice';

import { brand } from '@/shared/lib/brand';
import Badge from '@/shared/ui/Badge';
import PageToc from '@/shared/ui/PageToc';

const toc = [
  { id: 'guide-notices', label: '공고 찾기' },
  { id: 'guide-detail', label: '공고 상세 보기' },
  { id: 'guide-conditions', label: '내 조건 등록하기' },
  { id: 'guide-map', label: '지도로 보기' },
  { id: 'guide-calendar', label: '캘린더로 보기' },
  { id: 'guide-saved', label: '관심 공고 저장하기' },
  { id: 'guide-alerts', label: '알림 받기' },
  { id: 'guide-faq', label: '자주 묻는 질문' },
];

const questions = [
  {
    question: `${brand.name}에서 바로 청약을 신청할 수 있나요?`,
    answer:
      '아니요. 공고를 모아 보여주는 서비스라 신청은 받지 않아요. 공고에 안내된 공식 접수처에서 신청해 주세요.',
  },
  {
    question: '이용료가 있나요?',
    answer: '없어요. 모든 기능을 무료로 쓸 수 있고, 화면에 광고가 표시될 수 있어요.',
  },
  {
    question: '‘적합’이나 ‘신청할 수 있어 보여요’가 나오면 자격이 확정된 건가요?',
    answer:
      '아니요. 입력한 조건과 공고에 적힌 요건을 미리 비교한 참고 결과예요. 최종 자격은 공급기관이 심사해 결정해요.',
  },
  {
    question: '어느 지역 공고를 볼 수 있나요?',
    answer: '임대 공고는 서울·경기·인천, 분양 공고는 전국을 다뤄요.',
  },
  {
    question: '입력한 조건은 어떻게 보관되나요?',
    answer:
      '공고·혜택과 비교하는 데 쓰고 제3자에게 제공하지 않아요. 마이페이지에서 언제든 고칠 수 있고, 탈퇴하면 함께 삭제돼요.',
  },
  {
    question: '공고 내용이 원문과 다르면 어떻게 하나요?',
    answer: '공고 원문이 우선해요. 다른 부분을 발견하면 문의하기로 알려 주세요.',
  },
] as const;

export default function UsageGuideView() {
  return (
    <main className="hub-page">
      <div className="hub-detail hub-page-content">
        <PageToc title="이용 가이드" items={toc} />
        <article className="grid min-w-0 gap-3 sm:gap-4">
          <header className="mb-1 px-1 sm:mb-2">
            <h1 className="hub-page-heading">이용 가이드</h1>
            <p className="text-hub-muted mt-2 leading-relaxed">
              공고를 찾고 내 조건과 비교하는 방법을 순서대로 정리했어요. 공고 보기와 조건 비교는
              로그인 없이 할 수 있고, 조건을 계정에 저장하거나 관심 공고를 모으려면 로그인이
              필요해요.
            </p>
          </header>

          <nav aria-label="이용 가이드 바로가기" className="hub-card p-3 lg:hidden">
            <ul className="grid grid-cols-2 gap-x-2">
              {toc.map(({ id, label }) => (
                <li key={id}>
                  <a
                    href={`#${id}`}
                    className="text-hub-blue-ink hover:bg-hub-card-hover flex min-h-11 items-center rounded-xl px-3 text-[0.9375rem] font-semibold -outline-offset-2!"
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <GuideSection
            id="guide-notices"
            title="공고 찾기"
            summary="수도권 공공임대와 전국 분양 공고를 각각 목록으로 볼 수 있어요."
            link={{ href: '/housing', label: '주택 공고 열기' }}
            steps={[
              <>
                <b>주택 공고</b>에서 <b>임대</b>와 <b>분양</b> 가운데 보고 싶은 탭을 골라요.
              </>,
              <>지역, 접수 상태 같은 필터로 좁히거나 공고명으로 검색해요.</>,
              <>
                마감이 가까운 공고부터 보려면 정렬을 <b>마감임박순</b>으로 바꿔요.
              </>,
              <>마음에 드는 공고를 누르면 상세가 열려요.</>,
            ]}
          >
            <NoticeListSample />
          </GuideSection>

          <GuideSection
            id="guide-detail"
            title="공고 상세 보기"
            summary="긴 공고문을 신청할 때 궁금한 순서로 정리했어요."
            steps={[
              <>맨 위에서 신청 기간과 금액, 면적, 모집 규모를 확인해요.</>,
              <>
                <b>AI 요약</b>으로 핵심을 먼저 읽어요. 쪽 번호가 있으면 눌러서 공고문 원문을 볼 수
                있어요.
              </>,
              <>
                <b>내게 맞는 집 찾기</b>가 있는 공고에서는 예산, 면적, 지역으로 집을 골라 볼 수
                있어요.
              </>,
              <>자격 기준, 집과 금액, 일정, 서류를 차례로 확인해요.</>,
              <>신청은 공식 공고로 이동해 안내된 접수처에서 해요.</>,
            ]}
          >
            <NoticeDetailSample />
            <p className="text-hub-muted mt-4 leading-relaxed">
              공고마다 나오는 항목이 달라요. 아직 정리하지 않은 공고는 기본 정보와 공식 공고 링크만
              보일 수 있어요.
            </p>
          </GuideSection>

          <GuideSection
            id="guide-conditions"
            title="내 조건 등록하기"
            summary="공고마다 다른 소득·자산·무주택 요건을 우리 집 조건과 미리 비교해 볼 수 있어요."
            steps={[
              <>
                임대 목록의 <b>조건 입력</b>이나 공고 상세의 <b>내 조건과 비교</b>에서 희망 지역,
                혼인·자녀, 주택 소유, 소득, 자산을 입력해요. 아는 것만 먼저 입력해도 돼요.
              </>,
              <>
                로그인하지 않으면 조건이 이 브라우저에만 담겨요. 카카오나 네이버로 로그인하면 계정에
                저장돼 다른 기기에서도 쓸 수 있어요.
              </>,
              <>
                임대 목록에서 <b>내 조건에 맞는 공고만</b>을 켜면 요건이 맞지 않는 공고를 숨겨요.
              </>,
              <>
                공고 상세에서는 <b>맞지 않는 조건</b>, <b>확인이 필요한 조건</b>, <b>맞는 조건</b>
                으로 나눠 이유까지 보여줘요.
              </>,
              <>소득에 따라 금액이 다른 공고는 입력한 소득에 맞는 금액을 먼저 보여줘요.</>,
            ]}
          >
            <ConditionMatchSample stacked />
            <h3 className="mt-6 font-bold">임대 목록의 결과 표시</h3>
            <dl className="[&_dd]:text-hub-muted mt-3 grid gap-2 leading-relaxed [&_dt]:font-semibold [&>div]:grid [&>div]:grid-cols-[5rem_1fr] [&>div]:gap-3">
              <div>
                <dt>
                  <Badge tone="blue">{AssessmentStatus.ELIGIBLE}</Badge>
                </dt>
                <dd>입력한 조건이 공고에 적힌 요건과 맞아요.</dd>
              </div>
              <div>
                <dt>
                  <Badge>{AssessmentStatus.UNKNOWN}</Badge>
                </dt>
                <dd>입력하지 않은 조건이 있거나 공고 원문을 직접 봐야 해요.</dd>
              </div>
              <div>
                <dt>
                  <Badge>{AssessmentStatus.INELIGIBLE}</Badge>
                </dt>
                <dd>맞지 않는 요건이 하나 이상 있어요.</dd>
              </div>
            </dl>
            <p className="text-hub-muted mt-4 leading-relaxed">
              분양 공고도 공고문을 정리한 상세가 있으면 자격을 비교하고, 특별공급·일반공급처럼
              유형이 나뉘면 유형마다 결과를 보여줘요. 정리한 상세가 없는 분양 공고는 희망 지역과
              거주 지역에 해당하는지만 표시해요.
            </p>
          </GuideSection>

          <GuideSection
            id="guide-map"
            title="지도로 보기"
            summary="살고 싶은 동네를 중심으로 공고를 찾을 때 써요."
            link={{ href: '/map', label: '주택 지도 열기' }}
            steps={[
              <>
                <b>주택 지도</b>를 열고 찾는 동네로 지도를 옮겨요.
              </>,
              <>
                핀의 1억/41만은 보증금 1억원에 월세 41만원이라는 뜻이에요. 전세와 분양은 앞에 이름이
                붙어요. 동그라미 속 숫자는 그 근처에 모인 주소 수이고, 지도를 확대하면 하나씩 나뉘어
                보여요.
              </>,
              <>
                공고를 누르면 신청 기간과 금액, 단지 목록이 나와요. 단지를 누르면 가까운 역과
                주택형별 금액을 볼 수 있어요.
              </>,
              <>지역으로 좁히고, 필터에서 거래 유형, 접수 상태, 면적, 분양가를 고를 수 있어요.</>,
              <>
                조건을 입력했다면 <b>내 조건</b>을 켜서 맞지 않는 공고를 숨겨요. 공고를 누르면 비교
                결과도 한 줄로 나와요.
              </>,
            ]}
          >
            <MapSample />
            <p className="text-hub-muted mt-4 leading-relaxed">
              주소를 확인하지 못한 공고는 지도에 나오지 않아요. 전체 공고는 주택 공고 목록에서
              확인해 주세요.
            </p>
          </GuideSection>

          <GuideSection
            id="guide-calendar"
            title="캘린더로 보기"
            summary="지금 신청할 수 있는 공고와 앞으로의 일정을 날짜순으로 볼 때 써요."
            link={{ href: '/calendar', label: '캘린더 열기' }}
            steps={[
              <>
                <b>캘린더</b>를 열면 오늘 접수 중인 공고가 마감이 빠른 순으로 나와요.
              </>,
              <>아래로 내리면 앞으로 시작하는 공고가 날짜별로 이어져요.</>,
              <>
                달력에서 날짜를 누르면 그날부터 보여요. 숫자는 그날 시작하거나 마감하는 공고 수예요.
              </>,
              <>
                <b>관심 공고</b>나 <b>내 조건</b>을 켜서 필요한 일정만 남겨요.
              </>,
              <>
                로그인하고 <b>내 캘린더에 연결</b>을 누르면 관심 공고의 접수·발표·계약 일정을 애플
                캘린더나 구글 캘린더에서도 볼 수 있어요.
              </>,
            ]}
          >
            <CalendarSample />
          </GuideSection>

          <GuideSection
            id="guide-saved"
            title="관심 공고 저장하기"
            summary="다시 볼 공고를 저장해 두면 마이페이지에서 모아 볼 수 있어요."
            steps={[
              <>임대 목록, 공고 상세, 주택 지도에서 책갈피 버튼을 눌러요. 로그인이 필요해요.</>,
              <>
                마이페이지의 <b>관심 공고</b>에서 접수 상태와 공고문이 바뀌었는지 확인해요.
              </>,
            ]}
          />

          <GuideSection
            id="guide-alerts"
            title="알림 받기"
            summary="관심 공고의 일정과 조건에 맞는 새 공고를 휴대폰이나 PC로 알려드려요."
            steps={[
              <>
                마이페이지의 <b>알림</b>에서 <b>알림 켜기</b>를 누르고 권한을 허용해요. 알림은 켠
                기기에만 와요.
              </>,
              <>관심 공고의 접수 시작일과 마감 3일 전, 분양 공고의 당첨자 발표일에 알려드려요.</>,
              <>내 조건에 희망 지역을 입력하면 조건에 맞는 새 공고도 알려드려요.</>,
              <>받고 싶지 않은 종류는 같은 화면에서 꺼요.</>,
            ]}
          >
            <InstallGuide />
          </GuideSection>

          <section
            id="guide-faq"
            aria-labelledby="guide-faq-heading"
            className="hub-card hub-card-body scroll-mt-4"
          >
            <h2 id="guide-faq-heading" className="text-xl font-bold tracking-tight sm:text-2xl">
              자주 묻는 질문
            </h2>
            <div className="divide-hub-canvas mt-3 divide-y">
              {questions.map(({ question, answer }) => (
                <details key={question} className="group">
                  <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 py-3 [&::-webkit-details-marker]:hidden">
                    <h3 className="text-[1.0625rem] leading-snug font-semibold">{question}</h3>
                    <ChevronDown
                      aria-hidden="true"
                      className="text-hub-subtle size-5 shrink-0 group-open:rotate-180 motion-safe:transition-transform"
                    />
                  </summary>
                  <p className="text-hub-muted pb-5 leading-relaxed">{answer}</p>
                </details>
              ))}
            </div>
            <p className="text-hub-muted mt-5 leading-relaxed">
              더 궁금한 점은 <GuideLink href="/contact">문의하기</GuideLink>로 보내 주세요. 개인정보
              처리 내용은 <GuideLink href="/privacy">개인정보처리방침</GuideLink>에 있어요.
            </p>
            <p className="text-hub-muted mt-2 leading-relaxed">
              새 공고와 서비스 소식은{' '}
              {brand.channels.map(({ name, url }, index) => (
                <Fragment key={url}>
                  {index > 0 && ', '}
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hub-source-link font-semibold"
                  >
                    {name}
                  </a>
                </Fragment>
              ))}
              에서도 전해요.
            </p>
          </section>
        </article>
      </div>
    </main>
  );
}

type GuideSectionProps = {
  id: string;
  title: string;
  summary: string;
  steps: ReactNode[];
  /** 설명한 화면을 여는 링크 */
  link?: { href: string; label: string };
  children?: ReactNode;
};

function GuideSection({ id, title, summary, steps, link, children }: GuideSectionProps) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className="hub-card hub-card-body scroll-mt-4"
    >
      <h2 id={`${id}-heading`} className="text-xl font-bold tracking-tight sm:text-2xl">
        {title}
      </h2>
      <p className="text-hub-muted mt-2 leading-relaxed">{summary}</p>
      <ol className="divide-hub-canvas mt-3 divide-y">
        {steps.map((step, index) => (
          <li key={index} className="grid grid-cols-[1.5rem_1fr] gap-3 py-3.5 leading-relaxed">
            <span className="bg-hub-filter-blue-surface text-hub-blue-ink mt-0.5 grid size-6 place-items-center rounded-lg text-sm font-bold tabular-nums">
              {index + 1}
            </span>
            <span>{step}</span>
          </li>
        ))}
      </ol>
      {children && <div className="mt-6 empty:hidden">{children}</div>}
      {link && (
        <Link
          href={link.href}
          className="bg-hub-filter-blue-surface text-hub-blue-ink hover:bg-hub-filter-blue-hover mt-6 inline-flex min-h-12 items-center justify-center gap-2 rounded-[0.875rem] px-5 font-bold motion-safe:transition-colors max-sm:w-full"
        >
          {link.label}
          <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      )}
    </section>
  );
}

type GuideLinkProps = { href: string; children: ReactNode };

function GuideLink({ href, children }: GuideLinkProps) {
  return (
    <Link href={href} className="text-hub-blue-ink font-semibold underline underline-offset-4">
      {children}
    </Link>
  );
}
