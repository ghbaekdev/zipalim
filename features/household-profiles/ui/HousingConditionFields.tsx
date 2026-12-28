'use client';

import { type ReactNode, useState } from 'react';

import {
  HomeAnswer,
  homeAnswerOf,
  homeQuestion,
  toHomeOwnership,
} from '@/entities/household-profiles/lib/homeAnswer';
import {
  CurrentHousing,
  EmploymentStatus,
  HomeOwnership,
  type HousingConditions,
} from '@/entities/household-profiles/model/types';

import ChoiceGroup from '@/shared/ui/ChoiceGroup';
import FieldSet, { FieldLegend } from '@/shared/ui/FieldSet';
import Input from '@/shared/ui/Input';
import Label from '@/shared/ui/Label';
import Reveal from '@/shared/ui/Reveal';

import { ConditionStep, manwonInputNames, type ManwonKey } from '../lib/conditionDraft';
import { formatManwon } from '../lib/parseHouseholdProfile';
import ChildrenFields from './ChildrenFields';

type Props = {
  initial?: HousingConditions | null;
  questions: readonly number[];
  hasPartner: boolean;
};

const numbers = {
  applicantBirthYear: '본인이 태어난 해',
  partnerBirthYear: '배우자 또는 결혼 예정자가 태어난 해',
  subscriptionPayments: '청약통장 납입 횟수',
} as const;

const amounts = {
  assessedHouseholdIncomeKrw: '세대 월평균 소득 (만원)',
  totalAssetsKrw: '세대 총자산 (만원)',
  vehicleValueKrw: '자동차가액 (만원)',
} as const satisfies Record<ManwonKey, string>;

const answers = {
  pregnant: '임신 중인가요?',
  dualIncome: '맞벌이인가요?',
  hasVehicle: '세대에 자동차가 있나요?',
  lowIncomeEligible: '수급자나 차상위계층에 해당하나요?',
  hasHousingSubscription: '청약통장에 가입했나요?',
  smeEmployee: '중소기업에 다니나요?',
} as const;

const Answer = { YES: 'yes', NO: 'no', UNKNOWN: 'unknown' } as const;
const answerOptions = [
  { value: Answer.YES, label: '예' },
  { value: Answer.NO, label: '아니요' },
  { value: Answer.UNKNOWN, label: '잘 모르겠어요' },
] as const;
const answerValues = { [Answer.YES]: true, [Answer.NO]: false, [Answer.UNKNOWN]: null } as const;

const currentHousingOptions = [
  { value: CurrentHousing.MONTHLY_RENT, label: '월세' },
  { value: CurrentHousing.JEONSE, label: '전세' },
  { value: CurrentHousing.PARENTS, label: '부모님 집' },
  { value: CurrentHousing.OTHER, label: '그 외' },
] as const;

const employmentOptions = [
  { value: EmploymentStatus.EMPLOYED, label: '재직' },
  { value: EmploymentStatus.JOB_SEEKING, label: '구직 중' },
  { value: EmploymentStatus.STUDENT, label: '학생' },
  { value: EmploymentStatus.FOUNDER, label: '창업' },
  { value: EmploymentStatus.OTHER, label: '그 외' },
] as const;

