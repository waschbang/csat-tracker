// frontend/src/components/ProtectedRoute.js
import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import api from '../lib/api';

export default function useProtectedRoute() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = typeof window !== 'undefined' ? localStorage.getItem('user') : null;
    if (!stored) {
      router.push('/');
      return;
    }

    const parsed = JSON.parse(stored);
    setUser(parsed);
    setLoading(false);

    // optionally verify token with /auth/me
    api
      .get('/auth/me')
      .then((res) => {
        setUser(res.data);
        localStorage.setItem('user', JSON.stringify(res.data));
      })
      .catch(() => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        router.push('/');
      });
  }, [router]);

  return { user, loading };
}
