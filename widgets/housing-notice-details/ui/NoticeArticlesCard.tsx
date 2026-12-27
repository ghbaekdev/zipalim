import { ChevronRight } from 'lucide-react';
import Link from 'next/link';

import type { MyhomeCatalogItem } from '@/entities/housing-notices/model/myhomeCatalog';

import DetailCard from '@/shared/ui/DetailCard';

import { noticeArticles } from '../lib/noticeArticles';

type Props = { notice: Pick<MyhomeCatalogItem, 'kind' | 'supplyType' | 'title'> };

/** 공고의 유형에 맞는 청약 해설 글 */
export default function NoticeArticlesCard({ notice }: Props) {
  const articles = noticeArticles(notice);
  if (articles.length === 0) return null;
  return (
    <DetailCard id="notice-articles" title="함께 읽으면 좋은 해설">
      <ul className="divide-hub-canvas mt-1 divide-y">
        {articles.map(({ slug, title }) => (
          <li key={slug}>
            <Link
              href={`/articles/${slug}`}
              className="hover:text-hub-blue-ink flex min-h-13 items-center justify-between gap-3 py-2 leading-snug font-semibold"
            >
              {title}
              <ChevronRight aria-hidden="true" className="text-hub-subtle size-5 shrink-0" />
            </Link>
          </li>
        ))}
      </ul>
    </DetailCard>
  );
}
