import Link from 'next/link';
export default function NotFound() {
  return (
    <div className="empty ui-empty">
      <h1>This page is not in our collection.</h1>
      <Link href="/">Back to Wyn City</Link>
    </div>
  );
}
