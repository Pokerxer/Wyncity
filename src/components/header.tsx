'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useAccount } from './auth/auth-provider';
import NavSearch from './nav-search';
import { useCart } from '@/store/hooks';

const links = [
  { href: '/', label: 'Home' },
  { href: '/shop', label: 'Shop' },
  { href: '/#occasions', label: 'Occasions' },
];

export default function Header() {
  const { count, ready, isOpen, openCart } = useCart();
  const { customer } = useAccount();
  const pathname = usePathname(),
    router = useRouter();
  function goAccount(event: React.MouseEvent<HTMLAnchorElement>) {
    setOpen(false);
    if (
      !customer &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.shiftKey &&
      !event.altKey
    ) {
      event.preventDefault();
      router.push(
        `/sign-in?next=${encodeURIComponent(window.location.pathname + window.location.search + window.location.hash)}`,
      );
    }
  }
  const [open, setOpen] = useState(false);
  const [hash, setHash] = useState('');
  const header = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const updateHash = () => setHash(window.location.hash);
    updateHash();
    setOpen(false);
    window.addEventListener('hashchange', updateHash);
    return () => window.removeEventListener('hashchange', updateHash);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    header.current?.querySelector<HTMLAnchorElement>('.nav-link')?.focus();
    const dismiss = (event: PointerEvent) => {
      if (!header.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        toggle.current?.focus();
      }
    };
    const desktop = window.matchMedia('(min-width: 701px)');
    const resize = () => {
      if (desktop.matches) {
        if (document.activeElement === toggle.current) {
          header.current
            ?.querySelector<HTMLAnchorElement>('.nav-link')
            ?.focus();
        }
        setOpen(false);
      }
    };
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('keydown', escape);
    desktop.addEventListener('change', resize);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('keydown', escape);
      desktop.removeEventListener('change', resize);
    };
  }, [open]);

  return (
    <header
      className="header ui-header"
      ref={header}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <div className="header-inner ui-header-inner">
        <Link
          href="/"
          className="wordmark ui-wordmark"
          aria-label="Wyn City home"
          onClick={() => {
            setOpen(false);
            setHash('');
          }}
        >
          WYN<span>CITY</span>
          <small>THE BOTTLE COLLECTION</small>
        </Link>
        <nav
          id="main-navigation"
          className={`main-navigation ui-main-navigation ${open ? ' is-open' : ''}`}
          aria-label="Main navigation"
        >
          <p className="menu-eyebrow ui-menu-eyebrow">
            FIND YOUR NEXT FAVOURITE
          </p>
          {links.map(({ href, label }) => {
            const active =
              href === '/shop'
                ? pathname === '/shop' || pathname.startsWith('/product/')
                : pathname === '/' && href === `/${hash}`;
            return (
              <Link
                key={href}
                href={href}
                className="nav-link ui-nav-link"
                aria-current={active ? (hash ? 'location' : 'page') : undefined}
                onClick={() => {
                  setOpen(false);
                  setHash(href.includes('#') ? href.slice(1) : '');
                }}
              >
                {label}
                <span className="menu-arrow ui-menu-arrow" aria-hidden="true">
                  ↗
                </span>
              </Link>
            );
          })}
          <Link
            href={
              customer
                ? '/account'
                : `/sign-in?next=${encodeURIComponent(pathname)}`
            }
            className="nav-link ui-nav-link ui-account-nav"
            onClick={goAccount}
          >
            {customer ? 'My account' : 'Sign in'}
            <span className="menu-arrow ui-menu-arrow" aria-hidden="true">
              ↗
            </span>
          </Link>
          <p className="menu-note ui-menu-note">Good company. Great bottles.</p>
        </nav>
        <div className="header-actions ui-header-actions">
          <Link
            href={
              customer
                ? '/account'
                : `/sign-in?next=${encodeURIComponent(pathname)}`
            }
            className="ui-account-link"
            aria-label={customer ? 'Your account' : 'Sign in'}
            onClick={goAccount}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              aria-hidden="true"
            >
              <circle cx="12" cy="8" r="3.5" />
              <path d="M5 21v-2a7 7 0 0 1 14 0v2" />
            </svg>
          </Link>
          <NavSearch onOpen={() => setOpen(false)} />
          <button
            type="button"
            className="cart-link ui-cart-link"
            disabled={!ready}
            aria-haspopup="dialog"
            aria-controls="cart-modal"
            aria-expanded={isOpen}
            onClick={() => {
              setOpen(false);
              openCart();
            }}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              aria-hidden="true"
            >
              <path d="M3 3h2l3 12h10l3-9H6M8 15l-1 3h12" />
              <circle cx="9" cy="21" r="1" />
              <circle cx="18" cy="21" r="1" />
            </svg>
            Cart <span className="cart-count ui-cart-count">{count}</span>
          </button>
          <button
            ref={toggle}
            className="menu-toggle ui-menu-toggle"
            type="button"
            aria-expanded={open}
            aria-controls="main-navigation"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen(!open)}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              aria-hidden="true"
            >
              {open ? (
                <path d="m6 6 12 12M6 18 18 6" />
              ) : (
                <path d="M4 7h16M4 12h16M4 17h16" />
              )}
            </svg>
          </button>
        </div>
      </div>
      <span className="sr-only ui-sr-only" role="status">
        {count} {count === 1 ? 'item' : 'items'} in your cart
      </span>
    </header>
  );
}
