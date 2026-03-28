import { NextResponse } from 'next/server';

export function middleware(request) {
  const password = process.env.AUTH_PASSWORD;

  // No password set = no auth required (local dev)
  if (!password) return NextResponse.next();

  // Skip auth for API routes that might be called programmatically
  // and for the login page itself
  if (request.nextUrl.pathname === '/api/auth') return NextResponse.next();

  // Check for auth cookie
  const authCookie = request.cookies.get('presence_auth')?.value;
  if (authCookie === password) return NextResponse.next();

  // Check for basic auth header (for API clients)
  const authHeader = request.headers.get('authorization');
  if (authHeader) {
    const encoded = authHeader.split(' ')[1];
    const decoded = atob(encoded || '');
    const pass = decoded.split(':')[1];
    if (pass === password) return NextResponse.next();
  }

  // Redirect to login page
  if (request.nextUrl.pathname !== '/login') {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
