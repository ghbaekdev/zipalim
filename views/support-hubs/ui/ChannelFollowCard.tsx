import { ArrowUpRight } from 'lucide-react';

import { brand } from '@/shared/lib/brand';
import ChannelSymbol from '@/shared/ui/ChannelSymbol';

/** 홈에서 공식 소식 채널로 안내한다. 채널마다 카드 한 장씩 놓인다. */
export default function ChannelFollowCard() {
  return (
    <section aria-label="소식 채널" className="grid gap-3 sm:gap-4 lg:grid-cols-2">
      {brand.channels.map(({ id, handle, action, invite, url }) => (
        <a
          key={id}
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="hub-card hover:bg-hub-card-hover flex items-center gap-3.5 p-4 motion-safe:transition-colors sm:px-6 sm:py-5"
        >
          <span className="bg-hub-canvas text-hub-ink grid size-11 shrink-0 place-items-center rounded-full">
            <ChannelSymbol channelId={id} className="size-5.5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block leading-snug font-bold tracking-tight">{invite}</span>
            <span className="text-hub-subtle mt-0.5 block text-sm">
              {handle} {action}
            </span>
          </span>
          <ArrowUpRight aria-hidden="true" className="text-hub-subtle size-5 shrink-0" />
        </a>
      ))}
    </section>
  );
}
