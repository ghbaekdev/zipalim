import type { AgendaRow } from '../lib/calendarAgenda';
import AgendaNoticeCard from './AgendaNoticeCard';

type Props = { rows: AgendaRow[]; showCountdown?: boolean };

/** 공고 카드를 두 칸씩 놓는다. */
export default function AgendaCards({ rows, showCountdown }: Props) {
  return (
    <ul className="grid grid-cols-2 gap-3">
      {rows.map(({ notice, label }) => (
        <AgendaNoticeCard
          key={`${notice.key}-${label}`}
          notice={notice}
          label={label}
          showCountdown={showCountdown}
        />
      ))}
    </ul>
  );
}
