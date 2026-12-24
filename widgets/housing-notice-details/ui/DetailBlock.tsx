import { HousingBlockType } from '@/entities/housing-notices/model/housingDetail';
import type { HousingBlock } from '@/entities/housing-notices/model/housingDetail';

import ExpandableTable from '@/shared/ui/ExpandableTable';
import Table, {
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/ui/Table';

type Props = {
  block: HousingBlock;
  /** 제목이 없는 표를 읽어 줄 이름 */
  label: string;
};

/** 공고 섹션의 블록 하나 */
export default function DetailBlock({ block, label }: Props) {
  switch (block.type) {
    case HousingBlockType.TEXT:
      return <p className="leading-relaxed whitespace-pre-line">{block.text}</p>;
    case HousingBlockType.LIST:
      return (
        <ul className="list-disc space-y-1.5 pl-5 leading-relaxed">
          {block.items.map((item, index) => (
            <li key={index}>{item}</li>
          ))}
        </ul>
      );
    case HousingBlockType.STEPS:
      return (
        <ol>
          {block.items.map(({ label: step, when, how }, index) => (
            <li key={index} className="group/step grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-3">
              <span aria-hidden="true" className="flex flex-col items-center gap-1">
                <span className="bg-hub-filter-blue-surface text-hub-blue-ink grid size-7 shrink-0 place-items-center rounded-full text-sm font-bold tabular-nums">
                  {index + 1}
                </span>
                <span className="bg-hub-line w-0.5 flex-1 group-last/step:hidden" />
              </span>
              <div className="pb-5 group-last/step:pb-0">
                <p className="font-semibold">{step}</p>
                <p className="tabular-nums">{when}</p>
                {how && <p className="text-hub-muted text-sm leading-relaxed">{how}</p>}
              </div>
            </li>
          ))}
        </ol>
      );
    case HousingBlockType.TABLE:
      return (
        <ExpandableTable rowCount={block.rows.length}>
          <div
            className="overflow-x-auto"
            role="region"
            aria-label={`${block.caption ?? label} 표`}
            tabIndex={0}
          >
            <Table className="w-full border-collapse text-left text-sm wrap-break-word">
              {block.caption && (
                <TableCaption className="pb-2 text-left font-semibold">
                  {block.caption}
                </TableCaption>
              )}
              <TableHeader className="bg-hub-canvas">
                <TableRow>
                  {block.headers.map((header, index) => (
                    <TableHead
                      key={index}
                      scope="col"
                      className="text-hub-muted px-3 py-2.5 whitespace-nowrap"
                    >
                      {header}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody className="divide-hub-canvas divide-y">
                {block.rows.map((row, rowIndex) => (
                  <TableRow key={rowIndex}>
                    {row.map((cell, index) => (
                      <TableCell key={index} className="min-w-20 px-3 py-3 align-top tabular-nums">
                        {cell}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </ExpandableTable>
      );
  }
}
