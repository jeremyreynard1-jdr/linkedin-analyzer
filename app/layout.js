import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "Presence",
  description: "Professional brand intel based on LinkedIn profile & activity.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <nav className="border-b" style={{ borderColor: 'var(--border)' }}>
          <div className="max-w-3xl mx-auto px-6 py-5 flex items-center justify-between">
            <Link href="/" className="font-semibold tracking-tight" style={{ color: 'var(--foreground)', fontSize: '1.1rem', letterSpacing: '-0.02em' }}>
              Presence
            </Link>
            <div className="flex gap-8 text-sm">
              <Link href="/analyze" className="transition-colors" style={{ color: 'var(--muted)' }}>
                Analyze
              </Link>
              <Link href="/" className="transition-colors" style={{ color: 'var(--muted)' }}>
                People
              </Link>
              <Link href="/settings" className="transition-colors" style={{ color: 'var(--muted)' }}>
                Settings
              </Link>
            </div>
          </div>
        </nav>
        <main className="px-6 py-12">
          {children}
        </main>
      </body>
    </html>
  );
}
