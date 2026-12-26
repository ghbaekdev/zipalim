import Link from 'next/link';

import { recentArticles } from '@/entities/housing-articles/lib/listArticles';

import SectionCard from '@/shared/ui/SectionCard';

/** 홈에 보여주는 글 수 */
const ARTICLE_LIMIT = 3;

/** 최근에 게시한 해설 글. 게시한 글이 없으면 그리지 않는다. */
export default function RecentArticlesCard() {
  const articles = recentArticles(ARTICLE_LIMIT);
  if (!articles.length) return null;
  return (
    <SectionCard
      id="hub-articles"
      title="청약 해설"
      action={
        <Link
          href="/articles"
          aria-label="청약 해설 전체 보기"
          className="text-hub-subtle hover:text-hub-ink inline-flex min-h-11 shrink-0 items-center text-sm sm:text-[0.9375rem]"
        >
          전체 보기
        </Link>
      }
    >
      <ul className="hub-results">
        {articles.map(({ slug, title, summary }) => (
          <li key={slug}>
            <Link href={`/articles/${slug}`} className="hub-card-row grid gap-1">
              <span className="leading-snug font-semibold">{title}</span>
              <span className="text-hub-subtle text-sm">{summary}</span>
            </Link>
          </li>
        ))}
      </ul>
    </SectionCard>
  );
}
