import { useId } from 'react';

import Field, { FieldError, FieldLabel } from '@/shared/ui/Field';
import Input from '@/shared/ui/Input';

import { PriceBasis } from '../model/homeFinder';

type Props = {
  basis: PriceBasis;
  value: string;
  invalid: boolean;
  onChange: (text: string) => void;
};

const COPY = {
  [PriceBasis.DEPOSIT]: { label: '전세금은 얼마까지 괜찮으세요?', unit: '억원 이하' },
  [PriceBasis.RENT]: { label: '월세는 얼마까지 괜찮으세요?', unit: '만원 이하' },
};

export default function BudgetField({ basis, value, invalid, onChange }: Props) {
  const id = useId();
  const { label, unit } = COPY[basis];
  return (
    <Field>
      <FieldLabel htmlFor={id} className="text-[0.9375rem]">
        {label}
      </FieldLabel>
      <div className="relative">
        <Input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          placeholder="제한 없음"
          value={value}
          aria-invalid={invalid}
          aria-describedby={invalid ? `${id}-unit ${id}-error` : `${id}-unit`}
          onChange={({ currentTarget }) => onChange(currentTarget.value)}
          className="pr-24 text-lg font-bold"
        />
        <span
          id={`${id}-unit`}
          className="text-hub-muted pointer-events-none absolute inset-y-0 right-4 flex items-center"
        >
          {unit}
        </span>
      </div>
      <FieldError id={`${id}-error`}>{invalid && '숫자로 입력해 주세요.'}</FieldError>
    </Field>
  );
}
