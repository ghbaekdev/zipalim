'use client';

import { useEffect } from 'react';

import { type HomeMemory, rememberHome } from '../lib/homeMemory';

type Props = { memory: HomeMemory };

/** 로그아웃하거나 조건을 지운 뒤에는 누구에게나 같은 모양을 먼저 그리게 한다. */
export default function HomeMemoryEraser({ memory }: Props) {
  useEffect(() => rememberHome(memory, ''), [memory]);
  return null;
}
