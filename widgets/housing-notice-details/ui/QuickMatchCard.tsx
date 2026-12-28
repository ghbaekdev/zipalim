'use client';

import Link from 'next/link';
import { type FormEvent, type ReactNode, useEffect, useRef, useState } from 'react';

import { MatchTone } from '@/entities/housing-notices/model/noticeMatch';

import { cn } from '@/shared/lib/cn';
import { trackEvent } from '@/shared/lib/trackEvent';
import Button from '@/shared/ui/Button';
import Input from '@/shared/ui/Input';

import { withSubjectParticle } from '../lib/withSubjectParticle';
import { quickChoices, QuickQuestion } from '../model/quickMatch';
import type { QuickAnswers, QuickResult, QuickStep } from '../model/quickMatch';
import { useQuickMatch } from '../model/useQuickMatch';
import MatchRow from './MatchRow';

type Props = {
  slug: string;
  /** 이 공고에 더 필요한 첫 질문. 물을 것이 없으면 null */
  first: QuickStep | null;
  conditionPath: string;
  supplier: string;
  /** 맞지 않을 때 권하는 다른 공고 목록 */
  others: { href: string; label: string };
  className?: string;
  /** 물을 것이 없을 때 대신 보여줄 내용 */
  children?: ReactNode;
};

const optionClass =
  'min-h-12 cursor-pointer rounded-xl px-2 text-[0.9375rem] font-bold disabled:cursor-wait disabled:opacity-60';
const quietClass =
  'text-hub-muted hover:text-hub-ink focus-visible:outline-ring min-h-11 cursor-pointer text-sm font-semibold focus-visible:outline-2 disabled:cursor-wait';

/** 조건을 입력하지 않은 사람에게 이 공고에 필요한 것만 묻고 바로 결과를 보여준다. */
export default function QuickMatchCard({
  slug,
  first,
  conditionPath,
  supplier,
  others,
  className,
  children,
}: Props) {
  const quick = useQuickMatch(slug, first);
  const { step, position, result, saved, error, pending } = quick;
  const card = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const viewed = useRef(false);
  const moved = useRef(false);
  const count = first?.remaining;

  // 숨겨진 자리에 있거나 아직 내려오지 않았으면 본 것으로 세지 않는다.
  useEffect(() => {
    if (!card.current || count === undefined || viewed.current) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || viewed.current) return;
      viewed.current = true;
      observer.disconnect();
      trackEvent('quick_match_view', { questions: count });
    });
    observer.observe(card.current);
    return () => observer.disconnect();
  }, [count]);

  const tone = result?.tone;
  useEffect(() => {
    if (tone) trackEvent('quick_match_result', { tone });
  }, [tone]);

  // 누른 버튼이 사라지므로 새 질문이나 결과로 포커스를 옮긴다.
  useEffect(() => {
    if (moved.current) heading.current?.focus({ preventScroll: true });
  }, [position, result]);

  // 넓은 화면은 답을 저장하면 이 자리가 비교 결과 카드로 바뀐다. 키보드로 읽던 위치를 그 카드로 잇는다.
  useEffect(
    () => () => {
      if (!moved.current) return;
      requestAnimationFrame(() => {
        const next = document.getElementById('housing-match');
        if (!next || document.activeElement !== document.body) return;
        next.tabIndex = -1;
        next.focus({ preventScroll: true });
      });
    },
    [],
  );

  function move(action: () => void) {
    moved.current = true;
    action();
  }

  if (!result && !step) return children;
  return (
    <section ref={card} aria-label="나와 맞는 공고인지 확인하기" className={className}>
      {result ? (
        <Result
          result={result}
          heading={heading}
          conditionPath={conditionPath}
          supplier={supplier}
          others={others}
        />
      ) : (
        step && (
          <>
            <div className="flex min-h-6 items-center justify-between">
              <p className="text-hub-blue-ink text-sm font-bold">
                나와 맞는 공고일까요?{' '}
                <span className="tabular-nums">
                  {position}/{position + step.remaining - 1}
                </span>
              </p>
              {position > 1 && (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => move(quick.back)}
                  className={cn(quietClass, '-my-3 px-1')}
                >
                  이전
                </button>
              )}
            </div>
            <Question
              key={step.question}
              question={step.question}
              heading={heading}
              pending={pending}
              onAnswer={(value) => move(() => quick.answer(step.question, value))}
            />
            {position === 1 && (
              <p className="text-hub-muted mt-2 text-sm">
                {step.remaining > 1 ? `최대 ${step.remaining}개만 물어봐요. ` : ''}로그인하지 않아도
                돼요.
              </p>
            )}
          </>
        )
      )}
      <p role="status" className="text-hub-urgent-ink text-sm font-semibold not-empty:mt-2">
        {error || (result && !saved && '답을 저장하지 못했어요.')}
      </p>
      {result && (
        <div className="mt-1 flex gap-4">
          {!saved && (
            <button
              type="button"
              disabled={pending}
              onClick={quick.retrySave}
              className={quietClass}
            >
              다시 저장하기
            </button>
          )}
          <button
            type="button"
            disabled={pending}
            onClick={() => move(quick.restart)}
            className={quietClass}
          >
            처음부터 다시 답하기
          </button>
        </div>
      )}
    </section>
  );
}

