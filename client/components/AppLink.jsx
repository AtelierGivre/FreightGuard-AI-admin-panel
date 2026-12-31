'use client';

import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';

/** Auth and pricing links take signed-in users straight to their workspace. */
export default function AppLink({ href, signedInHref = '/dashboard', children, ...props }) {
  const { user } = useAuth();
  return (
    <Link href={user ? signedInHref : href} {...props}>
      {children}
    </Link>
  );
}
