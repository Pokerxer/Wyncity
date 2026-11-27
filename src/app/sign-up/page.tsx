import AuthShell from '@/components/auth/auth-shell';
import AuthForm from '@/components/auth/auth-form';
export const metadata = { title: 'Sign Up | Wyn City' };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  return (
    <AuthShell
      title={'Make yourself at home.'}
      description={
        'Create your customer account. Your next favourite is waiting.'
      }
    >
      <AuthForm
        mode="sign-up"
        next={typeof params.next === 'string' ? params.next : '/account'}
        token={typeof params.token === 'string' ? params.token : ''}
        reset={params.reset === '1'}
      />
    </AuthShell>
  );
}
