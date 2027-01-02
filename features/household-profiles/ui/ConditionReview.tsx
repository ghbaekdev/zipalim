import type { HouseholdProfile } from '@/entities/household-profiles/model/types';

import Button from '@/shared/ui/Button';

import {
  conditionGroupsFor,
  type ConditionPatch,
  ConditionStep,
  conditionSteps,
} from '../lib/conditionDraft';
import { householdSizeNote } from '../lib/householdSizeNote';
import ConditionAnswers from './ConditionAnswers';

type Props = {
  profile: HouseholdProfile;
  patch?: ConditionPatch;
  excluded: string[];
  /** 이미 적용한 조건이 있는지 */
  hasApplied: boolean;
  onEdit: (step: number) => void;
};

export default function ConditionReview({ profile, patch, excluded, hasApplied, onEdit }: Props) {
  const available = conditionSteps(profile);
  const sizeNote = householdSizeNote(profile.marriage_status, profile.household_size);
  return (
    <>
      {conditionGroupsFor(profile).map(({ title, steps }) => (
        <section key={title} className="hub-card grid gap-1 px-5 py-3 sm:px-7 sm:py-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-semibold">{title}</h2>
            <Button
              type="button"
              variant="reset"
              aria-label={`${title} 수정`}
              className="min-h-11"
              onClick={() => onEdit(steps[0])}
            >
              수정
            </Button>
          </div>
          <ConditionAnswers
            profile={profile}
            steps={steps.filter((step) => available.includes(step))}
            changes={patch}
            answeredOnly
            highlightChanges
            emptyLabel="입력한 조건 없음"
          />
          {sizeNote && steps.some((step) => step === ConditionStep.HOUSEHOLD) && (
            <p className="text-hub-warning pb-2 text-sm leading-relaxed">{sizeNote}</p>
          )}
        </section>
      ))}
      <ExcludedConditions labels={excluded} />
      {!Object.keys(patch ?? {}).length && (
        <p className="text-hub-muted px-1 text-sm">
          {hasApplied
            ? '바꾼 조건이 없어요. 적용한 조건은 그대로 유지돼요.'
            : '이전 질문에서 적용할 조건을 입력해 주세요.'}
        </p>
      )}
    </>
  );
}

export function ExcludedConditions({ labels }: { labels: string[] }) {
  if (!labels.length) return null;
  return (
    <p role="status" className="hub-card p-5 text-sm sm:px-7">
      앞선 답변에 따라 적용에서 제외돼요. {labels.join(', ')}
    </p>
  );
}
