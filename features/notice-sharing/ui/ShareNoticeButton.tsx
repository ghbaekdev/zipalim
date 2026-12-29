'use client';

import { Link2, Share } from 'lucide-react';
import { Popover } from 'radix-ui';
import { useState } from 'react';

import { brand } from '@/shared/lib/brand';
import { cn } from '@/shared/lib/cn';
import { type KakaoShareSdk, loadKakaoShare } from '@/shared/lib/kakao/loadKakaoShare';
import { trackEvent } from '@/shared/lib/trackEvent';
import { withUtm } from '@/shared/lib/withUtm';
import Button from '@/shared/ui/Button';
import KakaoSymbol from '@/shared/ui/KakaoSymbol';
import { useToast } from '@/shared/ui/ToastProvider';

import { kakaoNoticeCard } from '../lib/kakaoNoticeCard';

type Props = {
  title: string;
  /** 화면에 보이는 신청 기간. 모르면 비운다. */
  period?: string | null;
  /** 받는 사람이 열 경로. 보던 사람의 검색 조건은 담지 않는다. */
  path: string;
  /** 카카오 JavaScript 키. 없으면 카카오톡 항목을 뺀다. */
  appKey?: string;
  /** 아이콘만 보여준다. */
  compact?: boolean;
};

const itemClass =
  'hover:bg-hub-row-hover flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 text-left text-sm font-semibold focus-visible:-outline-offset-2 disabled:cursor-wait disabled:opacity-50';

/** 휴대폰·태블릿만 기본 공유창을 쓴다. 데스크탑은 브라우저마다 지원이 달라 메뉴를 연다. */
const usesShareSheet = () =>
  typeof navigator.share === 'function' && window.matchMedia('(pointer: coarse)').matches;

type ShareMethod = 'share_sheet' | 'kakao' | 'copy_link';

/** 어느 방법으로 공유했는지만 보낸다. 카카오톡은 공유창을 연 것까지만 알 수 있다. */
function trackShare(method: ShareMethod) {
  trackEvent('share', { method });
}

/** 공고 공유. 모바일은 기본 공유창, 그 밖에는 카카오톡·링크 복사 메뉴를 연다. */
export default function ShareNoticeButton({ title, period, path, appKey, compact }: Props) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [kakaoLoading, setKakaoLoading] = useState(false);
  const [kakao, setKakao] = useState<KakaoShareSdk | null>(null);

  /** 받은 사람이 열면 어느 방법으로 공유한 링크인지 GA에 남는다. */
  const shareUrl = (method: ShareMethod) =>
    withUtm(new URL(path, window.location.origin).href, { source: 'share', medium: method });

  function changeOpen(next: boolean) {
    if (next && usesShareSheet()) {
      void openShareSheet();
      return;
    }
    setOpen(next);
    // 누른 뒤에 받으면 새 창이 막힐 수 있어 메뉴를 열 때 미리 받아 둔다.
    if (next && appKey && !kakao) void prepareKakao(appKey);
  }

  async function openShareSheet() {
    try {
      await navigator.share({ title, url: shareUrl('share_sheet') });
      trackShare('share_sheet');
    } catch (error) {
      // 공유창을 그냥 닫았다.
      if (error instanceof DOMException && error.name === 'AbortError') return;
      toast({ tone: 'error', message: '공유창을 열지 못했어요. 다시 시도해 주세요.' });
    }
  }

  async function prepareKakao(key: string) {
    setKakaoLoading(true);
    // 실패하면 항목을 눌렀을 때 알린다. 링크 복사만 쓰는 사람에게는 알리지 않는다.
    setKakao(await loadKakaoShare(key).catch(() => null));
    setKakaoLoading(false);
  }

  function shareToKakao() {
    setOpen(false);
    try {
      if (!kakao) throw new Error('카카오 공유 SDK가 없어요');
      kakao.Share.sendDefault(
        kakaoNoticeCard({
          title,
          period,
          url: shareUrl('kakao'),
          imageUrl: new URL(brand.shareImage, window.location.origin).href,
        }),
      );
      trackShare('kakao');
    } catch {
      toast({
        tone: 'error',
        message: '카카오톡 공유를 열지 못했어요. 링크 복사를 이용해 주세요.',
      });
    }
  }

  async function copyLink() {
    setOpen(false);
    try {
      await navigator.clipboard.writeText(shareUrl('copy_link'));
      trackShare('copy_link');
      toast({ tone: 'success', message: '링크를 복사했어요.' });
    } catch {
      toast({
        tone: 'error',
        message: '링크를 복사하지 못했어요. 다시 시도해 주세요.',
      });
    }
  }

  return (
    <Popover.Root open={open} onOpenChange={changeOpen}>
      <Popover.Trigger asChild>
        <Button
          type="button"
          aria-label="공고 공유"
          title={compact ? '공고 공유' : undefined}
          className={cn(
            'text-hub-muted hover:bg-hub-filter-hover hover:text-hub-ink inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-xl text-sm font-semibold',
            !compact && 'bg-hub-filter-surface px-4',
          )}
        >
          <Share aria-hidden="true" size={18} />
          {!compact && '공유'}
        </Button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={4}
          collisionPadding={8}
          aria-label="공고 공유"
          className="border-hub-line text-hub-ink z-50 w-52 rounded-2xl border bg-white p-1.5 shadow-[0_8px_24px_rgb(25_31_40/0.1)]"
        >
          {appKey && (
            <Button
              type="button"
              className={itemClass}
              disabled={kakaoLoading}
              onClick={shareToKakao}
            >
              <KakaoSymbol className="size-4.5" />
              카카오톡으로 보내기
            </Button>
          )}
          <Button type="button" className={itemClass} onClick={copyLink}>
            <Link2 aria-hidden="true" size={18} />
            링크 복사
          </Button>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
