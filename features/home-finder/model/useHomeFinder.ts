'use client';

import { useRef, useState } from 'react';

import type { MyPriceTier } from '@/entities/housing-notices/lib/myPriceTier';

import { focusHeading } from '@/shared/lib/focusHeading';
import { trackEvent } from '@/shared/lib/trackEvent';

import { areaBands } from '../lib/areaBands';
import { budgetView } from '../lib/budgetView';
import { filterHomes, sortHomes, sortMineFirst, sortOptions } from '../lib/filterHomes';
import { budgetText, parseBudget } from '../lib/parseBudget';
import { cheapestHint, suggestChanges } from '../lib/suggestChanges';
import { groupHomes, homesInTier, moveInOf, supplyNames } from '../lib/supplyGroups';
import type { FinderHome, FinderPlan, HomeFilters, HomePreference, PriceBasis } from './homeFinder';
import { ChangeKind, FinderMode, HOME_FINDER_SECTION, HomeSort, MoveIn } from './homeFinder';

const FIRST_COUNT = 3;

const noFilters: HomeFilters = {
  maxKrw: null,
  area: null,
  regions: [],
  supplies: [],
  moveIn: null,
};

const distinct = (values: string[]) =>
  [...new Set(values)].sort((a, b) => a.localeCompare(b, 'ko'));
const toggled = (values: string[], value: string) =>
  values.includes(value) ? values.filter((item) => item !== value) : [...values, value];

export type HomeFinder = ReturnType<typeof useHomeFinder>;

type Options = {
  plan: FinderPlan;
  basis: PriceBasis;
  /** 처음 골라 둘 유형 묶음 */
  mineId: string | null;
  preference: HomePreference;
  /** 금액 구간을 고르는 공고인지 */
  hasTiers: boolean;
  /** 처음 골라 둘 금액 구간 */
  mineTier: MyPriceTier | null;
};

