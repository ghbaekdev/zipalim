import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';

import { housingConditionPath } from '@/features/housing-filters/lib/housingSearchParams';

import type { HousingArticle } from '@/entities/housing-articles/model/articles';

import DetailCard from '@/shared/ui/DetailCard';
import PageToc from '@/shared/ui/PageToc';
import type { TocItem } from '@/shared/ui/PageToc';

export type ArticleSource = { label: string; url: string };

type Props = {
  article: HousingArticle;
  /** 글의 질문에 바로 답하는 두세 문장 */
  answer: string;
  /** 본문 카드의 목차. 짧은 답과 아래의 공통 카드는 여기서 붙인다. */
  toc: TocItem[];
  questions: { question: string; answer: string }[];
  sources: ArticleSource[];
  /** 이어서 읽을 글. 없으면 카드를 그리지 않는다. */
  related: HousingArticle[];
  children: ReactNode;
};

/** 해설 글의 틀: 짧은 답 → 본문 카드 → 내 조건 → 자주 묻는 질문 → 출처 → 이어서 읽기 */
export default function ArticleView({
  article,
  answer,
  toc,
  questions,
  sources,
  related,
  children,
}: Props) {
  const items = [
    { id: 'answer', label: '짧은 답' },
    ...toc,
    { id: 'faq', label: '자주 묻는 질문' },
    { id: 'sources', label: '확인한 자료' },
  ];
  return (
    <main className="hub-page">
      <div className="hub-detail hub-page-content">
        <PageToc title="이 글의 순서" items={items} />
        <article className="grid min-w-0 gap-3 sm:gap-4">
          <header className="mb-1 px-1 sm:mb-2">
            <nav
              aria-label="현재 위치"
              className="text-hub-muted flex flex-wrap items-center gap-x-1.5 text-sm"
            >
              <Link href="/articles" className="hover:text-hub-ink flex min-h-11 items-center">
                청약 해설
              </Link>
              <ChevronRight aria-hidden="true" className="size-3.5" />
              <span>{article.topic}</span>
            </nav>
            <h1 className="hub-page-heading">{article.title}</h1>
            {article.checkedOn && (
              <p className="text-hub-muted mt-2 text-sm">
                <time dateTime={article.checkedOn}>{article.checkedOn.replaceAll('-', '. ')}</time>{' '}
                공고문으로 확인
              </p>
            )}
          </header>

          <section
            id="answer"
            aria-labelledby="answer-heading"
            className="bg-hub-filter-blue-surface hub-card-body scroll-mt-4 rounded-[1.25rem] sm:rounded-3xl"
          >
            <h2 id="answer-heading" className="text-hub-blue-ink font-bold">
              짧은 답
            </h2>
            <p className="mt-2 max-w-[42rem] text-[1.0625rem] leading-relaxed font-medium sm:text-lg">
              {answer}
            </p>
          </section>

          {children}

          <DetailCard id="my-household" title="우리 집은 어떨까요">
            <p className="mt-2 max-w-[42rem] leading-relaxed">
              소득과 가구를 입력하면 공고마다 한도와 견줘 드려요. 로그인하지 않아도 돼요.
            </p>
            <Link
              href={housingConditionPath(new URLSearchParams())}
              prefetch={false}
              className="bg-primary hover:bg-primary-hover mt-5 inline-flex h-13 items-center justify-center rounded-[0.875rem] px-7 font-bold text-white motion-safe:transition-colors max-sm:w-full"
            >
              내 조건과 비교하기
            </Link>
          </DetailCard>

          <DetailCard id="faq" title="자주 묻는 질문">
            <div className="mt-4 grid max-w-[42rem] gap-5">
              {questions.map(({ question, answer: reply }) => (
                <div key={question}>
                  <h3 className="leading-normal font-bold">{question}</h3>
                  <p className="mt-1 leading-relaxed">{reply}</p>
                </div>
              ))}
            </div>
          </DetailCard>

          <DetailCard id="sources" title="확인한 자료">
            <ul className="mt-2 text-sm">
              {sources.map(({ label, url }) => (
                <li key={url}>
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hub-source-link inline-flex min-h-11 items-center leading-relaxed"
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </DetailCard>

          {related.length > 0 && (
            <DetailCard id="related" title="이어서 읽기">
              <ul className="divide-hub-canvas mt-1 divide-y">
                {related.map(({ slug, title }) => (
                  <li key={slug}>
                    <Link
                      href={`/articles/${slug}`}
                      className="hover:text-hub-blue-ink flex min-h-13 items-center justify-between gap-3 py-2 leading-snug font-semibold"
                    >
                      {title}
                      <ChevronRight
                        aria-hidden="true"
                        className="text-hub-subtle size-5 shrink-0"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </DetailCard>
          )}
        </article>
      </div>
    </main>
  );
}
