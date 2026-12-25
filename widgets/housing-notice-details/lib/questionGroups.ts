import type {
  HousingBlock,
  HousingSection,
  HousingSource,
} from '@/entities/housing-notices/model/housingDetail';

import {
  HomeSelection,
  HousingBlockType,
  HousingSectionId,
} from '../../../entities/housing-notices/model/housingDetail.ts';
import type { RecruitRegion } from './homeSelectionNote';
import { sameSource } from './sameSource.ts';

export const QuestionId = {
  WHO: 'question-who',
  HOME: 'question-home',
  STAY: 'question-stay',
  WHEN: 'question-when',
  PREPARE: 'question-prepare',
  PITFALLS: 'question-pitfalls',
} as const;
export type QuestionId = (typeof QuestionId)[keyof typeof QuestionId];

/** 묶음에 넣는 섹션의 한 부분. 한 섹션이 보이는 쪽과 접는 쪽으로 나뉠 수 있다. */
export type SectionPart = { section: HousingSection; blocks: HousingBlock[] };

export type Pitfall = {
  /** '[자격] …'의 '자격'. 머리말이 없으면 null */
  tag: string | null;
  text: string;
  /** 섹션과 다른 쪽에서 왔을 때만 있다. */
  source?: HousingSource;
};

export type QuestionGroup = {
  id: QuestionId;
  title: string;
  /** 탭에 쓰는 짧은 이름 */
  tab: string;
  shown: SectionPart[];
  folded: SectionPart[];
  /** 주의할 점의 앞 3개. 다른 묶음은 비어 있다. */
  pitfalls: Pitfall[];
  /** 모집 호수 표를 펼칠 묶음인지. 어느 표인지는 openRecruitTable이 정한다. */
  opensRecruitTable?: true;
};

type Contents = Pick<QuestionGroup, 'shown' | 'folded' | 'pitfalls'>;

const SHOWN_PITFALLS = 3;

/** 화면에 나오는 순서 */
const QUESTIONS: {
  id: QuestionId;
  title: string;
  tab: string;
  sections: HousingSectionId[];
  arrange: (sections: HousingSection[]) => Partial<Contents>;
}[] = [
  {
    id: QuestionId.WHO,
    title: '누가 신청할 수 있나요?',
    tab: '자격 기준',
    sections: [
      HousingSectionId.ELIGIBILITY,
      HousingSectionId.INCOME_ASSETS,
      HousingSectionId.SELECTION,
    ],
    arrange: (sections) => ({ folded: sections.map(whole) }),
  },
  {
    id: QuestionId.HOME,
    title: '어떤 집이고, 얼마인가요?',
    tab: '집과 금액',
    sections: [HousingSectionId.OVERVIEW, HousingSectionId.UNITS, HousingSectionId.COSTS],
    arrange: (sections) => ({ folded: sections.map(whole) }),
  },
  {
    id: QuestionId.STAY,
    title: '얼마나 살 수 있나요?',
    tab: '거주 기간',
    sections: [HousingSectionId.RESIDENCE_PERIOD],
    arrange: ([period]) => splitAt(period, 1),
  },
  {
    id: QuestionId.WHEN,
    title: '언제 무엇을 하나요?',
    tab: '일정',
    sections: [HousingSectionId.SCHEDULE, HousingSectionId.HOW_TO_APPLY, HousingSectionId.MOVE_IN],
    arrange: (sections) => ({
      shown: sections.filter(isSchedule).map(whole),
      folded: sections.filter((section) => !isSchedule(section)).map(whole),
    }),
  },
  {
    id: QuestionId.PREPARE,
    title: '무엇을 준비하나요?',
    tab: '서류',
    sections: [HousingSectionId.DOCUMENTS],
    arrange: ([documents]) => {
      const firstTable = documents.blocks.findIndex(({ type }) => type === HousingBlockType.TABLE);
      return splitAt(documents, firstTable < 0 ? documents.blocks.length : firstTable + 1);
    },
  },
  {
    id: QuestionId.PITFALLS,
    title: '놓치면 안 되는 것',
    tab: '주의할 점',
    sections: [HousingSectionId.PITFALLS, HousingSectionId.NOTES],
    arrange: arrangePitfalls,
  },
];

/** 공고문 순서의 섹션을 신청하려는 사람이 묻는 순서로 묶는다. contact는 묶음에 넣지 않고 따로 돌려준다. */
export function questionGroups(sections: HousingSection[]): {
  groups: QuestionGroup[];
  contact: HousingSection | null;
} {
  const groups = QUESTIONS.flatMap(({ id, title, tab, sections: ids, arrange }) => {
    const mine = sections.filter((section) => ids.includes(section.id));
    if (!mine.length) return [];
    return [{ id, title, tab, shown: [], folded: [], pitfalls: [], ...arrange(mine) }];
  });
  return { groups, contact: sections.find(({ id }) => id === HousingSectionId.CONTACT) ?? null };
}

