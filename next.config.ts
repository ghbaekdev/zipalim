import type { NextConfig } from 'next';

import { housingArticles } from './entities/housing-articles/model/articles';

const nextConfig: NextConfig = {
  cacheComponents: true,
  // Vercel에서 요청 사이에 남지 않는 기본 메모리 캐시를 대신한다 (docs/state-management.md)
  cacheHandlers: { default: require.resolve('./cache-handlers/memory.mjs') },
  cacheLife: {
    // 목록 화면의 첫 HTML에 넣는 공고. 접수 상태가 날짜에 따라 바뀌므로 짧게 둔다.
    listPreview: { stale: 300, revalidate: 600, expire: 3600 },
  },
  // useMemo/useCallback 대신 컴파일러가 메모이제이션한다 (docs/conventions.md)
  reactCompiler: true,
  partialPrefetching: true,
  experimental: {
    // 동적 페이지도 한 번 받은 화면을 60초 동안 다시 쓴다. 탭을 오갈 때 서버에 다시 요청하지 않는다.
    // 서버 액션의 revalidatePath는 이 캐시도 함께 비운다.
    staleTimes: { dynamic: 60 },
  },
  // 대기 목록 주소가 실행 중에 읽는 Muse 작업 지시문
  outputFileTracingIncludes: {
    '/api/housing/muse/queue': ['./entities/housing-notices/data/muse-task.md'],
    '/api/housing/muse/daily': ['./entities/housing-notices/data/muse-daily.md'],
  },
  async headers() {
    // 서비스 워커를 고치면 다음 방문부터 바로 새 파일을 쓰게 한다.
    return [
      {
        source: '/:path*',
        headers: [
          // 다른 사이트가 이 사이트의 화면을 끼워 넣어 누르게 속이지 못하게 한다.
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
        ],
      },
      // 여기 값이 route handler가 정한 값을 덮으므로, 더 엄격한 값을 스스로 정하는 주소는 뺀다.
      {
        source: '/((?!api/).*)',
        headers: [{ key: 'Content-Security-Policy', value: "frame-ancestors 'self'" }],
      },
      {
        source: '/((?!auth/|my-page/withdrawal/).*)',
        headers: [{ key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' }],
      },
      {
        source: '/sw.js',
        headers: [{ key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' }],
      },
    ];
  },
  // 지도는 주택 공고 탭에서 공통 내비게이션으로 옮겼다. 예전 주소와 공유된 링크는 쿼리째 넘긴다.
  async redirects() {
    return [{ source: '/housing/map', destination: '/map', permanent: true }];
  },
  // 등록하지 않은 글 주소는 화면이 먼저 전송돼 200이 되므로, 없는 경로로 넘겨 404를 돌려준다.
  // cacheComponents에서는 dynamicParams = false를 쓸 수 없다.
  async rewrites() {
    const slugs = housingArticles.map(({ slug }) => slug).join('|');
    return {
      beforeFiles: [
        { source: `/articles/:slug((?!(?:${slugs})$)[^/]+)`, destination: '/articles/_/missing' },
      ],
    };
  },
  logging: {
    // 개발 서버가 서버 액션 인자(문의 이메일·내용 등)를 로그에 찍지 않게 한다.
    serverFunctions: false,
    incomingRequests: {
      ignore: [
        /\/auth\/callback(?:[/?]|$)/,
        /\/my-page\/withdrawal\/verify\/callback(?:[/?]|$)/,
        // 구독 주소의 토큰이 로그에 남지 않게 한다.
        /\/api\/calendar\//,
      ],
    },
  },
};

export default nextConfig;
