import type { MetadataRoute } from 'next';

import { withdrawalStatusPath } from '@/features/account-withdrawals/lib/withdrawalPaths';

import { siteOrigin } from './_lib/seo';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: ['/', `${withdrawalStatusPath}$`, `${withdrawalStatusPath}?`],
      // 공고마다 /login?next=… 주소가 달라 로봇이 공고 대신 로그인 화면을 돌지 않게 한다.
      disallow: ['/api/', '/auth/', '/login', '/my-page'],
    },
    sitemap: siteOrigin ? new URL('/sitemap.xml', siteOrigin).href : undefined,
  };
}
