import { ChevronRight } from 'lucide-react';
import Link from 'next/link';

import { ArticleGroup } from '@/entities/housing-articles/model/articles';
import type { HousingArticle } from '@/entities/housing-articles/model/articles';

import SectionCard from '@/shared/ui/SectionCard';

type Props = { articles: HousingArticle[] };

export default function ArticleListView({ articles }: Props) {
  const groups = Object.entries(ArticleGroup).flatMap(([key, title]) => {
    const items = articles.filter(({ group }) => group === title);
    return items.length ? [{ id: `articles-${key.toLowerCase()}`, title, items }] : [];
  });
  return (
    <main className="hub-page">
      <div className="hub-container hub-page-content">
        <header className="mb-4 px-1 sm:mb-6">
          <h1 className="hub-page-heading">청약 해설</h1>
          <p className="text-hub-muted mt-2 leading-relaxed">
            공고를 읽다가 막히는 말을 실제 공고 금액으로 풀었어요.
          </p>
        </header>
        <div className="grid items-start gap-3 sm:gap-4 lg:grid-cols-2">
          {groups.map(({ id, title, items }) => (
            <SectionCard key={id} id={id} title={title}>
              <ul className="hub-results">
                {items.map(({ slug, title: name, summary }) => (
                  <li key={slug}>
                    <Link
                      href={`/articles/${slug}`}
                      className="hub-card-row flex min-h-16 items-center justify-between gap-3"
                    >
                      <span className="grid gap-1">
                        <span className="leading-snug font-bold">{name}</span>
                        <span className="text-hub-muted text-sm">{summary}</span>
                      </span>
                      <ChevronRight
                        aria-hidden="true"
                        className="text-hub-subtle size-5 shrink-0"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </SectionCard>
          ))}
        </div>
      </div>
    </main>
  );
}
