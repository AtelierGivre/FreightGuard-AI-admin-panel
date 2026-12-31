'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

export default function Protected({ children, roles }) {
  const router = useRouter();
  const { user, loading, expired } = useAuth();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.push(expired ? '/login?expired=1' : '/login');
      return;
    }
    if (roles && !roles.includes(user.role)) {
      router.push('/dashboard');
    }
  }, [user, loading, expired, router, roles]);

  if (loading)
    return (
      <div className="auth-page">
        <div className="loading-screen">
          <span className="spinner" aria-hidden="true" />
          Loading your workspace…
        </div>
      </div>
    );
  if (!user) return null;
  if (roles && !roles.includes(user.role)) return null;
  return children;
}