type QuestionProps = {
  question: QuickQuestion;
  heading: React.RefObject<HTMLHeadingElement | null>;
  pending: boolean;
  onAnswer: (value: NonNullable<QuickAnswers[QuickQuestion]>) => void;
};

function Question({ question, heading, pending, onAnswer }: QuestionProps) {
  if (question === QuickQuestion.AGE)
    return <BirthYearQuestion heading={heading} pending={pending} onAnswer={onAnswer} />;
  const { title, hint, options } = quickChoices[question];
  return (
    <>
      <QuestionTitle heading={heading}>{title}</QuestionTitle>
      <div
        role="group"
        aria-label={title}
        className={cn('mt-3 grid gap-2', options.length === 4 ? 'grid-cols-2' : 'grid-cols-3')}
      >
        {options.map(({ value, label }) => (
          <Button
            key={value}
            type="button"
            variant="secondary"
            disabled={pending}
            onClick={() => onAnswer(value)}
            className={optionClass}
          >
            {label}
          </Button>
        ))}
      </div>
      {hint && <p className="text-hub-muted mt-2 text-sm leading-normal">{hint}</p>}
    </>
  );
}

function BirthYearQuestion({ heading, pending, onAnswer }: Omit<QuestionProps, 'question'>) {
  const [year, setYear] = useState('');
  const [invalid, setInvalid] = useState(false);

  function submit(event: FormEvent) {
    event.preventDefault();
    const value = Number(year);
    const valid = /^\d{4}$/.test(year) && value >= 1900 && value <= new Date().getFullYear();
    setInvalid(!valid);
    if (valid) onAnswer(value);
  }

  return (
    <form onSubmit={submit} noValidate>
      <QuestionTitle heading={heading}>언제 태어났나요?</QuestionTitle>
      <div className="mt-3 grid grid-cols-[minmax(0,1fr)_6rem] gap-2">
        <Input
          inputMode="numeric"
          autoComplete="bday-year"
          maxLength={4}
          aria-label="태어난 해"
          aria-invalid={invalid}
          aria-describedby="quick-birth-year-error"
          placeholder="예: 1996"
          value={year}
          onChange={({ currentTarget }) => {
            setYear(currentTarget.value.replace(/\D/g, ''));
            setInvalid(false);
          }}
        />
        <Button type="submit" variant="primary" pending={pending} className="min-h-12 rounded-xl">
          다음
        </Button>
      </div>
      <p
        id="quick-birth-year-error"
        role="status"
        className="text-hub-urgent-ink text-sm not-empty:mt-2"
      >
        {invalid && '태어난 해를 네 자리로 입력해 주세요.'}
      </p>
    </form>
  );
}

function QuestionTitle({
  heading,
  children,
}: Pick<QuestionProps, 'heading'> & { children: ReactNode }) {
  return (
    <h2
      ref={heading}
      tabIndex={-1}
      className="mt-1 text-lg leading-snug font-extrabold tracking-tight outline-none"
    >
      {children}
    </h2>
  );
}

type ResultProps = Pick<Props, 'conditionPath' | 'supplier' | 'others'> & {
  result: QuickResult;
  heading: QuestionProps['heading'];
};

const actionClass = 'inline-flex min-h-12 w-full items-center justify-center rounded-xl px-4';

function Result({ result, heading, conditionPath, supplier, others }: ResultProps) {
  const { tone, title, description, items, hasMore } = result;
  const blocked = tone === MatchTone.BLOCKED;
  return (
    <>
      <div
        className={cn(
          'rounded-2xl p-4.5',
          blocked ? 'bg-hub-ink text-white' : 'bg-hub-filter-blue-surface',
        )}
      >
        <h2
          ref={heading}
          tabIndex={-1}
          className="text-xl leading-snug font-extrabold tracking-tight outline-none"
        >
          {title}
        </h2>
        <p className={cn('mt-1 text-[0.9375rem] leading-normal', !blocked && 'text-hub-muted')}>
          {description}
        </p>
        {blocked ? (
          <Link
            href={others.href}
            className={cn(actionClass, 'text-hub-blue-ink mt-3.5 bg-white font-bold')}
          >
            {others.label}
          </Link>
        ) : (
          hasMore && (
            <Button asChild variant="primary" className={cn(actionClass, 'mt-3.5')}>
              <Link href={conditionPath} onClick={() => trackEvent('quick_match_more')}>
                남은 조건 입력하기
              </Link>
            </Button>
          )
        )}
      </div>
      {items.length > 0 && (
        <ul className="divide-hub-canvas mt-1 divide-y">
          {items.map((item) => (
            <MatchRow key={item.label} item={item} />
          ))}
        </ul>
      )}
      <p className="text-hub-muted mt-2 text-sm leading-normal">
        답한 내용으로 미리 본 결과예요. 최종 자격은 {withSubjectParticle(supplier || '공급기관')}{' '}
        판단해요.
      </p>
    </>
  );
}
