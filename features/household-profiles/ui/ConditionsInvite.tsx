'use client';

import { X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Dialog } from 'radix-ui';
import { useEffect, useState, useTransition } from 'react';

import { cn } from '@/shared/lib/cn';
import { trackEvent } from '@/shared/lib/trackEvent';
import Button from '@/shared/ui/Button';

import type { ConditionsOrigin } from '../lib/conditionsOrigin';
import { inviteRegions } from '../lib/inviteRegions';
import { ConditionDraftIntent } from '../model/conditionDraftIntent';
import { getConditionsInvite } from '../model/getConditionsInvite';
import { updateConditionDraft } from '../model/updateConditionDraft';

type Props = {
  /** 첫 답을 담은 뒤 이어서 입력할 조건 입력 주소 */
  continuePath: string;
  /** 화면에 있는 공고마다의 "시·도|시·군·구" 목록. 공고가 많은 시·도를 고를 지역으로 보여준다. */
  noticeRegions: string[][];
  /** 권한 화면. 어느 화면에서 조건 입력을 시작하는지 기록한다. */
  origin: ConditionsOrigin;
  /** 스크롤이 거의 없는 화면은 이만큼 머문 뒤에도 권한다. */
  revealAfterMs?: number;
};

const DECLINED_KEY = 'zipalim:conditions-invite-declined';
/** 닫은 뒤 이 기간 동안은 어느 화면에서도 다시 권하지 않는다. */
const QUIET_MS = 7 * 24 * 60 * 60 * 1000;
/** 공고를 몇 줄 훑어본 뒤에 권한다. 들어오자마자 목록을 가리지 않는다. */
const REVEAL_AFTER = 480;

/** 저장소를 막아 둔 브라우저에서는 이번 방문 동안만 기억한다. */
let declined = false;

function hasDeclined() {
  try {
    return declined || Date.now() - Number(localStorage.getItem(DECLINED_KEY)) < QUIET_MS;
  } catch {
    return declined;
  }
}

function rememberDeclined() {
  declined = true;
  try {
    localStorage.setItem(DECLINED_KEY, String(Date.now()));
  } catch {
    // 저장하지 못해도 이번 방문에는 다시 권하지 않는다.
  }
}