/** 입력한 예산과 조건은 이 화면에만 있고 서버로 보내거나 저장하지 않는다. */
export function useHomeFinder({ plan, basis, mineId, preference, hasTiers, mineTier }: Options) {
  const [groupId, setGroupId] = useState(mineId);
  const [tier, setTier] = useState(mineTier?.supplyType ?? null);
  const [text, setText] = useState('');
  const [areaId, setAreaId] = useState<string | null>(null);
  const [regions, setRegions] = useState<string[]>([]);
  const [supplies, setSupplies] = useState<string[]>([]);
  const [moveIn, setMoveIn] = useState<MoveIn | null>(null);
  const [chosenSort, setChosenSort] = useState<HomeSort | null>(null);
  const [includesExcluded, setIncludesExcluded] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const tracked = useRef(false);

  /** 주거약자용 집을 넣거나 뺀 목록과, 거기에서 고를 수 있는 조건 */
  const listWith = (isIncluded: boolean) => {
    const current = (isIncluded && plan.withExcluded) || plan;
    const group = current.groups.find(({ id }) => id === groupId) ?? null;
    const homes = homesInTier(group ? groupHomes(group, current.homes) : current.homes, tier);
    const supplyTypes = distinct(homes.flatMap(supplyNames));
    const moveIns = new Set(supplyTypes.map(moveInOf));
    const asksMoveIn =
      plan.mode === FinderMode.NEWLYWED && moveIns.has(MoveIn.NEW) && moveIns.has(MoveIn.WAITLIST);
    return {
      current,
      group,
      homes,
      asksMoveIn,
      regionOptions: distinct(homes.map(({ region }) => region)),
      // 금액 구간을 고르는 공고는 유형 이름이 모두 구간이다.
      // 유형을 먼저 골랐거나 입주 시기로 바꿔 물으면 유형 이름은 묻지 않는다. 주거약자용 집을 넣으면 그 집만 볼 수 있게 묻는다.
      supplyOptions: hasTiers || ((group || asksMoveIn) && !isIncluded) ? [] : supplyTypes,
    };
  };
  const { current, group, homes, asksMoveIn, regionOptions, supplyOptions } =
    listWith(includesExcluded);
  const { maxKrw, invalid } = parseBudget(text, basis);
  const areas = areaBands(homes);
  const area = areas.find(({ id }) => id === areaId) ?? null;
  const filters: HomeFilters = { maxKrw, area, regions, supplies, moveIn };
  const found = filterHomes(homes, filters, basis);
  const sorts = sortOptions(homes, basis, preference);
  const sort = sorts.find(({ value }) => value === chosenSort)?.value ?? sorts[0].value;
  const sorted =
    sort === HomeSort.MINE
      ? sortMineFirst(found, basis, preference)
      : sortHomes(found, sort, basis);

  /** 조건을 바꾸면 목록을 처음부터 보여준다. 무엇을 골랐는지는 보내지 않고 종류만 한 번 보낸다. */
  const changed = (kind: ChangeKind) => {
    setExpanded(false);
    if (tracked.current) return;
    tracked.current = true;
    trackEvent('home_finder_use', { filter: kind });
  };
  const replaceFilters = (next: HomeFilters) => {
    setText(budgetText(next.maxKrw, basis));
    setAreaId(next.area?.id ?? null);
    setRegions(next.regions);
    setSupplies(next.supplies);
    setMoveIn(next.moveIn);
    setExpanded(false);
  };
  /** 유형마다 금액과 지역이 달라 다른 조건은 처음으로 돌린다. */
  const showGroup = (id: string | null) => {
    setGroupId(id);
    setChosenSort(null);
    replaceFilters(noFilters);
    focusHeading(HOME_FINDER_SECTION.id);
  };

  /** 바뀐 목록에서 더 묻지 않는 지역·유형·입주 시기는 고른 값에서 뺀다. */
  const toggleExcluded = () => {
    const next = listWith(!includesExcluded);
    setIncludesExcluded(!includesExcluded);
    setRegions(regions.filter((region) => next.regionOptions.includes(region)));
    setSupplies(supplies.filter((type) => next.supplyOptions.includes(type)));
    if (!next.asksMoveIn) setMoveIn(null);
    setExpanded(false);
  };

  /** 구간을 고르면 목록에서 빠지는 금액까지, 집에 적힌 모든 구간 */
  const allTiers = ({ key, tiers }: FinderHome) =>
    tier === null ? tiers : (current.homes.find((home) => home.key === key)?.tiers ?? []);

  return {
    tier,
    allTiers,
    groups: current.groups,
    homeCount: current.homes.length,
    includesExcluded,
    toggleExcluded,
    group,
    filters,
    text,
    invalid,
    areas,
    sort,
    found: found.length,
    list: expanded ? sorted : sorted.slice(0, FIRST_COUNT),
    expanded,
    remaining: Math.max(0, found.length - FIRST_COUNT),
    budget: budgetView(homes, filters, basis),
    changes: suggestChanges(homes, filters, basis),
    hint: found.length ? null : cheapestHint(homes, filters, basis, group?.label ?? null),
    regionOptions,
    supplyOptions,
    asksMoveIn,
    sortOptions: sorts,
    selectGroup: (id: string) => {
      showGroup(id);
      changed(ChangeKind.SUPPLY);
    },
    leaveGroup: () => showGroup(null),
    changeTier: (next: string | null) => {
      setTier(next);
      changed(ChangeKind.SUPPLY);
    },
    changeText: (next: string) => {
      setText(next);
      changed(ChangeKind.BUDGET);
    },
    changeBudget: (next: number | null) => {
      setText(budgetText(next, basis));
      changed(ChangeKind.BUDGET);
    },
    changeArea: (id: string | null) => {
      setAreaId(id);
      changed(ChangeKind.AREA);
    },
    toggleRegion: (region: string) => {
      setRegions(toggled(regions, region));
      changed(ChangeKind.REGION);
    },
    toggleSupply: (supply: string) => {
      setSupplies(toggled(supplies, supply));
      changed(ChangeKind.SUPPLY);
    },
    changeMoveIn: (next: MoveIn | null) => {
      setMoveIn(next);
      changed(ChangeKind.MOVE_IN);
    },
    changeSort: (next: HomeSort) => {
      setChosenSort(next);
      setExpanded(false);
    },
    replaceFilters,
    reset: () => replaceFilters(noFilters),
    toggleExpanded: () => setExpanded(!expanded),
  };
}
