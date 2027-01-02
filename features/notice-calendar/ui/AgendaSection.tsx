import type { ReactNode } from 'react';

type Props = {
  id: string;
  title: string;
  /** '12월 25일 금요일', '3일 뒤' */
  description: string;
  children: ReactNode;
};

/** 날짜 하나와 그날의 공고 카드들. 넓은 화면은 날짜를 왼쪽에 둔다. */
export default function AgendaSection({ id, title, description, children }: Props) {
  return (
    <section
      aria-labelledby={id}
      className="grid min-w-0 gap-2 sm:grid-cols-[6.5rem_minmax(0,1fr)] sm:gap-4"
    >
      <div className="flex items-baseline gap-2 px-1 pt-2 sm:block sm:px-0 sm:pt-1">
        <h2 id={id} className="text-[1.1875rem] font-extrabold tracking-[-0.02em]">
          {title}
        </h2>
        <p className="text-hub-muted text-sm sm:mt-0.5">{description}</p>
      </div>
      <div className="grid min-w-0 content-start gap-3">{children}</div>
    </section>
  );
}
