// frontend/src/pages/dashboard/index.js
import { useEffect } from 'react';
import { useRouter } from 'next/router';

export default function DashboardIndex() {
  const router = useRouter();

  useEffect(() => {
    const stored = typeof window !== 'undefined' ? localStorage.getItem('user') : null;
    if (!stored) {
      router.push('/');
      return;
    }
    const user = JSON.parse(stored);
    if (user.role === 'ADMIN') router.push('/dashboard/admin');
    else if (user.role === 'BI') router.push('/dashboard/bi');
    else router.push('/dashboard/sbu');
  }, [router]);

  return null;
}
