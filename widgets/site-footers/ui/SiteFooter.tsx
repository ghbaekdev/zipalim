import Link from 'next/link';

import { visibleArticles } from '@/entities/housing-articles/lib/listArticles';

import { brand } from '@/shared/lib/brand';
import ChannelSymbol from '@/shared/ui/ChannelSymbol';
import PolicyChangeLink from '@/shared/ui/PolicyChangeLink';

const linkClass = 'hover:text-hub-ink flex min-h-11 items-center';

/**
 * 모든 화면 아래에 놓이는 서비스 안내·약관 링크와 운영 정보.
 * 자체 틀을 쓰는 앱 화면(data-app-screen)과 화면을 꽉 채우는 지도(data-map-screen)에서는 빠진다.
 */
export default function SiteFooter() {
  return (
    <footer className="bg-hub-filter-surface text-hub-muted own-screen:hidden text-sm">
      <div className="hub-container pt-6 pb-[calc(2.5rem+var(--hub-tab-bar))] sm:pt-8">
        <PolicyChangeLink className={`${linkClass} text-hub-ink font-semibold`} />
        <nav aria-label="서비스 안내" className="flex flex-wrap gap-x-6">
          <Link href="/about" className={linkClass}>
            서비스 소개
          </Link>
          <Link href="/guide" className={linkClass}>
            이용 가이드
          </Link>
          {visibleArticles(false).length > 0 && (
            <Link href="/articles" className={linkClass}>
              청약 해설
            </Link>
          )}
          <Link href="/terms" className={linkClass}>
            이용약관
          </Link>
          <Link href="/privacy" className={`${linkClass} text-hub-ink font-semibold`}>
            개인정보처리방침
          </Link>
          <Link href="/contact" className={linkClass}>
            문의하기
          </Link>
        </nav>
        <p className="mt-3 max-w-[46rem] leading-relaxed">
          {brand.name}은 개인이 운영하는 독립 서비스예요. 주택 공급기관이나 청약 접수기관이 아니며,
          실제 신청은 각 공고에 안내된 공식 접수처에서 진행해요. 신청 전에 공고 원문을 꼭 확인해
          주세요.
        </p>
        <ul aria-label="소식 채널" className="mt-2 flex flex-wrap gap-x-5">
          {brand.channels.map(({ id, name, handle, url }) => (
            <li key={id} className="max-w-full">
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${brand.name} ${name} ${handle}`}
                className={`${linkClass} gap-1.5`}
              >
                <ChannelSymbol channelId={id} />
                <span className="min-w-0 break-all">{handle}</span>
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-2 flex flex-wrap gap-x-2 gap-y-1 text-[0.8125rem]">
          <span>© {brand.name}</span>
          <span aria-hidden="true">·</span>
          <span>운영 책임 {brand.operator}</span>
          <span aria-hidden="true">·</span>
          <a href={`mailto:${brand.contactEmail}`} className="hub-source-link">
            {brand.contactEmail}
          </a>
        </p>
      </div>
    </footer>
  );
}
