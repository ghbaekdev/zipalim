import type { Figure } from '@/entities/housing-notices/model/figure';

type Props = { figures: Figure[] };

/** 머리의 핵심 숫자. 아는 값이 없으면 그리지 않는다. */
export default function FigureList({ figures }: Props) {
  if (!figures.length) return null;
  return (
    <dl className="grid grid-cols-2 gap-x-3 gap-y-3.5 tabular-nums sm:grid-cols-4 lg:mt-auto">
      {figures.map(({ label, value }) => (
        <div key={label} className="min-w-0">
          <dt className="text-hub-subtle text-[0.8125rem]">{label}</dt>
          <dd className="mt-0.5 text-[1.0625rem] leading-snug font-bold tracking-tight">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
