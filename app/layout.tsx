import type { Metadata, Viewport } from 'next';
import { Suspense } from 'react';

import SiteFooter from '@/widgets/site-footers/ui/SiteFooter';
import SiteNavigation from '@/widgets/site-navigation/ui/SiteNavigation';
import SiteNavigationVisibility from '@/widgets/site-navigation/ui/SiteNavigationVisibility';

import AlertOffer from '@/features/push-alerts/ui/AlertOffer';
import PushOwnerCheck from '@/features/push-alerts/ui/PushOwnerCheck';

import { brand } from '@/shared/lib/brand';
import JsonLd from '@/shared/ui/JsonLd';
import ToastProvider from '@/shared/ui/ToastProvider';

import {
  shareImages,
  siteDescription,
  siteJsonLd,
  siteName,
  siteOrigin,
  siteTitle,
} from './_lib/seo';
import './fonts/pretendard/pretendardvariable-dynamic-subset.css';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: siteOrigin ? new URL(siteOrigin) : undefined,
  title: { default: siteTitle, template: `%s | ${siteName}` },
  description: siteDescription,
  applicationName: siteName,
  appleWebApp: { capable: true, title: siteName, statusBarStyle: 'default' },
  openGraph: {
    title: siteTitle,
    description: siteDescription,
    siteName,
    locale: 'ko_KR',
    type: 'website',
    images: shareImages,
  },
  verification: {
    other: { 'naver-site-verification': '7d4801ec6dded9afa61277ca3a06b44c4dc3ea84' },
  },
};

export const viewport: Viewport = {
  themeColor: brand.themeColor,
  // 탭 바와 시트가 쓰는 env(safe-area-inset-*)는 cover일 때만 값을 갖는다.
  viewportFit: 'cover',
};

const GA_MEASUREMENT_ID = 'G-6PKY1V2DWN';

export default function RootLayout({ children }: LayoutProps<'/'>) {
  const structuredData = siteJsonLd();
  return (
    <html lang="ko" className="h-full antialiased">
      <head>
        <script
          // 애드센스가 하이드레이션 전에 <head>에 스크립트를 끼우면 React가 이 태그를 그 스크립트와 비교해 경고한다.
          suppressHydrationWarning
          dangerouslySetInnerHTML={{
            __html: `
              window.dataLayer = window.dataLayer || [];
              function gtag() { window.dataLayer.push(arguments); }
              gtag('js', new Date());
              gtag('config', '${GA_MEASUREMENT_ID}');
            `,
          }}
        />
        <script async src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`} />
        {/* 애드센스 심사용으로 스크립트만 켜 둔다. 광고 칸은 승인 뒤 shared/ui/AdSlot.tsx의 주석을 풀어 켠다. */}
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1790049072585669"
          crossOrigin="anonymous"
        />
      </head>
      <body className="flex min-h-full flex-col">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-3"
        >
          본문으로 건너뛰기
        </a>
        {/* 주소가 요청 때 정해지는 화면은 내비게이션을 먼저 보여준다. */}
        <Suspense fallback={<SiteNavigation />}>
          <SiteNavigationVisibility>
            <SiteNavigation />
          </SiteNavigationVisibility>
        </Suspense>
        <ToastProvider>
          <div id="main-content" tabIndex={-1} className="flex flex-1 flex-col">
            {children}
          </div>
          <AlertOffer />
        </ToastProvider>
        <SiteFooter />
        <PushOwnerCheck />
        {structuredData && <JsonLd data={structuredData} />}
      </body>
    </html>
  );
}
