import type { ReactNode } from 'react';

export function Skeleton({ className = '' }: { className?: string }) {
  return <span aria-hidden="true" className={`skeleton block rounded-lg bg-[linear-gradient(100deg,var(--surface-muted)_30%,#ffffff_50%,var(--surface-muted)_70%)] bg-[length:220%_100%] animate-skeleton motion-reduce:animate-none ${className}`} />;
}
export function LoadingStatus({ children, label, className = '' }: { children: ReactNode; label: string; className?: string }) {
  return <div role="status" aria-busy="true" className={className}><span className="sr-only ui-sr-only">{label}</span><div aria-hidden="true">{children}</div></div>;
}