export default function HousingConditionFields({ initial, questions, hasPartner }: Props) {
  const [conditions, setConditions] = useState<HousingConditions>(initial ?? {});
  const home: HomeAnswer | null = homeAnswerOf(conditions);

  function change(next: Partial<HousingConditions>) {
    setConditions((previous) => ({ ...previous, ...next }));
  }

  function number(key: keyof typeof numbers) {
    const birthYear = key !== 'subscriptionPayments';
    return (
      <Label className="grid gap-2 text-[0.9375rem] font-semibold">
        {numbers[key]}
        <Input
          type="number"
          min={birthYear ? 1900 : 0}
          max={birthYear ? new Date().getFullYear() : Number.MAX_SAFE_INTEGER}
          step={1}
          inputMode="numeric"
          placeholder={birthYear ? '예: 1991' : '예: 24'}
          value={conditions[key] ?? ''}
          onChange={({ currentTarget: { value } }) =>
            change({ [key]: value === '' ? undefined : Number(value) })
          }
        />
      </Label>
    );
  }

  function amount(key: ManwonKey, placeholder: string, hint?: string) {
    return (
      <div className="grid gap-1.5">
        <Label htmlFor={manwonInputNames[key]} className="text-[0.9375rem] font-semibold">
          {amounts[key]}
        </Label>
        {hint && (
          <p id={`${key}-hint`} className="text-hub-muted text-sm">
            {hint}
          </p>
        )}
        <Input
          id={manwonInputNames[key]}
          name={manwonInputNames[key]}
          inputMode="decimal"
          pattern="[0-9]+([.][0-9]{1,4})?"
          title="만원 단위 숫자로 입력해 주세요."
          placeholder={placeholder}
          aria-describedby={hint && `${key}-hint`}
          defaultValue={formatManwon(initial?.[key])}
        />
      </div>
    );
  }

  function answer(key: keyof typeof answers) {
    const value = conditions[key];
    return (
      <ChoiceGroup
        label={answers[key]}
        options={answerOptions}
        value={
          value === undefined
            ? ''
            : value === null
              ? Answer.UNKNOWN
              : value
                ? Answer.YES
                : Answer.NO
        }
        onValueChange={(choice) =>
          change({ [key]: choice === '' ? undefined : answerValues[choice] })
        }
      />
    );
  }

  return (
    <>
      <input type="hidden" name="housing_conditions" value={JSON.stringify(conditions)} />
      {questions.includes(ConditionStep.HOUSEHOLD) && (
        <div className="hub-card grid gap-4 p-5 sm:p-7">
          <div>
            {number('applicantBirthYear')}
            <Reveal show={hasPartner}>
              <div className="pt-4">{number('partnerBirthYear')}</div>
            </Reveal>
          </div>
          <p className="text-hub-muted text-sm">
            공고의 나이 조건을 미리 확인하는 데 써요. 생일은 받지 않아요.
          </p>
        </div>
      )}
      {questions.includes(ConditionStep.CHILDREN) && (
        <Section legend="임신·자녀">
          {answer('pregnant')}
          <ChildrenFields
            value={conditions.children}
            onValueChange={(children) => change({ children })}
          />
        </Section>
      )}
      {questions.includes(ConditionStep.INCOME) && (
        <Section legend="주택 소유·소득">
          <ChoiceGroup
            label={homeQuestion.title}
            hint={
              home === null && conditions.householdHomeOwnership === HomeOwnership.OWNED
                ? `전에 세대에 집이 있다고 답했어요. 누구 집인지 골라 주세요. ${homeQuestion.hint}`
                : homeQuestion.hint
            }
            options={homeQuestion.options}
            twoColumns
            value={home ?? ''}
            onValueChange={(value) =>
              change(
                value
                  ? toHomeOwnership(value)
                  : { applicantHomeOwnership: undefined, householdHomeOwnership: undefined },
              )
            }
          />
          {amount(
            'assessedHouseholdIncomeKrw',
            '예: 520',
            '세전 금액으로, 부부 소득을 합해 입력해 주세요.',
          )}
          {hasPartner && answer('dualIncome')}
        </Section>
      )}
      {questions.includes(ConditionStep.ASSETS) && (
        <Section legend="자산·자동차">
          {amount('totalAssetsKrw', '예: 20000')}
          <div>
            {answer('hasVehicle')}
            <Reveal show={conditions.hasVehicle === true}>
              <div className="pt-4">{amount('vehicleValueKrw', '예: 1500')}</div>
            </Reveal>
          </div>
        </Section>
      )}
      {questions.includes(ConditionStep.EXTRA) && (
        <Section legend="수급·청약통장">
          {answer('lowIncomeEligible')}
          <div>
            {answer('hasHousingSubscription')}
            <Reveal show={conditions.hasHousingSubscription === true}>
              <div className="pt-4">{number('subscriptionPayments')}</div>
            </Reveal>
          </div>
        </Section>
      )}
      {questions.includes(ConditionStep.YOUTH_HOUSING) && (
        <Section legend="지금 사는 집">
          <ChoiceGroup
            label="지금 어디에 살고 있나요?"
            options={currentHousingOptions}
            value={conditions.currentHousing ?? ''}
            onValueChange={(value) => change({ currentHousing: value || undefined })}
          />
        </Section>
      )}
      {questions.includes(ConditionStep.YOUTH_WORK) && (
        <Section legend="하는 일">
          <div>
            <ChoiceGroup
              label="지금 하는 일을 알려주세요"
              options={employmentOptions}
              value={conditions.employmentStatus ?? ''}
              onValueChange={(value) => change({ employmentStatus: value || undefined })}
            />
            <Reveal show={conditions.employmentStatus === EmploymentStatus.EMPLOYED}>
              <div className="pt-4">{answer('smeEmployee')}</div>
            </Reveal>
          </div>
        </Section>
      )}
    </>
  );
}

type SectionProps = { legend: string; children: ReactNode };

function Section({ legend, children }: SectionProps) {
  return (
    // legend는 fieldset의 안쪽 여백을 따르지 않아 카드를 바깥에 둔다.
    <div className="hub-card p-5 sm:p-7">
      <FieldSet className="grid gap-5">
        <FieldLegend className="mb-4 text-lg font-bold">{legend}</FieldLegend>
        {children}
      </FieldSet>
    </div>
  );
}
