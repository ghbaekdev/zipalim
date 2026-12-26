import type { SupplyTrack } from '@/entities/housing-notices/model/housingDetail';

import { formatDate } from '../../../entities/housing-notices/lib/formatHousingFacts.ts';
import { koreanTime } from '../../../entities/housing-notices/lib/housingApplicationPeriod.ts';

type TrackDates = Pick<SupplyTrack, 'name' | 'opensAt' | 'closesAt'>;

export type TrackPeriod = { period: string; names: string[]; closed: boolean };

/** 연도는 머리의 신청 기간에 있어 뺀다. */
const dayText = (value: string) => formatDate(value, value.slice(0, 4));

/** 한 유형의 접수일. 시작과 마감을 모두 모르면 null */
export function trackPeriodText({ opensAt, closesAt }: Pick<TrackDates, 'opensAt' | 'closesAt'>) {
  if (!opensAt) return closesAt && `${dayText(closesAt)}까지`;
  if (!closesAt) return `${dayText(opensAt)}부터`;
  if (opensAt === closesAt) return dayText(opensAt);
  const [closingDay, closingTime] = closesAt.split('T');
  const sameDay = opensAt.startsWith(closingDay) && closingTime;
  return `${dayText(opensAt)} ~ ${sameDay ? closingTime : dayText(closesAt)}`;
}

/** 접수일이 같은 유형끼리 이른 순서로 묶는다. 모두 같으면 머리의 신청 기간과 같아 비운다. */
export function trackSchedule(tracks: TrackDates[], now: number): TrackPeriod[] {
  const groups = new Map<string, TrackPeriod>();
  const dated = tracks.toSorted((a, b) =>
    (a.opensAt ?? a.closesAt ?? '').localeCompare(b.opensAt ?? b.closesAt ?? ''),
  );
  for (const { name, opensAt, closesAt } of dated) {
    const period = trackPeriodText({ opensAt, closesAt });
    if (!period) continue;
    const key = `${opensAt}~${closesAt}`;
    const end = koreanTime(closesAt, '23:59:59');
    const group = groups.get(key) ?? { period, names: [], closed: end !== null && now > end };
    groups.set(key, { ...group, names: [...group.names, name] });
  }
  return groups.size > 1 ? [...groups.values()] : [];
}
