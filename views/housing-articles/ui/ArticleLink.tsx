import Link from 'next/link';

import { findArticle } from '@/entities/housing-articles/lib/listArticles';
import { showDrafts } from '@/entities/housing-articles/lib/showDrafts';

type Props = { slug: string; children: string };

/** 글 안에서 다른 해설 글로 잇는 링크. 아직 게시하지 않은 글이면 글자만 보인다. */
export default function ArticleLink({ slug, children }: Props) {
  if (!findArticle(slug, showDrafts)) return children;
  return (
    <Link
      href={`/articles/${slug}`}
      className="text-hub-blue-ink font-semibold underline underline-offset-4"
    >
      {children}
    </Link>
  );
}
