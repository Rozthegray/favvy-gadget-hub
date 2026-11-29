import type { Metadata } from 'next';
import { Inter, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['600', '700', '800'],
  variable: '--font-jakarta',
});

export const metadata: Metadata = {
  title: 'FavVY Gadgets Hub — Flagship Smartphones, Consoles & Tech',
  description:
    'Verified iPhones, Samsung Galaxy, PlayStation 5, MacBooks, Watches, and Audio with same-day Lagos dispatch.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${jakarta.variable}`}
    >
      <body
        suppressHydrationWarning
        className="font-sans antialiased bg-white text-[#0A0A0A] min-h-screen"
      >
        {children}
      </body>
    </html>
  );
}
