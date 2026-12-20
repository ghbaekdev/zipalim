'use client';

import { useEffect } from 'react';

import { resetConditionFlow } from '../model/conditionFlowTracking';

/** 폼이 새로 마운트돼도 남아 있도록 폼 바깥에 둔다. 화면을 떠날 때만 방문 기록을 비운다. */
export default function ConditionFlowVisit() {
  useEffect(() => resetConditionFlow, []);
  return null;
}
