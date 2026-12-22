'use client';

import { useRef, useState } from 'react';

import { trackEvent } from '@/shared/lib/trackEvent';

import { areaBands } from '../lib/areaBands';
import { filterHomes, sortHomes, sortOptions } from '../lib/filterHomes';
import { budgetText, parseBudget } from '../lib/parseBudget';
import { priceAxis, priceBars } from '../lib/priceBars';
import { quickPrices } from '../lib/quickPrices';
import { raiseBudget, suggestChanges } from '../lib/suggestChanges';
import type { FinderHome, HomeFilters, PriceBasis } from './homeFinder';
import { ChangeKind, HomeSort } from './homeFinder';

const FIRST_COUNT = 5;
const MORE_COUNT = 10;

const distinct = (values: string[]) =>
  [...new Set(values)].sort((a, b) => a.localeCompare(b, 'ko'));
const toggled = (values: string[], value: string) =>
  values.includes(value) ? values.filter((item) => item !== value) : [...values, value];

/** 입력한 예산과 조건은 이 화면에만 있고 서버로 보내거나 저장하지 않는다. */
export function useHomeFinder(homes: FinderHome[], basis: PriceBasis) {
  const [text, setText] = useState('');
  const [areaId, setAreaId] = useState<string | null>(null);
  const [regions, setRegions] = useState<string[]>([]);
  const [supplies, setSupplies] = useState<string[]>([]);
  const [sort, setSort] = useState<HomeSort>(HomeSort.PRICE);
  const [shown, setShown] = useState(FIRST_COUNT);
  const tracked = useRef(false);

  const { maxKrw, invalid } = parseBudget(text, basis);
  const areas = areaBands(homes);
  const area = areas.find(({ id }) => id === areaId) ?? null;
  const filters: HomeFilters = { maxKrw, area, regions, supplies };
  const found = filterHomes(homes, filters, basis);
  const axis = priceAxis(homes, basis);

  /** 조건을 바꾸면 목록을 처음부터 보여준다. 무엇을 골랐는지는 보내지 않고 종류만 한 번 보낸다. */
  const changed = (kind: ChangeKind) => {
    setShown(FIRST_COUNT);
    if (tracked.current) return;
    tracked.current = true;
    trackEvent('home_finder_use', { filter: kind });
  };
  const replaceFilters = (next: HomeFilters) => {
    setText(budgetText(next.maxKrw, basis));
    setAreaId(next.area?.id ?? null);
    setRegions(next.regions);
    setSupplies(next.supplies);
    setShown(FIRST_COUNT);
  };

  return {
    filters,
    text,
    invalid,
    areas,
    sort,
    found: found.length,
    list: sortHomes(found, sort, basis).slice(0, shown),
    remaining: Math.max(0, found.length - shown),
    axis,
    bars: priceBars(axis, filterHomes(homes, { ...filters, maxKrw: null }, basis), basis, maxKrw),
    quick: quickPrices(homes, basis),
    raise: raiseBudget(homes, filters, basis),
    changes: suggestChanges(homes, filters, basis),
    regionOptions: distinct(homes.map(({ region }) => region)),
    supplyOptions: distinct(homes.flatMap((home) => home.supplies.map(({ type }) => type))),
    sortOptions: sortOptions(homes, basis),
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
    changeSort: (next: HomeSort) => {
      setSort(next);
      setShown(FIRST_COUNT);
    },
    replaceFilters,
    reset: () => replaceFilters({ maxKrw: null, area: null, regions: [], supplies: [] }),
    showMore: () => setShown(shown + MORE_COUNT),
  };
}
