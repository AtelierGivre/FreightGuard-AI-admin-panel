import ForgotPasswordForm from './ForgotPasswordForm';

export default async function ForgotPassword({ searchParams }) {
  const { email } = await searchParams;
  return <ForgotPasswordForm initialEmail={typeof email === 'string' ? email : ''} />;
}
