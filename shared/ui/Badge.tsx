import { cva, type VariantProps } from 'class-variance-authority';
import type { ComponentProps } from 'react';

import { cn } from '@/shared/lib/cn';

const badgeVariants = cva('rounded-lg px-2 py-1 text-xs font-bold', {
  variants: {
    tone: {
      neutral: 'bg-hub-canvas text-hub-muted',
      blue: 'bg-hub-filter-blue-surface text-hub-blue-ink',
      amber: 'bg-hub-warning-surface text-hub-warning',
      new: 'bg-hub-filter-blue-surface text-hub-blue-ink rounded-md px-1.5 py-0.5 text-[0.6875rem] leading-4 tracking-wide',
    },
  },
  defaultVariants: { tone: 'neutral' },
});

type BadgeProps = ComponentProps<'span'> & VariantProps<typeof badgeVariants>;

export default function Badge({ className, tone, ...props }: BadgeProps) {
  return <span data-slot="badge" className={cn(badgeVariants({ tone }), className)} {...props} />;
}
