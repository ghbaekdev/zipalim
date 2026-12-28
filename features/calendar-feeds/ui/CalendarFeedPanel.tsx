'use client';

import { useTransition } from 'react';

import { cn } from '@/shared/lib/cn';
import { trackEvent } from '@/shared/lib/trackEvent';
import Button from '@/shared/ui/Button';
import { useToast } from '@/shared/ui/ToastProvider';

import {
  connectCalendarFeed,
  disconnectCalendarFeed,
  reissueCalendarFeed,
} from '../model/feedActions';
import ConfirmAction from './ConfirmAction';

const notes = [
  '관심 공고를 바꾸면 캘린더에도 반영돼요. 구글 캘린더는 하루쯤 걸릴 수 있어요.',
  '네이버 캘린더는 PC에서 캘린더 만들기의 URL 추가에 주소를 붙여 넣어요.',
  '이 주소를 아는 사람은 내 관심 공고 일정을 볼 수 있어요.',
];

/** 연결하기 전에 보여주는, 캘린더에 들어갈 일정 */
const events = [
  { label: '접수', description: '접수 시작일과 마감일' },
  { label: '발표', description: '분양 공고의 당첨자 발표일' },
  { label: '계약', description: '분양 공고의 계약 일정' },
];

/** 어느 방법으로 추가했는지만 보낸다. 구독 주소에는 비밀 값이 있어 넣지 않는다. */
function trackCalendarAdd(app: 'apple' | 'google' | 'address') {
  trackEvent('calendar_app_add', { app });
}

/** 링크로 두면 GA가 외부 링크 클릭을 자동 수집하면서 비밀 값이 든 구독 주소까지 가져간다. */
function openGoogleCalendar(address: string) {
  trackCalendarAdd('google');
  window.open(address, '_blank', 'noopener,noreferrer');
}

const linkClass =
  'bg-hub-filter-blue-surface text-hub-blue-ink hover:bg-hub-filter-blue-hover focus-visible:outline-ring inline-flex min-h-12 cursor-pointer items-center justify-center rounded-xl px-4 font-bold focus-visible:outline-2 focus-visible:outline-offset-2 motion-safe:transition-colors';

type Props = {
  /** 연결 전이면 null, 불러오지 못했으면 undefined */
  links: { https: string; webcal: string; google: string } | null | undefined;
  /** 애플 캘린더가 있는 기기(아이폰·아이패드·맥)에서 열었는지. 다른 기기에서는 그 버튼이 아무 일도 하지 않는다. */
  appleCalendar: boolean;
};

export default function CalendarFeedPanel({ links, appleCalendar }: Props) {
  const toast = useToast();
  const [pending, startTransition] = useTransition();

  function run(action: () => Promise<string>, success: string, failure: string) {
    startTransition(async () => {
      const error = await action().catch(() => failure);
      toast(error ? { tone: 'error', message: error } : { tone: 'success', message: success });
    });
  }

  async function copyAddress(address: string) {
    try {
      await navigator.clipboard.writeText(address);
      trackCalendarAdd('address');
      toast({ tone: 'success', message: '주소를 복사했어요.' });
    } catch {
      toast({ tone: 'error', message: '주소를 복사하지 못했어요. 다시 시도해 주세요.' });
    }
  }

  return (
    <div id="calendar-feed" className={cn('scroll-mt-6', links !== undefined && 'hub-split')}>
      <section aria-labelledby="calendar-feed-title" className="hub-card p-5 sm:p-7">
        <h2 id="calendar-feed-title" className="text-lg font-bold">
          캘린더 연결
        </h2>
        {links === undefined ? (
          <p role="status" className="text-hub-muted mt-1 text-sm">
            캘린더 연결 상태를 불러오지 못했어요.
          </p>
        ) : (
          <p className="text-hub-muted mt-1 text-sm leading-relaxed">
            관심 공고의 접수·발표·계약 일정이 내 캘린더에 들어가요.
          </p>
        )}
        {links === undefined ? null : links === null ? (
          <Button
            type="button"
            variant="primary"
            pending={pending}
            onClick={() =>
              run(
                connectCalendarFeed,
                '캘린더를 연결했어요.',
                '캘린더를 연결하지 못했어요. 다시 시도해 주세요.',
              )
            }
            className="mt-4 min-h-13 w-full cursor-pointer rounded-[0.875rem] px-4 font-bold"
          >
            연결하기
          </Button>
        ) : (
          <div className={cn('mt-4 grid gap-2', appleCalendar && 'sm:grid-cols-2 lg:grid-cols-1')}>
            {appleCalendar && (
              <a
                href={links.webcal}
                onClick={() => trackCalendarAdd('apple')}
                className={linkClass}
              >
                애플 캘린더에 추가
              </a>
            )}
            <button
              type="button"
              onClick={() => openGoogleCalendar(links.google)}
              className={linkClass}
            >
              구글 캘린더에 추가
            </button>
          </div>
        )}
      </section>
      {links === null && (
        <section aria-labelledby="calendar-events-title" className="hub-card p-5 sm:p-7">
          <h2 id="calendar-events-title" className="mb-1 text-lg font-bold">
            연결하면 이런 일정이 들어가요
          </h2>
          <dl className="divide-hub-canvas divide-y">
            {events.map(({ label, description }) => (
              <div key={label} className="flex min-h-13 items-center gap-6 py-3">
                <dt className="font-semibold">{label}</dt>
                <dd className="text-hub-muted text-sm">{description}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      {links && (
        <section
          aria-labelledby="calendar-address-title"
          className="hub-card grid gap-3 p-5 sm:p-7"
        >
          <h2 id="calendar-address-title" className="text-lg font-bold">
            주소로 직접 연결
          </h2>
          <input
            type="text"
            readOnly
            aria-label="구독 주소"
            value={links.https}
            onFocus={(event) => event.currentTarget.select()}
            className="bg-hub-filter-surface focus-visible:outline-ring min-h-12 w-full min-w-0 rounded-xl px-4 text-sm focus-visible:outline-2 focus-visible:outline-offset-2"
          />
          <Button
            type="button"
            variant="secondary"
            onClick={() => copyAddress(links.https)}
            className="min-h-12 cursor-pointer rounded-xl px-4 font-bold"
          >
            주소 복사
          </Button>
          <ul className="text-hub-muted grid gap-1 text-sm leading-relaxed">
            {notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
          <div className="border-hub-canvas flex flex-wrap gap-x-4 border-t pt-3">
            <ConfirmAction
              title="주소를 다시 만들까요?"
              description="지금 주소는 바로 쓸 수 없게 돼요. 캘린더 앱에서 예전 구독을 지우고 다시 추가해 주세요."
              confirmLabel="다시 만들기"
              onConfirm={() =>
                run(
                  reissueCalendarFeed,
                  '주소를 다시 만들었어요.',
                  '주소를 다시 만들지 못했어요. 다시 시도해 주세요.',
                )
              }
            >
              <Button type="button" variant="reset" disabled={pending}>
                주소 다시 만들기
              </Button>
            </ConfirmAction>
            <ConfirmAction
              title="연결을 끊을까요?"
              description="캘린더 앱에 남은 구독은 직접 지워 주세요."
              confirmLabel="연결 끊기"
              onConfirm={() =>
                run(
                  disconnectCalendarFeed,
                  '연결을 끊었어요.',
                  '연결을 끊지 못했어요. 다시 시도해 주세요.',
                )
              }
            >
              <Button type="button" variant="reset" disabled={pending}>
                연결 끊기
              </Button>
            </ConfirmAction>
          </div>
        </section>
      )}
    </div>
  );
}
