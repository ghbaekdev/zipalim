import { formatKrw } from '@/entities/housing-notices/lib/formatHousingFacts';

import { cn } from '@/shared/lib/cn';
import Table, {
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/ui/Table';

import type { MonthlyCost } from '../model/rentConversion';

type Props = {
  base: MonthlyCost;
  changed: MonthlyCost;
  /** 대출이자를 계산하지 않았으면 월세만 보인다. */
  withLoan: boolean;
};

export default function MonthlyCostTable({ base, changed, withLoan }: Props) {
  const rows: { label: string; key: keyof MonthlyCost }[] = [
    { label: '월세', key: 'rentKrw' },
    ...(withLoan
      ? [
          { label: '대출이자', key: 'interestKrw' as const },
          { label: '합계', key: 'totalKrw' as const },
        ]
      : []),
  ];
  return (
    <Table className="w-full text-[0.9375rem]">
      <TableCaption className="sr-only">기본 조건과 바꾼 조건에서 매달 내는 돈</TableCaption>
      <TableHeader className="text-hub-muted text-[0.8125rem]">
        <TableRow>
          <TableHead scope="col" className="pb-1 text-left font-semibold">
            매달
          </TableHead>
          <TableHead scope="col" className="pb-1 text-right font-semibold">
            기본 조건
          </TableHead>
          <TableHead scope="col" className="text-hub-blue-ink pb-1 text-right font-semibold">
            바꾼 조건
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody className="divide-hub-line divide-y">
        {rows.map(({ label, key }) => (
          <TableRow key={key} className={cn(key === 'totalKrw' && 'font-bold')}>
            <TableHead
              scope="row"
              className={cn(
                'py-3 text-left whitespace-nowrap',
                key === 'totalKrw' ? 'font-bold' : 'text-hub-muted font-medium',
              )}
            >
              {label}
            </TableHead>
            <TableCell className="py-3 pl-2 text-right">{formatKrw(base[key])}</TableCell>
            <TableCell className="py-3 pl-2 text-right font-bold">
              {formatKrw(changed[key])}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
