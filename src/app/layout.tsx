import type { Metadata } from 'next';
import { Nunito_Sans, Rubik } from 'next/font/google';
import StoreProvider from '@/components/store-provider';
import AuthProvider from '@/components/auth/auth-provider';
import Header from '@/components/header';
import Footer from '@/components/footer';
import { isDemo } from '@/lib/drinks';
import './globals.css';

const heading = Rubik({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  display: 'swap',
  variable: '--font-heading',
});

const body = Nunito_Sans({
  subsets: ['latin'],
  weight: ['400', '600', '700'],
  display: 'swap',
  variable: '--font-body',
});

export const metadata: Metadata = {
  title: 'Wyn City | The bottle collection',
  description:
    'Explore the Wyn City collection of wine, spirits, champagne and alcohol-free drinks.',
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${heading.variable} ${body.variable}`}
    >
      <body>
        <StoreProvider
          key={isDemo() ? 'wyn-city-cart-demo' : 'wyn-city-cart-live'}
          storageKey={isDemo() ? 'wyn-city-cart-demo' : 'wyn-city-cart-live'}
        >
          <a className="skip-link ui-skip-link" href="#main">
            Skip to content
          </a>
          <div className="topbar ui-topbar">
            A bottle for the moment. A collection to make it yours.
          </div>
          <AuthProvider>
            <Header />
            <main id="main">{children}</main>
            <Footer demo={isDemo()} />
          </AuthProvider>
        </StoreProvider>
      </body>
    </html>
  );
}
