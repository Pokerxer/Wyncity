'use client';
import { useEffect } from 'react';

// Streaming the collection can move a section after the browser's initial
// fragment jump. Realign once the document finishes, unless the visitor moved.
export default function HomeAnchorRecovery() {
  useEffect(() => {
    if (!['#occasions', '#ordering', '#faq'].includes(window.location.hash)) return;
    let cancelled = false;
    const cancel = () => { cancelled = true; };
    const align = () => {
      if (cancelled) return;
      document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ behavior: 'instant', block: 'start' });
    };
    if (document.readyState === 'complete') align();
    else window.addEventListener('load', align, { once: true });
    window.addEventListener('wheel', cancel, { passive: true });
    window.addEventListener('touchstart', cancel, { passive: true });
    window.addEventListener('keydown', cancel);
    window.addEventListener('pointerdown', cancel);
    return () => {
      window.removeEventListener('load', align);
      window.removeEventListener('wheel', cancel);
      window.removeEventListener('touchstart', cancel);
      window.removeEventListener('keydown', cancel);
      window.removeEventListener('pointerdown', cancel);
    };
  }, []);
  return null;
}