/** 섹션이 없어도 요건 줄(who)이나 금액·위치·계산기(home)가 있으면 그 묶음을 제자리에 넣는다. */
export function withFactGroups(
  groups: QuestionGroup[],
  { who, home }: { who: boolean; home: boolean },
): QuestionGroup[] {
  const needed: Partial<Record<QuestionId, boolean>> = {
    [QuestionId.WHO]: who,
    [QuestionId.HOME]: home,
  };
  return QUESTIONS.flatMap(({ id, title, tab }) => {
    const group = groups.find((item) => item.id === id);
    if (group) return [group];
    return needed[id] ? [{ id, title, tab, shown: [], folded: [], pitfalls: [] }] : [];
  });
}

/** 고를 집이 없는 공고의 집 묶음. title이 null이면 제목과 탭을 바꾸지 않는다. */
export function withHomeSelection(
  groups: QuestionGroup[],
  selection: HomeSelection | null,
  title: string | null,
): QuestionGroup[] {
  return groups.map((group) => {
    if (group.id !== QuestionId.HOME) return group;
    if (selection === HomeSelection.FIND_OWN && title) return { ...group, title, tab: '지원금' };
    return selection === HomeSelection.ASSIGNED_LATER
      ? { ...group, opensRecruitTable: true }
      : group;
  });
}

/** 집이 나중에 정해지는 공고에서 지역마다 몇 호를 뽑는지 적은 표를 펼친다. 없으면 units의 첫 표 */
export function openRecruitTable(
  groups: QuestionGroup[],
  regions: RecruitRegion[],
): QuestionGroup[] {
  const sigungus = regions.flatMap((region) => region.sigungus);
  return groups.map((group) => {
    if (!group.opensRecruitTable) return group;
    const tables = group.folded.flatMap((part) =>
      part.blocks.flatMap((block) =>
        block.type === HousingBlockType.TABLE ? [{ part, block }] : [],
      ),
    );
    const inSections = (...ids: HousingSectionId[]) =>
      tables.filter(({ part }) => ids.includes(part.section.id));
    const opened =
      inSections(HousingSectionId.OVERVIEW, HousingSectionId.UNITS).find(({ block }) =>
        listsRegions(block.rows, sigungus),
      ) ?? inSections(HousingSectionId.UNITS).at(0);
    if (!opened) return group;
    const { part, block } = opened;
    const rest = part.blocks.filter((item) => item !== block);
    return {
      ...group,
      shown: [...group.shown, { ...part, blocks: [block] }],
      folded: group.folded.flatMap((item) => {
        if (item !== part) return [item];
        return rest.length ? [{ ...part, blocks: rest }] : [];
      }),
    };
  });
}

/** 모집하는 시군구마다 그 이름만 적은 줄이 있는지 */
function listsRegions(rows: string[][], sigungus: string[]) {
  const named = rows.map((row) => {
    // '서구'를 '강서구'에서 찾지 않게 낱말로 견준다.
    const words = new Set(row.flatMap((cell) => cell.split(/[^\p{L}\p{N}]+/u)));
    // '수원시 권선구'처럼 두 낱말인 이름도 있다.
    return sigungus.filter((sigungu) => sigungu.split(' ').every((word) => words.has(word)));
  });
  return (
    sigungus.length > 0 &&
    sigungus.every((sigungu) => named.some((names) => names.length === 1 && names[0] === sigungu))
  );
}

function whole(section: HousingSection): SectionPart {
  return { section, blocks: section.blocks };
}

function isSchedule({ id }: HousingSection) {
  return id === HousingSectionId.SCHEDULE;
}

/** 앞의 count개 블록만 보여주고 나머지는 접는다. */
function splitAt(section: HousingSection, count: number): Partial<Contents> {
  const rest = section.blocks.slice(count);
  return {
    shown: [{ section, blocks: section.blocks.slice(0, count) }],
    folded: rest.length ? [{ section, blocks: rest }] : [],
  };
}

function arrangePitfalls(sections: HousingSection[]): Partial<Contents> {
  const pitfalls: Pitfall[] = [];
  const shown: SectionPart[] = [];
  const folded = sections.flatMap((section) => {
    if (section.id !== HousingSectionId.PITFALLS) return [whole(section)];
    const rest = section.blocks.flatMap((block): HousingBlock[] => {
      if (block.type !== HousingBlockType.LIST) return [block];
      const taken = block.items.slice(0, SHOWN_PITFALLS - pitfalls.length);
      pitfalls.push(...taken.map((item) => toPitfall(item, block.source, section.source)));
      const items = block.items.slice(taken.length);
      return items.length ? [{ ...block, items }] : [];
    });
    // 앞 3개는 pitfalls가 담는다. 제목과 원문 링크를 그릴 수 있게 섹션만 남긴다.
    if (pitfalls.length) shown.push({ section, blocks: [] });
    return rest.length ? [{ section, blocks: rest }] : [];
  });
  return { shown, folded, pitfalls };
}

function toPitfall(
  item: string,
  source: HousingSource | undefined,
  sectionSource: HousingSource,
): Pitfall {
  const [, tag, text] = item.match(/^\s*\[([^\]]+)\]\s*(\S[\s\S]*)$/) ?? [];
  return {
    ...(tag ? { tag, text } : { tag: null, text: item }),
    ...(source && !sameSource(source, sectionSource) && { source }),
  };
}
