import type { MetadataRoute } from 'next';

import { withdrawalStatusPath } from '@/features/account-withdrawals/lib/withdrawalPaths';

import { siteOrigin } from './_lib/seo';

/** 공유한 주소의 미리보기를 만드는 로봇. 지도에서 고른 공고도 `/map?notice=…`로 공유한다. */
const PREVIEW_BOTS = [
  'facebookexternalhit',
  'kakaotalk-scrap',
  'Twitterbot',
  'Slackbot-LinkExpanding',
  'Discordbot',
  'TelegramBot',
];

export default function robots(): MetadataRoute.Robots {
  const allow = ['/', `${withdrawalStatusPath}$`, `${withdrawalStatusPath}?`];
  // 공고마다 /login?next=… 주소가 달라 로봇이 공고 대신 로그인 화면을 돌지 않게 한다.
  const disallow = ['/api/', '/auth/', '/login', '/my-page'];
  return {
    rules: [
      // 가장 무거운 화면인 지도를 로봇이 공고마다 다시 열지 않게 한다. 이 주소들은 noindex이고 /map은 그대로 연다.
      { userAgent: '*', allow, disallow: [...disallow, '/map?'] },
      { userAgent: PREVIEW_BOTS, allow, disallow },
    ],
    sitemap: siteOrigin ? new URL('/sitemap.xml', siteOrigin).href : undefined,
  };
}
