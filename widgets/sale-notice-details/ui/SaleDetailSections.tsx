import Link from 'next/link';
import type { ReactNode } from 'react';

import { formatPhone } from '@/entities/sale-notices/lib/formatPhone';
import { formatManwon, newlywedSupply } from '@/entities/sale-notices/lib/formatSale';
import { SaleKind } from '@/entities/sale-notices/model/types';
import type {
  SaleNotice,
  SalePeriod,
  SaleRankPeriod,
  SaleRate,
  SaleStatus,
  SpecialDemand,
} from '@/entities/sale-notices/model/types';

import DetailCard from '@/shared/ui/DetailCard';
import ExpandableTable from '@/shared/ui/ExpandableTable';
import Table, { TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/Table';

import { showsCompetition } from '../lib/saleDetailToc';

type Props = {
  notice: SaleNotice;
  status: SaleStatus;
  /** 같은 공고의 공고문을 정리한 상세. 없으면 null */
  organizedHref: string | null;
  /** 저장한 조건으로 붙이는 희망 지역·거주 지역 표시 */
  regionMarks: ReactNode;
  /** 주택 위치 미리보기. 주소와 지도를 함께 보여주므로 있으면 주소 줄을 대신한다. */
  locationPreview?: ReactNode;
};

const formatDate = (date: string) => date.replaceAll('-', '. ');

export function formatSalePeriod({ startsOn, endsOn }: SalePeriod) {
  if (startsOn === endsOn) return formatDate(startsOn);
  const sameYear = startsOn.slice(0, 4) === endsOn.slice(0, 4);
  return `${formatDate(startsOn)} ~ ${sameYear ? formatDate(endsOn.slice(5)) : formatDate(endsOn)}`;
}

function rankRows(label: string, periods: SaleRankPeriod[]) {
  const same = new Set(periods.map(formatSalePeriod)).size === 1;
  return same && periods[0]
    ? [{ label, value: formatSalePeriod(periods[0]) }]
    : periods.map((period) => ({
        label: `${label} ${period.area}`,
        value: formatSalePeriod(period),
      }));
}

export default function SaleDetailSections({
  notice,
  status,
  organizedHref,
  regionMarks,
  locationPreview,
}: Props) {
  const town = notice.kind === SaleKind.NEWLYWED_TOWN;
  const eligibilityHref =
    organizedHref ??
    (notice.catalogSlugs[0] ? `/housing/${encodeURIComponent(notice.catalogSlugs[0])}` : null);
  const schedule = [
    ...(notice.special ? [{ label: '특별공급', value: formatSalePeriod(notice.special) }] : []),
    ...rankRows('1순위', notice.firstRank),
    ...rankRows('2순위', notice.secondRank),
    ...(notice.winnersOn ? [{ label: '당첨자 발표', value: formatDate(notice.winnersOn) }] : []),
    ...(notice.contract ? [{ label: '계약', value: formatSalePeriod(notice.contract) }] : []),
    ...(notice.moveInMonth
      ? [
          {
            label: '입주 예정',
            value: notice.moveInMonth.replace(/^(\d{4})-(\d{2})$/, '$1년 $2월'),
          },
        ]
      : []),
  ];
  const sections = [
    {
      id: 'sale-supply',
      title: '신혼 물량',
      content: (
        <>
          <p className="bg-hub-filter-blue-surface text-hub-blue-ink rounded-[0.875rem] px-4 py-3.5 font-bold tabular-nums">
            {newlywedSupply(notice)}
          </p>
          <DataTable
            label="주택형별 공급"
            // 좁은 화면에서 신혼 물량이 먼저 보이도록 앞에 둔다.
            headers={[
              '주택형',
              ...(town ? ['공급 세대'] : ['신혼부부', '신생아', '일반']),
              '최고 분양가',
              '공급면적',
            ]}
            rows={notice.houseTypes.map((type) => [
              type.name,
              ...(town
                ? [units(type.specialUnits + type.generalUnits)]
                : [units(type.newlywedUnits), units(type.newbornUnits), units(type.generalUnits)]),
              type.topPriceManwon === null ? '-' : formatManwon(type.topPriceManwon),
              type.supplyAreaM2 === null ? '-' : `${type.supplyAreaM2.toFixed(2)}㎡`,
            ])}
          />
        </>
      ),
    },
    {
      id: 'sale-schedule',
      title: '접수 일정',
      content: (
        <dl className="max-sm:divide-hub-canvas grid tabular-nums max-sm:divide-y sm:grid-cols-3 sm:gap-2">
          {schedule.map(({ label, value }) => (
            <div
              key={label}
              className="sm:bg-hub-canvas flex justify-between gap-4 py-2.5 sm:block sm:rounded-[0.875rem] sm:px-4 sm:py-3"
            >
              <dt className="text-hub-subtle text-[0.9375rem] sm:text-sm">{label}</dt>
              <dd className="font-semibold max-sm:text-right">{value}</dd>
            </div>
          ))}
        </dl>
      ),
    },
    {
      id: 'sale-region',
      title: '지역',
      content: (
        <>
          {locationPreview ?? <p>{notice.address}</p>}
          {regionMarks}
        </>
      ),
    },
    ...(showsCompetition(notice, status) && notice.competition
      ? [{ id: 'sale-competition', title: '경쟁 정보', content: <Competition notice={notice} /> }]
      : []),
    {
      id: 'sale-eligibility',
      title: '소득·자산',
      content: (
        <>
          <p>소득·자산 기준은 공고문에서 확인해 주세요.</p>
          {eligibilityHref && (
            <Link
              href={eligibilityHref}
              className="text-hub-blue-ink inline-flex min-h-11 items-center text-[0.9375rem] font-bold hover:underline"
            >
              공고문 기준 자격 보기
            </Link>
          )}
        </>
      ),
    },
    {
      id: 'sale-details',
      title: '공급 정보',
      content: (
        <dl className="divide-hub-canvas divide-y">
          {[
            ['사업주체', notice.developer],
            ['시공사', notice.builder],
            ['규제', notice.regulations.join(', ')],
            ['문의처', notice.phone && formatPhone(notice.phone)],
          ].map(
            ([label, value]) =>
              value && (
                <div key={label} className="flex justify-between gap-4 py-2.5 sm:justify-start">
                  <dt className="text-hub-subtle shrink-0 sm:w-24">{label}</dt>
                  <dd className="font-semibold max-sm:text-right">{value}</dd>
                </div>
              ),
          )}
        </dl>
      ),
    },
  ];

  return sections.map(({ id, title, content }, index) => (
    <DetailCard key={id} id={id} title={title} number={index + 1}>
      <div className="mt-3 space-y-3 leading-relaxed">{content}</div>
    </DetailCard>
  ));
}

const units = (value: number) => `${value.toLocaleString('ko-KR')}세대`;

const formatRate = (rate: SaleRate) =>
  'ratio' in rate
    ? `${rate.ratio.toFixed(2)} : 1`
    : `${rate.shortBy.toLocaleString('ko-KR')}세대 미달`;

const formatScore = (value: number | null) => (value === null ? '-' : String(value));

type CompetitionProps = { notice: SaleNotice };

function Competition({ notice }: CompetitionProps) {
  const { newlywed, newborn, general, scores } = notice.competition!;
  const special = [
    ['신혼부부 특공', newlywed],
    ['신생아 특공', newborn],
  ].filter((row): row is [string, SpecialDemand] => row[1] !== null);
  return (
    <>
      {special.length > 0 && (
        <DataTable
          label="특별공급 접수"
          headers={['구분', '배정', '접수', '경쟁률']}
          rows={special.map(([label, { units: assigned, applicants }]) => [
            label,
            units(assigned),
            `${applicants.toLocaleString('ko-KR')}건`,
            formatRate({ ratio: applicants / assigned }),
          ])}
        />
      )}
      {general.length > 0 && (
        <DataTable
          label="일반공급 1순위 경쟁률"
          textColumns={2}
          headers={['주택형', '거주 지역', '경쟁률']}
          rows={general.map(({ houseType, area, rate }) => [houseType, area, formatRate(rate)])}
        />
      )}
      {scores.length > 0 && (
        <DataTable
          label="당첨가점"
          textColumns={2}
          headers={['주택형', '거주 지역', '최저', '평균', '최고']}
          rows={scores.map(({ houseType, area, min, average, max }) => [
            houseType,
            area,
            formatScore(min),
            formatScore(average),
            formatScore(max),
          ])}
        />
      )}
    </>
  );
}

type DataTableProps = {
  label: string;
  headers: string[];
  rows: string[][];
  /** 앞에서부터 글자인 열 수. 나머지 숫자 열은 오른쪽에 맞춘다. */
  textColumns?: number;
};

function DataTable({ label, headers, rows, textColumns = 1 }: DataTableProps) {
  const align = (index: number) => (index < textColumns ? '' : 'text-right');
  return (
    <ExpandableTable rowCount={rows.length}>
      <div className="overflow-x-auto" role="region" aria-label={`${label} 표`} tabIndex={0}>
        <Table className="w-full border-collapse text-left text-sm">
          <caption className="pb-2 text-left font-semibold">{label}</caption>
          <TableHeader className="bg-hub-canvas">
            <TableRow>
              {headers.map((header, index) => (
                <TableHead
                  key={header}
                  scope="col"
                  className={`text-hub-muted px-3 py-2.5 whitespace-nowrap ${align(index)}`}
                >
                  {header}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody className="divide-hub-canvas divide-y">
            {rows.map((row, rowIndex) => (
              <TableRow key={rowIndex}>
                {row.map((cell, index) => (
                  <TableCell
                    key={index}
                    className={`px-3 py-3 whitespace-nowrap tabular-nums ${align(index)}`}
                  >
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
