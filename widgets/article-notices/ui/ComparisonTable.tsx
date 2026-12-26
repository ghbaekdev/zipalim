import type { ReactNode } from 'react';

type Row = {
  key: string;
  name: ReactNode;
  /** 이름 아래의 작은 설명 */
  note?: ReactNode;
  values: [ReactNode, ReactNode];
};

type Props = {
  /** 낭독기가 읽는 표 이름 */
  caption: string;
  /** 이름 열과 값 두 열의 제목 */
  headings: [string, string, string];
  rows: Row[];
};

const headClass = 'text-hub-muted border-hub-line border-b py-2.5 text-sm font-medium';

/**
 * 두 가지를 나란히 견주는 표. 좁은 화면에서는 한 줄을 '이름 아래 값 둘'로 접는다.
 * display를 바꾸면 표의 뜻이 사라지는 브라우저가 있어 role을 함께 적는다.
 */
export default function ComparisonTable({ caption, headings, rows }: Props) {
  const [nameHeading, ...valueHeadings] = headings;
  return (
    <table role="table" className="mt-3 w-full table-fixed text-left max-sm:block">
      <caption className="sr-only">{caption}</caption>
      <thead role="rowgroup" className="max-sm:sr-only">
        <tr role="row">
          <th role="columnheader" scope="col" className={`${headClass} w-2/5 pr-2`}>
            {nameHeading}
          </th>
          {valueHeadings.map((heading) => (
            <th key={heading} role="columnheader" scope="col" className={`${headClass} px-2`}>
              {heading}
            </th>
          ))}
        </tr>
      </thead>
      <tbody role="rowgroup" className="divide-hub-canvas divide-y max-sm:block">
        {rows.map(({ key, name, note, values }) => (
          <tr
            key={key}
            role="row"
            className="max-sm:grid max-sm:grid-cols-2 max-sm:gap-3 max-sm:py-4"
          >
            <th
              role="rowheader"
              scope="row"
              className="align-top leading-normal font-bold max-sm:col-span-2 sm:py-4 sm:pr-2"
            >
              {name}
              {note && (
                <span className="text-hub-muted mt-1 block text-sm font-normal">{note}</span>
              )}
            </th>
            {values.map((value, index) => (
              <td
                key={valueHeadings[index]}
                role="cell"
                className="align-top leading-normal sm:px-2 sm:py-4"
              >
                {/* 좁은 화면에서만 값 위에 적는다. 낭독기는 열 제목을 읽는다. */}
                <span aria-hidden="true" className="text-hub-muted block text-sm sm:hidden">
                  {valueHeadings[index]}
                </span>
                <span className="font-semibold tabular-nums">{value}</span>
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
