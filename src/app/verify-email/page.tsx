import AuthShell from '@/components/auth/auth-shell';
import AuthForm from '@/components/auth/auth-form';
export const metadata = { title: 'Verify Email | Wyn City' };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  return (
    <AuthShell
      title={'Check your inbox.'}
      description={'Enter the six-digit code sent to your email address.'}
    >
      <AuthForm
        mode="verify-email"
        next={typeof params.next === 'string' ? params.next : '/account'}
        token={typeof params.token === 'string' ? params.token : ''}
        reset={params.reset === '1'}
      />
    </AuthShell>
  );
}
