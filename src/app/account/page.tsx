import AccountPanel from '@/components/auth/account-panel';
export const metadata = { title: 'Your account | Wyn City' };
export default function Page() {
  return (
    <section className="ui-auth-shell ui-account-shell">
      <AccountPanel />
    </section>
  );
}
