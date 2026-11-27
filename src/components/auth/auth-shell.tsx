import Link from 'next/link';
export default function AuthShell({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="ui-auth-shell">
      <aside className="ui-auth-story" aria-label="Welcome to Wyn City">
        <Link href="/shop" className="ui-auth-back">
          ← Back to the collection
        </Link>
        <p className="ui-auth-eyebrow">YOUR WYN CITY</p>
        <p className="ui-auth-story-title">
          Good company.
          <br /> Great bottles.
        </p>
        <div className="ui-auth-bottles" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <p>A place for your favourites, and whatever comes next.</p>
      </aside>
      <div className="ui-auth-panel">
        <p className="ui-auth-eyebrow">THE BOTTLE COLLECTION</p>
        <h1>{title}</h1>
        <p className="ui-auth-description">{description}</p>
        {children}
      </div>
    </section>
  );
}
