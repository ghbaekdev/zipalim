'use client';

import { Bookmark, Check } from 'lucide-react';
import Link from 'next/link';
import { useActionState, useOptimistic } from 'react';

import { loginPath } from '@/shared/lib/auth/loginPath';
import { cn } from '@/shared/lib/cn';
import { NOTICE_SAVED_EVENT } from '@/shared/lib/noticeSavedEvent';
import { trackEvent } from '@/shared/lib/trackEvent';
import Button from '@/shared/ui/Button';
import { useToast } from '@/shared/ui/ToastProvider';

import { NoticeSaveIntent } from '../model/noticeSaveIntent';
import { setNoticeSaved } from '../model/setNoticeSaved';

type Props = {
  slug: string;
  saved: boolean;
  signedIn: boolean;
  compact?: boolean;
  /** 로그인 뒤 돌아올 경로. 기본값은 공고 상세다. */
  loginNext?: string;
  /** 저장을 다른 말로 권할 때 쓰는 글자. 책갈피 대신 저장한 뒤에만 체크를 붙인다. */
  label?: { save: string; saved: string };
  /** 놓이는 바탕에 맞춘 버튼 모양. 저장한 모양은 `data-saved:`로 준다. */
  className?: string;
};

export default function SaveNoticeButton({
  slug,
  saved,
  signedIn,
  compact,
  loginNext,
  label: customLabel,
  className,
}: Props) {
  const controlClass = cn(
    'inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-xl text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
    !compact && 'bg-hub-filter-surface px-4',
  );
  const toast = useToast();
  const [optimisticSaved, setOptimisticSaved] = useOptimistic(saved);
  const [, action, pending] = useActionState(async (_: null, form: FormData) => {
    const nextSaved = form.get('intent') === NoticeSaveIntent.SAVE;
    setOptimisticSaved(nextSaved);

    let error: string;
    try {
      error = await setNoticeSaved('', form);
    } catch {
      error = '관심 공고를 변경하지 못했어요. 다시 시도해 주세요.';
    }

    toast(
      error
        ? { tone: 'error', message: error }
        : {
            tone: 'success',
            message: nextSaved ? '관심 공고에 저장했어요.' : '관심 공고에서 해제했어요.',
          },
    );
    if (!error && nextSaved) window.dispatchEvent(new Event(NOTICE_SAVED_EVENT));
    return null;
  }, null);

  if (!signedIn) {
    return (
      <Link
        className={cn(
          controlClass,
          'text-hub-muted hover:bg-hub-filter-hover hover:text-hub-accent',
          className,
        )}
        href={loginPath(loginNext ?? `/housing/${slug}`)}
        onClick={() => trackEvent('save_login_click', { notice: slug })}
        aria-label={customLabel ? `로그인하고 ${customLabel.save}` : '로그인하고 관심 공고 저장'}
        title={customLabel ? undefined : '로그인하고 저장'}
      >
        {!customLabel && <Bookmark size={18} aria-hidden="true" />}
        {!compact && (customLabel?.save ?? '로그인하고 저장')}
      </Link>
    );
  }

  const label = optimisticSaved ? '관심 공고 저장 해제' : '관심 공고 저장';
  const accessibleName = compact
    ? '관심 공고'
    : customLabel
      ? optimisticSaved
        ? `${customLabel.saved}. 누르면 저장을 해제해요.`
        : customLabel.save
      : label;
  return (
    <form action={action}>
      <input type="hidden" name="slug" value={slug} />
      <input
        type="hidden"
        name="intent"
        value={saved ? NoticeSaveIntent.REMOVE : NoticeSaveIntent.SAVE}
      />
      <Button
        className={cn(
          controlClass,
          optimisticSaved
            ? // 아이콘만 있는 버튼은 채운 책갈피로 저장 상태를 보여준다.
              cn(
                'text-hub-accent',
                compact ? 'hover:bg-hub-filter-surface' : 'bg-hub-filter-blue-surface',
              )
            : 'text-hub-muted hover:bg-hub-filter-hover hover:text-hub-accent',
          className,
        )}
        type="submit"
        disabled={pending}
        data-saved={optimisticSaved || undefined}
        // 글자가 바뀌는 버튼에는 눌림 상태를 함께 쓰지 않는다.
        aria-pressed={compact ? optimisticSaved : undefined}
        aria-label={accessibleName}
        title={compact ? label : undefined}
      >
        {customLabel ? (
          optimisticSaved && <Check size={18} aria-hidden="true" />
        ) : (
          <Bookmark
            size={18}
            className={optimisticSaved ? 'fill-current' : undefined}
            aria-hidden="true"
          />
        )}
        {!compact &&
          (optimisticSaved
            ? (customLabel?.saved ?? '저장 해제')
            : (customLabel?.save ?? '관심 공고 저장'))}
      </Button>
    </form>
  );
}
