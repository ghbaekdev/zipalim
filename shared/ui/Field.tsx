import type { ComponentProps } from 'react';

import { cn } from '@/shared/lib/cn';

import Label from './Label';

/** 입력 하나와 그 라벨·설명·오류를 묶는다. 폼 라이브러리는 모르고 받은 글자만 그린다. */
export default function Field({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="field" className={cn('grid gap-2', className)} {...props} />;
}

export function FieldLabel({ className, ...props }: ComponentProps<typeof Label>) {
  return <Label className={cn('text-base font-semibold', className)} {...props} />;
}

export function FieldDescription({ className, ...props }: ComponentProps<'p'>) {
  return (
    <p
      data-slot="field-description"
      className={cn('text-hub-muted text-sm leading-relaxed', className)}
      {...props}
    />
  );
}

/** 오류가 없으면 아무것도 그리지 않는다. 입력의 aria-describedby에 같은 id를 넣는다. */
export function FieldError({ className, children, ...props }: ComponentProps<'p'>) {
  if (!children) return null;
  return (
    <p
      data-slot="field-error"
      className={cn('text-hub-danger text-sm font-medium', className)}
      {...props}
    >
      {children}
    </p>
  );
}
