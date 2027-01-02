'use client';

import { useState } from 'react';

import { hasPartner } from '@/entities/household-profiles/lib/hasPartner';
import type { HouseholdProfile, MarriageStatus } from '@/entities/household-profiles/model/types';

import ChoiceGroup from '@/shared/ui/ChoiceGroup';
import Input from '@/shared/ui/Input';
import Label from '@/shared/ui/Label';
import Reveal from '@/shared/ui/Reveal';

import { ConditionStep } from '../lib/conditionDraft';
import { householdSizeNote, readHouseholdSize } from '../lib/householdSizeNote';
import { MarriageStatusChoice } from '../lib/parseHouseholdProfile';
import DesiredRegionFields from './DesiredRegionFields';
import HousingConditionFields from './HousingConditionFields';
import ResidenceFields from './ResidenceFields';

type Props = { profile: HouseholdProfile | null; questions: readonly number[] };

const marriageOptions = [
  { value: MarriageStatusChoice.PROSPECTIVE, label: '예비부부' },
  { value: MarriageStatusChoice.MARRIED, label: '혼인신고 함' },
  { value: MarriageStatusChoice.OTHER, label: '미혼' },
] as const;

/** 질문 하나를 담는 흰 카드 */
const cardClass = 'hub-card p-5 sm:p-7';

export default function ConditionQuestionFields({ profile, questions }: Props) {
  const [marriageStatus, setMarriageStatus] = useState<MarriageStatus | ''>(
    profile?.marriage_status ?? '',
  );
  /** 칸을 벗어난 뒤의 가구원 수. 고치는 동안은 null이라 안내를 보여주지 않는다. */
  const [householdSize, setHouseholdSize] = useState(profile?.household_size ?? null);
  const partnered = hasPartner(marriageStatus || null);
  const sizeNote = householdSizeNote(marriageStatus || null, householdSize);

  const marriageDate = (
    <Label className="grid gap-2 text-[0.9375rem] font-semibold">
      혼인신고일
      <Input
        name="marriage_registered_on"
        type="date"
        defaultValue={profile?.marriage_registered_on ?? ''}
      />
    </Label>
  );

  return (
    <div className="grid gap-3">
      {questions.includes(ConditionStep.REGION) && (
        <div className={cardClass}>
          <DesiredRegionFields initialRegions={profile?.desired_regions ?? []} />
        </div>
      )}
      {questions.includes(ConditionStep.MARRIAGE) && (
        <div className={cardClass}>
          <ChoiceGroup
            label="어떤 상황인가요?"
            name="marriage_status"
            options={marriageOptions}
            value={marriageStatus}
            onValueChange={setMarriageStatus}
          />
          <Reveal
            show={
              questions.includes(ConditionStep.MARRIAGE_DATE) &&
              marriageStatus === MarriageStatusChoice.MARRIED
            }
          >
            <div className="pt-4">{marriageDate}</div>
          </Reveal>
        </div>
      )}
      {!questions.includes(ConditionStep.MARRIAGE) &&
        questions.includes(ConditionStep.MARRIAGE_DATE) && (
          <div className={cardClass}>{marriageDate}</div>
        )}
      {questions.includes(ConditionStep.HOUSEHOLD) && (
        <div className={cardClass}>
          <Label className="grid gap-2 text-[0.9375rem] font-semibold">
            가구원 수 (명)
            <Input
              name="household_size"
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder="예: 2"
              defaultValue={profile?.household_size ?? ''}
              aria-describedby="household-size-note"
              onChange={() => setHouseholdSize(null)}
              onBlur={(event) => setHouseholdSize(readHouseholdSize(event.target.value))}
            />
          </Label>
          {/* 비어 있을 때도 숨기지 않아야 나중에 채운 안내를 낭독기가 읽는다. */}
          <p
            id="household-size-note"
            role="status"
            className="text-hub-warning text-sm leading-relaxed"
          >
            {sizeNote && <span className="block pt-2">{sizeNote}</span>}
          </p>
        </div>
      )}
      {questions.includes(ConditionStep.RESIDENCE) && (
        <div className={cardClass}>
          <ResidenceFields person="applicant" label="본인 거주지" profile={profile} />
        </div>
      )}
      {questions.includes(ConditionStep.PARTNER_RESIDENCE) && partnered && (
        <div className={cardClass}>
          <ResidenceFields
            person="partner"
            label="배우자 또는 결혼 예정자 거주지"
            profile={profile}
          />
        </div>
      )}
      <HousingConditionFields
        initial={profile?.housing_conditions}
        questions={questions}
        hasPartner={partnered}
      />
    </div>
  );
}
