'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useId, useState, useTransition } from 'react';

import type { HouseholdProfile } from '@/entities/household-profiles/model/types';

import { loginPath } from '@/shared/lib/auth/loginPath';
import Button from '@/shared/ui/Button';
import FieldSet from '@/shared/ui/FieldSet';

import { conditionDifference } from '../lib/conditionDifference';
import { type ConditionPatch, conditionQuestions } from '../lib/conditionDraft';
import { GuestImportChoice } from '../model/guestImportChoice';
import { resolveGuestConditions } from '../model/resolveGuestConditions';
import ConditionAnswers from './ConditionAnswers';

type Props = {
  /** 로그인 전에 이 브라우저에서 적용한 조건. 없으면 작성하던 초안만 묻는다. */
  guest: HouseholdProfile | null;
  /** 계정에 이미 저장된 조건 */
  account: HouseholdProfile | null;
  /** 로그인 전에 작성하던 초안의 답 */
  draft: ConditionPatch | null;
  /** 답한 뒤 갈 주소 */
  next: string;
  /** 초안을 옮긴 뒤 이어서 작성할 주소 */
  resumePath: string;
};

type Result = Awaited<ReturnType<typeof resolveGuestConditions>>;

const optionClass =
  'hub-card has-focus-visible:outline-ring grid cursor-pointer gap-3 p-5 sm:px-7 has-checked:shadow-[inset_0_0_0_2px_var(--color-primary)] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 motion-safe:transition-shadow';

