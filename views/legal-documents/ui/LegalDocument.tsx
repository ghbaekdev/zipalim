import type { ReactNode } from 'react';

import PolicyChangeNotice from './PolicyChangeNotice';

type Props = {
  title: string;
  /** 시행일. 화면에 보이는 그대로 적는다. */
  effectiveDate: string;
  summary: string;
  children: ReactNode;
};

/** 이용약관·개인정보처리방침이 함께 쓰는 읽기 화면 틀. */
export default function LegalDocument({ title, effectiveDate, summary, children }: Props) {
  return (
    <main className="hub-page">
      <article className="hub-reading hub-page-content">
        <header className="mb-5 px-1 sm:mb-6">
          <h1 className="hub-page-heading">{title}</h1>
          <p className="text-hub-muted mt-2 leading-relaxed">{summary}</p>
          <p className="text-hub-subtle mt-2 text-sm">시행일 {effectiveDate}</p>
        </header>
        <PolicyChangeNotice />
        <div className="hub-card divide-hub-canvas divide-y px-5 sm:px-8">{children}</div>
      </article>
    </main>
  );
}

type SectionProps = { title: string; children: ReactNode };

export function LegalSection({ title, children }: SectionProps) {
  return (
    <section className="[&_a]:hub-source-link grid gap-3 py-7 leading-relaxed sm:py-8 [&_ol]:grid [&_ol]:list-decimal [&_ol]:gap-1.5 [&_ol]:pl-5 [&_ul]:grid [&_ul]:list-disc [&_ul]:gap-1.5 [&_ul]:pl-5">
      <h2 className="text-lg font-bold tracking-tight sm:text-xl">{title}</h2>
      {children}
    </section>
  );
}

type TableProps = {
  caption: string;
  columns: readonly string[];
  rows: readonly (readonly ReactNode[])[];
};

/** 넓은 화면에서는 표, 좁은 화면에서는 줄마다 항목 이름을 붙인 묶음으로 보인다. */
export function LegalTable({ caption, columns, rows }: TableProps) {
  return (
    <table className="border-hub-line w-full border-t text-sm max-sm:block">
      <caption className="sr-only">{caption}</caption>
      <thead className="max-sm:sr-only">
        <tr className="border-hub-line border-b">
          {columns.map((column) => (
            <th key={column} scope="col" className="py-2.5 pr-4 text-left font-semibold">
              {column}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="max-sm:block">
        {rows.map((cells, row) => (
          <tr key={row} className="border-hub-line border-b align-top max-sm:block max-sm:py-3">
            {cells.map((cell, index) =>
              index === 0 ? (
                <th
                  key={index}
                  scope="row"
                  className="text-left font-semibold max-sm:block sm:w-[11rem] sm:py-3 sm:pr-4"
                >
                  {cell}
                </th>
              ) : (
                <td key={index} className="max-sm:mt-2 max-sm:block sm:py-3 sm:pr-4">
                  <span className="text-hub-muted block text-xs sm:hidden">{columns[index]}</span>
                  {cell}
                </td>
              ),
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
