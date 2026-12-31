import LoginForm from './LoginForm';

export default async function Login({ searchParams }) {
  const params = await searchParams;
  return <LoginForm sessionExpired={params?.expired === '1'} />;
}
