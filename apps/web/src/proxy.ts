import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function proxy(request: NextRequest) {
  const hasSession = request.cookies.has('token') || request.cookies.has('refresh_token');
  if (!hasSession) {
    const url = new URL('/login', request.url);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}
export const config = {
  matcher: ['/admin/:path*', '/employee/:path*', '/users/:path*', '/dashboard/:path*', '/portal/:path*', '/superadmin/:path*', '/settings/:path*', '/change-password'],
};
