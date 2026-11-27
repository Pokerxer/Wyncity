'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { homeCategories } from '@/lib/homepage';
import HomeCategory from './home-category';

export default function HomeCategorySlider({ categories, demo }: { categories: ReturnType<typeof homeCategories>; demo: boolean }) {
  const track = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ first: 1, last: 1, count: categories.length, previous: false, next: false });
  const measure = useCallback(() => {
    const node = track.current;
    if (!node || !node.clientWidth) return;
    const children = [...node.children] as HTMLElement[];
    const step = children.length > 1 ? children[1].offsetLeft - children[0].offsetLeft : node.clientWidth;
    const gap = step - (children[0]?.offsetWidth ?? step);
    const visible = Math.max(1, Math.round((node.clientWidth + gap) / Math.max(1, step)));
    const first = Math.min(children.length, Math.round(node.scrollLeft / Math.max(1, step)) + 1);
    const next = { first, last: Math.min(children.length, first + visible - 1), count: children.length,
      previous: node.scrollLeft > 2, next: node.scrollLeft < node.scrollWidth - node.clientWidth - 2 };
    setPosition(current => JSON.stringify(current) === JSON.stringify(next) ? current : next);
  }, []);
  useEffect(() => {
    const node = track.current;
    if (!node) return;
    const resize = new ResizeObserver(measure);
    const children = new MutationObserver(measure);
    resize.observe(node);
    children.observe(node, { childList: true });
    node.addEventListener('scroll', measure, { passive: true });
    const frame = requestAnimationFrame(measure);
    return () => { cancelAnimationFrame(frame); resize.disconnect(); children.disconnect(); node.removeEventListener('scroll', measure); };
  }, [measure, categories.length]);
  const move = (direction: number | 'start' | 'end') => {
    const node = track.current;
    if (!node) return;
    const children = [...node.children] as HTMLElement[];
    const step = children.length > 1 ? children[1].offsetLeft - children[0].offsetLeft : node.clientWidth;
    const visible = Math.max(1, position.last - position.first + 1);
    const maximum = Math.max(0, node.scrollWidth - node.clientWidth);
    const left = direction === 'start' ? 0 : direction === 'end' ? maximum : Math.min(maximum, Math.max(0, node.scrollLeft + direction * step * visible));
    node.scrollTo({ left, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  };
  return <div className="ui-home-category-slider">
    <div ref={track} className="ui-home-category-track" role="group" aria-roledescription="carousel" aria-label="Drink type categories" tabIndex={0}
      onKeyDown={event => {
        if (event.key === 'ArrowRight' || event.key === 'ArrowLeft' || event.key === 'Home' || event.key === 'End') {
          event.preventDefault(); move(event.key === 'Home' ? 'start' : event.key === 'End' ? 'end' : event.key === 'ArrowRight' ? 1 : -1);
        }
      }}>
      {categories.map(category => <HomeCategory key={category.type} category={category} demo={demo} />)}
    </div>
    <button type="button" className="ui-home-category-control" data-direction="previous" aria-label="Previous drink types" disabled={!position.previous} onClick={() => move(-1)}>←</button>
    <button type="button" className="ui-home-category-control" data-direction="next" aria-label="Next drink types" disabled={!position.next} onClick={() => move(1)}>→</button>
    <div className="ui-home-category-pagination"><span role="status" aria-live="polite">{position.count ? `${position.first}–${position.last} of ${position.count} drink types` : 'No category images available'}</span><span>Swipe or use the arrows to explore</span></div>
  </div>;
}
