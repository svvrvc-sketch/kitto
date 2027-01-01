import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // A bare inbox shortcut can reopen the guest login screen on launch.
  // Leave in-app navigation, explicit inbox links and notifications alone.
  if (
    pathname === '/messages' &&
    !request.nextUrl.search &&
    request.headers.get('sec-fetch-mode') === 'navigate' &&
    request.headers.get('sec-fetch-site') === 'none' &&
    !request.headers.has('referer')
  ) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/messages'],
};
