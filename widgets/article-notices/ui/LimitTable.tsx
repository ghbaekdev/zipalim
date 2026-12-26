import type { ReactNode } from 'react';

type Row = {
  key: string;
  name: ReactNode;
  /** 이름 아래의 작은 설명 */
  note: ReactNode;
  /** 한 사람만 소득이 있을 때의 한도 */
  single: string;
  dual: string;
};

type Props = {
  /** 낭독기가 읽는 표 이름 */
  caption: string;
  /** 첫 열의 제목 */
  nameHeading: string;
  rows: Row[];
};

const SINGLE = '한 사람 소득';
const DUAL = '맞벌이';
const headClass = 'text-hub-muted border-hub-line border-b py-2.5 text-sm font-medium';
const cellClass = 'align-top sm:px-2 sm:py-4';

/**
 * 소득 한도 표. 좁은 화면에서는 한 줄을 '이름 아래 값 둘'로 접는다.
 * display를 바꾸면 표의 뜻이 사라지는 브라우저가 있어 role을 함께 적는다.
 */
export default function LimitTable({ caption, nameHeading, rows }: Props) {
  return (
    <table role="table" className="mt-3 w-full table-fixed text-left max-sm:block">
      <caption className="sr-only">{caption}</caption>
      <thead role="rowgroup" className="max-sm:sr-only">
        <tr role="row">
          <th role="columnheader" scope="col" className={`${headClass} w-1/2 pr-2`}>
            {nameHeading}
          </th>
          <th role="columnheader" scope="col" className={`${headClass} px-2`}>
            {SINGLE}
          </th>
          <th role="columnheader" scope="col" className={`${headClass} px-2`}>
            {DUAL}
          </th>
        </tr>
      </thead>
      <tbody role="rowgroup" className="divide-hub-canvas divide-y max-sm:block">
        {rows.map(({ key, name, note, single, dual }) => (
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
              <span className="text-hub-muted mt-1 block text-sm font-normal">{note}</span>
            </th>
            <td role="cell" className={cellClass}>
              <ColumnName>{SINGLE}</ColumnName>
              <span className="font-bold tabular-nums sm:font-medium">{single}</span>
            </td>
            <td role="cell" className={cellClass}>
              <ColumnName>{DUAL}</ColumnName>
              <span className="text-hub-blue-ink font-bold tabular-nums">{dual}</span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** 좁은 화면에서 값 위에 적는 열 이름. 낭독기는 열 제목을 읽는다. */
function ColumnName({ children }: { children: string }) {
  return (
    <span aria-hidden="true" className="text-hub-muted block text-sm sm:hidden">
      {children}
    </span>
  );
}