export default function GuestConditionsImport({ guest, account, draft, next, resumePath }: Props) {
  const router = useRouter();
  const name = useId();
  // 둘 다 있으면 직접 고른다. 남의 조건일 수 있어 미리 골라 두지 않는다.
  const choosing = Boolean(guest && account);
  const [picked, setPicked] = useState<GuestImportChoice | null>(null);
  const [requested, setRequested] = useState<GuestImportChoice | null>(null);
  const [state, setState] = useState<Result | null>(null);
  // 저장한 뒤 다음 화면이 열릴 때까지 버튼을 막아 두 번 보내지 않게 한다.
  const [navigating, startNavigation] = useTransition();
  const pending = requested !== null || navigating;

  async function resolve(choice: GuestImportChoice) {
    if (pending) return;
    setRequested(choice);
    try {
      const result = await resolveGuestConditions(choice);
      setState(result);
      if (result.error !== null) return;
      startNavigation(() => router.replace(result.resumed ? resumePath : next));
    } catch {
      setState({ error: '조건을 저장하지 못했어요. 다시 시도해 주세요.' });
    } finally {
      setRequested(null);
    }
  }

  const title = choosing
    ? '어느 조건을 사용할까요?'
    : guest
      ? '입력한 조건을 계정에 저장할까요?'
      : '입력하던 조건을 이어서 작성할까요?';
  const lead = choosing
    ? '로그인 전에 이 브라우저에서 입력한 조건과 계정에 저장된 조건이 달라요. 하나만 계정에 남아요.'
    : guest
      ? '로그인 전에 이 브라우저에서 입력한 조건이에요. 내가 입력한 내용이 맞는지 확인해 주세요.'
      : '로그인 전에 이 브라우저에서 작성하던 답변이에요. 내가 입력한 내용이 맞는지 확인해 주세요.';
  const options =
    guest && account
      ? [
          {
            choice: GuestImportChoice.IMPORT,
            label: '방금 입력한 조건',
            note: '이 브라우저 · 로그인 전',
            profile: guest,
            changes: conditionDifference(account, guest),
          },
          {
            choice: GuestImportChoice.DISCARD,
            label: '계정에 저장된 조건',
            note: '지금 계정에서 쓰는 조건',
            profile: account,
            changes: conditionDifference(guest, account),
          },
        ]
      : [];
  const importing = requested === GuestImportChoice.IMPORT || (navigating && !choosing);

  return (
    <form
      className="flex flex-1 flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        const choice = choosing ? picked : GuestImportChoice.IMPORT;
        if (choice) void resolve(choice);
      }}
    >
      <FieldSet
        disabled={pending || Boolean(state?.signedOut)}
        // 배치는 form에 맡긴다. fieldset은 안쪽 높이를 늘리지 못한다.
        className="contents"
      >
        <header className="-mx-4 flex h-14 items-center justify-end px-2">
          <Link
            href={next}
            className="text-hub-blue-ink hover:bg-hub-filter-hover focus-visible:outline-ring inline-flex min-h-11 items-center rounded-full px-3 text-sm font-semibold focus-visible:outline-2"
          >
            나중에 정하기
          </Link>
        </header>
        <div className="grid gap-5 pt-2">
          <div className="grid gap-2 px-1">
            <h1 className="text-[1.625rem] leading-snug font-extrabold tracking-[-0.03em] text-balance">
              {title}
            </h1>
            <p className="text-hub-muted leading-relaxed">{lead}</p>
          </div>
          {choosing ? (
            <div role="radiogroup" aria-label="사용할 조건" className="grid gap-3">
              {options.map(({ choice, label, note, profile, changes }) => (
                <label key={choice} className={optionClass}>
                  <span className="flex items-center gap-3">
                    <input
                      type="radio"
                      name={name}
                      value={choice}
                      checked={picked === choice}
                      onChange={() => setPicked(choice)}
                      className="accent-primary size-5 shrink-0"
                    />
                    <span className="grid">
                      <span className="text-[1.0625rem] font-bold">{label}</span>
                      <span className="text-hub-muted text-sm">{note}</span>
                    </span>
                  </span>
                  <ConditionAnswers
                    profile={profile}
                    changes={changes}
                    emptyLabel="두 조건의 답변이 같아요."
                  />
                </label>
              ))}
              <p className="text-hub-muted px-1 text-sm">서로 다른 답변만 보여 드려요.</p>
            </div>
          ) : guest ? (
            <div className="hub-card px-5 py-3 sm:px-7">
              <ConditionAnswers profile={guest} answeredOnly emptyLabel="입력한 조건 없음" />
            </div>
          ) : (
            <div className="hub-card px-5 py-3 sm:px-7">
              <ConditionAnswers
                profile={draft}
                steps={[...conditionQuestions.keys()]}
                changes={draft ?? {}}
                emptyLabel="입력한 답변 없음"
              />
            </div>
          )}
        </div>
        {state?.error && (
          <p role="alert" className="text-hub-danger text-sm">
            {state.error}
          </p>
        )}
        <div className="sticky bottom-0 z-10 -mx-4 mt-auto grid gap-2 rounded-t-[1.25rem] bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-1px_0_var(--color-hub-line)] md:bottom-4 md:mx-0 md:mb-4 md:rounded-3xl md:px-8 md:pt-4 md:pb-4 md:shadow-[0_0_0_1rem_var(--color-hub-canvas)]">
          {!choosing && (
            <p className="text-hub-muted text-sm">
              {guest ? '저장하지 않으면' : '지우면'} 이 브라우저에 담아 둔 답변은 사라져요.
            </p>
          )}
          <div className="flex items-center gap-2 md:justify-end">
            {!choosing && (
              <Button
                type="button"
                variant="secondary"
                className="min-h-13 shrink-0 rounded-[0.875rem] px-5 font-semibold enabled:cursor-pointer"
                pending={requested === GuestImportChoice.DISCARD}
                onClick={() => void resolve(GuestImportChoice.DISCARD)}
              >
                {guest ? '저장하지 않기' : '지우기'}
              </Button>
            )}
            <Button
              type="submit"
              variant="primary"
              className="min-h-13 w-full rounded-[0.875rem] px-6 enabled:cursor-pointer md:w-auto md:min-w-48"
              disabled={choosing && !picked}
              pending={choosing ? pending : importing}
            >
              {choosing
                ? pending
                  ? '저장 중…'
                  : picked === GuestImportChoice.IMPORT
                    ? '방금 입력한 조건으로 바꾸기'
                    : picked === GuestImportChoice.DISCARD
                      ? '계정 조건 그대로 사용'
                      : '사용할 조건을 골라 주세요'
                : importing
                  ? '저장 중…'
                  : guest
                    ? '계정에 저장'
                    : '이어서 작성'}
            </Button>
          </div>
        </div>
      </FieldSet>
      {state?.signedOut && (
        <Button
          asChild
          variant="secondary"
          className="mb-4 flex min-h-12 items-center justify-center rounded-[0.875rem] bg-white font-semibold"
        >
          <Link href={loginPath(next)}>다시 로그인</Link>
        </Button>
      )}
    </form>
  );
}
