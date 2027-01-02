'use client';

import { useEffect } from 'react';

import { HomeMemory, rememberHome } from '../lib/homeMemory';

/** 저장한 공고 카드가 보였다고 적어 둔다. 다음에는 공고 카드 대신 스켈레톤을 먼저 그린다. */
export default function SavedCardMemory() {
  useEffect(() => rememberHome(HomeMemory.SAVED_CARD, '1'), []);
  return null;
}
