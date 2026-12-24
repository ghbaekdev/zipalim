import type { StepItem } from '@/entities/housing-notices/lib/scheduleSteps';
import type { HousingBlock } from '@/entities/housing-notices/model/housingDetail';

import { splitSteps } from '../../../entities/housing-notices/lib/scheduleSteps.ts';
import { HousingBlockType } from '../../../entities/housing-notices/model/housingDetail.ts';

export type NumberedStep = StepItem & {
  /** 공고문 순서의 번호. 일부를 접어도 바뀌지 않는다. */
  number: number;
};

/** 접을 지난 일정(past)과 보여줄 일정(rest). 견줄 한국 날짜가 없으면 접지 않는다. */
export function stepParts(items: StepItem[], today?: string) {
  const steps = items.map((item, index): NumberedStep => ({ ...item, number: index + 1 }));
  return today ? splitSteps(steps, today) : { past: [], rest: steps };
}

/** 지난 일정을 접어도 남는 일정이 있는지. 모두 지났으면 접지 않고 그대로 보여준다. */
export function foldsPastSteps(blocks: HousingBlock[], today: string) {
  return blocks.some(
    (block) =>
      block.type === HousingBlockType.STEPS && splitSteps(block.items, today).rest.length > 0,
  );
}