/** 조건을 넣은 적 없는 비로그인 방문자에게 한 번 권한다. 첫 질문만 여기서 받고 나머지는 조건 입력 화면에서 잇는다. */
export default function ConditionsInvite({
  continuePath,
  noticeRegions,
  origin,
  revealAfterMs,
}: Props) {
  const router = useRouter();
  const { regions, more } = inviteRegions(noticeRegions);
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [requesting, setRequesting] = useState(false);
  // 초안을 담은 뒤 조건 입력 화면이 열릴 때까지 버튼을 막아 둔다.
  const [navigating, startNavigation] = useTransition();
  const pending = requesting || navigating;
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (hasDeclined()) return;
    let left = false;
    let timer: number | undefined;
    function stop() {
      window.removeEventListener('scroll', onScroll);
      window.clearTimeout(timer);
    }
    async function reveal() {
      stop();
      // 필터 창처럼 다른 창이 열려 있으면 그 위에 겹쳐 띄우지 않는다.
      if (document.querySelector('[role="dialog"]')) return;
      const invited = await getConditionsInvite().catch(() => false);
      if (!invited || left || hasDeclined()) return;
      trackEvent('conditions_invite_view', { origin });
      setOpen(true);
    }
    function onScroll() {
      if (window.scrollY >= REVEAL_AFTER) void reveal();
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    if (revealAfterMs) timer = window.setTimeout(() => void reveal(), revealAfterMs);
    return () => {
      left = true;
      stop();
    };
  }, [origin, revealAfterMs]);

  function close() {
    rememberDeclined();
    trackEvent('conditions_invite_dismiss', { origin });
    setOpen(false);
  }

  async function start() {
    const form = new FormData();
    for (const region of picked) form.append('desired_regions', region);
    setMessage('');
    setRequesting(true);
    try {
      const result = await updateConditionDraft(
        {
          intent: ConditionDraftIntent.NEXT,
          version: null,
          requestId: crypto.randomUUID(),
          step: 0,
          guest: true,
        },
        form,
      );
      // 다른 탭에서 이미 시작했거나 로그인했으면 조건 입력 화면이 최신 상태로 연다.
      if (result.error !== null && !result.conflict) {
        setMessage(result.error);
        return;
      }
      trackEvent('conditions_invite_next', { origin, regions: picked.length });
      startNavigation(() => router.push(continuePath));
    } catch {
      setMessage('답변을 담지 못했어요. 다시 시도해 주세요.');
    } finally {
      setRequesting(false);
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && !pending && close()}>
      <Dialog.Portal>
        <Dialog.Overlay className="hub-fade-in fixed inset-0 z-50 bg-[rgb(25_31_40/0.32)]" />
        <Dialog.Content
          // 닫기 버튼 대신 창에 포커스를 둬서 제목부터 읽게 한다.
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            (event.currentTarget as HTMLElement).focus();
          }}
          className="text-hub-ink hub-sheet-in md:hub-dialog-in fixed inset-x-0 bottom-0 z-50 grid gap-6 rounded-t-3xl bg-white px-5 pt-6 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-[0_-8px_32px_rgb(25_31_40/0.16)] outline-none md:inset-auto md:top-1/2 md:left-1/2 md:w-[26rem] md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-3xl md:p-7 md:shadow-[0_16px_48px_rgb(25_31_40/0.2)]"
        >
          <Dialog.Close
            aria-label="닫기"
            disabled={pending}
            className="text-hub-muted hover:bg-hub-filter-surface focus-visible:outline-ring absolute top-2 right-2 grid size-11 cursor-pointer place-items-center rounded-full focus-visible:outline-2"
          >
            <X aria-hidden="true" className="size-5" />
          </Dialog.Close>
          <div className="grid gap-2 pr-8">
            <Dialog.Title className="text-[1.375rem] leading-snug font-bold tracking-[-0.02em] text-balance">
              신청할 수 있는 공고만 골라 볼까요?
            </Dialog.Title>
            <Dialog.Description className="text-hub-muted text-[15px] leading-relaxed break-keep">
              몇 가지만 답하면 내 조건에 맞는 공고만 남겨요. 로그인 없이 이 브라우저에만 담아 둬요.
            </Dialog.Description>
          </div>
          <fieldset disabled={pending} className="grid min-w-0 gap-3">
            <legend className="mb-3 text-base font-bold">집을 어디에서 찾고 있나요?</legend>
            <div className={cn('grid gap-2', regions.length === 2 ? 'grid-cols-2' : 'grid-cols-3')}>
              {regions.map(({ value, label, count }) => {
                const pressed = picked.includes(value);
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={pressed}
                    onClick={() =>
                      setPicked(
                        pressed ? picked.filter((region) => region !== value) : [...picked, value],
                      )
                    }
                    className="group bg-hub-filter-surface hover:bg-hub-filter-hover focus-visible:outline-ring aria-pressed:bg-hub-filter-blue-surface aria-pressed:text-hub-filter-blue grid min-h-16 cursor-pointer place-content-center gap-0.5 rounded-xl px-1 text-center font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-default aria-pressed:font-bold aria-pressed:shadow-[inset_0_0_0_2px_var(--color-primary)] motion-safe:transition-colors"
                  >
                    {label}
                    <span className="text-hub-muted group-aria-pressed:text-hub-filter-blue text-xs font-medium tabular-nums">
                      공고 {count}건
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="text-hub-muted text-sm break-keep">
              여러 곳을 골라도 돼요.{more && ' 다른 지역은 조건을 확인할 때 고칠 수 있어요.'}
            </p>
          </fieldset>
          {message && (
            <p role="alert" className="text-hub-danger text-sm">
              {message}
            </p>
          )}
          <div className="grid gap-1">
            <Button
              type="button"
              variant="primary"
              className="min-h-13 cursor-pointer rounded-[0.875rem]"
              disabled={!picked.length}
              pending={pending}
              onClick={() => void start()}
            >
              {pending ? '담는 중…' : '다음'}
            </Button>
            <Dialog.Close
              disabled={pending}
              className="text-hub-muted hover:text-hub-ink focus-visible:outline-ring min-h-11 cursor-pointer rounded-md text-sm font-medium focus-visible:outline-2"
            >
              나중에 할게요
            </Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
