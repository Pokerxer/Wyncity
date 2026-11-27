import AuthShell from '@/components/auth/auth-shell';
import AuthForm from '@/components/auth/auth-form';
export const metadata = { title: 'Reset Password | Wyn City' };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  return (
    <AuthShell
      title={'Choose a new password.'}
      description={'Make it something secure, and keep it just for you.'}
    >
      <AuthForm
        mode="reset-password"
        next={typeof params.next === 'string' ? params.next : '/account'}
        token={typeof params.token === 'string' ? params.token : ''}
        reset={params.reset === '1'}
      />
    </AuthShell>
  );
}
