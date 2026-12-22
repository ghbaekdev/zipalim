import { useId } from 'react';

import Field, { FieldError, FieldLabel } from '@/shared/ui/Field';
import Input from '@/shared/ui/Input';

type Props = {
  label: string;
  placeholder: string;
  value: string;
  /** 없으면 정상 */
  error?: string;
  inputMode: 'numeric' | 'decimal';
  onChange: (text: string) => void;
};

/** 계산기의 숫자 입력 한 칸 */
export default function NumberField({
  label,
  placeholder,
  value,
  error,
  inputMode,
  onChange,
}: Props) {
  const id = useId();
  return (
    <Field className="content-start">
      <FieldLabel htmlFor={id} className="text-[0.9375rem]">
        {label}
      </FieldLabel>
      <Input
        id={id}
        inputMode={inputMode}
        autoComplete="off"
        placeholder={placeholder}
        value={value}
        aria-invalid={Boolean(error)}
        aria-describedby={error && `${id}-error`}
        onChange={({ currentTarget }) => onChange(currentTarget.value)}
      />
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </Field>
  );
}
