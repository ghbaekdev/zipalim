'use client';

import { useSyncExternalStore } from 'react';

import { currentSection } from './currentSection';

/** 지금 읽는 섹션의 id. ids는 문서 순서다. offset은 currentSection의 기준선 높이다. */
export function useCurrentSection(ids: string[], offset?: number) {
  return useSyncExternalStore(
    subscribe,
    () => readCurrent(ids, offset),
    () => ids[0],
  );
}

const events = ['scroll', 'resize', 'hashchange'] as const;

function subscribe(onChange: () => void) {
  events.forEach((event) => window.addEventListener(event, onChange, { passive: true }));
  return () => events.forEach((event) => window.removeEventListener(event, onChange));
}

function readCurrent(ids: string[], offset?: number) {
  const { scrollHeight, clientHeight } = document.documentElement;
  return currentSection(
    // 늦게 도착하는 섹션은 아직 화면에 없을 수 있다.
    ids.flatMap((id) => {
      const element = document.getElementById(id);
      return element ? [{ id, top: element.getBoundingClientRect().top }] : [];
    }),
    {
      height: clientHeight,
      remaining: scrollHeight - clientHeight - window.scrollY,
      hash: window.location.hash.slice(1),
      offset,
    },
  );
}
