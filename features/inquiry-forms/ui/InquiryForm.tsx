'use client';

import { useId } from 'react';
import { Controller } from 'react-hook-form';

import {
  InquiryCategory,
  InquiryCategoryOptions,
} from '@/entities/inquiries/model/inquiryCategory';
import {
  INQUIRY_MESSAGE_MAX,
  inquiryMessageLength,
} from '@/entities/inquiries/model/inquirySchema';

import { cn } from '@/shared/lib/cn';
import Button from '@/shared/ui/Button';
import Checkbox from '@/shared/ui/Checkbox';
import Field, { FieldDescription, FieldError, FieldLabel } from '@/shared/ui/Field';
import Input from '@/shared/ui/Input';
import Select, { SelectItem } from '@/shared/ui/Select';
import Textarea from '@/shared/ui/Textarea';

import { useInquiryForm } from '../model/useInquiryForm';
import InquiryComplete from './InquiryComplete';
import InquiryError from './InquiryError';

const invalidClass = 'aria-invalid:border-hub-danger';

export default function InquiryForm() {
  const id = useId();
  const {
    control,
    register,
    category,
    message,
    isReady,
    isSubmitting,
    isComplete,
    submitError,
    handleSubmit,
    handleRestart,
  } = useInquiryForm();

  if (isComplete) return <InquiryComplete onRestart={handleRestart} />;

  return (
    // method: 스크립트가 뜨기 전에 제출돼도 이메일과 내용이 주소에 붙지 않게 한다.
    <form method="post" onSubmit={handleSubmit} noValidate className="grid gap-6">
      <Controller
        control={control}
        name="category"
        render={({ field, fieldState: { error } }) => (
          <Field>
            <FieldLabel htmlFor={`${id}-category`}>문의 유형</FieldLabel>
            <Select
              id={`${id}-category`}
              ref={field.ref}
              aria-label="문의 유형"
              aria-invalid={Boolean(error)}
              aria-describedby={error && `${id}-category-error`}
              value={field.value ?? ''}
              onValueChange={field.onChange}
              onBlur={field.onBlur}
              triggerLabel={field.value ? undefined : '유형을 골라 주세요'}
              className={cn(invalidClass, !field.value && 'text-hub-muted')}
            >
              {InquiryCategoryOptions.map(({ value, label }) => (
                <SelectItem key={value} value={value} className="min-h-11 text-base">
                  {label}
                </SelectItem>
              ))}
            </Select>
            <FieldError id={`${id}-category-error`}>{error?.message}</FieldError>
          </Field>
        )}
      />

      <Controller
        control={control}
        name="email"
        render={({ field, fieldState: { error } }) => (
          <Field>
            <FieldLabel htmlFor={`${id}-email`}>답변받을 이메일</FieldLabel>
            <Input
              {...field}
              id={`${id}-email`}
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="name@example.com"
              aria-invalid={Boolean(error)}
              aria-describedby={error && `${id}-email-error`}
              className={invalidClass}
            />
            <FieldError id={`${id}-email-error`}>{error?.message}</FieldError>
          </Field>
        )}
      />

      <Controller
        control={control}
        name="message"
        render={({ field, fieldState: { error } }) => (
          <Field>
            <FieldLabel htmlFor={`${id}-message`}>문의 내용</FieldLabel>
            <Textarea
              {...field}
              id={`${id}-message`}
              rows={7}
              aria-invalid={Boolean(error)}
              aria-describedby={`${error ? `${id}-message-error ` : ''}${id}-message-help`}
              className={invalidClass}
            />
            <FieldError id={`${id}-message-error`}>{error?.message}</FieldError>
            <FieldDescription
              id={`${id}-message-help`}
              className="flex items-start justify-between gap-4"
            >
              <span>
                {category === InquiryCategory.NOTICE_ERROR &&
                  '공고 이름이나 주소를 함께 적어 주세요. '}
                주민등록번호 같은 민감한 정보는 적지 마세요.
              </span>
              <span className="shrink-0 tabular-nums">
                {inquiryMessageLength(message).toLocaleString('ko-KR')}/
                {INQUIRY_MESSAGE_MAX.toLocaleString('ko-KR')}
              </span>
            </FieldDescription>
          </Field>
        )}
      />

      {/* 자동 입력 프로그램만 채우는 입력란. 화면, 키보드, 화면 낭독기에서 모두 뺀다. */}
      <div aria-hidden="true" className="sr-only">
        <input type="text" tabIndex={-1} autoComplete="off" {...register('website')} />
      </div>

      <Controller
        control={control}
        name="consent"
        render={({ field, fieldState: { error } }) => (
          <Field className="gap-1">
            <div className="flex min-h-11 items-center gap-3">
              <Checkbox
                id={`${id}-consent`}
                ref={field.ref}
                checked={field.value}
                onCheckedChange={(checked) => field.onChange(checked === true)}
                onBlur={field.onBlur}
                aria-invalid={Boolean(error)}
                aria-describedby={`${error ? `${id}-consent-error ` : ''}${id}-consent-help`}
                className={`size-5 ${invalidClass}`}
              />
              <FieldLabel
                htmlFor={`${id}-consent`}
                className="flex min-h-11 flex-1 cursor-pointer items-center"
              >
                개인정보 수집·이용에 동의해요 (필수)
              </FieldLabel>
            </div>
            <FieldDescription id={`${id}-consent-help`} className="pl-8">
              문의 유형, 이메일, 내용을 문의 확인과 답변에 쓰고 1년 뒤 삭제해요. 동의하지 않으면
              문의를 보낼 수 없어요.{' '}
              <a href="/privacy" target="_blank" className="hub-source-link">
                개인정보처리방침(새 창)
              </a>
            </FieldDescription>
            <FieldError id={`${id}-consent-error`} className="pl-8">
              {error?.message}
            </FieldError>
          </Field>
        )}
      />

      <div className="grid gap-3">
        {submitError && <InquiryError message={submitError} />}
        <Button
          variant="primary"
          type="submit"
          pending={isSubmitting}
          disabled={!isReady}
          className="min-h-13 w-full cursor-pointer rounded-[0.875rem] px-5"
        >
          {isSubmitting ? '보내는 중…' : '문의 보내기'}
        </Button>
      </div>
    </form>
  );
}
