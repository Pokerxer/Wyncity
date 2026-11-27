'use client';
import { useEffect, useState } from 'react';
import { z } from 'zod';
import { emptyIndex, type SearchIndex } from '@/lib/search-index';

const strings = z.array(z.string().max(500)).max(10000);
const schema = z.object({ names: strings, types: strings,
  products: z.array(z.object({ name: z.string(), origin: z.string(), type: z.string(), flavors: strings, sizes: strings,
    imageUrl: z.string().url().refine(value => { const url = new URL(value); return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password; }).optional(),
  })).max(10000).optional(),
});
let cached: { index: SearchIndex; expires: number } | undefined;

export function useSearchIndex(open: boolean) {
  const [index, setIndex] = useState<SearchIndex>(emptyIndex);
  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    if (!open) return;
    if (cached && cached.expires > Date.now()) { setIndex(cached.index); setStatus('ready'); return; }
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 30000);
    let closed = false;
    setStatus('loading');
    fetch('/api/search-index', { signal: controller.signal, credentials: 'same-origin', cache: 'no-store', headers: { accept: 'application/json' } })
      .then(async response => { if (!response.ok) throw new Error('Suggestions unavailable'); return schema.parse(await response.json()); })
      .then(data => { if (closed) return; cached = { index: data, expires: Date.now() + 60000 }; setIndex(data); setStatus('ready'); })
      .catch(() => { if (!closed) setStatus('error'); })
      .finally(() => window.clearTimeout(timeout));
    return () => { closed = true; window.clearTimeout(timeout); controller.abort(); };
  }, [open, revision]);
  return { index, status, retry: () => { cached = undefined; setRevision(value => value + 1); } };
}
