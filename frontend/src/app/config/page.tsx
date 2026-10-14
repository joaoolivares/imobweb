'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function ConfigPage() {
  const router = useRouter();

  useEffect(() => {
    // Redirect to the new settings location as requested in FASE 12
    router.push('/settings');
  }, [router]);

  return null;
}