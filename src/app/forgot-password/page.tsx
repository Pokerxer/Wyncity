import AuthShell from '@/components/auth/auth-shell';
import AuthForm from '@/components/auth/auth-form';
export const metadata = { title: 'Forgot Password | Wyn City' };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  return (
    <AuthShell
      title={'A fresh start.'}
      description={
        'Enter your email and we’ll request a link to reset your customer account password.'
      }
    >
      <AuthForm
        mode="forgot-password"
        next={typeof params.next === 'string' ? params.next : '/account'}
        token={typeof params.token === 'string' ? params.token : ''}
        reset={params.reset === '1'}
      />
    </AuthShell>
  );
}
