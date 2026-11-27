'use client';
import { useEffect } from 'react';

export function useBannerAutoplay(count: number, paused: boolean, advance: () => void) {
  useEffect(() => {
    if (count < 2 || paused) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let timer: ReturnType<typeof setInterval> | undefined;
    const refresh = () => {
      clearInterval(timer);
      if (!document.hidden && !motion.matches) timer = setInterval(() => {
        if (!document.hidden && !motion.matches) advance();
      }, 5000);
    };
    refresh();
    document.addEventListener('visibilitychange', refresh);
    motion.addEventListener('change', refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
      motion.removeEventListener('change', refresh);
    };
  }, [count, paused, advance]);
}
