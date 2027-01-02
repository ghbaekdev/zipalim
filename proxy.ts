import { type NextRequest, NextResponse } from 'next/server';

import { getAuthSiteUrl } from '@/shared/lib/supabase/authSiteUrl';
import { createAuthClient } from '@/shared/lib/supabase/createAuthClient';

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabase = createAuthClient(
    {
      getAll: () => request.cookies.getAll(),
      setAll(cookies, headers) {
        for (const { name, value } of cookies) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookies) {
          response.cookies.set(name, value, options);
        }
        for (const [name, value] of Object.entries(headers)) {
          response.headers.set(name, value);
        }
      },
    },
    getAuthSiteUrl()?.protocol === 'https:',
  );

  await supabase?.auth.getClaims();
  return response;
}

export const config = {
  // 상단 메뉴가 모든 화면에서 로그인을 확인하며 세션을 새로 받을 수 있다. 서버 컴포넌트는 쿠키를 쓰지 못하므로
  // 여기를 거치지 않은 화면에서는 새 세션이 버려져 로그인이 풀린다. 그래서 화면 주소는 모두 거친다.
  // 세션을 쓰지 않거나 스스로 쿠키를 쓰는 /api·/auth와 확장자가 있는 파일만 뺀다.
  matcher: ['/((?!api/|auth/|_next/|_vercel/|.*\\.).*)', '/api/alerts/device'],
};
