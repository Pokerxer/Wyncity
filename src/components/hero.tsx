'use client';
import { useCallback, useRef, useState, useSyncExternalStore } from 'react';
import type { HeroBanner } from '@/lib/banners';
import BannerMedia from './banner-media';
import { useBannerAutoplay } from './use-banner-autoplay';

function subscribeViewport(callback: () => void) {
  const mobile = window.matchMedia('(max-width: 700px)');
  const tablet = window.matchMedia('(max-width: 1023px)');
  mobile.addEventListener('change', callback);
  tablet.addEventListener('change', callback);
  return () => {
    mobile.removeEventListener('change', callback);
    tablet.removeEventListener('change', callback);
  };
}
function getDevice(): 'mobile' | 'tablet' | 'desktop' {
  return window.innerWidth <= 700 ? 'mobile' : window.innerWidth < 1024 ? 'tablet' : 'desktop';
}
const getServerDevice = () => 'desktop' as const;

export default function Hero({ banners, label = 'Featured collection' }: { banners: HeroBanner[]; label?: string }) {
  const device = useSyncExternalStore(subscribeViewport, getDevice, getServerDevice);
  const slides = banners.filter((banner) => banner.deviceTargeting[device]);
  const [position, setPosition] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [paused, setPaused] = useState(false);
  const advance = useCallback(() => setPosition(current => (current + 1) % slides.length), [slides.length]);
  useBannerAutoplay(slides.length, hovered || focused || paused, advance);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const suppressClick = useRef(0);
  if (!slides.length) return null;
  const index = position % slides.length;
  const banner = slides[index];
  const move = (direction: number) => setPosition((index + direction + slides.length) % slides.length);

  return (
    <section className="hero-slider ui-hero-slider" aria-label={label} aria-roledescription="carousel"
      onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}
      onKeyDown={(event) => {
        if (event.altKey || event.ctrlKey || event.metaKey || slides.length < 2) return;
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault();
          move(event.key === 'ArrowLeft' ? -1 : 1);
        }
      }}
      onClickCapture={(event) => {
        if (Date.now() < suppressClick.current && (event.target as Element).closest('.banner-media a')) {
          event.preventDefault();
          event.stopPropagation();
          suppressClick.current = 0;
        } else {
          suppressClick.current = 0;
        }
      }}
      onTouchStart={(event) => {
        suppressClick.current = 0;
        touch.current = { x: event.touches[0].clientX, y: event.touches[0].clientY };
      }}
      onTouchEnd={(event) => {
        if (!touch.current || !event.changedTouches.length) return;
        const dx = event.changedTouches[0].clientX - touch.current.x;
        const dy = event.changedTouches[0].clientY - touch.current.y;
        touch.current = null;
        if (slides.length > 1 && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
          suppressClick.current = Date.now() + 400;
          move(dx < 0 ? 1 : -1);
        }
      }}>
      <div className="hero-frame ui-hero-frame">
      <div role="group" aria-roledescription="slide" aria-label={`${index + 1} of ${slides.length}`}>
        <BannerMedia key={`${banner.id}-${device}`} banner={banner} />
      </div>
      {slides.length > 1 && <>
        <button type="button" className="slider-arrow ui-slider-arrow slider-previous ui-slider-previous" aria-label="Previous banner" onClick={() => move(-1)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m14 6-6 6 6 6" /></svg></button>
        <button type="button" className="slider-arrow ui-slider-arrow slider-next ui-slider-next" aria-label="Next banner" onClick={() => move(1)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m10 6 6 6-6 6" /></svg></button>
      </>}
      {slides.length > 1 && (
        <div className="slider-controls ui-slider-controls">
          <div className="slider-dots ui-slider-dots" role="group" aria-label="Choose a banner">
            {slides.map((slide, slideIndex) => (
              <button key={slide.id} type="button" className="slider-dot ui-slider-dot"
                aria-label={`Show banner ${slideIndex + 1}`} aria-pressed={index === slideIndex}
                onClick={() => setPosition(slideIndex)}><span /></button>
            ))}
          </div>
          <button type="button" className="slider-pause ui-slider-pause" aria-label={paused ? 'Resume automatic banners' : 'Pause automatic banners'} onClick={() => setPaused(value => !value)}>{paused ? '▶' : 'Ⅱ'}</button>
        </div>
      )}
      </div>
      <span className="sr-only ui-sr-only" aria-live={hovered || focused || paused ? "polite" : "off"}>Banner {index + 1} of {slides.length}</span>
    </section>
  );
}
