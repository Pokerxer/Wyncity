import AuthShell from '@/components/auth/auth-shell';
import AuthForm from '@/components/auth/auth-form';
export const metadata = { title: 'Sign In | Wyn City' };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  return (
    <AuthShell
      title={'Welcome back.'}
      description={
        params.next === '/checkout' || params.next === '/checkout/return'
          ? 'Sign in to continue to checkout. Your cart is saved.'
          : 'Sign in to your customer account and pick up where you left off.'
      }
    >
      <AuthForm
        mode="sign-in"
        next={typeof params.next === 'string' ? params.next : '/account'}
        token={typeof params.token === 'string' ? params.token : ''}
        reset={params.reset === '1'}
      />
    </AuthShell>
  );
}
