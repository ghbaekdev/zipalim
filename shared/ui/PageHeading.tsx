import type { ReactNode } from 'react';

type Props = {
  title: string;
  description?: string;
  /** 로딩 화면의 제목. 본문이 스트리밍되면 HTML에 둘 다 남으므로 h1은 본문에만 둔다. */
  loading?: boolean;
  children?: ReactNode;
};

export default function PageHeading({ title, description, loading, children }: Props) {
  const Title = loading ? 'p' : 'h1';
  return (
    <header className="mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 px-1 sm:mb-6">
      <div className="min-w-0">
        <Title className="hub-page-heading">{title}</Title>
        {description && <p className="text-hub-muted mt-2 leading-relaxed">{description}</p>}
      </div>
      {children}
    </header>
  );
}
