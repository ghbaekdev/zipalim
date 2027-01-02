import { WEEKDAYS } from '../../../shared/lib/calendarDate.ts';
import type { HighlightSection as Section } from '../model/types';
import { HighlightSection } from '../model/types.ts';

type DateLabel = {
  text: string;
  /** `D-n`처럼 남은 날을 센 문구인지. 화면 낭독기에는 풀어 읽힌다. */
  countdown: boolean;
};

const plain = (text: string): DateLabel => ({ text, countdown: false });

/** 카드에 붙는 날짜 문구. date는 YYYY-MM-DD */
export function highlightDateLabel(section: Section, days: number, date: string): DateLabel {
  // 접수일로 읽히지 않게 공고일임을 적는다.
  if (section === HighlightSection.NEW) return plain(`${date.slice(5).replace('-', '.')} 공고`);
  if (section === HighlightSection.CLOSING && days === 0) return plain('오늘 마감');
  if (section === HighlightSection.OPENING && days === 0) return plain('오늘 시작');
  if (section === HighlightSection.OPENING) {
    if (days === 1) return plain('내일 시작');
    // 마감까지 남은 날로 읽히지 않게 D-n 대신 요일을 적는다. 이레 뒤는 오늘과 요일이 같아 날짜로 적는다.
    return plain(
      days < 7
        ? `${WEEKDAYS[new Date(`${date}T00:00:00Z`).getUTCDay()]}요일 시작`
        : `${date.slice(5).replace('-', '.')} 시작`,
    );
  }
  return { text: `D-${days}`, countdown: true };
}
